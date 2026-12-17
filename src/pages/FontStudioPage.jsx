import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Sparkles,
  PenTool,
  Save,
  Download,
  ChevronLeft,
  ChevronRight,
  AlertCircle,
  Check,
  Info,
  RefreshCw,
  ThumbsUp,
  ThumbsDown,
} from 'lucide-react';
import Navbar from '../components/Navbar';
import GlyphCanvas from '../components/font-studio/GlyphCanvas';
import {
  GLYPH_GROUPS,
  ALL_GLYPH_CHARS,
  AI_FONT_SUGGESTIONS,
  AI_FONT_STYLES,
  VISUAL_EFFECTS,
} from '../data/glyphSets';
import { getCustomFontById, saveCustomFont } from '../services/fontStorageService';
import {
  downloadTTF,
  loadCustomFontIntoDocument,
} from '../services/fontGeneratorService';
import {
  generateAIFontGlyphs,
  regenerateSingleGlyph,
} from '../services/aiFontService';
import './FontStudioPage.css';

export default function FontStudioPage() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [fontId, setFontId] = useState(
    () => id || `font_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`
  );
  const [fontName, setFontName] = useState('Bubble Splash');
  const [mode, setMode] = useState('ai'); // 'draw' | 'ai'
  const [activeGroup, setActiveGroup] = useState('uppercase');
  const [activeChar, setActiveChar] = useState('A');
  const [glyphs, setGlyphs] = useState({});
  const [letterSpacing, setLetterSpacing] = useState(0);
  const [sampleText, setSampleText] = useState('BUBBLE SPLASH');
  const [previewBg, setPreviewBg] = useState('checker'); // 'light' | 'dark' | 'checker'
  const [previewZoom, setPreviewZoom] = useState(1);
  const [fontLoaded, setFontLoaded] = useState(false);
  const [fontVersion, setFontVersion] = useState(0);
  const [saveMsg, setSaveMsg] = useState('');

  // AI & Visual Effect state
  const [aiPrompt, setAiPrompt] = useState('');
  const [aiStyle, setAiStyle] = useState('Cute');
  const [aiThickness, setAiThickness] = useState(8); // 1..10
  const [aiRoundness, setAiRoundness] = useState(10); // 1..10
  const [aiPersonality, setAiPersonality] = useState(9); // 1..10
  const [visualEffect, setVisualEffect] = useState('Transparent Water');
  const [transparency, setTransparency] = useState(85); // 0..100
  const [highlightIntensity, setHighlightIntensity] = useState(90); // 0..100
  const [bubbleIntensity, setBubbleIntensity] = useState(80); // 0..100
  const [aiProgress, setAiProgress] = useState(null);
  const [aiStatus, setAiStatus] = useState(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [failedChars, setFailedChars] = useState([]);
  const abortRef = useRef(null);
  const activeGenIdRef = useRef(null);
  const [regenLoading, setRegenLoading] = useState(false);
  const [approvedMap, setApprovedMap] = useState({});

  useEffect(() => {
    if (id) {
      const existing = getCustomFontById(id);
      if (existing) {
        setFontId(existing.id);
        setFontName(existing.name);
        setGlyphs(existing.glyphs || {});
        setLetterSpacing(existing.metrics?.letterSpacing || 0);
        setMode(existing.method === 'ai' ? 'ai' : 'draw');
        if (existing.settings) {
          setAiStyle(existing.settings.aiStyle || 'Cute');
          setAiThickness(existing.settings.aiThickness ?? 8);
          setAiRoundness(existing.settings.aiRoundness ?? 10);
          setAiPersonality(existing.settings.aiPersonality ?? 9);
          setVisualEffect(existing.settings.visualEffect || 'Transparent Water');
          setTransparency(existing.settings.transparency ?? 85);
          setHighlightIntensity(existing.settings.highlightIntensity ?? 90);
          setBubbleIntensity(existing.settings.bubbleIntensity ?? 80);
        }
      }
    }
  }, [id]);

  const buildProjectObject = useCallback(
    () => ({
      id: fontId,
      name: fontName.trim() || 'Bubble Splash',
      method: mode,
      metrics: { letterSpacing },
      settings: {
        aiStyle,
        aiThickness,
        aiRoundness,
        aiPersonality,
        visualEffect,
        transparency,
        highlightIntensity,
        bubbleIntensity,
      },
      glyphs,
    }),
    [fontId, fontName, mode, letterSpacing, aiStyle, aiThickness, aiRoundness, aiPersonality, visualEffect, transparency, highlightIntensity, bubbleIntensity, glyphs]
  );

  const handleResetSettings = () => {
    setFontName('Bubble Splash');
    setAiStyle('Cute');
    setAiThickness(8);
    setAiRoundness(10);
    setAiPersonality(9);
    setVisualEffect('Transparent Water');
    setTransparency(85);
    setHighlightIntensity(90);
    setBubbleIntensity(80);
    setSampleText('BUBBLE SPLASH');
  };

  // Live-compile & load font into document.fonts whenever glyphs or name change
  useEffect(() => {
    let cancelled = false;
    const timer = setTimeout(async () => {
      const proj = buildProjectObject();
      const ok = await loadCustomFontIntoDocument(proj);
      if (!cancelled) {
        setFontLoaded(ok);
        if (ok) setFontVersion((v) => v + 1);
      }
    }, 350);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [buildProjectObject]);

  const drawnChars = ALL_GLYPH_CHARS.filter(
    (c) => glyphs[c]?.strokes && glyphs[c].strokes.length > 0
  );
  const missingCount = ALL_GLYPH_CHARS.length - drawnChars.length;

  const handleStrokesChange = (nextStrokes) => {
    setGlyphs((prev) => ({
      ...prev,
      [activeChar]: { strokes: nextStrokes },
    }));
  };

  const handleSaveFont = () => {
    const saved = saveCustomFont(buildProjectObject());
    setSaveMsg('Saved');
    setTimeout(() => setSaveMsg(''), 2000);
    if (!id) {
      navigate(`/font-studio/${saved.id}`, { replace: true });
    }
  };

  const handleDownloadTTF = () => {
    if (drawnChars.length === 0) {
      alert('Draw at least one character before exporting a TTF font.');
      return;
    }
    downloadTTF(buildProjectObject());
  };

  const handleStepChar = (dir) => {
    const idx = ALL_GLYPH_CHARS.indexOf(activeChar);
    const nextIdx = (idx + dir + ALL_GLYPH_CHARS.length) % ALL_GLYPH_CHARS.length;
    setActiveChar(ALL_GLYPH_CHARS[nextIdx]);
  };

  const runAIGeneration = async (targetChars = ALL_GLYPH_CHARS, isFresh = true) => {
    if (!aiPrompt.trim() || aiLoading) return;
    const genId = `gen_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    activeGenIdRef.current = genId;
    const controller = new AbortController();
    abortRef.current = controller;

    if (isFresh) {
      setGlyphs({});
      setApprovedMap({});
    }

    setAiLoading(true);
    setAiStatus(null);
    setFailedChars([]);
    setAiProgress({
      completed: 0,
      failed: 0,
      remaining: targetChars.length,
      total: targetChars.length,
      currentLabel: targetChars.slice(0, 5).join(', '),
    });

    try {
      const res = await generateAIFontGlyphs({
        prompt: aiPrompt,
        fontName,
        style: aiStyle,
        controls: {
          thickness: Math.round(6 + aiThickness * 2.2),
          roundness: aiRoundness * 10,
          spacing: letterSpacing,
          personality: `${aiPersonality}/10`,
        },
        chars: targetChars,
        signal: controller.signal,
        onProgress: setAiProgress,
        onBatchSuccess: (batchGlyphs) => {
          if (activeGenIdRef.current !== genId) return;
          setGlyphs((prev) => ({ ...prev, ...batchGlyphs }));
          setApprovedMap((prev) => {
            const next = { ...prev };
            Object.keys(batchGlyphs).forEach((ch) => {
              next[ch] = true;
            });
            return next;
          });
        },
      });

      if (res.cancelled) {
        setAiStatus({
          type: 'info',
          text: `Generation cancelled. ${res.completed} characters were saved.`,
        });
      } else if (res.notConfigured || res.fatal) {
        setAiStatus({ type: 'error', text: res.message });
      } else if (res.failedChars?.length > 0) {
        setFailedChars(res.failedChars);
        setAiStatus({
          type: 'error',
          text: `${res.message || 'Some characters failed.'} (${res.completed} saved, ${res.failedChars.length} failed).`,
        });
      } else {
        setMode('draw');
        setAiStatus({
          type: 'success',
          text: `Generated ${res.completed} glyphs! Review, approve, or edit below.`,
        });
      }
    } catch (err) {
      setAiStatus({ type: 'error', text: err.message || 'Failed to reach AI provider.' });
    } finally {
      setAiLoading(false);
      setAiProgress(null);
      abortRef.current = null;
    }
  };

  const handleAIGenerate = () => runAIGeneration(ALL_GLYPH_CHARS, true);
  const handleRetryFailed = () => runAIGeneration(failedChars, false);
  const handleCancelAI = () => abortRef.current?.abort();

  const handleRegenerateChar = async () => {
    if (!aiPrompt.trim()) {
      setAiStatus({ type: 'info', text: 'Enter an AI prompt in the AI Font Creator tab first to regenerate individual characters.' });
      return;
    }
    setRegenLoading(true);
    try {
      const glyph = await regenerateSingleGlyph({
        prompt: aiPrompt,
        fontName,
        style: aiStyle,
        controls: {
          thickness: Math.round(6 + aiThickness * 2.2),
          roundness: aiRoundness * 10,
          spacing: letterSpacing,
          personality: `${aiPersonality}/10`,
        },
        char: activeChar,
      });
      if (glyph) {
        setGlyphs((prev) => ({ ...prev, [activeChar]: glyph }));
        setApprovedMap((prev) => ({ ...prev, [activeChar]: true }));
      }
    } catch (err) {
      setAiStatus({ type: 'error', text: err.message });
    } finally {
      setRegenLoading(false);
    }
  };

  const currentGroupChars =
    GLYPH_GROUPS.find((g) => g.id === activeGroup)?.chars || [];

  return (
    <div className="font-studio-page">
      <Navbar />

      <div className="studio-container">
        {/* Studio Header */}
        <div className="studio-header">
          <div className="studio-title-block">
            <input
              type="text"
              className="studio-font-name"
              value={fontName}
              onChange={(e) => setFontName(e.target.value)}
              aria-label="Font family name"
            />
            <span className="studio-coverage-badge">
              {drawnChars.length} / {ALL_GLYPH_CHARS.length} glyphs
            </span>
          </div>

          <div className="studio-mode-tabs">
            <button
              className={`mode-tab ${mode === 'draw' ? 'active' : ''}`}
              onClick={() => setMode('draw')}
            >
              <PenTool size={15} />
              Draw Your Own Font
            </button>
            <button
              className={`mode-tab ${mode === 'ai' ? 'active' : ''}`}
              onClick={() => setMode('ai')}
            >
              <Sparkles size={15} />
              AI Font Creator
            </button>
          </div>

          <div className="studio-actions">
            <button className="btn btn-secondary btn-sm" onClick={handleSaveFont}>
              {saveMsg ? <Check size={15} /> : <Save size={15} />}
              {saveMsg || 'Save Font'}
            </button>
            <button className="btn btn-primary btn-sm" onClick={handleDownloadTTF}>
              <Download size={15} />
              Export .TTF
            </button>
          </div>
        </div>

        {mode === 'ai' ? (
          <div className="ai-creator-card">
            <div className="ai-creator-header">
              <Sparkles size={22} className="ai-icon" />
              <div>
                <h2>AI Font Creator</h2>
                <p>
                  Describe the personality, stroke weight, and style of the font you want to create.
                </p>
              </div>
            </div>

            <textarea
              className="ai-prompt-input"
              rows={3}
              placeholder="e.g., Create a playful handwritten font with rounded letters, irregular baselines, thick strokes and a friendly aesthetic."
              value={aiPrompt}
              onChange={(e) => setAiPrompt(e.target.value)}
            />

            <div className="font-settings-panel">
              <div className="font-settings-header">
                <h3>Font Settings</h3>
                <button className="btn btn-ghost btn-sm" onClick={handleResetSettings}>
                  Reset Settings
                </button>
              </div>

              <div className="ai-controls-grid">
                <div className="ai-control-field">
                  <label>Font Name</label>
                  <input
                    type="text"
                    value={fontName}
                    onChange={(e) => setFontName(e.target.value)}
                  />
                </div>
                <div className="ai-control-field">
                  <label>Font Style</label>
                  <select value={aiStyle} onChange={(e) => setAiStyle(e.target.value)}>
                    {AI_FONT_STYLES.map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </div>
                <div className="ai-control-field">
                  <label>Thickness ({aiThickness} / 10)</label>
                  <input
                    type="range"
                    min={1}
                    max={10}
                    value={aiThickness}
                    onChange={(e) => setAiThickness(Number(e.target.value))}
                  />
                </div>
                <div className="ai-control-field">
                  <label>Roundness ({aiRoundness} / 10)</label>
                  <input
                    type="range"
                    min={1}
                    max={10}
                    value={aiRoundness}
                    onChange={(e) => setAiRoundness(Number(e.target.value))}
                  />
                </div>
                <div className="ai-control-field">
                  <label>Personality ({aiPersonality} / 10)</label>
                  <input
                    type="range"
                    min={1}
                    max={10}
                    value={aiPersonality}
                    onChange={(e) => setAiPersonality(Number(e.target.value))}
                  />
                </div>
                <div className="ai-control-field">
                  <label>Visual Effect</label>
                  <select value={visualEffect} onChange={(e) => setVisualEffect(e.target.value)}>
                    {VISUAL_EFFECTS.map((ef) => (
                      <option key={ef} value={ef}>{ef}</option>
                    ))}
                  </select>
                </div>
                <div className="ai-control-field">
                  <label>Transparency ({transparency}%)</label>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={transparency}
                    onChange={(e) => setTransparency(Number(e.target.value))}
                  />
                </div>
                <div className="ai-control-field">
                  <label>Highlight Intensity ({highlightIntensity}%)</label>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={highlightIntensity}
                    onChange={(e) => setHighlightIntensity(Number(e.target.value))}
                  />
                </div>
                <div className="ai-control-field">
                  <label>Bubble Intensity ({bubbleIntensity}%)</label>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={bubbleIntensity}
                    onChange={(e) => setBubbleIntensity(Number(e.target.value))}
                  />
                </div>
              </div>
            </div>

            {/* Live Bubbly Water / Visual Effect Preview */}
            <div className="live-effect-preview-card">
              <div className="preview-controls-bar">
                <input
                  type="text"
                  className="sample-text-input"
                  value={sampleText}
                  onChange={(e) => setSampleText(e.target.value)}
                  placeholder="BUBBLE SPLASH"
                />
                <div className="preview-bg-pills">
                  {['light', 'dark', 'checker'].map((bg) => (
                    <button
                      key={bg}
                      className={`group-tab ${previewBg === bg ? 'active' : ''}`}
                      onClick={() => setPreviewBg(bg)}
                    >
                      {bg}
                    </button>
                  ))}
                </div>
                <div className="preview-zoom-row">
                  <button className="btn btn-secondary btn-sm" onClick={() => setPreviewZoom((z) => Math.max(0.6, Number((z - 0.1).toFixed(1))))}>-</button>
                  <span>{Math.round(previewZoom * 100)}%</span>
                  <button className="btn btn-secondary btn-sm" onClick={() => setPreviewZoom((z) => Math.min(1.8, Number((z + 0.1).toFixed(1))))}>+</button>
                </div>
              </div>

              <div className={`effect-stage bg-${previewBg}`}>
                <div
                  key={fontVersion}
                  className={`effect-text effect-${visualEffect.toLowerCase().replace(/\s+/g, '-')}`}
                  style={{
                    fontFamily: fontLoaded ? `'${fontName}', sans-serif` : 'sans-serif',
                    transform: `scale(${previewZoom})`,
                    '--ef-alpha': (100 - transparency * 0.65) / 100,
                    '--ef-highlight': highlightIntensity / 100,
                    '--ef-bubble': bubbleIntensity / 100,
                  }}
                >
                  {sampleText || 'BUBBLE SPLASH'}
                </div>
              </div>
            </div>

            {aiProgress && (
              <div className="ai-progress-box">
                <div className="ai-progress-bar">
                  <div
                    className="ai-progress-fill"
                    style={{
                      width: `${aiProgress.total ? (aiProgress.completed / aiProgress.total) * 100 : 0}%`,
                    }}
                  />
                </div>
                <span>
                  Completed: {aiProgress.completed} / {aiProgress.total} • Failed: {aiProgress.failed} • Remaining: {aiProgress.remaining}
                  {aiProgress.currentLabel ? ` (${aiProgress.currentLabel})` : ''}
                </span>
              </div>
            )}

            <div className="ai-suggestions">
              <span>Try a suggestion:</span>
              <div className="suggestion-chips">
                {AI_FONT_SUGGESTIONS.map((s, i) => (
                  <button
                    key={i}
                    className="suggestion-chip"
                    onClick={() => setAiPrompt(s)}
                  >
                    {s.slice(0, 48)}...
                  </button>
                ))}
              </div>
            </div>

            <div className="ai-actions-row">
              <button
                className="btn btn-primary"
                onClick={handleAIGenerate}
                disabled={aiLoading || !aiPrompt.trim()}
              >
                <Sparkles size={16} />
                {aiLoading ? 'Generating...' : 'Generate Alphabet'}
              </button>
              {aiLoading && (
                <button className="btn btn-danger" onClick={handleCancelAI}>
                  Cancel Generation
                </button>
              )}
              {!aiLoading && failedChars.length > 0 && (
                <button className="btn btn-secondary" onClick={handleRetryFailed}>
                  <RefreshCw size={16} />
                  Retry Failed ({failedChars.length})
                </button>
              )}
              <button
                className="btn btn-secondary"
                onClick={() => setMode('draw')}
              >
                Switch to Manual Drawing
              </button>
            </div>

            {aiStatus && (
              <div className={`ai-status-banner ${aiStatus.type}`}>
                <Info size={18} />
                <span style={{ flex: 1 }}>{aiStatus.text}</span>
                {aiStatus.type === 'error' && (
                  <button
                    className="btn btn-secondary btn-sm"
                    onClick={handleAIGenerate}
                    disabled={aiLoading}
                  >
                    <RefreshCw size={14} /> Retry
                  </button>
                )}
              </div>
            )}
          </div>
        ) : (
          <div className="studio-workspace-grid">
            {/* Left: Character Selector */}
            <section className="studio-card char-selector-card">
              <div className="group-tabs">
                {GLYPH_GROUPS.map((g) => (
                  <button
                    key={g.id}
                    className={`group-tab ${activeGroup === g.id ? 'active' : ''}`}
                    onClick={() => {
                      setActiveGroup(g.id);
                      setActiveChar(g.chars[0]);
                    }}
                  >
                    {g.label}
                  </button>
                ))}
              </div>

              <div className="char-grid">
                {currentGroupChars.map((ch) => {
                  const hasStrokes = glyphs[ch]?.strokes?.length > 0;
                  return (
                    <button
                      key={ch}
                      className={`char-cell ${activeChar === ch ? 'active' : ''} ${
                        hasStrokes ? 'drawn' : ''
                      }`}
                      onClick={() => setActiveChar(ch)}
                    >
                      {ch}
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Center: Drawing Canvas */}
            <section className="studio-card">
              <div className="active-char-header">
                <div className="active-char-badge">
                  Drawing: <strong>{activeChar}</strong>
                </div>
                <div className="char-nav-btns">
                  <button
                    className="btn btn-secondary btn-sm"
                    onClick={handleRegenerateChar}
                    disabled={regenLoading}
                    title="Regenerate this character with AI"
                  >
                    <RefreshCw size={14} /> {regenLoading ? '...' : 'Regenerate'}
                  </button>
                  <button
                    className={`btn btn-sm ${approvedMap[activeChar] ? 'btn-primary' : 'btn-secondary'}`}
                    onClick={() =>
                      setApprovedMap((prev) => ({ ...prev, [activeChar]: !prev[activeChar] }))
                    }
                    title="Approve or reject glyph"
                  >
                    {approvedMap[activeChar] ? <ThumbsUp size={14} /> : <ThumbsDown size={14} />}
                  </button>
                  <button
                    className="btn btn-secondary btn-sm"
                    onClick={() => handleStepChar(-1)}
                  >
                    <ChevronLeft size={16} /> Prev
                  </button>
                  <button
                    className="btn btn-secondary btn-sm"
                    onClick={() => handleStepChar(1)}
                  >
                    Next <ChevronRight size={16} />
                  </button>
                </div>
              </div>

              <GlyphCanvas
                activeChar={activeChar}
                strokes={glyphs[activeChar]?.strokes || []}
                onChangeStrokes={handleStrokesChange}
              />
            </section>

            {/* Right: Live Specimen & Metrics */}
            <section className="studio-card specimen-card">
              <h3>Live Font Preview</h3>
              <input
                type="text"
                className="sample-text-input"
                value={sampleText}
                onChange={(e) => setSampleText(e.target.value)}
                placeholder="Type sample text..."
              />

              <div
                key={fontVersion}
                className="specimen-preview-box"
                style={{
                  fontFamily: fontLoaded ? `'${fontName}', sans-serif` : 'sans-serif',
                }}
              >
                {sampleText || 'Hello Fontify!'}
              </div>

              <div className="metric-control">
                <label>Letter Spacing ({letterSpacing})</label>
                <input
                  type="range"
                  min={-150}
                  max={300}
                  step={10}
                  value={letterSpacing}
                  onChange={(e) => setLetterSpacing(Number(e.target.value))}
                />
              </div>

              {missingCount > 0 && (
                <div className="missing-warning">
                  <AlertCircle size={16} />
                  <span>
                    {missingCount} characters still undrawn. Drawn characters will work in TTF export &amp; Editor.
                  </span>
                </div>
              )}
            </section>
          </div>
        )}
      </div>
    </div>
  );
}
