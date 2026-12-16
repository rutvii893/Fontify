import React, { useState, useEffect } from 'react';
import { X, Download, Copy, Check, Image, Code2 } from 'lucide-react';
import {
  exportCanvasToPNG,
  generateCanvasCSS,
  downloadCSSFile,
} from '../../services/exportService';
import './ExportModal.css';

export default function ExportModal({ isOpen, onClose, canvas, canvasSize, designName }) {
  const [activeTab, setActiveTab] = useState('png');
  const [transparentBg, setTransparentBg] = useState(false);
  const [cssText, setCssText] = useState('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (isOpen && canvas) {
      setCssText(generateCanvasCSS(canvas, canvasSize));
    }
  }, [isOpen, canvas, canvasSize]);

  if (!isOpen) return null;

  const safeFilename = (designName || 'fontify-design')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');

  const handleDownloadPNG = async () => {
    await exportCanvasToPNG(canvas, {
      filename: `${safeFilename || 'fontify-design'}.png`,
      transparent: transparentBg,
    });
  };

  const handleCopyCSS = async () => {
    await navigator.clipboard.writeText(cssText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownloadCSS = () => {
    downloadCSSFile(cssText, `${safeFilename || 'fontify-styles'}.css`);
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="export-modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>Export Design</h2>
          <button className="modal-close" onClick={onClose} aria-label="Close">
            <X size={20} />
          </button>
        </div>

        <div className="export-tabs">
          <button
            className={`export-tab ${activeTab === 'png' ? 'active' : ''}`}
            onClick={() => setActiveTab('png')}
          >
            <Image size={16} />
            PNG Image
          </button>
          <button
            className={`export-tab ${activeTab === 'css' ? 'active' : ''}`}
            onClick={() => setActiveTab('css')}
          >
            <Code2 size={16} />
            Generated CSS
          </button>
        </div>

        {activeTab === 'png' ? (
          <div className="export-body">
            <p className="export-desc">
              Download a high-resolution (2×) PNG of your {canvasSize.width}×{canvasSize.height}px design.
            </p>
            <label className="checkbox-row">
              <input
                type="checkbox"
                checked={transparentBg}
                onChange={(e) => setTransparentBg(e.target.checked)}
              />
              <span>Transparent background</span>
            </label>
            <button className="btn btn-primary btn-full" onClick={handleDownloadPNG}>
              <Download size={16} />
              Download High-Res PNG
            </button>
          </div>
        ) : (
          <div className="export-body">
            <p className="export-desc">
              Production-ready CSS for all text layers on your canvas.
            </p>
            <pre className="css-preview-box">{cssText}</pre>
            <div className="css-actions">
              <button className="btn btn-secondary" onClick={handleCopyCSS}>
                {copied ? <Check size={16} /> : <Copy size={16} />}
                {copied ? 'Copied!' : 'Copy CSS'}
              </button>
              <button className="btn btn-primary" onClick={handleDownloadCSS}>
                <Download size={16} />
                Download .css
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
