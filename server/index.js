import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';

dotenv.config();

const app = express();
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

const GEMINI_MODEL = 'gemini-2.5-flash';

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

async function callGemini(promptText) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    const err = new Error('GEMINI_API_KEY is not configured on the server.');
    err.code = 'NOT_CONFIGURED';
    throw err;
  }

  const url = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${apiKey}`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ parts: [{ text: promptText }] }],
      generationConfig: {
        responseMimeType: 'application/json',
        temperature: 0.7,
      },
    }),
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Gemini API error (${res.status}): ${text.slice(0, 200)}`);
  }

  const data = await res.json();
  const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!rawText) {
    throw new Error('Empty response from Gemini API.');
  }

  return JSON.parse(rawText);
}

app.get('/api/health', (req, res) => {
  res.json({
    ok: true,
    provider: 'Google Gemini (gemini-2.5-flash)',
    aiConfigured: Boolean(process.env.GEMINI_API_KEY),
  });
});

app.post('/api/ai/generate-font', async (req, res) => {
  try {
    const { prompt, fontName, style, controls, chars } = req.body || {};
    if (!prompt || !Array.isArray(chars) || chars.length === 0) {
      return res.status(400).json({ error: 'prompt and chars[] are required.' });
    }

    const promptText = buildGlyphPrompt({ prompt, fontName, style, controls, chars });
    const parsed = await callGemini(promptText);
    res.json({ ok: true, glyphs: parsed.glyphs || {} });
  } catch (err) {
    if (err.code === 'NOT_CONFIGURED') {
      return res.status(503).json({
        ok: false,
        notConfigured: true,
        error: err.message,
      });
    }
    res.status(500).json({ ok: false, error: err.message });
  }
});

app.post('/api/ai/regenerate-glyph', async (req, res) => {
  try {
    const { prompt, fontName, style, controls, char } = req.body || {};
    if (!prompt || !char) {
      return res.status(400).json({ error: 'prompt and char are required.' });
    }

    const promptText = buildGlyphPrompt({
      prompt,
      fontName,
      style,
      controls,
      chars: [char],
    });
    const parsed = await callGemini(promptText);
    const glyph = parsed?.glyphs?.[char] || null;
    res.json({ ok: true, char, glyph });
  } catch (err) {
    if (err.code === 'NOT_CONFIGURED') {
      return res.status(503).json({
        ok: false,
        notConfigured: true,
        error: err.message,
      });
    }
    res.status(500).json({ ok: false, error: err.message });
  }
});

app.listen(PORT, () => {
  console.log(`Fontify AI Server running on http://localhost:${PORT}`);
});
