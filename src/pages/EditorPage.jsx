import React, { useEffect, useRef, useState, useCallback } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import * as fabric from 'fabric';
import {
  Type,
  Undo2,
  Redo2,
  ZoomIn,
  ZoomOut,
  Save,
  Download,
  Sparkles,
  Palette,
  LayoutTemplate,
  AlignLeft,
  AlignCenter,
  AlignRight,
  Underline,
  Copy,
  Trash2,
  ArrowUp,
  ArrowDown,
  Check,
  Maximize2,
} from 'lucide-react';
import { POPULAR_FONTS, FONT_WEIGHTS } from '../data/fonts';
import { BUILTIN_FONTS } from '../data/fontLibrary';
import { ensureFontLoaded } from '../services/fontLoaderService';
import { getImportedFonts } from '../services/fontStorageService';
import {
  CANVAS_PRESETS,
  SOLID_BACKGROUNDS,
  GRADIENT_BACKGROUNDS,
} from '../data/presets';
import { TEMPLATES } from '../data/templates';
import { getDesignById, saveDesign } from '../services/storageService';
import { loadAllCustomFonts } from '../services/fontGeneratorService';
import { useFabricHistory } from '../hooks/useFabricHistory';
import ExportModal from '../components/editor/ExportModal';
import ThreeDTextModal from '../components/editor/ThreeDTextModal';
import './EditorPage.css';

