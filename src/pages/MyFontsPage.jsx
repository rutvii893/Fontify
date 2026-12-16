import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Plus,
  Edit3,
  Copy,
  Trash2,
  Download,
  Upload,
  Check,
  X,
  Wand2,
  Search,
} from 'lucide-react';
import Navbar from '../components/Navbar';
import { BUILTIN_FONTS } from '../data/fontLibrary';
import { ensureFontLoaded } from '../services/fontLoaderService';
import {
  deleteCustomFont,
  duplicateCustomFont,
  renameCustomFont,
  getImportedFonts,
  saveImportedFont,
  deleteImportedFont,
} from '../services/fontStorageService';
import {
  downloadTTF,
  loadAllCustomFonts,
  loadImportedFontIntoDocument,
} from '../services/fontGeneratorService';
import './MyFontsPage.css';

const ALLOWED_EXT = /\.(ttf|otf|woff|woff2)$/i;
const MAX_FONT_BYTES = 2 * 1024 * 1024;

export default function MyFontsPage() {
  const [fonts, setFonts] = useState([]);
  const [importedFonts, setImportedFonts] = useState([]);
  const [search, setSearch] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [renameValue, setRenameValue] = useState('');
  const [importError, setImportError] = useState('');
  const fileInputRef = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    loadAllCustomFonts().then((loaded) => setFonts(loaded));
    setImportedFonts(getImportedFonts());
  }, []);

  const handleImportFile = async (e) => {
    setImportError('');
    const file = e.target.files?.[0];
    if (!file) return;
    if (!ALLOWED_EXT.test(file.name)) {
      setImportError('Unsupported file format. Please upload .ttf, .otf, .woff, or .woff2.');
      return;
    }
    if (file.size > MAX_FONT_BYTES) {
      setImportError('Font file is too large (max 2MB).');
      return;
    }

    const reader = new FileReader();
    reader.onload = async () => {
      const cleanName = file.name.replace(ALLOWED_EXT, '').replace(/[^a-zA-Z0-9 _-]/g, ' ').trim() || 'Imported Font';
      const record = {
        id: `imp_${Date.now()}`,
        name: cleanName,
        dataUrl: reader.result,
        createdAt: new Date().toISOString(),
      };
      const ok = await loadImportedFontIntoDocument(record);
      if (!ok) {
        setImportError('Could not parse font file. Please try a valid TTF/OTF/WOFF/WOFF2.');
        return;
      }
      setImportedFonts(saveImportedFont(record));
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const q = search.toLowerCase();
  const aiFonts = fonts.filter((f) => f.method === 'ai' && f.name.toLowerCase().includes(q));
  const manualFonts = fonts.filter((f) => f.method !== 'ai' && f.name.toLowerCase().includes(q));
  const filteredImported = importedFonts.filter((f) => f.name.toLowerCase().includes(q));
  const filteredBuiltin = BUILTIN_FONTS.filter((f) => f.name.toLowerCase().includes(q));

  const confirmRename = (id) => {
    if (renameValue.trim()) {
      setFonts(renameCustomFont(id, renameValue.trim()));
    }
    setEditingId(null);
  };

  const renderCustomCard = (font) => {
    const glyphCount = Object.values(font.glyphs || {}).filter((g) => g?.strokes?.length > 0).length;
    return (
      <div key={font.id} className="my-font-card">
        <div className="my-font-preview" style={{ fontFamily: `'${font.name}', sans-serif` }}>
          Abc 123
        </div>
        <div className="my-font-body">
          {editingId === font.id ? (
            <div className="rename-row">
              <input
                type="text"
                value={renameValue}
                onChange={(e) => setRenameValue(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') confirmRename(font.id);
                  if (e.key === 'Escape') setEditingId(null);
                }}
                autoFocus
              />
              <button className="icon-btn-sm success" onClick={() => confirmRename(font.id)}><Check size={15} /></button>
              <button className="icon-btn-sm" onClick={() => setEditingId(null)}><X size={15} /></button>
            </div>
          ) : (
            <div className="my-font-title-row">
              <h3 onClick={() => { setEditingId(font.id); setRenameValue(font.name); }} title="Click to rename">{font.name}</h3>
              <span className="glyph-count-pill">{glyphCount} glyphs</span>
            </div>
          )}
          <div className="my-font-actions">
            <button className="btn btn-primary btn-sm" onClick={() => navigate(`/editor?font=${encodeURIComponent(font.name)}`)}>
              <Wand2 size={14} /> Use
            </button>
            <button className="btn btn-secondary btn-sm" onClick={() => navigate(`/font-studio/${font.id}`)} title="Edit Font"><Edit3 size={14} /></button>
            <button className="btn btn-secondary btn-sm" onClick={() => downloadTTF(font)} title="Download .TTF"><Download size={14} /></button>
            <button className="btn btn-secondary btn-sm" onClick={() => setFonts(duplicateCustomFont(font.id))} title="Duplicate"><Copy size={14} /></button>
            <button className="btn btn-danger btn-sm" onClick={() => setFonts(deleteCustomFont(font.id))} title="Delete"><Trash2 size={14} /></button>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="my-fonts-page">
      <Navbar />

      <main className="my-fonts-main">
        <div className="my-fonts-header">
          <div>
            <h1 className="page-title">My Fonts</h1>
            <p className="page-subtitle">
              Manage AI-generated, hand-drawn, imported, and built-in fonts in one place.
            </p>
          </div>
          <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
            <input
              ref={fileInputRef}
              type="file"
              accept=".ttf,.otf,.woff,.woff2"
              style={{ display: 'none' }}
              onChange={handleImportFile}
            />
            <button className="btn btn-secondary" onClick={() => fileInputRef.current?.click()}>
              <Upload size={16} /> Import Font
            </button>
            <Link to="/font-studio" className="btn btn-primary">
              <Plus size={18} /> Create New Font
            </Link>
          </div>
        </div>

        {importError && <div className="ai-status-banner error" style={{ marginBottom: 20 }}>{importError}</div>}

        <div className="explore-search-box" style={{ maxWidth: 420, marginBottom: 32 }}>
          <Search size={16} />
          <input
            type="text"
            placeholder="Search all fonts..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        {/* 1. AI Generated Fonts */}
        <section className="fonts-section-block">
          <h2 className="fonts-section-title">AI Generated Fonts ({aiFonts.length})</h2>
          {aiFonts.length === 0 ? (
            <p className="fonts-section-empty">No AI-generated fonts yet. Create one in Font Studio.</p>
          ) : (
            <div className="my-fonts-grid">{aiFonts.map(renderCustomCard)}</div>
          )}
        </section>

        {/* 2. Manually Created Fonts */}
        <section className="fonts-section-block">
          <h2 className="fonts-section-title">Manually Created Fonts ({manualFonts.length})</h2>
          {manualFonts.length === 0 ? (
            <p className="fonts-section-empty">No hand-drawn fonts yet. Sketch glyphs in Font Studio.</p>
          ) : (
            <div className="my-fonts-grid">{manualFonts.map(renderCustomCard)}</div>
          )}
        </section>

        {/* 3. Imported Fonts */}
        <section className="fonts-section-block">
          <h2 className="fonts-section-title">Imported Fonts ({filteredImported.length})</h2>
          {filteredImported.length === 0 ? (
            <p className="fonts-section-empty">Upload .ttf, .otf, .woff, or .woff2 files using Import Font above.</p>
          ) : (
            <div className="my-fonts-grid">
              {filteredImported.map((imp) => (
                <div key={imp.id} className="my-font-card">
                  <div className="my-font-preview" style={{ fontFamily: `'${imp.name}', sans-serif` }}>
                    Abc 123
                  </div>
                  <div className="my-font-body">
                    <div className="my-font-title-row">
                      <h3>{imp.name}</h3>
                      <span className="glyph-count-pill">Imported</span>
                    </div>
                    <div className="my-font-actions">
                      <button className="btn btn-primary btn-sm" onClick={() => navigate(`/editor?font=${encodeURIComponent(imp.name)}`)}>
                        <Wand2 size={14} /> Use
                      </button>
                      <button className="btn btn-danger btn-sm" onClick={() => setImportedFonts(deleteImportedFont(imp.id))} title="Delete">
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* 4. Built-in Fonts */}
        <section className="fonts-section-block">
          <h2 className="fonts-section-title">Built-in Fonts ({filteredBuiltin.length})</h2>
          <div className="my-fonts-grid">
            {filteredBuiltin.map((bf) => {
              ensureFontLoaded(bf.name, bf.weights[0]);
              return (
                <div key={bf.name} className="my-font-card">
                  <div className="my-font-preview" style={{ fontFamily: `'${bf.name}', sans-serif` }}>
                    Abc 123
                  </div>
                  <div className="my-font-body">
                    <div className="my-font-title-row">
                      <h3>{bf.name}</h3>
                      <span className="glyph-count-pill">{bf.category}</span>
                    </div>
                    <div className="my-font-actions">
                      <button className="btn btn-primary btn-sm" onClick={() => navigate(`/editor?font=${encodeURIComponent(bf.name)}`)}>
                        <Wand2 size={14} /> Use in Editor
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </main>
    </div>
  );
}
