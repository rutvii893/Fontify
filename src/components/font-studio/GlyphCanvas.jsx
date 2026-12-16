import React, { useRef, useEffect, useState, useCallback } from 'react';
import { Undo2, Redo2, Eraser, PenTool, Trash2, Grid, Eye } from 'lucide-react';
import './GlyphCanvas.css';

const SIZE = 400;

export default function GlyphCanvas({
  activeChar,
  strokes = [],
  onChangeStrokes,
}) {
  const canvasRef = useRef(null);
  const [brushSize, setBrushSize] = useState(16);
  const [tool, setTool] = useState('pen'); // 'pen' | 'eraser'
  const [showGrid, setShowGrid] = useState(true);
  const [showGuideChar, setShowGuideChar] = useState(true);
  const [isDrawing, setIsDrawing] = useState(false);
  const [currentPoints, setCurrentPoints] = useState([]);
  const [history, setHistory] = useState([strokes]);
  const [historyIdx, setHistoryIdx] = useState(0);

  useEffect(() => {
    setHistory([strokes]);
    setHistoryIdx(0);
  }, [activeChar]);

  const commitStrokes = useCallback(
    (nextStrokes) => {
      const sliced = history.slice(0, historyIdx + 1);
      sliced.push(nextStrokes);
      setHistory(sliced);
      setHistoryIdx(sliced.length - 1);
      onChangeStrokes(nextStrokes);
    },
    [history, historyIdx, onChangeStrokes]
  );

  const handleUndo = () => {
    if (historyIdx <= 0) return;
    const nextIdx = historyIdx - 1;
    setHistoryIdx(nextIdx);
    onChangeStrokes(history[nextIdx]);
  };

  const handleRedo = () => {
    if (historyIdx >= history.length - 1) return;
    const nextIdx = historyIdx + 1;
    setHistoryIdx(nextIdx);
    onChangeStrokes(history[nextIdx]);
  };

  const renderCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, SIZE, SIZE);

    // Background
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, SIZE, SIZE);

    // Grid
    if (showGrid) {
      ctx.strokeStyle = '#F3EFFA';
      ctx.lineWidth = 1;
      for (let x = 40; x < SIZE; x += 40) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, SIZE);
        ctx.stroke();
      }
      for (let y = 40; y < SIZE; y += 40) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(SIZE, y);
        ctx.stroke();
      }
    }

    // Guide lines: Cap height (80), Baseline (300), Descender (360)
    const drawGuideLine = (y, color, label) => {
      ctx.save();
      ctx.strokeStyle = color;
      ctx.setLineDash([5, 5]);
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(SIZE, y);
      ctx.stroke();
      ctx.fillStyle = color;
      ctx.font = '600 10px Inter, sans-serif';
      ctx.fillText(label, 8, y - 5);
      ctx.restore();
    };

    drawGuideLine(80, '#C4B5FD', 'CAP HEIGHT');
    drawGuideLine(300, '#8B5CF6', 'BASELINE');
    drawGuideLine(360, '#DDD6FE', 'DESCENDER');

    // Faint reference character
    if (showGuideChar && activeChar) {
      ctx.save();
      ctx.fillStyle = 'rgba(139, 92, 246, 0.08)';
      ctx.font = '600 240px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'alphabetic';
      ctx.fillText(activeChar, SIZE / 2, 300);
      ctx.restore();
    }

    // Draw saved strokes + active stroke
    const allStrokes =
      currentPoints.length > 0
        ? [...strokes, { points: currentPoints, size: brushSize }]
        : strokes;

    allStrokes.forEach((stroke) => {
      if (!stroke.points || stroke.points.length === 0) return;
      ctx.save();
      ctx.strokeStyle = '#30234A';
      ctx.fillStyle = '#30234A';
      ctx.lineWidth = stroke.size || 16;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      if (stroke.points.length === 1) {
        ctx.beginPath();
        ctx.arc(stroke.points[0].x, stroke.points[0].y, (stroke.size || 16) / 2, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.moveTo(stroke.points[0].x, stroke.points[0].y);
        for (let i = 1; i < stroke.points.length; i++) {
          ctx.lineTo(stroke.points[i].x, stroke.points[i].y);
        }
        ctx.stroke();
      }
      ctx.restore();
    });
  }, [activeChar, brushSize, currentPoints, showGrid, showGuideChar, strokes]);

  useEffect(() => {
    renderCanvas();
  }, [renderCanvas]);

  const getPointerPos = (e) => {
    const rect = canvasRef.current.getBoundingClientRect();
    const scaleX = SIZE / rect.width;
    const scaleY = SIZE / rect.height;
    return {
      x: Math.round((e.clientX - rect.left) * scaleX),
      y: Math.round((e.clientY - rect.top) * scaleY),
    };
  };

  const eraseAt = (pos) => {
    const threshold = brushSize + 10;
    const filtered = strokes.filter(
      (s) => !s.points.some((pt) => Math.hypot(pt.x - pos.x, pt.y - pos.y) < threshold)
    );
    if (filtered.length !== strokes.length) {
      commitStrokes(filtered);
    }
  };

  const handlePointerDown = (e) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    const pos = getPointerPos(e);
    if (tool === 'eraser') {
      setIsDrawing(true);
      eraseAt(pos);
      return;
    }
    setIsDrawing(true);
    setCurrentPoints([pos]);
  };

  const handlePointerMove = (e) => {
    if (!isDrawing) return;
    const pos = getPointerPos(e);
    if (tool === 'eraser') {
      eraseAt(pos);
      return;
    }
    setCurrentPoints((prev) => [...prev, pos]);
  };

  const handlePointerUp = () => {
    if (!isDrawing) return;
    setIsDrawing(false);
    if (tool === 'pen' && currentPoints.length > 0) {
      commitStrokes([...strokes, { points: currentPoints, size: brushSize }]);
      setCurrentPoints([]);
    }
  };

  return (
    <div className="glyph-canvas-wrap">
      <div className="glyph-toolbar">
        <div className="glyph-tool-group">
          <button
            className={`glyph-tool-btn ${tool === 'pen' ? 'active' : ''}`}
            onClick={() => setTool('pen')}
            title="Pen"
          >
            <PenTool size={16} />
          </button>
          <button
            className={`glyph-tool-btn ${tool === 'eraser' ? 'active' : ''}`}
            onClick={() => setTool('eraser')}
            title="Eraser"
          >
            <Eraser size={16} />
          </button>
          <div className="brush-control">
            <span>Size</span>
            <input
              type="range"
              min={6}
              max={34}
              value={brushSize}
              onChange={(e) => setBrushSize(Number(e.target.value))}
            />
          </div>
        </div>

        <div className="glyph-tool-group">
          <button
            className="glyph-tool-btn"
            onClick={handleUndo}
            disabled={historyIdx <= 0}
            title="Undo"
          >
            <Undo2 size={16} />
          </button>
          <button
            className="glyph-tool-btn"
            onClick={handleRedo}
            disabled={historyIdx >= history.length - 1}
            title="Redo"
          >
            <Redo2 size={16} />
          </button>
          <button
            className={`glyph-tool-btn ${showGrid ? 'active' : ''}`}
            onClick={() => setShowGrid(!showGrid)}
            title="Toggle Grid"
          >
            <Grid size={16} />
          </button>
          <button
            className={`glyph-tool-btn ${showGuideChar ? 'active' : ''}`}
            onClick={() => setShowGuideChar(!showGuideChar)}
            title="Toggle Guide Letter"
          >
            <Eye size={16} />
          </button>
          <button
            className="glyph-tool-btn danger"
            onClick={() => commitStrokes([])}
            title="Clear Character"
          >
            <Trash2 size={16} />
          </button>
        </div>
      </div>

      <div className="glyph-board-container">
        <canvas
          ref={canvasRef}
          width={SIZE}
          height={SIZE}
          className="glyph-board"
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
        />
      </div>
    </div>
  );
}
