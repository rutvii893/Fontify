import { BUILTIN_FONTS } from '../data/fontLibrary';

const loadedStylesheets = new Set();

export async function ensureFontLoaded(fontName, weight = '400') {
  if (!fontName) return;
  const entry = BUILTIN_FONTS.find((f) => f.name === fontName);

  if (entry && !loadedStylesheets.has(entry.name)) {
    loadedStylesheets.add(entry.name);
    const weightsStr = entry.weights.join(',');
    const href =
      entry.source === 'fontshare'
        ? `https://api.fontshare.com/v2/css?f[]=${entry.slug}@${weightsStr}&display=swap`
        : `https://fonts.googleapis.com/css2?family=${entry.slug}:wght@${entry.weights.join(';')}&display=swap`;

    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = href;
    document.head.appendChild(link);
  }

  try {
    await document.fonts.load(`${weight} 32px "${fontName}"`);
  } catch {
    // Fallback gracefully if font face is already loaded or unavailable
  }
}
