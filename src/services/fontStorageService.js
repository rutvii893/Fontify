const FONTS_STORAGE_KEY = 'fontify_custom_fonts_v1';

export function getCustomFonts() {
  try {
    const raw = localStorage.getItem(FONTS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function getCustomFontById(id) {
  return getCustomFonts().find((f) => f.id === id) || null;
}

export function saveCustomFont(fontProject) {
  const fonts = getCustomFonts();
  const now = new Date().toISOString();
  const existingIdx = fonts.findIndex((f) => f.id === fontProject.id);

  const record = {
    ...fontProject,
    updatedAt: now,
    createdAt: fontProject.createdAt || now,
  };

  if (existingIdx >= 0) {
    fonts[existingIdx] = record;
  } else {
    fonts.unshift(record);
  }

  localStorage.setItem(FONTS_STORAGE_KEY, JSON.stringify(fonts));
  return record;
}

export function deleteCustomFont(id) {
  const updated = getCustomFonts().filter((f) => f.id !== id);
  localStorage.setItem(FONTS_STORAGE_KEY, JSON.stringify(updated));
  return updated;
}

export function renameCustomFont(id, newName) {
  const updated = getCustomFonts().map((f) =>
    f.id === id ? { ...f, name: newName, updatedAt: new Date().toISOString() } : f
  );
  localStorage.setItem(FONTS_STORAGE_KEY, JSON.stringify(updated));
  return updated;
}

export function duplicateCustomFont(id) {
  const fonts = getCustomFonts();
  const original = fonts.find((f) => f.id === id);
  if (!original) return fonts;

  const copy = {
    ...original,
    id: `font_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    name: `${original.name} Copy`,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  const updated = [copy, ...fonts];
  localStorage.setItem(FONTS_STORAGE_KEY, JSON.stringify(updated));
  return updated;
}