export default function EditorPage() {
  const { id } = useParams();
  const [searchParams] = useSearchParams();

  const canvasElRef = useRef(null);
  const fabricRef = useRef(null);
  const workspaceRef = useRef(null);

  const [designId, setDesignId] = useState(
    () => id || `design_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`
  );
  const [designName, setDesignName] = useState('Untitled Design');
  const [canvasSize, setCanvasSize] = useState({ width: 1080, height: 1080 });
  const [customW, setCustomW] = useState(1080);
  const [customH, setCustomH] = useState(1080);
  const [zoom, setZoom] = useState(0.48);
  const [leftTab, setLeftTab] = useState('text');
  const [selectedProps, setSelectedProps] = useState(null);
  const [layers, setLayers] = useState([]);
  const [saveStatus, setSaveStatus] = useState('');
  const [exportOpen, setExportOpen] = useState(false);
  const [threeDOpen, setThreeDOpen] = useState(false);
  const [showCenterGuide, setShowCenterGuide] = useState({ x: false, y: false });
  const [customFonts, setCustomFonts] = useState([]);
  const [importedFonts, setImportedFonts] = useState([]);

  const { saveSnapshot, undo, redo, canUndo, canRedo, resetHistory } =
    useFabricHistory(fabricRef);

  const syncSelection = useCallback(() => {
    const canvas = fabricRef.current;
    if (!canvas) return;
    const active = canvas.getActiveObject();
    if (active && (active.type === 'i-text' || active.type === 'textbox' || active.type === 'text')) {
      setSelectedProps({
        fontFamily: active.fontFamily || 'Inter',
        fontSize: Math.round(active.fontSize || 48),
        fontWeight: String(active.fontWeight || '400'),
        fill: typeof active.fill === 'string' ? active.fill : '#30234A',
        charSpacing: active.charSpacing || 0,
        lineHeight: active.lineHeight || 1.2,
        textAlign: active.textAlign || 'center',
        opacity: active.opacity !== undefined ? active.opacity : 1,
        underline: !!active.underline,
        hasShadow: !!active.shadow,
        stroke: active.stroke || '#FFFFFF',
        strokeWidth: active.strokeWidth || 0,
      });
    } else {
      setSelectedProps(null);
    }
    setLayers([...canvas.getObjects()].reverse());
  }, []);

  const fitZoomToWorkspace = useCallback((w, h) => {
    if (!workspaceRef.current) return;
    const rect = workspaceRef.current.getBoundingClientRect();
    const pad = 64;
    const scaleX = (rect.width - pad) / w;
    const scaleY = (rect.height - pad) / h;
    const nextZoom = Math.min(Math.max(Math.min(scaleX, scaleY), 0.15), 1);
    setZoom(Number(nextZoom.toFixed(2)));
  }, []);

  const applyTemplateToCanvas = useCallback(
    async (tpl, canvas) => {
      if (!canvas || !tpl) return;
      canvas.clear();
      canvas.setDimensions({ width: tpl.width, height: tpl.height });
      setCanvasSize({ width: tpl.width, height: tpl.height });
      setCustomW(tpl.width);
      setCustomH(tpl.height);

      if (tpl.background.type === 'gradient') {
        const grad = new fabric.Gradient({
          type: 'linear',
          coords: { x1: 0, y1: 0, x2: tpl.width, y2: tpl.height },
          colorStops: [
            { offset: 0, color: tpl.background.colors[0] },
            { offset: 1, color: tpl.background.colors[1] },
          ],
        });
        canvas.backgroundColor = grad;
      } else {
        canvas.backgroundColor = tpl.background.color;
      }

      tpl.elements.forEach((el) => {
        const textObj = new fabric.IText(el.text, {
          left: el.left,
          top: el.top,
          originX: 'center',
          originY: 'center',
          fontFamily: el.fontFamily,
          fontSize: el.fontSize,
          fontWeight: el.fontWeight,
          fontStyle: el.fontStyle || 'normal',
          fill: el.fill,
          textAlign: el.textAlign || 'center',
          charSpacing: el.charSpacing || 0,
          lineHeight: el.lineHeight || 1.2,
          underline: !!el.underline,
          shadow: el.shadow ? new fabric.Shadow(el.shadow) : null,
        });
        canvas.add(textObj);
      });

      canvas.renderAll();
      fitZoomToWorkspace(tpl.width, tpl.height);
      syncSelection();
      saveSnapshot();
    },
    [fitZoomToWorkspace, saveSnapshot, syncSelection]
  );

  // Initialize Fabric.js canvas
  useEffect(() => {
    const canvas = new fabric.Canvas(canvasElRef.current, {
      width: 1080,
      height: 1080,
      backgroundColor: '#FFFFFF',
      preserveObjectStacking: true,
    });
    fabricRef.current = canvas;

    canvas.on('selection:created', syncSelection);
    canvas.on('selection:updated', syncSelection);
    canvas.on('selection:cleared', syncSelection);
    canvas.on('object:modified', () => {
      setShowCenterGuide({ x: false, y: false });
      syncSelection();
      saveSnapshot();
    });
    canvas.on('object:added', () => {
      syncSelection();
      saveSnapshot();
    });
    canvas.on('object:removed', () => {
      syncSelection();
      saveSnapshot();
    });
    canvas.on('object:moving', (e) => {
      const obj = e.target;
      if (!obj) return;
      const cw = canvas.getWidth() / 2;
      const ch = canvas.getHeight() / 2;
      const center = obj.getCenterPoint();
      const snapX = Math.abs(center.x - cw) < 14;
      const snapY = Math.abs(center.y - ch) < 14;
      if (snapX) obj.setPositionByOrigin(new fabric.Point(cw, center.y), 'center', 'center');
      if (snapY) obj.setPositionByOrigin(new fabric.Point(obj.getCenterPoint().x, ch), 'center', 'center');
      setShowCenterGuide({ x: snapX, y: snapY });
    });

    const loadInitial = async () => {
      const loadedCustom = await loadAllCustomFonts();
      setCustomFonts(loadedCustom);
      setImportedFonts(getImportedFonts());
      await document.fonts.ready;
      if (id) {
        const saved = getDesignById(id);
        if (saved) {
          setDesignId(saved.id);
          setDesignName(saved.name);
          setCanvasSize({ width: saved.width, height: saved.height });
          setCustomW(saved.width);
          setCustomH(saved.height);
          canvas.setDimensions({ width: saved.width, height: saved.height });
          await canvas.loadFromJSON(saved.canvasJSON);
          canvas.renderAll();
          fitZoomToWorkspace(saved.width, saved.height);
          syncSelection();
          resetHistory();
          saveSnapshot();
          return;
        }
      }

      const tplId = searchParams.get('template');
      if (tplId) {
        const tpl = TEMPLATES.find((t) => t.id === tplId);
        if (tpl) {
          setDesignName(tpl.name);
          await applyTemplateToCanvas(tpl, canvas);
          return;
        }
      }

      const initialFont = searchParams.get('font') || 'Poppins';
      const welcomeText = new fabric.IText('Double-click to edit', {
        left: 540,
        top: 540,
        originX: 'center',
        originY: 'center',
        fontFamily: initialFont,
        fontSize: 72,
        fontWeight: '700',
        fill: '#30234A',
        textAlign: 'center',
      });
      canvas.add(welcomeText);
      canvas.setActiveObject(welcomeText);
      canvas.renderAll();
      fitZoomToWorkspace(1080, 1080);
      syncSelection();
      saveSnapshot();
    };

    loadInitial();

    return () => {
      canvas.dispose();
    };
  }, [id]);

  // Keyboard Delete support
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Delete' || e.key === 'Backspace') {
        const activeTag = document.activeElement?.tagName;
        if (activeTag === 'INPUT' || activeTag === 'TEXTAREA' || activeTag === 'SELECT') return;
        const canvas = fabricRef.current;
        const active = canvas?.getActiveObject();
        if (active && !active.isEditing) {
          canvas.remove(active);
          canvas.discardActiveObject();
          canvas.renderAll();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const addTextElement = (preset = 'heading') => {
    const canvas = fabricRef.current;
    if (!canvas) return;
    const configs = {
      heading: { text: 'Add a heading', fontSize: 84, fontWeight: '700', fontFamily: 'Poppins' },
      subheading: { text: 'Add a subheading', fontSize: 52, fontWeight: '600', fontFamily: 'Inter' },
      body: { text: 'Add a little bit of body text', fontSize: 34, fontWeight: '400', fontFamily: 'DM Sans' },
    };
    const cfg = configs[preset] || configs.heading;
    const textObj = new fabric.IText(cfg.text, {
      left: canvas.getWidth() / 2,
      top: canvas.getHeight() / 2,
      originX: 'center',
      originY: 'center',
      fontFamily: cfg.fontFamily,
      fontSize: cfg.fontSize,
      fontWeight: cfg.fontWeight,
      fill: '#30234A',
      textAlign: 'center',
    });
    canvas.add(textObj);
    canvas.setActiveObject(textObj);
    canvas.renderAll();
    syncSelection();
  };

  const updateActiveProp = async (prop, value) => {
    const canvas = fabricRef.current;
    const active = canvas?.getActiveObject();
    if (!active) return;

    if (prop === 'fontFamily') {
      await ensureFontLoaded(value);
    }

    if (prop === 'hasShadow') {
      active.set(
        'shadow',
        value ? new fabric.Shadow({ color: 'rgba(48,35,74,0.28)', blur: 14, offsetX: 0, offsetY: 6 }) : null
      );
    } else {
      active.set(prop, value);
    }
    canvas.renderAll();
    syncSelection();
    saveSnapshot();
  };

  const duplicateSelected = async () => {
    const canvas = fabricRef.current;
    const active = canvas?.getActiveObject();
    if (!active) return;
    const cloned = await active.clone();
    cloned.set({ left: active.left + 30, top: active.top + 30 });
    canvas.add(cloned);
    canvas.setActiveObject(cloned);
    canvas.renderAll();
  };

  const deleteSelected = () => {
    const canvas = fabricRef.current;
    const active = canvas?.getActiveObject();
    if (!active) return;
    canvas.remove(active);
    canvas.discardActiveObject();
    canvas.renderAll();
  };

  const moveLayer = (direction) => {
    const canvas = fabricRef.current;
    const active = canvas?.getActiveObject();
    if (!active) return;
    if (direction === 'up') canvas.bringObjectForward(active);
    else canvas.sendObjectBackwards(active);
    canvas.renderAll();
    syncSelection();
    saveSnapshot();
  };

  const applyCanvasSize = (w, h) => {
    const canvas = fabricRef.current;
    if (!canvas) return;
    const width = Math.max(200, Math.min(4000, Number(w) || 1080));
    const height = Math.max(200, Math.min(4000, Number(h) || 1080));
    canvas.setDimensions({ width, height });
    setCanvasSize({ width, height });
    setCustomW(width);
    setCustomH(height);
    canvas.renderAll();
    fitZoomToWorkspace(width, height);
    saveSnapshot();
  };

  const setSolidBg = (color) => {
    const canvas = fabricRef.current;
    if (!canvas) return;
    canvas.backgroundColor = color;
    canvas.renderAll();
    saveSnapshot();
  };

  const setGradientBg = (colors) => {
    const canvas = fabricRef.current;
    if (!canvas) return;
    const grad = new fabric.Gradient({
      type: 'linear',
      coords: { x1: 0, y1: 0, x2: canvas.getWidth(), y2: canvas.getHeight() },
      colorStops: [
        { offset: 0, color: colors[0] },
        { offset: 1, color: colors[1] },
      ],
    });
    canvas.backgroundColor = grad;
    canvas.renderAll();
    saveSnapshot();
  };

  const handleAdd3DImage = async (dataUrl) => {
    const canvas = fabricRef.current;
    if (!canvas) return;
    const img = await fabric.FabricImage.fromURL(dataUrl);
    img.set({
      left: canvas.getWidth() / 2,
      top: canvas.getHeight() / 2,
      originX: 'center',
      originY: 'center',
    });
    img.scaleToWidth(Math.min(540, canvas.getWidth() * 0.65));
    canvas.add(img);
    canvas.setActiveObject(img);
    canvas.renderAll();
  };

  const handleSave = () => {
    const canvas = fabricRef.current;
    if (!canvas) return;
    const thumbnail = canvas.toDataURL({ format: 'png', multiplier: 0.25 });
    saveDesign({
      id: designId,
      name: designName.trim() || 'Untitled Design',
      width: canvasSize.width,
      height: canvasSize.height,
      canvasJSON: canvas.toJSON(),
      thumbnail,
    });
    setSaveStatus('Saved');
    setTimeout(() => setSaveStatus(''), 2000);
  };

  return (
    <div className="editor-shell">
      {/* Top Toolbar */}
      <header className="editor-topbar">
        <div className="topbar-left">
          <Link to="/" className="editor-logo" title="Back to Home">
            <span className="logo-text">Fontify</span>
          </Link>
          <input
            type="text"
            className="design-name-input"
            value={designName}
            onChange={(e) => setDesignName(e.target.value)}
            aria-label="Design name"
          />
        </div>

        <div className="topbar-center">
          <button
            className="tool-icon-btn"
            onClick={undo}
            disabled={!canUndo}
            title="Undo"
          >
            <Undo2 size={18} />
          </button>
          <button
            className="tool-icon-btn"
            onClick={redo}
            disabled={!canRedo}
            title="Redo"
          >
            <Redo2 size={18} />
          </button>
          <span className="topbar-divider" />
          <button
            className="tool-icon-btn"
            onClick={() => setZoom((z) => Math.max(0.15, Number((z - 0.08).toFixed(2))))}
            title="Zoom Out"
          >
            <ZoomOut size={18} />
          </button>
          <span className="zoom-label">{Math.round(zoom * 100)}%</span>
          <button
            className="tool-icon-btn"
            onClick={() => setZoom((z) => Math.min(1.5, Number((z + 0.08).toFixed(2))))}
            title="Zoom In"
          >
            <ZoomIn size={18} />
          </button>
          <button
            className="tool-icon-btn"
            onClick={() => fitZoomToWorkspace(canvasSize.width, canvasSize.height)}
            title="Fit to screen"
          >
            <Maximize2 size={16} />
          </button>
        </div>

        <div className="topbar-right">
          <button className="btn btn-secondary btn-sm" onClick={() => setThreeDOpen(true)}>
            <Sparkles size={15} />
            3D Effects
          </button>
          <Link to="/designs" className="btn btn-ghost btn-sm">
            My Designs
          </Link>
          <button className="btn btn-secondary btn-sm" onClick={handleSave}>
            {saveStatus ? <Check size={15} /> : <Save size={15} />}
            {saveStatus || 'Save'}
          </button>
          <button className="btn btn-primary btn-sm" onClick={() => setExportOpen(true)}>
            <Download size={15} />
            Export
          </button>
        </div>
      </header>

      <div className="editor-body">
        {/* Left Sidebar */}
        <aside className="editor-left-sidebar">
          <div className="left-rail">
            <button
              className={`rail-btn ${leftTab === 'text' ? 'active' : ''}`}
              onClick={() => setLeftTab('text')}
            >
              <Type size={18} />
              <span>Text</span>
            </button>
            <button
              className={`rail-btn ${leftTab === 'fonts' ? 'active' : ''}`}
              onClick={() => setLeftTab('fonts')}
            >
              <Sparkles size={18} />
              <span>Fonts</span>
            </button>
            <button
              className={`rail-btn ${leftTab === 'templates' ? 'active' : ''}`}
              onClick={() => setLeftTab('templates')}
            >
              <LayoutTemplate size={18} />
              <span>Templates</span>
            </button>
            <button
              className={`rail-btn ${leftTab === 'bg' ? 'active' : ''}`}
              onClick={() => setLeftTab('bg')}
            >
              <Palette size={18} />
              <span>Canvas</span>
            </button>
          </div>

          <div className="left-panel">
            {leftTab === 'text' && (
              <div className="panel-section">
                <h3>Add Text</h3>
                <button className="add-text-btn heading" onClick={() => addTextElement('heading')}>
                  Add a heading
                </button>
                <button className="add-text-btn subheading" onClick={() => addTextElement('subheading')}>
                  Add a subheading
                </button>
                <button className="add-text-btn body" onClick={() => addTextElement('body')}>
                  Add body text
                </button>
              </div>
            )}

            {leftTab === 'fonts' && (
              <div className="panel-section">
                {customFonts.length > 0 && (
                  <>
                    <h3>My Fonts</h3>
                    <div className="font-list">
                      {customFonts.map((cf) => (
                        <button
                          key={cf.id}
                          className={`font-list-item ${selectedProps?.fontFamily === cf.name ? 'active' : ''}`}
                          style={{ fontFamily: `'${cf.name}', sans-serif` }}
                          onClick={() => updateActiveProp('fontFamily', cf.name)}
                        >
                          <span>{cf.name}</span>
                          <small>Custom</small>
                        </button>
                      ))}
                    </div>
                  </>
                )}
                {importedFonts.length > 0 && (
                  <>
                    <h3>Imported Fonts</h3>
                    <div className="font-list">
                      {importedFonts.map((imp) => (
                        <button
                          key={imp.id}
                          className={`font-list-item ${selectedProps?.fontFamily === imp.name ? 'active' : ''}`}
                          style={{ fontFamily: `'${imp.name}', sans-serif` }}
                          onClick={() => updateActiveProp('fontFamily', imp.name)}
                        >
                          <span>{imp.name}</span>
                          <small>Imported</small>
                        </button>
                      ))}
                    </div>
                  </>
                )}
                <h3>Built-in Library</h3>
                <div className="font-list">
                  {BUILTIN_FONTS.map((f) => (
                    <button
                      key={f.name}
                      className={`font-list-item ${selectedProps?.fontFamily === f.name ? 'active' : ''}`}
                      style={{ fontFamily: `'${f.name}', sans-serif` }}
                      onClick={() => updateActiveProp('fontFamily', f.name)}
                    >
                      <span>{f.name}</span>
                      <small>{f.category}</small>
                    </button>
                  ))}
                </div>
                <h3>Popular Fonts</h3>
                <div className="font-list">
                  {POPULAR_FONTS.map((f) => (
                    <button
                      key={f.name}
                      className={`font-list-item ${selectedProps?.fontFamily === f.name ? 'active' : ''}`}
                      style={{ fontFamily: f.name }}
                      onClick={() => updateActiveProp('fontFamily', f.name)}
                    >
                      <span>{f.name}</span>
                      <small>{f.category}</small>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {leftTab === 'templates' && (
              <div className="panel-section">
                <h3>Templates</h3>
                <div className="sidebar-templates">
                  {TEMPLATES.map((tpl) => {
                    const bgStyle =
                      tpl.background.type === 'gradient'
                        ? {
                            background: `linear-gradient(135deg, ${tpl.background.colors[0]}, ${tpl.background.colors[1]})`,
                          }
                        : { backgroundColor: tpl.background.color };
                    return (
                      <button
                        key={tpl.id}
                        className="sidebar-tpl-card"
                        onClick={() => {
                          setDesignName(tpl.name);
                          applyTemplateToCanvas(tpl, fabricRef.current);
                        }}
                      >
                        <div className="sidebar-tpl-thumb" style={bgStyle}>
                          <span style={{ color: tpl.elements[0]?.fill }}>Aa</span>
                        </div>
                        <span className="sidebar-tpl-name">{tpl.name}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {leftTab === 'bg' && (
              <div className="panel-section">
                <h3>Canvas Size</h3>
                <div className="preset-grid">
                  {CANVAS_PRESETS.map((p) => (
                    <button
                      key={p.id}
                      className={`preset-btn ${
                        canvasSize.width === p.width && canvasSize.height === p.height ? 'active' : ''
                      }`}
                      onClick={() => applyCanvasSize(p.width, p.height)}
                    >
                      <strong>{p.name}</strong>
                      <span>
                        {p.width}×{p.height}
                      </span>
                    </button>
                  ))}
                </div>

                <div className="custom-size-row">
                  <input
                    type="number"
                    value={customW}
                    onChange={(e) => setCustomW(e.target.value)}
                    aria-label="Width"
                  />
                  <span>×</span>
                  <input
                    type="number"
                    value={customH}
                    onChange={(e) => setCustomH(e.target.value)}
                    aria-label="Height"
                  />
                  <button
                    className="btn btn-secondary btn-sm"
                    onClick={() => applyCanvasSize(customW, customH)}
                  >
                    Apply
                  </button>
                </div>

                <h3>Solid Background</h3>
                <div className="color-swatches">
                  <button
                    className="swatch transparent-swatch"
                    title="Transparent"
                    onClick={() => setSolidBg(null)}
                  />
                  {SOLID_BACKGROUNDS.map((c) => (
                    <button
                      key={c}
                      className="swatch"
                      style={{ backgroundColor: c }}
                      onClick={() => setSolidBg(c)}
                    />
                  ))}
                </div>

                <h3>Gradients</h3>
                <div className="gradient-swatches">
                  {GRADIENT_BACKGROUNDS.map((g) => (
                    <button
                      key={g.id}
                      className="gradient-swatch"
                      style={{ background: g.css }}
                      title={g.name}
                      onClick={() => setGradientBg(g.colors)}
                    />
                  ))}
                </div>
              </div>
            )}
          </div>
        </aside>

        {/* Center Canvas Workspace */}
        <main className="editor-workspace" ref={workspaceRef}>
          <div
            className="canvas-stage"
            style={{
              width: canvasSize.width * zoom,
              height: canvasSize.height * zoom,
            }}
          >
            <div
              className="canvas-scale-wrapper"
              style={{
                transform: `scale(${zoom})`,
                transformOrigin: 'top left',
                width: canvasSize.width,
                height: canvasSize.height,
              }}
            >
              <canvas ref={canvasElRef} />
            </div>
            {showCenterGuide.x && <div className="guide-line-v" />}
            {showCenterGuide.y && <div className="guide-line-h" />}
          </div>
        </main>

        {/* Right Properties Panel */}
        <aside className="editor-right-panel">
          {selectedProps ? (
            <div className="props-content">
              <div className="props-header">
                <h3>Text Properties</h3>
                <div className="props-quick-actions">
                  <button onClick={duplicateSelected} title="Duplicate">
                    <Copy size={15} />
                  </button>
                  <button onClick={deleteSelected} title="Delete" className="danger">
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>

              <div className="prop-group">
                <label>Font Family</label>
                <select
                  value={selectedProps.fontFamily}
                  onChange={(e) => updateActiveProp('fontFamily', e.target.value)}
                >
                  {customFonts.length > 0 && (
                    <optgroup label="My Fonts">
                      {customFonts.map((cf) => (
                        <option key={cf.id} value={cf.name}>
                          {cf.name}
                        </option>
                      ))}
                    </optgroup>
                  )}
                  <optgroup label="Popular Fonts">
                    {POPULAR_FONTS.map((f) => (
                      <option key={f.name} value={f.name}>
                        {f.name}
                      </option>
                    ))}
                  </optgroup>
                </select>
              </div>

              <div className="prop-row-2">
                <div className="prop-group">
                  <label>Size</label>
                  <input
                    type="number"
                    min={10}
                    max={400}
                    value={selectedProps.fontSize}
                    onChange={(e) => updateActiveProp('fontSize', Number(e.target.value))}
                  />
                </div>
                <div className="prop-group">
                  <label>Weight</label>
                  <select
                    value={selectedProps.fontWeight}
                    onChange={(e) => updateActiveProp('fontWeight', e.target.value)}
                  >
                    {FONT_WEIGHTS.map((w) => (
                      <option key={w.value} value={w.value}>
                        {w.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="prop-group">
                <label>Text Color</label>
                <div className="color-input-row">
                  <input
                    type="color"
                    value={selectedProps.fill}
                    onChange={(e) => updateActiveProp('fill', e.target.value)}
                  />
                  <span>{selectedProps.fill.toUpperCase()}</span>
                </div>
              </div>

              <div className="prop-group">
                <label>Alignment &amp; Style</label>
                <div className="btn-group">
                  <button
                    className={selectedProps.textAlign === 'left' ? 'active' : ''}
                    onClick={() => updateActiveProp('textAlign', 'left')}
                  >
                    <AlignLeft size={16} />
                  </button>
                  <button
                    className={selectedProps.textAlign === 'center' ? 'active' : ''}
                    onClick={() => updateActiveProp('textAlign', 'center')}
                  >
                    <AlignCenter size={16} />
                  </button>
                  <button
                    className={selectedProps.textAlign === 'right' ? 'active' : ''}
                    onClick={() => updateActiveProp('textAlign', 'right')}
                  >
                    <AlignRight size={16} />
                  </button>
                  <button
                    className={selectedProps.underline ? 'active' : ''}
                    onClick={() => updateActiveProp('underline', !selectedProps.underline)}
                  >
                    <Underline size={16} />
                  </button>
                </div>
              </div>

              <div className="prop-group">
                <label>Letter Spacing ({selectedProps.charSpacing})</label>
                <input
                  type="range"
                  min={-100}
                  max={600}
                  step={10}
                  value={selectedProps.charSpacing}
                  onChange={(e) => updateActiveProp('charSpacing', Number(e.target.value))}
                />
              </div>

              <div className="prop-group">
                <label>Line Height ({Number(selectedProps.lineHeight).toFixed(2)})</label>
                <input
                  type="range"
                  min={0.8}
                  max={2.5}
                  step={0.05}
                  value={selectedProps.lineHeight}
                  onChange={(e) => updateActiveProp('lineHeight', Number(e.target.value))}
                />
              </div>

              <div className="prop-group">
                <label>Opacity ({Math.round(selectedProps.opacity * 100)}%)</label>
                <input
                  type="range"
                  min={0.1}
                  max={1}
                  step={0.05}
                  value={selectedProps.opacity}
                  onChange={(e) => updateActiveProp('opacity', Number(e.target.value))}
                />
              </div>

              <div className="prop-group">
                <label className="toggle-label">
                  <input
                    type="checkbox"
                    checked={selectedProps.hasShadow}
                    onChange={(e) => updateActiveProp('hasShadow', e.target.checked)}
                  />
                  <span>Drop Shadow</span>
                </label>
              </div>

              <div className="prop-group">
                <label>Outline Width ({selectedProps.strokeWidth}px)</label>
                <input
                  type="range"
                  min={0}
                  max={10}
                  step={1}
                  value={selectedProps.strokeWidth}
                  onChange={(e) => updateActiveProp('strokeWidth', Number(e.target.value))}
                />
              </div>

              <div className="prop-group">
                <label>Layer Order</label>
                <div className="layer-order-row">
                  <button className="btn btn-secondary btn-sm" onClick={() => moveLayer('up')}>
                    <ArrowUp size={14} /> Forward
                  </button>
                  <button className="btn btn-secondary btn-sm" onClick={() => moveLayer('down')}>
                    <ArrowDown size={14} /> Backward
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="props-empty">
              <h3>Layers ({layers.length})</h3>
              <p>Select a text element on the canvas to customize its typography.</p>
              <div className="layers-list">
                {layers.map((obj, idx) => (
                  <button
                    key={idx}
                    className="layer-item"
                    onClick={() => {
                      fabricRef.current?.setActiveObject(obj);
                      fabricRef.current?.renderAll();
                      syncSelection();
                    }}
                  >
                    <Type size={14} />
                    <span>{obj.text?.slice(0, 22) || 'Text Layer'}</span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </aside>
      </div>

      <ExportModal
        isOpen={exportOpen}
        onClose={() => setExportOpen(false)}
        canvas={fabricRef.current}
        canvasSize={canvasSize}
        designName={designName}
      />

      <ThreeDTextModal
        isOpen={threeDOpen}
        onClose={() => setThreeDOpen(false)}
        initialText={fabricRef.current?.getActiveObject()?.text || 'Fontify'}
        initialFont={selectedProps?.fontFamily || 'Poppins'}
        onAddToCanvas={handleAdd3DImage}
      />
    </div>
  );
}
