import React, { createContext, useContext, useState, useEffect } from 'react';

export const PALETTES = [
  { id: 'purple', name: 'Royal Purple', primary: '#8B5CF6', hover: '#7C3AED', light: '#EDE9FE', accent: '#C084FC' },
  { id: 'indigo', name: 'Ocean Indigo', primary: '#6366F1', hover: '#4F46E5', light: '#E0E7FF', accent: '#38BDF8' },
  { id: 'emerald', name: 'Emerald Mint', primary: '#10B981', hover: '#059669', light: '#D1FAE5', accent: '#34D399' },
  { id: 'rose', name: 'Sunset Rose', primary: '#F43F5E', hover: '#E11D48', light: '#FFE4E6', accent: '#FB923C' },
  { id: 'amber', name: 'Midnight Gold', primary: '#F59E0B', hover: '#D97706', light: '#FEF3C7', accent: '#FBBF24' },
];

const ThemeContext = createContext(null);

export function ThemeProvider({ children }) {
  const [theme, setTheme] = useState(() => localStorage.getItem('fontify_theme') || 'light');
  const [paletteId, setPaletteId] = useState(() => localStorage.getItem('fontify_palette') || 'purple');

  const palette = PALETTES.find((p) => p.id === paletteId) || PALETTES[0];

  useEffect(() => {
    localStorage.setItem('fontify_theme', theme);
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  useEffect(() => {
    localStorage.setItem('fontify_palette', paletteId);
    const root = document.documentElement;
    root.style.setProperty('--primary', palette.primary);
    root.style.setProperty('--primary-hover', palette.hover);
    root.style.setProperty('--primary-light', palette.light);
    root.style.setProperty('--accent-glow', palette.accent);
  }, [palette, paletteId]);

  const toggleTheme = () => setTheme((t) => (t === 'light' ? 'dark' : 'light'));

  return (
    <ThemeContext.Provider value={{ theme, toggleTheme, palette, paletteId, setPaletteId }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used inside ThemeProvider');
  return ctx;
}
