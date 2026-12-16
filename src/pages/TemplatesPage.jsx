import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Sparkles } from 'lucide-react';
import Navbar from '../components/Navbar';
import { TEMPLATES, TEMPLATE_CATEGORIES } from '../data/templates';
import './TemplatesPage.css';

export default function TemplatesPage() {
  const [selectedCategory, setSelectedCategory] = useState('All');
  const navigate = useNavigate();

  const filteredTemplates =
    selectedCategory === 'All'
      ? TEMPLATES
      : TEMPLATES.filter((t) => t.category === selectedCategory);

  return (
    <div className="templates-page">
      <Navbar />

      <main className="templates-main">
        <div className="templates-header">
          <div>
            <span className="page-eyebrow">
              <Sparkles size={14} />
              Editable Layouts
            </span>
            <h1 className="page-title">Typography Templates</h1>
            <p className="page-subtitle">
              Choose a curated layout and customize every word, font, and color in the studio.
            </p>
          </div>
        </div>

        <div className="category-pills">
          {TEMPLATE_CATEGORIES.map((cat) => (
            <button
              key={cat}
              className={`category-pill ${selectedCategory === cat ? 'active' : ''}`}
              onClick={() => setSelectedCategory(cat)}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="templates-grid">
          {filteredTemplates.map((tpl) => {
            const bgStyle =
              tpl.background.type === 'gradient'
                ? {
                    background: `linear-gradient(135deg, ${tpl.background.colors[0]}, ${tpl.background.colors[1]})`,
                  }
                : { backgroundColor: tpl.background.color };

            const mainEl = tpl.elements[1] || tpl.elements[0];

            return (
              <div key={tpl.id} className="tpl-card">
                <div className="tpl-preview" style={bgStyle}>
                  <p
                    className="tpl-preview-text"
                    style={{
                      fontFamily: mainEl.fontFamily,
                      color: mainEl.fill,
                      fontStyle: mainEl.fontStyle || 'normal',
                    }}
                  >
                    {mainEl.text}
                  </p>
                </div>
                <div className="tpl-info">
                  <div>
                    <h3>{tpl.name}</h3>
                    <span className="tpl-meta">
                      {tpl.category} • {tpl.width}×{tpl.height}
                    </span>
                  </div>
                  <button
                    className="btn btn-primary btn-sm"
                    onClick={() => navigate(`/editor?template=${tpl.id}`)}
                  >
                    Use Template
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </main>
    </div>
  );
}
