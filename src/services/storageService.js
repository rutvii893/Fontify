const STORAGE_KEY = 'fontify_saved_designs_v1';

export function getDesigns() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function getDesignById(id) {
  const designs = getDesigns();
  return designs.find((d) => d.id === id) || null;
}

export function saveDesign(design) {
  const designs = getDesigns();
  const now = new Date().toISOString();
  const existingIndex = designs.findIndex((d) => d.id === design.id);

  const record = {
    ...design,
    updatedAt: now,
    createdAt: design.createdAt || now,
  };

  if (existingIndex >= 0) {
    designs[existingIndex] = record;
  } else {
    designs.unshift(record);
  }

  localStorage.setItem(STORAGE_KEY, JSON.stringify(designs));
  return record;
}

export function deleteDesign(id) {
  const designs = getDesigns().filter((d) => d.id !== id);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(designs));
  return designs;
}

export function renameDesign(id, newName) {
  const designs = getDesigns().map((d) =>
    d.id === id ? { ...d, name: newName, updatedAt: new Date().toISOString() } : d
  );
  localStorage.setItem(STORAGE_KEY, JSON.stringify(designs));
  return designs;
}

export function duplicateDesign(id) {
  const designs = getDesigns();
  const original = designs.find((d) => d.id === id);
  if (!original) return designs;

  const copy = {
    ...original,
    id: `design_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    name: `${original.name} (Copy)`,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  const updated = [copy, ...designs];
  localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  return updated;
}
