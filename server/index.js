import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import crypto from 'crypto';
import { fileURLToPath } from 'url';

dotenv.config();

export const app = express();
const PORT = process.env.PORT || 3001;

const allowedOrigins = process.env.FRONTEND_URL
  ? process.env.FRONTEND_URL.split(',').map((s) => s.trim())
  : '*';

app.use(
  cors({
    origin: allowedOrigins,
    methods: ['GET', 'POST', 'OPTIONS'],
  })
);
app.use(express.json({ limit: '2mb' }));

export const GEMINI_MODEL = process.env.GEMINI_MODEL || 'gemini-2.5-flash';
const RETRYABLE_STATUSES = new Set([429, 500, 502, 503, 504]);

const defaultSleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function computeRetryDelayMs(attempt, retryAfterHeader) {
  if (retryAfterHeader) {
    const seconds = Number(retryAfterHeader);
    if (!Number.isNaN(seconds) && seconds > 0) {
      return Math.min(seconds * 1000, 10000);
    }
  }
  const baseDelays = [1200, 3200, 6500];
  const base = baseDelays[attempt - 1] || 6500;
  const jitter = Math.floor(Math.random() * 600);
  return base + jitter;
}

function formatProviderError(status) {
  if (status === 503) return 'Gemini is currently busy. Please try again in a moment.';
  if (status === 429) return 'AI request limit reached. Please wait before trying again.';
  if (status === 401 || status === 403) return 'AI authentication failed. Please check the server configuration.';
  if (status === 404) return 'The configured Gemini model or endpoint could not be found.';
  return `Gemini API error (${status}).`;
}

function buildGlyphPrompt({ prompt, fontName, style, controls, chars }) {
  const { thickness = 16, roundness = 70, spacing = 0, personality = 'friendly' } = controls || {};
  return `You are a professional typeface designer. Generate vector stroke polylines for a custom font named "${fontName || 'CustomFont'}".
Style: ${style || 'Handwritten'}
Description: ${prompt}
Parameters:
- Stroke thickness (brush size in px, 8..28): ${thickness}
- Roundness (0=sharp angular, 100=very rounded): ${roundness}
- Personality: ${personality}
- Letter spacing offset: ${spacing}

Coordinate system:
- Canvas is 400x400 (x: 0..400, y: 0..400)
- Cap height: y = 80
- Baseline: y = 300
- Descender: y = 360
- Center horizontally around x = 200 (typical glyph width x: 90..310).

Return ONLY valid JSON matching this exact schema:
{
  "glyphs": {
    "<char>": {
      "strokes": [
        { "size": ${thickness}, "points": [ { "x": 120, "y": 300 }, { "x": 200, "y": 80 } ] }
      ]
    }
  }
}

Generate recognizable, clean, stylistically consistent vector strokes (6 to 18 points per smooth curve) for these exact characters:
${JSON.stringify(chars)}`;
}

export async function callGemini(
  promptText,
  {
    fetchImpl = fetch,
    sleepImpl = defaultSleep,
    requestId = crypto.randomUUID().slice(0, 8),
    maxAttempts = 3,
    apiKey = process.env.GEMINI_API_KEY,
  } = {}
) {
  if (!apiKey) {
    const err = new Error('GEMINI_API_KEY is not configured on the server.');
    err.status = 503;
    err.code = 'NOT_CONFIGURED';
    throw err;
  }

  const url = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${apiKey}`;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    const res = await fetchImpl(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: AbortSignal.timeout(45000),
      body: JSON.stringify({
        contents: [{ parts: [{ text: promptText }] }],
        generationConfig: {
          responseMimeType: 'application/json',
          temperature: 0.7,
        },
      }),
    });

    console.log(`[AI:${requestId}] model=${GEMINI_MODEL} attempt=${attempt}/${maxAttempts} status=${res.status}`);

    if (res.ok) {
      const data = await res.json();
      const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
      if (!rawText) {
        const err = new Error('Empty response from Gemini API.');
        err.status = 502;
        throw err;
      }
      return JSON.parse(rawText);
    }

    const shouldRetry = RETRYABLE_STATUSES.has(res.status) && attempt < maxAttempts;
    if (shouldRetry) {
      const retryAfter = res.headers?.get?.('retry-after');
      const delayMs = computeRetryDelayMs(attempt, retryAfter);
      await sleepImpl(delayMs);
      continue;
    }

    const err = new Error(formatProviderError(res.status));
    err.status = res.status;
    throw err;
  }
}

app.get('/api/health', async (req, res) => {
  const aiConfigured = Boolean(process.env.GEMINI_API_KEY);
  const base = {
    ok: true,
    provider: `Google Gemini (${GEMINI_MODEL})`,
    model: GEMINI_MODEL,
    aiConfigured,
  };

  if (req.query.check === 'gemini' && aiConfigured) {
    try {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}?key=${process.env.GEMINI_API_KEY}`;
      const r = await fetch(url, { signal: AbortSignal.timeout(8000) });
      return res.json({ ...base, geminiReachable: r.ok, geminiStatus: r.status });
    } catch {
      return res.json({ ...base, geminiReachable: false, geminiStatus: 503 });
    }
  }

  res.json(base);
});

app.post('/api/ai/generate-font', async (req, res) => {
  const requestId = crypto.randomUUID().slice(0, 8);
  try {
    const { prompt, fontName, style, controls, chars } = req.body || {};
    if (!prompt || typeof prompt !== 'string' || !prompt.trim() || !Array.isArray(chars) || chars.length === 0) {
      return res.status(400).json({ ok: false, error: 'A non-empty prompt and chars[] array are required.' });
    }

    const promptText = buildGlyphPrompt({ prompt: prompt.trim(), fontName, style, controls, chars });
    const parsed = await callGemini(promptText, { requestId });
    res.json({ ok: true, glyphs: parsed.glyphs || {} });
  } catch (err) {
    const status = err.status || 500;
    console.error(`[AI:${requestId}] failed status=${status} message=${err.message}`);
    res.status(status).json({
      ok: false,
      notConfigured: err.code === 'NOT_CONFIGURED',
      error: err.message,
    });
  }
});

app.post('/api/ai/regenerate-glyph', async (req, res) => {
  const requestId = crypto.randomUUID().slice(0, 8);
  try {
    const { prompt, fontName, style, controls, char } = req.body || {};
    if (!prompt || typeof prompt !== 'string' || !prompt.trim() || !char) {
      return res.status(400).json({ ok: false, error: 'A non-empty prompt and char are required.' });
    }

    const promptText = buildGlyphPrompt({
      prompt: prompt.trim(),
      fontName,
      style,
      controls,
      chars: [char],
    });
    const parsed = await callGemini(promptText, { requestId });
    const glyph = parsed?.glyphs?.[char] || null;
    res.json({ ok: true, char, glyph });
  } catch (err) {
    const status = err.status || 500;
    console.error(`[AI:${requestId}] failed status=${status} message=${err.message}`);
    res.status(status).json({
      ok: false,
      notConfigured: err.code === 'NOT_CONFIGURED',
      error: err.message,
    });
  }
});

const isMain = process.argv[1] === fileURLToPath(import.meta.url);
if (isMain) {
  app.listen(PORT, () => {
    console.log(`Fontify AI Server running on http://localhost:${PORT} (model: ${GEMINI_MODEL})`);
  });
}
