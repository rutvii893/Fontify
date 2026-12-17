import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { X, Download, Layers, Sparkles } from 'lucide-react';
import { buildOpenTypeFont } from '../../services/fontGeneratorService';
import { getCustomFonts } from '../../services/fontStorageService';
import './ThreeDTextModal.css';

const MATERIAL_PRESETS = [
  { id: 'water', name: 'Water / Liquid', transmission: 0.94, ior: 1.333, roughness: 0.02, clearcoat: 1.0, metalness: 0.02 },
  { id: 'jelly', name: 'Inflated Jelly', transmission: 0.65, ior: 1.42, roughness: 0.06, clearcoat: 1.0, metalness: 0.04, inflate: true },
  { id: 'glass', name: 'Transparent Glass', transmission: 0.92, ior: 1.5, roughness: 0.05, clearcoat: 1.0, metalness: 0.0 },
  { id: 'glossy', name: 'Glossy Acrylic', transmission: 0.15, ior: 1.45, roughness: 0.14, clearcoat: 1.0, metalness: 0.1 },
];

const LIGHTING_PRESETS = [
  { id: 'studio', name: 'Studio Soft', main: 0xffffff, rim: 0x8b5cf6 },
  { id: 'neon', name: 'Neon Rim', main: 0xe0f2fe, rim: 0x22d3ee },
  { id: 'sunset', name: 'Warm Sunset', main: 0xfef3c7, rim: 0xf43f5e },
];

const COLOR_PRESETS = [
  { name: 'Cyan Glow', hex: '#22D3EE' },
  { name: 'Aqua Mint', hex: '#2DD4BF' },
  { name: 'Pastel Lavender', hex: '#C4B5FD' },
  { name: 'Pastel Rose', hex: '#F9A8D4' },
  { name: 'Pastel Sky', hex: '#93C5FD' },
  { name: 'Royal Purple', hex: '#8B5CF6' },
];

function opentypePathToThreeShapes(otFont, text, fontSize = 72) {
  const path = otFont.getPath(text, 0, 0, fontSize);
  const shapePath = new THREE.ShapePath();
  path.commands.forEach((cmd) => {
    if (cmd.type === 'M') shapePath.moveTo(cmd.x, -cmd.y);
    else if (cmd.type === 'L') shapePath.lineTo(cmd.x, -cmd.y);
    else if (cmd.type === 'Q') shapePath.quadraticCurveTo(cmd.x1, -cmd.y1, cmd.x, -cmd.y);
    else if (cmd.type === 'C') shapePath.bezierCurveTo(cmd.x1, -cmd.y1, cmd.x2, -cmd.y2, cmd.x, -cmd.y);
  });
  return shapePath.toShapes(true);
}

