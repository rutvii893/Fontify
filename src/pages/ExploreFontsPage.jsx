import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, Heart, ArrowUpRight, Sparkles } from 'lucide-react';
import Navbar from '../components/Navbar';
import { BUILTIN_FONTS, FONT_CATEGORIES } from '../data/fontLibrary';
import { ensureFontLoaded } from '../services/fontLoaderService';
import { getFavouriteFonts, toggleFavouriteFont } from '../services/fontStorageService';
import './ExploreFontsPage.css';

export default function ExploreFontsPage() {
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');
  const [sortBy, setSortBy] = useState('popular'); // 'popular' | 'alpha' | 'recent' | 'favourites'
  const [previewText, setPreviewText] = useState('The quick brown fox jumps 0123 !?&');
  const [favourites, setFavourites] = useState(() => getFavouriteFonts());
  const [selectedWeights, setSelectedWeights] = useState({});

  const filteredFonts = useMemo(() => {
    let list = BUILTIN_FONTS.filter((f) => {
      const matchesSearch = f.name.toLowerCase().includes(search.toLowerCase());
      const matchesCat = category === 'All' || f.category === category;
      const matchesFav = sortBy !== 'favourites' || favourites.includes(f.name);
      return matchesSearch && matchesCat && matchesFav;
    });

    if (sortBy === 'alpha') {
      list = [...list].sort((a, b) => a.name.localeCompare(b.name));
    } else if (sortBy === 'recent') {
      list = [...list].sort((a, b) => Number(b.recent) - Number(a.recent));
    } else if (sortBy === 'popular') {
      list = [...list].sort((a, b) => Number(b.popular) - Number(a.popular));
    }

    return list;
  }, [search, category, sortBy, favourites]);

  useEffect(() => {
    filteredFonts.forEach((f) => {
      ensureFontLoaded(f.name, selectedWeights[f.name] || f.weights[0]);
    });
  }, [filteredFonts, selectedWeights]);

  const handleToggleFav = (name) => {
    setFavourites(toggleFavouriteFont(name));
  };

  return (
    <div className="explore-fonts-page">
      <Navbar />

      <main className="explore-main">
        <div className="explore-header">
          <span className="page-eyebrow">
            <Sparkles size={14} />
            Curated Typeface Library
          </span>
          <h1 className="page-title">Explore Fonts</h1>
          <p className="page-subtitle">
            Preview {BUILTIN_FONTS.length} curated fonts live, test your own text, and open any typeface in Fontify Editor.
          </p>
        </div>

        <div className="explore-controls">
          <div className="explore-search-box">
            <Search size={18} />
            <input
              type="text"
              placeholder="Search fonts by name..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <input
            type="text"
            className="explore-preview-input"
            placeholder="Type custom preview text..."
            value={previewText}
            onChange={(e) => setPreviewText(e.target.value)}
          />

          <select
            className="explore-sort-select"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
          >
            <option value="popular">Popular</option>
            <option value="alpha">Alphabetical (A–Z)</option>
            <option value="recent">Recently Added</option>
            <option value="favourites">Favourites ({favourites.length})</option>
          </select>
        </div>

        <div className="category-pills">
          {FONT_CATEGORIES.map((cat) => (
            <button
              key={cat}
              className={`category-pill ${category === cat ? 'active' : ''}`}
              onClick={() => setCategory(cat)}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="explore-grid">
          {filteredFonts.map((font) => {
            const isFav = favourites.includes(font.name);
            const activeWeight = selectedWeights[font.name] || font.weights[0];

            return (
              <div key={font.name} className="explore-font-card">
                <div className="explore-card-top">
                  <div>
                    <h3>{font.name}</h3>
                    <span className="explore-cat-tag">
                      {font.category} • {font.license}
                    </span>
                  </div>
                  <button
                    className={`fav-btn ${isFav ? 'active' : ''}`}
                    onClick={() => handleToggleFav(font.name)}
                    aria-label={`Favourite ${font.name}`}
                  >
                    <Heart size={16} fill={isFav ? 'currentColor' : 'none'} />
                  </button>
                </div>

                <div
                  className="explore-specimen"
                  style={{
                    fontFamily: `'${font.name}', sans-serif`,
                    fontWeight: activeWeight,
                  }}
                >
                  {previewText || 'Aa Bb Cc 123 !?@'}
                </div>

                <div className="explore-card-bottom">
                  <select
                    className="weight-select"
                    value={activeWeight}
                    onChange={(e) =>
                      setSelectedWeights((prev) => ({
                        ...prev,
                        [font.name]: e.target.value,
                      }))
                    }
                  >
                    {font.weights.map((w) => (
                      <option key={w} value={w}>
                        Weight {w}
                      </option>
                    ))}
                  </select>

                  <button
                    className="btn btn-primary btn-sm"
                    onClick={() => navigate(`/editor?font=${encodeURIComponent(font.name)}`)}
                  >
                    Select Font
                    <ArrowUpRight size={14} />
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
