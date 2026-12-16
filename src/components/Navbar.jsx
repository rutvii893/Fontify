import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Type, Menu, X, Plus } from 'lucide-react';
import './Navbar.css';

export default function Navbar() {
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);

  const navLinks = [
    { to: '/', label: 'Home' },
    { to: '/templates', label: 'Templates' },
    { to: '/font-studio', label: 'Font Studio' },
    { to: '/fonts', label: 'My Fonts' },
    { to: '/designs', label: 'My Designs' },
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
          <Link to="/editor" className="btn btn-primary btn-sm">
            <Plus size={16} />
            Create Design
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
            to="/editor"
            className="btn btn-primary"
            onClick={() => setMobileOpen(false)}
          >
            <Plus size={16} />
            Create Design
          </Link>
        </div>
      )}
    </header>
  );
}
