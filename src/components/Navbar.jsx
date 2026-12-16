import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Type, Menu, X, Sparkles, Sun, Moon } from 'lucide-react';
import { useTheme, PALETTES } from '../context/ThemeContext';
import './Navbar.css';

export default function Navbar() {
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const { theme, toggleTheme, paletteId, setPaletteId } = useTheme();

  const navLinks = [
    { to: '/', label: 'Home' },
    { to: '/templates', label: 'Templates' },
    { to: '/font-studio', label: 'Font Studio' },
    { to: '/fonts', label: 'My Fonts' },
    { to: '/editor', label: 'Editor' },
  ];

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <Link to="/" className="navbar-brand">
          <span className="brand-icon">
            <Type size={18} strokeWidth={2.5} />
          </span>
          <span className="brand-name">Fontify</span>
        </Link>

        <nav className="navbar-links">
          {navLinks.map((link) => (
            <Link
              key={link.to}
              to={link.to}
              className={`nav-link ${location.pathname === link.to ? 'active' : ''}`}
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="navbar-actions">
          <div className="palette-dots" title="Switch colour palette">
            {PALETTES.map((p) => (
              <button
                key={p.id}
                className={`palette-dot ${paletteId === p.id ? 'active' : ''}`}
                style={{ backgroundColor: p.primary }}
                onClick={() => setPaletteId(p.id)}
                aria-label={`Use ${p.name} palette`}
              />
            ))}
          </div>

          <button
            className="theme-toggle-btn"
            onClick={toggleTheme}
            aria-label="Toggle theme"
            title={theme === 'light' ? 'Switch to dark mode' : 'Switch to light mode'}
          >
            {theme === 'light' ? <Moon size={17} /> : <Sun size={17} />}
          </button>

          <Link to="/font-studio" className="btn btn-primary btn-sm">
            <Sparkles size={15} />
            Create Your Font
          </Link>

          <button
            className="mobile-menu-btn"
            onClick={() => setMobileOpen(!mobileOpen)}
            aria-label="Toggle navigation"
          >
            {mobileOpen ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="mobile-nav">
          {navLinks.map((link) => (
            <Link
              key={link.to}
              to={link.to}
              className={`mobile-nav-link ${location.pathname === link.to ? 'active' : ''}`}
              onClick={() => setMobileOpen(false)}
            >
              {link.label}
            </Link>
          ))}
          <Link
            to="/font-studio"
            className="btn btn-primary"
            onClick={() => setMobileOpen(false)}
          >
            <Sparkles size={16} />
            Create Your Font
          </Link>
        </div>
      )}
    </header>
  );
}
