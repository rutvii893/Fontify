import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Sparkles,
  Type,
  PenTool,
  Download,
  Library,
  Wand2,
  ArrowRight,
  Layers,
  Github,
} from 'lucide-react';
import Navbar from '../components/Navbar';
import ShaderBackground from '../components/ShaderBackground';
import TemplateCarousel from '../components/TemplateCarousel';
import { POPULAR_FONTS } from '../data/fonts';
import './LandingPage.css';

const SPECIMEN_SAMPLES = [
  { text: 'Expressive Type.', font: 'Playfair Display', style: 'italic' },
  { text: 'Bold & Modern.', font: 'Space Grotesk', style: 'normal' },
  { text: 'Handcrafted Soul.', font: 'Dancing Script', style: 'normal' },
  { text: 'Minimal Clarity.', font: 'Poppins', style: 'normal' },
];

const FEATURES = [
  {
    icon: Sparkles,
    title: 'AI Font Generation',
    description:
      'Describe your ideal typeface in natural language and generate consistent vector glyphs powered by Gemini.',
  },
  {
    icon: PenTool,
    title: 'Draw Your Own Fonts',
    description:
      'Sketch A–Z, a–z, 0–9, and punctuation on a responsive glyph canvas with baseline and cap-height guides.',
  },
  {
    icon: Download,
    title: 'Download Real TTF Fonts',
    description:
      'Compile vector outlines into genuine TrueType (.ttf) font files using opentype.js—ready for any OS or app.',
  },
  {
    icon: Layers,
    title: 'Custom Typography Editor',
    description:
      'Arrange multi-layer text designs on a Fabric.js canvas with spacing, shadows, outlines, and gradients.',
  },
  {
    icon: Library,
    title: 'My Fonts Library',
    description:
      'Save, rename, duplicate, and manage your custom-created fonts and use them across every design.',
  },
  {
    icon: Wand2,
    title: 'High-Quality PNG Export',
    description:
      'Export crisp 2× resolution PNGs (with optional transparency) and clean CSS for every text layer.',
  },
];

