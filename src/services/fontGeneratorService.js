import * as opentype from 'opentype.js';
import { getCustomFonts, getImportedFonts } from './fontStorageService';

const CANVAS_SIZE = 400;
const BASELINE_Y = 300;
const UNITS_PER_EM = 1000;
const SCALE = UNITS_PER_EM / CANVAS_SIZE; // 2.5

function toFontCoords(x, y) {
  return {
    x: Math.round(x * SCALE),
    y: Math.round((BASELINE_Y - y) * SCALE),
  };
}

/**
 * Converts a polyline stroke into a closed vector outline on an opentype.Path
 */
function addStrokeToPath(path, points, brushSize) {
  if (!points || points.length === 0) return;

  const halfW = Math.max(4, (brushSize || 14) * SCALE * 0.5);

  if (points.length === 1) {
    const c = toFontCoords(points[0].x, points[0].y);
    path.moveTo(c.x - halfW, c.y);
    path.lineTo(c.x + halfW, c.y);
    path.lineTo(c.x + halfW, c.y + halfW);
    path.lineTo(c.x - halfW, c.y + halfW);
    path.close();
    return;
  }

  const leftSide = [];
  const rightSide = [];

  for (let i = 0; i < points.length; i++) {
    const curr = toFontCoords(points[i].x, points[i].y);
    const prev = i > 0 ? toFontCoords(points[i - 1].x, points[i - 1].y) : curr;
    const next = i < points.length - 1 ? toFontCoords(points[i + 1].x, points[i + 1].y) : curr;

    const dx = next.x - prev.x;
    const dy = next.y - prev.y;
    const len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len;
    const ny = dx / len;

    leftSide.push({ x: Math.round(curr.x + nx * halfW), y: Math.round(curr.y + ny * halfW) });
    rightSide.push({ x: Math.round(curr.x - nx * halfW), y: Math.round(curr.y - ny * halfW) });
  }

  path.moveTo(leftSide[0].x, leftSide[0].y);
  for (let i = 1; i < leftSide.length; i++) {
    path.lineTo(leftSide[i].x, leftSide[i].y);
  }
  for (let i = rightSide.length - 1; i >= 0; i--) {
    path.lineTo(rightSide[i].x, rightSide[i].y);
  }
  path.close();
}

export function buildOpenTypeFont(fontProject) {
  const familyName = (fontProject.name || 'CustomFont').trim();
  const letterSpacingOffset = Number(fontProject.metrics?.letterSpacing || 0);
  const defaultAdvance = Math.max(350, 620 + letterSpacingOffset);

  const notdefPath = new opentype.Path();
  notdefPath.moveTo(100, 0);
  notdefPath.lineTo(100, 700);
  notdefPath.lineTo(500, 700);
  notdefPath.lineTo(500, 0);
  notdefPath.close();

  const glyphs = [
    new opentype.Glyph({
      name: '.notdef',
      unicode: 0,
      advanceWidth: 600,
      path: notdefPath,
    }),
    new opentype.Glyph({
      name: 'space',
      unicode: 32,
      advanceWidth: 360 + letterSpacingOffset,
      path: new opentype.Path(),
    }),
  ];

  const glyphMap = fontProject.glyphs || {};

  Object.entries(glyphMap).forEach(([char, glyphData]) => {
    if (!glyphData || !Array.isArray(glyphData.strokes) || glyphData.strokes.length === 0) {
      return;
    }

    const path = new opentype.Path();
    let maxX = 0;

    glyphData.strokes.forEach((stroke) => {
      addStrokeToPath(path, stroke.points, stroke.size);
      stroke.points.forEach((pt) => {
        if (pt.x > maxX) maxX = pt.x;
      });
    });

    const computedAdvance = Math.max(
      320,
      Math.min(1000, Math.round(maxX * SCALE + 120 + letterSpacingOffset))
    );

    glyphs.push(
      new opentype.Glyph({
        name: char,
        unicode: char.charCodeAt(0),
        advanceWidth: computedAdvance || defaultAdvance,
        path,
      })
    );
  });

  return new opentype.Font({
    familyName,
    styleName: 'Regular',
    unitsPerEm: UNITS_PER_EM,
    ascender: 800,
    descender: -200,
    glyphs,
  });
}

export function generateTTFArrayBuffer(fontProject) {
  const font = buildOpenTypeFont(fontProject);
  return font.toArrayBuffer();
}

export function downloadTTF(fontProject) {
  const buffer = generateTTFArrayBuffer(fontProject);
  const blob = new Blob([buffer], { type: 'font/ttf' });
  const url = URL.createObjectURL(blob);
  const safeName = (fontProject.name || 'custom-font')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-');

  const link = document.createElement('a');
  link.href = url;
  link.download = `${safeName}.ttf`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

const loadedFontCache = new Set();

export async function loadCustomFontIntoDocument(fontProject) {
  if (!fontProject || !fontProject.name) return false;
  const glyphCount = Object.values(fontProject.glyphs || {}).filter(
    (g) => g?.strokes?.length > 0
  ).length;
  if (glyphCount === 0) return false;

  try {
    // Remove any previously cached FontFace with the same family name so new glyphs render immediately
    for (const face of Array.from(document.fonts)) {
      const cleanFamily = face.family.replace(/^["']|["']$/g, '');
      if (cleanFamily === fontProject.name) {
        document.fonts.delete(face);
      }
    }
    const buffer = generateTTFArrayBuffer(fontProject);
    const fontFace = new FontFace(fontProject.name, buffer);
    await fontFace.load();
    document.fonts.add(fontFace);
    loadedFontCache.add(fontProject.name);
    return true;
  } catch (err) {
    console.error('Failed to load custom font:', fontProject.name, err);
    return false;
  }
}

export async function loadImportedFontIntoDocument(importedFont) {
  if (!importedFont?.name || !importedFont?.dataUrl) return false;
  try {
    const fontFace = new FontFace(importedFont.name, `url(${importedFont.dataUrl})`);
    await fontFace.load();
    document.fonts.add(fontFace);
    return true;
  } catch (err) {
    console.error('Failed to load imported font:', importedFont.name, err);
    return false;
  }
}

export async function loadAllCustomFonts() {
  const fonts = getCustomFonts();
  const imported = getImportedFonts();
  await Promise.all([
    ...fonts.map((f) => loadCustomFontIntoDocument(f)),
    ...imported.map((f) => loadImportedFontIntoDocument(f)),
  ]);
  return fonts;
}
