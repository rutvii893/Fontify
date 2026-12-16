/**
 * AI Font Provider Abstraction
 * Never exposes API keys in frontend code.
 * Calls the secure backend (/api/ai/* or VITE_AI_FONT_API_URL).
 */

const BASE_URL = (import.meta.env.VITE_AI_FONT_API_URL || '').replace(/\/$/, '');
const BATCH_SIZE = 5;

function apiUrl(path) {
  return BASE_URL ? `${BASE_URL}${path}` : path;
}

function chunkChars(chars, size = BATCH_SIZE) {
  const chunks = [];
  for (let i = 0; i < chars.length; i += size) {
    chunks.push(chars.slice(i, i + size));
  }
  return chunks;
}

export async function checkAIHealth() {
  try {
    const res = await fetch(apiUrl('/api/health'));
    if (!res.ok) return { ok: false, aiConfigured: false };
    return await res.json();
  } catch {
    return { ok: false, aiConfigured: false, serverOffline: true };
  }
}

export async function generateAIFontGlyphs({
  prompt,
  fontName,
  style,
  controls,
  chars,
  signal,
  onProgress,
  onBatchSuccess,
}) {
  const batches = chunkChars(chars, BATCH_SIZE);
  const total = chars.length;
  let completed = 0;
  const failedChars = [];
  let fatalError = null;

  for (let i = 0; i < batches.length; i++) {
    if (signal?.aborted) {
      return { ok: false, cancelled: true, completed, failedChars };
    }

    const batch = batches[i];
    if (onProgress) {
      onProgress({
        completed,
        failed: failedChars.length,
        remaining: total - completed - failedChars.length,
        total,
        currentLabel: batch.join(', '),
      });
    }

    let response;
    try {
      response = await fetch(apiUrl('/api/ai/generate-font'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal,
        body: JSON.stringify({
          prompt,
          fontName,
          style,
          controls,
          chars: batch,
        }),
      });
    } catch (err) {
      if (err.name === 'AbortError') {
        return { ok: false, cancelled: true, completed, failedChars };
      }
      failedChars.push(...batch);
      fatalError = 'Unable to connect to the AI service. Please try again.';
      continue;
    }

    const data = await response.json().catch(() => ({}));

    if (response.status === 503 && data.notConfigured) {
      return {
        ok: false,
        notConfigured: true,
        message:
          data.error ||
          'GEMINI_API_KEY is not configured on the backend server. Add it to server/.env and restart the server.',
      };
    }

    if (response.status === 401 || response.status === 403 || response.status === 404) {
      return {
        ok: false,
        fatal: true,
        message: data.error || `AI provider error (${response.status}).`,
      };
    }

    if (!response.ok) {
      failedChars.push(...batch);
      fatalError = data.error || `AI provider returned ${response.status}`;
      continue;
    }

    const batchGlyphs = data.glyphs || {};
    completed += batch.length;
    if (onBatchSuccess) {
      onBatchSuccess(batchGlyphs);
    }
  }

  if (onProgress) {
    onProgress({
      completed,
      failed: failedChars.length,
      remaining: 0,
      total,
      currentLabel: '',
    });
  }

  return {
    ok: failedChars.length === 0,
    completed,
    failedChars,
    message: fatalError,
  };
}

export async function regenerateSingleGlyph({
  prompt,
  fontName,
  style,
  controls,
  char,
}) {
  const response = await fetch(apiUrl('/api/ai/regenerate-glyph'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ prompt, fontName, style, controls, char }),
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.error || `Failed to regenerate '${char}'`);
  }

  return data.glyph;
}
