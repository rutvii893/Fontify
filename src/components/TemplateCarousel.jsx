import React, { useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronLeft, ChevronRight, ArrowUpRight } from 'lucide-react';
import { TEMPLATES } from '../data/templates';
import './TemplateCarousel.css';

export default function TemplateCarousel() {
  const trackRef = useRef(null);
  const navigate = useNavigate();

  const scrollByCard = (dir) => {
    if (!trackRef.current) return;
    trackRef.current.scrollBy({ left: dir * 340, behavior: 'smooth' });
  };

  const renderCard = (tpl, isDuplicate = false) => {
    const bgStyle =
      tpl.background.type === 'gradient'
        ? {
            background: `linear-gradient(135deg, ${tpl.background.colors[0]}, ${tpl.background.colors[1]})`,
          }
        : { backgroundColor: tpl.background.color };

    const mainEl = tpl.elements[1] || tpl.elements[0];

    return (
      <div
        key={`${isDuplicate ? 'dup-' : ''}${tpl.id}`}
        className="carousel-card"
        aria-hidden={isDuplicate ? 'true' : undefined}
        onClick={() => navigate(`/editor?template=${tpl.id}`)}
        role={isDuplicate ? undefined : 'button'}
        tabIndex={isDuplicate ? -1 : 0}
        onKeyDown={
          isDuplicate
            ? undefined
            : (e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  navigate(`/editor?template=${tpl.id}`);
                }
              }
        }
      >
        <div className="carousel-thumb" style={bgStyle}>
          <p
            className="carousel-thumb-text"
            style={{
              fontFamily: mainEl.fontFamily,
              color: mainEl.fill,
              fontStyle: mainEl.fontStyle || 'normal',
            }}
          >
            {mainEl.text}
          </p>
        </div>
        <div className="carousel-card-footer">
          <div>
            <h3>{tpl.name}</h3>
            <span>{tpl.category}</span>
          </div>
          <span className="carousel-open-pill">
            Use <ArrowUpRight size={14} />
          </span>
        </div>
      </div>
    );
  };

  return (
    <div className="template-carousel-wrap">
      <div className="carousel-controls">
        <button
          className="carousel-nav-btn"
          onClick={() => scrollByCard(-1)}
          aria-label="Previous templates"
        >
          <ChevronLeft size={18} />
        </button>
        <button
          className="carousel-nav-btn"
          onClick={() => scrollByCard(1)}
          aria-label="Next templates"
        >
          <ChevronRight size={18} />
        </button>
      </div>

      <div className="carousel-viewport" ref={trackRef}>
        <div className="carousel-track">
          {TEMPLATES.map((tpl) => renderCard(tpl, false))}
          {TEMPLATES.map((tpl) => renderCard(tpl, true))}
        </div>
      </div>
    </div>
  );
}