export default function LandingPage() {
  const [sampleIdx, setSampleIdx] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setSampleIdx((i) => (i + 1) % SPECIMEN_SAMPLES.length);
    }, 2800);
    return () => clearInterval(timer);
  }, []);

  const currentSample = SPECIMEN_SAMPLES[sampleIdx];

  return (
    <div className="landing-page">
      <Navbar />

      {/* Shader Hero Section */}
      <section className="hero-section">
        <ShaderBackground />
        <div className="hero-container">
          <div className="hero-badge">
            <Sparkles size={14} />
            <span>AI + Handcrafted Typography Studio</span>
          </div>

          <h1 className="hero-title">
            Your Imagination. Your Letters. Your Font.
          </h1>

          <p className="hero-subtitle">
            Create extraordinary typography with AI-powered font generation and your own creative handwriting.
          </p>

          <div className="hero-cta">
            <Link to="/font-studio" className="btn btn-primary btn-lg">
              <Sparkles size={18} />
              Create with AI
            </Link>
            <Link to="/font-studio" className="btn btn-secondary btn-lg">
              <PenTool size={18} />
              Draw Your Font
            </Link>
            <Link to="/editor" className="btn btn-ghost btn-lg hero-ghost-btn">
              Explore Editor
              <ArrowRight size={18} />
            </Link>
          </div>

          {/* Live Animated Typography Specimen */}
          <div className="hero-preview-card">
            <div className="preview-toolbar-dots">
              <span />
              <span />
              <span />
              <small className="specimen-label">LIVE SPECIMEN • {currentSample.font.toUpperCase()}</small>
            </div>
            <div className="preview-canvas-mock">
              <h2
                key={sampleIdx}
                className="mock-headline animated-specimen"
                style={{
                  fontFamily: `'${currentSample.font}', serif`,
                  fontStyle: currentSample.style,
                }}
              >
                {currentSample.text}
              </h2>
              <span className="mock-caption">
                Real-time TTF compilation • Vector glyph outlines • Fabric.js Studio
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Product Showcase */}
      <section className="section-white">
        <div className="section-container">
          <div className="section-header">
            <h2 className="section-title">From Idea to Real Typeface</h2>
            <p className="section-subtitle">
              Every tool you need to invent, refine, and design with original fonts.
            </p>
          </div>

          <div className="showcase-grid">
            <div className="showcase-card">
              <span className="showcase-tag">AI Font Creator</span>
              <h3>Prompt-to-Vector Glyphs</h3>
              <p>Describe thickness, roundness, and personality to generate editable vector strokes.</p>
            </div>
            <div className="showcase-card">
              <span className="showcase-tag">Glyph Canvas</span>
              <h3>Hand-Drawn Precision</h3>
              <p>Draw with mouse, touch, or stylus using cap-height, baseline, and descender guides.</p>
            </div>
            <div className="showcase-card">
              <span className="showcase-tag">OpenType Engine</span>
              <h3>Genuine .TTF Export</h3>
              <p>Compile approved glyphs into installable TrueType fonts with proper Unicode mapping.</p>
            </div>
            <div className="showcase-card">
              <span className="showcase-tag">Design Studio</span>
              <h3>Canva-Like Editor</h3>
              <p>Use your custom fonts alongside Google Fonts on an interactive multi-layer canvas.</p>
            </div>
          </div>
        </div>
      </section>

      {/* Explore Fonts Section */}
      <section id="explore-fonts" className="section-lavender">
        <div className="section-container">
          <div className="section-header">
            <h2 className="section-title">Explore Curated Fonts</h2>
            <p className="section-subtitle">
              Pair your custom-created fonts with 10 handpicked Google Fonts.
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

      {/* Sliding Template Gallery */}
      <section className="section-white">
        <div className="section-container">
          <div className="section-header-row">
            <div>
              <h2 className="section-title">Template Gallery</h2>
              <p className="section-subtitle">
                Hover to pause, swipe, or click any layout to customize it in the studio.
              </p>
            </div>
            <Link to="/templates" className="btn btn-secondary">
              View All Templates
              <ArrowRight size={16} />
            </Link>
          </div>
          <TemplateCarousel />
        </div>
      </section>

      {/* Features Section */}
      <section className="section-white">
        <div className="section-container">
          <div className="section-header">
            <h2 className="section-title">Built for Typography Creators</h2>
            <p className="section-subtitle">
              Everything works together seamlessly—from glyph creation to final PNG export.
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

      {/* How It Works */}
      <section className="section-lavender">
        <div className="section-container">
          <div className="section-header">
            <h2 className="section-title">How It Works</h2>
            <p className="section-subtitle">Three simple steps to your own original font.</p>
          </div>
          <div className="steps-grid">
            <div className="step-card">
              <span className="step-num">01</span>
              <h3>Describe or Draw Your Font</h3>
              <p>Use AI prompts or sketch each character on the interactive glyph canvas.</p>
            </div>
            <div className="step-card">
              <span className="step-num">02</span>
              <h3>Customize &amp; Generate</h3>
              <p>Refine strokes, adjust letter spacing, and compile a real .ttf typeface.</p>
            </div>
            <div className="step-card">
              <span className="step-num">03</span>
              <h3>Download &amp; Create Designs</h3>
              <p>Export your .ttf file or use your font immediately inside Fontify Editor.</p>
            </div>
          </div>
        </div>
      </section>

      {/* Final CTA */}
      <section className="final-cta-section">
        <div className="final-cta-card">
          <h2>Your next favourite font hasn&apos;t been created yet.</h2>
          <Link to="/font-studio" className="btn btn-primary btn-lg">
            Start Creating
            <ArrowRight size={18} />
          </Link>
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
            <Link to="/font-studio">Font Studio</Link>
            <Link to="/fonts">My Fonts</Link>
            <Link to="/editor">Editor</Link>
            <Link to="/templates">Templates</Link>
            <a
              href="https://github.com/rutvii893/Fontify"
              target="_blank"
              rel="noreferrer"
              className="footer-gh"
            >
              <Github size={15} />
              GitHub
            </a>
          </div>
          <p className="footer-copy">
            © {new Date().getFullYear()} Fontify. Built for typography creators.
          </p>
        </div>
      </footer>
    </div>
  );
}
