import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Plus,
  Edit3,
  Copy,
  Trash2,
  Download,
  Type,
  Check,
  X,
  Wand2,
} from 'lucide-react';
import Navbar from '../components/Navbar';
import {
  getCustomFonts,
  deleteCustomFont,
  duplicateCustomFont,
  renameCustomFont,
} from '../services/fontStorageService';
import {
  downloadTTF,
  loadAllCustomFonts,
} from '../services/fontGeneratorService';
import './MyFontsPage.css';

export default function MyFontsPage() {
  const [fonts, setFonts] = useState([]);
  const [editingId, setEditingId] = useState(null);
  const [renameValue, setRenameValue] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    loadAllCustomFonts().then((loaded) => setFonts(loaded));
  }, []);

  const handleDelete = (id) => {
    setFonts(deleteCustomFont(id));
  };

  const handleDuplicate = (id) => {
    setFonts(duplicateCustomFont(id));
  };

  const confirmRename = (id) => {
    if (renameValue.trim()) {
      setFonts(renameCustomFont(id, renameValue.trim()));
    }
    setEditingId(null);
  };

  return (
    <div className="my-fonts-page">
      <Navbar />

      <main className="my-fonts-main">
        <div className="my-fonts-header">
          <div>
            <h1 className="page-title">My Fonts</h1>
            <p className="page-subtitle">
              Your custom-created fonts, ready to download as TTF or use in Fontify Editor.
            </p>
          </div>
          <Link to="/font-studio" className="btn btn-primary">
            <Plus size={18} />
            Create New Font
          </Link>
        </div>

        {fonts.length === 0 ? (
          <div className="empty-fonts">
            <div className="empty-icon">
              <Type size={36} />
            </div>
            <h2>No custom fonts yet</h2>
            <p>
              Draw your own alphabet in the Custom Font Studio and export it as a real TTF font.
            </p>
            <Link to="/font-studio" className="btn btn-primary">
              Open Font Studio
            </Link>
          </div>
        ) : (
          <div className="my-fonts-grid">
            {fonts.map((font) => {
              const glyphCount = Object.values(font.glyphs || {}).filter(
                (g) => g?.strokes?.length > 0
              ).length;

              return (
                <div key={font.id} className="my-font-card">
                  <div
                    className="my-font-preview"
                    style={{ fontFamily: `'${font.name}', sans-serif` }}
                  >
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
                        <button
                          className="icon-btn-sm success"
                          onClick={() => confirmRename(font.id)}
                        >
                          <Check size={15} />
                        </button>
                        <button
                          className="icon-btn-sm"
                          onClick={() => setEditingId(null)}
                        >
                          <X size={15} />
                        </button>
                      </div>
                    ) : (
                      <div className="my-font-title-row">
                        <h3
                          onClick={() => {
                            setEditingId(font.id);
                            setRenameValue(font.name);
                          }}
                          title="Click to rename"
                        >
                          {font.name}
                        </h3>
                        <span className="glyph-count-pill">{glyphCount} glyphs</span>
                      </div>
                    )}

                    <div className="my-font-actions">
                      <button
                        className="btn btn-primary btn-sm"
                        onClick={() =>
                          navigate(`/editor?font=${encodeURIComponent(font.name)}`)
                        }
                      >
                        <Wand2 size={14} />
                        Use
                      </button>
                      <button
                        className="btn btn-secondary btn-sm"
                        onClick={() => navigate(`/font-studio/${font.id}`)}
                        title="Edit Font"
                      >
                        <Edit3 size={14} />
                      </button>
                      <button
                        className="btn btn-secondary btn-sm"
                        onClick={() => downloadTTF(font)}
                        title="Download .TTF"
                      >
                        <Download size={14} />
                      </button>
                      <button
                        className="btn btn-secondary btn-sm"
                        onClick={() => handleDuplicate(font.id)}
                        title="Duplicate"
                      >
                        <Copy size={14} />
                      </button>
                      <button
                        className="btn btn-danger btn-sm"
                        onClick={() => handleDelete(font.id)}
                        title="Delete"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
