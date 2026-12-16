import React from 'react';
import { Link } from 'react-router-dom';
import {
  Sparkles,
  Type,
  Layers,
  Download,
  Code2,
  Palette,
  ArrowRight,
  Wand2,
} from 'lucide-react';
import Navbar from '../components/Navbar';
import { POPULAR_FONTS } from '../data/fonts';
import { TEMPLATES } from '../data/templates';
import './LandingPage.css';

const FEATURES = [
  {
    icon: Type,
    title: 'Precision Typography',
    description:
      'Fine-tune font families, weights, letter spacing, line height, outlines, and soft shadows.',
  },
  {
    icon: Layers,
    title: 'Multi-Layer Canvas',
    description:
      'Drag, resize, rotate, duplicate, and reorder unlimited text layers with alignment guides.',
  },
  {
    icon: Palette,
    title: 'Curated Backgrounds',
    description:
      'Switch between crisp solids, smooth gradients, or transparent backgrounds in one click.',
  },
  {
    icon: Download,
    title: 'High-Res PNG Export',
    description:
      'Download crisp, print-ready PNGs with optional transparency that match your canvas.',
  },
  {
    icon: Code2,
    title: 'Instant CSS Generation',
    description:
      'Copy or download clean, production-ready CSS for every text element on your canvas.',
  },
  {
    icon: Wand2,
    title: 'Ready-Made Templates',
    description:
      'Start fast with editable quote cards, minimal posters, and social media layouts.',
  },
];

export default function LandingPage() {
  const featuredTemplates = TEMPLATES.slice(0, 3);

  return (
    <div className="landing-page">
      <Navbar />

      {/* Hero Section */}
      <section className="hero-section">
        <div className="hero-container">
          <div className="hero-badge">
            <Sparkles size={14} />
            <span>Creative Typography Studio</span>
          </div>
          <h1 className="hero-title">Your Words. Your Style.</h1>
          <p className="hero-subtitle">
            Design expressive typography, social posts, and minimal posters in seconds.
            Customize every letter, layer, and effect—then export as high-res PNG or clean CSS.
          </p>
          <div className="hero-cta">
            <Link to="/editor" className="btn btn-primary btn-lg">
              Create Design
              <ArrowRight size={18} />
            </Link>
            <Link to="/templates" className="btn btn-secondary btn-lg">
              Browse Templates
            </Link>
          </div>

          {/* Hero Visual Preview */}
          <div className="hero-preview-card">
            <div className="preview-toolbar-dots">
              <span />
              <span />
              <span />
            </div>
            <div className="preview-canvas-mock">
              <span className="mock-eyebrow">FONTIFY STUDIO</span>
              <h2 className="mock-headline">
                Typography is what language looks like.
              </h2>
              <span className="mock-caption">
                1080 × 1080 • Playfair Display &amp; Space Grotesk
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Explore Fonts Section */}
      <section className="section-lavender">
        <div className="section-container">
          <div className="section-header">
            <h2 className="section-title">Explore Curated Fonts</h2>
            <p className="section-subtitle">
              Handpicked Google Fonts ready to preview and apply in your studio.
            </p>
          </div>
          <div className="fonts-grid">
            {POPULAR_FONTS.map((font) => (
              <Link
                to={`/editor?font=${encodeURIComponent(font.name)}`}
                key={font.name}
                className="font-card"
              >
                <span className="font-category">{font.category}</span>
                <p className="font-sample" style={{ fontFamily: font.name }}>
                  {font.name}
                </p>
                <span className="font-preview-text">{font.preview}</span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Featured Templates Section */}
      <section className="section-white">
        <div className="section-container">
          <div className="section-header-row">
            <div>
              <h2 className="section-title">Featured Typography Templates</h2>
              <p className="section-subtitle">
                Jumpstart your next post or poster with fully editable layouts.
              </p>
            </div>
            <Link to="/templates" className="btn btn-secondary">
              View All Templates
              <ArrowRight size={16} />
            </Link>
          </div>

          <div className="templates-preview-grid">
            {featuredTemplates.map((tpl) => {
              const bgStyle =
                tpl.background.type === 'gradient'
                  ? {
                      background: `linear-gradient(135deg, ${tpl.background.colors[0]}, ${tpl.background.colors[1]})`,
                    }
                  : { backgroundColor: tpl.background.color };

              const mainEl = tpl.elements[1] || tpl.elements[0];

              return (
                <div key={tpl.id} className="template-preview-card">
                  <div className="template-thumb" style={bgStyle}>
                    <p
                      className="template-thumb-text"
                      style={{
                        fontFamily: mainEl.fontFamily,
                        color: mainEl.fill,
                        fontStyle: mainEl.fontStyle || 'normal',
                      }}
                    >
                      {mainEl.text}
                    </p>
                  </div>
                  <div className="template-card-footer">
                    <div>
                      <h3>{tpl.name}</h3>
                      <span>{tpl.category}</span>
                    </div>
                    <Link
                      to={`/editor?template=${tpl.id}`}
                      className="btn btn-primary btn-sm"
                    >
                      Use Template
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Feature Highlights */}
      <section className="section-lavender">
        <div className="section-container">
          <div className="section-header">
            <h2 className="section-title">Everything You Need to Design Type</h2>
            <p className="section-subtitle">
              Built for creators, designers, and developers who care about every detail.
            </p>
          </div>
          <div className="features-grid">
            {FEATURES.map((feat) => {
              const Icon = feat.icon;
              return (
                <div key={feat.title} className="feature-card">
                  <div className="feature-icon">
                    <Icon size={22} />
                  </div>
                  <h3>{feat.title}</h3>
                  <p>{feat.description}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="landing-footer">
        <div className="footer-inner">
          <div className="footer-brand">
            <span className="brand-icon">
              <Type size={16} strokeWidth={2.5} />
            </span>
            <span>Fontify — Creative Typography Studio</span>
          </div>
          <div className="footer-links">
            <Link to="/editor">Editor</Link>
            <Link to="/templates">Templates</Link>
            <Link to="/designs">My Designs</Link>
          </div>
          <p className="footer-copy">
            Crafted with precision. Ready for your words.
          </p>
        </div>
      </footer>
    </div>
  );
}
