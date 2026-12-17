export const UPPERCASE_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
export const LOWERCASE_CHARS = 'abcdefghijklmnopqrstuvwxyz'.split('');
export const NUMBER_CHARS = '0123456789'.split('');
export const PUNCTUATION_CHARS = ['.', ',', '!', '?', "'", '-', ':', ';', '(', ')', '&'];

export const ALL_GLYPH_CHARS = [
  ...UPPERCASE_CHARS,
  ...LOWERCASE_CHARS,
  ...NUMBER_CHARS,
  ...PUNCTUATION_CHARS,
];

export const GLYPH_GROUPS = [
  { id: 'uppercase', label: 'A–Z', chars: UPPERCASE_CHARS },
  { id: 'lowercase', label: 'a–z', chars: LOWERCASE_CHARS },
  { id: 'numbers', label: '0–9', chars: NUMBER_CHARS },
  { id: 'punctuation', label: 'Punctuation', chars: PUNCTUATION_CHARS },
];

export const AI_FONT_STYLES = [
  'Handwritten',
  'Calligraphy',
  'Cute',
  'Bold',
  'Minimal',
  'Retro',
  'Futuristic',
  'Elegant',
  'Cartoon',
  'Gothic',
  'Experimental',
  'Bubble',
  'Water',
  'Liquid Glass',
];

export const VISUAL_EFFECTS = [
  'None',
  'Glossy',
  'Transparent Water',
  'Bubble Glass',
  'Liquid Glass',
  'Jelly',
  'Chrome',
];

export const AI_FONT_SUGGESTIONS = [
  'Cute handwritten font with rounded letters, playful curves, and a friendly appearance',
  'Bold geometric display font with sharp corners and futuristic proportions',
  'Minimalist editorial serif with high contrast strokes and elegant terminals',
  'Retro 70s groovy bubble lettering with thick strokes and soft curves',
];