export default function ThreeDTextModal({ isOpen, onClose, initialText = 'Fontify', initialFont = 'Poppins', onAddToCanvas }) {
  const mountRef = useRef(null);
  const rendererRef = useRef(null);
  const dragRef = useRef({ active: false, lastX: 0, lastY: 0 });

  const [text, setText] = useState(initialText);
  const [presetId, setPresetId] = useState('water');
  const [lightingId, setLightingId] = useState('studio');
  const [color, setColor] = useState('#22D3EE');
  const [depth, setDepth] = useState(18);
  const [bevel, setBevel] = useState(4);
  const [transmission, setTransmission] = useState(0.94);
  const [roughness, setRoughness] = useState(0.03);
  const [clearcoat, setClearcoat] = useState(1.0);
  const [previewBg, setPreviewBg] = useState('checker'); // 'checker' | 'dark'
  const [rotY, setRotY] = useState(-0.22);
  const [rotX, setRotX] = useState(0.12);
  const [webglError, setWebglError] = useState(false);

  useEffect(() => {
    if (initialText) setText(initialText);
  }, [initialText]);

  const applyPreset = (p) => {
    setPresetId(p.id);
    setTransmission(p.transmission);
    setRoughness(p.roughness);
    setClearcoat(p.clearcoat);
  };

  useEffect(() => {
    if (!isOpen || !mountRef.current) return;

    const container = mountRef.current;
    const width = container.clientWidth || 520;
    const height = 340;

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true });
    } catch {
      setWebglError(true);
      return;
    }

    setWebglError(false);
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 1000);
    camera.position.set(0, 0, 240);

    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.shadowMap.enabled = true;
    rendererRef.current = renderer;

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;

    const lightPreset = LIGHTING_PRESETS.find((l) => l.id === lightingId) || LIGHTING_PRESETS[0];
    const dirLight = new THREE.DirectionalLight(lightPreset.main, 2.4);
    dirLight.position.set(80, 120, 140);
    scene.add(dirLight);

    const rimLight = new THREE.DirectionalLight(lightPreset.rim, 1.6);
    rimLight.position.set(-90, -60, 80);
    scene.add(rimLight);
    scene.add(new THREE.AmbientLight(0xffffff, 0.5));

    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const preset = MATERIAL_PRESETS.find((p) => p.id === presetId) || MATERIAL_PRESETS[0];
    const customFont = getCustomFonts().find((f) => f.name === initialFont);

    let geometry;
    let tex = null;
    if (customFont) {
      const otFont = buildOpenTypeFont(customFont);
      const shapes = opentypePathToThreeShapes(otFont, text || 'Fontify', 56);
      geometry = new THREE.ExtrudeGeometry(shapes, {
        depth,
        bevelEnabled: true,
        bevelThickness: preset.inflate ? Math.max(bevel, 9) : bevel,
        bevelSize: preset.inflate ? Math.max(bevel * 0.9, 7) : bevel * 0.7,
        bevelSegments: preset.inflate ? 12 : 5,
        curveSegments: 14,
      });
      geometry.center();
    } else {
      const c = document.createElement('canvas');
      c.width = 1024;
      c.height = 256;
      const ctx = c.getContext('2d');
      ctx.fillStyle = '#ffffff';
      ctx.font = `700 120px "${initialFont}", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text || 'Fontify', 512, 128);
      tex = new THREE.CanvasTexture(c);
      geometry = new THREE.BoxGeometry(190, 48, depth, 24, 8, 4);
    }

    const material = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(color),
      map: tex,
      transparent: true,
      transmission,
      ior: preset.ior,
      roughness,
      clearcoat,
      clearcoatRoughness: 0.03,
      metalness: preset.metalness,
      thickness: depth * 1.2,
      attenuationColor: new THREE.Color(color),
      attenuationDistance: 50,
    });

    const mesh = new THREE.Mesh(geometry, material);
    mesh.rotation.set(rotX, rotY, 0);
    scene.add(mesh);

    let raf;
    const animate = () => {
      raf = requestAnimationFrame(animate);
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(raf);
      geometry.dispose();
      material.dispose();
      if (tex) tex.dispose();
      envTex.dispose();
      pmrem.dispose();
      renderer.dispose();
    };
  }, [isOpen, text, initialFont, presetId, lightingId, color, depth, bevel, transmission, roughness, clearcoat, rotX, rotY]);

  if (!isOpen) return null;

  const handlePointerDown = (e) => {
    dragRef.current = { active: true, lastX: e.clientX, lastY: e.clientY };
  };

  const handlePointerMove = (e) => {
    if (!dragRef.current.active) return;
    const dx = e.clientX - dragRef.current.lastX;
    const dy = e.clientY - dragRef.current.lastY;
    dragRef.current.lastX = e.clientX;
    dragRef.current.lastY = e.clientY;
    setRotY((r) => r + dx * 0.01);
    setRotX((r) => r + dy * 0.01);
  };

  const handlePointerUp = () => {
    dragRef.current.active = false;
  };

  const handleDownloadPNG = () => {
    if (!rendererRef.current) return;
    const dataUrl = rendererRef.current.domElement.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = `${(text || 'fontify-3d').toLowerCase().replace(/[^a-z0-9]+/g, '-')}-3d.png`;
    a.click();
  };

  const handleInsertToCanvas = () => {
    if (!rendererRef.current || !onAddToCanvas) return;
    onAddToCanvas(rendererRef.current.domElement.toDataURL('image/png'));
    onClose();
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="threed-modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2><Sparkles size={18} /> 3D Typography Effects</h2>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <button
              className="btn btn-secondary btn-sm"
              onClick={() => setPreviewBg((b) => (b === 'checker' ? 'dark' : 'checker'))}
            >
              {previewBg === 'checker' ? 'Dark Preview' : 'Checkerboard'}
            </button>
            <button className="modal-close" onClick={onClose} aria-label="Close"><X size={20} /></button>
          </div>
        </div>

        <div className="threed-body">
          {webglError ? (
            <div className="threed-preview-stage" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24, textAlign: 'center' }}>
              WebGL is not supported on this device. 2D typography editing remains fully available.
            </div>
          ) : (
            <div
              className={`threed-preview-stage ${previewBg === 'dark' ? 'dark-bg' : ''}`}
              ref={mountRef}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerLeave={handlePointerUp}
              title="Drag to rotate 3D text"
            />
          )}

          <div className="threed-controls">
            <div className="prop-group">
              <label>3D Text</label>
              <input type="text" value={text} onChange={(e) => setText(e.target.value)} />
            </div>

            <div className="prop-group">
              <label>Material Preset</label>
              <div className="threed-preset-grid">
                {MATERIAL_PRESETS.map((p) => (
                  <button
                    key={p.id}
                    className={`preset-btn ${presetId === p.id ? 'active' : ''}`}
                    onClick={() => applyPreset(p)}
                  >
                    <strong>{p.name}</strong>
                  </button>
                ))}
              </div>
            </div>

            <div className="prop-group">
              <label>Studio Lighting</label>
              <div className="btn-group" style={{ gridTemplateColumns: 'repeat(3, 1fr)' }}>
                {LIGHTING_PRESETS.map((l) => (
                  <button
                    key={l.id}
                    className={lightingId === l.id ? 'active' : ''}
                    onClick={() => setLightingId(l.id)}
                  >
                    {l.name}
                  </button>
                ))}
              </div>
            </div>

            <div className="prop-group">
              <label>Cyan, Aqua &amp; Pastel Colors</label>
              <div className="color-swatches">
                {COLOR_PRESETS.map((c) => (
                  <button
                    key={c.hex}
                    className={`swatch ${color === c.hex ? 'active' : ''}`}
                    style={{ backgroundColor: c.hex }}
                    title={c.name}
                    onClick={() => setColor(c.hex)}
                  />
                ))}
                <input type="color" value={color} onChange={(e) => setColor(e.target.value)} />
              </div>
            </div>

            <div className="prop-row-2">
              <div className="prop-group">
                <label>Depth ({depth})</label>
                <input type="range" min={4} max={45} value={depth} onChange={(e) => setDepth(Number(e.target.value))} />
              </div>
              <div className="prop-group">
                <label>Transparency ({Math.round(transmission * 100)}%)</label>
                <input type="range" min={0} max={1} step={0.02} value={transmission} onChange={(e) => setTransmission(Number(e.target.value))} />
              </div>
            </div>

            <div className="prop-row-2">
              <div className="prop-group">
                <label>Roughness ({roughness.toFixed(2)})</label>
                <input type="range" min={0.01} max={0.6} step={0.01} value={roughness} onChange={(e) => setRoughness(Number(e.target.value))} />
              </div>
              <div className="prop-group">
                <label>Glossiness ({Math.round(clearcoat * 100)}%)</label>
                <input type="range" min={0} max={1} step={0.05} value={clearcoat} onChange={(e) => setClearcoat(Number(e.target.value))} />
              </div>
            </div>

            <div className="threed-actions">
              <button className="btn btn-secondary" onClick={handleDownloadPNG}>
                <Download size={16} /> Transparent PNG
              </button>
              <button className="btn btn-primary" onClick={handleInsertToCanvas}>
                <Layers size={16} /> Add to Canvas
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
