import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Plus,
  Edit3,
  Copy,
  Trash2,
  FolderOpen,
  Check,
  X,
} from 'lucide-react';
import Navbar from '../components/Navbar';
import {
  getDesigns,
  deleteDesign,
  duplicateDesign,
  renameDesign,
} from '../services/storageService';
import './MyDesignsPage.css';

export default function MyDesignsPage() {
  const [designs, setDesigns] = useState([]);
  const [editingId, setEditingId] = useState(null);
  const [renameValue, setRenameValue] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    setDesigns(getDesigns());
  }, []);

  const handleDelete = (id) => {
    setDesigns(deleteDesign(id));
  };

  const handleDuplicate = (id) => {
    setDesigns(duplicateDesign(id));
  };

  const startRename = (design) => {
    setEditingId(design.id);
    setRenameValue(design.name);
  };

  const confirmRename = (id) => {
    if (renameValue.trim()) {
      setDesigns(renameDesign(id, renameValue.trim()));
    }
    setEditingId(null);
  };

  return (
    <div className="designs-page">
      <Navbar />

      <main className="designs-main">
        <div className="designs-header">
          <div>
            <h1 className="page-title">My Designs</h1>
            <p className="page-subtitle">
              Your saved typography projects stored locally in your browser.
            </p>
          </div>
          <Link to="/editor" className="btn btn-primary">
            <Plus size={18} />
            Create New Design
          </Link>
        </div>

        {designs.length === 0 ? (
          <div className="empty-designs">
            <div className="empty-icon">
              <FolderOpen size={36} />
            </div>
            <h2>No saved designs yet</h2>
            <p>
              Start a blank canvas or pick a template to create your first typography design.
            </p>
            <div className="empty-actions">
              <Link to="/editor" className="btn btn-primary">
                Open Editor
              </Link>
              <Link to="/templates" className="btn btn-secondary">
                Browse Templates
              </Link>
            </div>
          </div>
        ) : (
          <div className="designs-grid">
            {designs.map((design) => (
              <div key={design.id} className="design-card">
                <div
                  className="design-thumb"
                  onClick={() => navigate(`/editor/${design.id}`)}
                >
                  {design.thumbnail ? (
                    <img src={design.thumbnail} alt={design.name} />
                  ) : (
                    <div className="design-thumb-placeholder">No Preview</div>
                  )}
                </div>

                <div className="design-card-body">
                  {editingId === design.id ? (
                    <div className="rename-row">
                      <input
                        type="text"
                        value={renameValue}
                        onChange={(e) => setRenameValue(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') confirmRename(design.id);
                          if (e.key === 'Escape') setEditingId(null);
                        }}
                        autoFocus
                      />
                      <button
                        className="icon-btn-sm success"
                        onClick={() => confirmRename(design.id)}
                        title="Save name"
                      >
                        <Check size={15} />
                      </button>
                      <button
                        className="icon-btn-sm"
                        onClick={() => setEditingId(null)}
                        title="Cancel"
                      >
                        <X size={15} />
                      </button>
                    </div>
                  ) : (
                    <div className="design-title-row">
                      <h3 onClick={() => startRename(design)} title="Click to rename">
                        {design.name}
                      </h3>
                      <span className="design-dims">
                        {design.width}×{design.height}
                      </span>
                    </div>
                  )}

                  <div className="design-actions">
                    <button
                      className="btn btn-primary btn-sm"
                      onClick={() => navigate(`/editor/${design.id}`)}
                    >
                      <Edit3 size={14} />
                      Edit
                    </button>
                    <button
                      className="btn btn-secondary btn-sm"
                      onClick={() => handleDuplicate(design.id)}
                      title="Duplicate"
                    >
                      <Copy size={14} />
                    </button>
                    <button
                      className="btn btn-danger btn-sm"
                      onClick={() => handleDelete(design.id)}
                      title="Delete"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
