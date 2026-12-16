/**
 * AI Font Provider Abstraction
 * Never exposes API keys in frontend code.
 * Calls the secure backend (/api/ai/* or VITE_AI_FONT_API_URL).
 */

const BASE_URL = (import.meta.env.VITE_AI_FONT_API_URL || '').replace(/\/$/, '');

function apiUrl(path) {
  return BASE_URL ? `${BASE_URL}${path}` : path;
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
  groups,
  onProgress,
}) {
  const allGlyphs = {};
  const totalGroups = groups.length;

  for (let i = 0; i < totalGroups; i++) {
    const group = groups[i];
    if (onProgress) {
      onProgress({
        step: i + 1,
        total: totalGroups,
        label: `Generating ${group.label}...`,
      });
    }

    let response;
    try {
      response = await fetch(apiUrl('/api/ai/generate-font'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt,
          fontName,
          style,
          controls,
          chars: group.chars,
        }),
      });
    } catch {
      return {
        ok: false,
        notConfigured: true,
        message:
          'Fontify AI backend is not running. Start the server in /server (with GEMINI_API_KEY in server/.env) or use "Draw Your Own Font" to create and export real TTF fonts.',
      };
    }

    const data = await response.json().catch(() => ({}));

    if (response.status === 503 || data.notConfigured) {
      return {
        ok: false,
        notConfigured: true,
        message:
          data.error ||
          'GEMINI_API_KEY is not configured on the backend server. Add it to server/.env and restart the server.',
      };
    }

    if (!response.ok) {
      throw new Error(data.error || `AI provider returned ${response.status}`);
    }

    Object.assign(allGlyphs, data.glyphs || {});
  }

  return {
    ok: true,
    glyphs: allGlyphs,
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
