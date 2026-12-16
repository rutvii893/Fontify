import React, { useEffect, useRef, useState } from 'react';
import { useTheme } from '../context/ThemeContext';

function hexToRgbNorm(hex) {
  const clean = hex.replace('#', '');
  const num = parseInt(clean, 16);
  return [(num >> 16) / 255, ((num >> 8) & 255) / 255, (num & 255) / 255];
}

export default function ShaderBackground({ className = '' }) {
  const canvasRef = useRef(null);
  const mouseRef = useRef({ x: 0.5, y: 0.5 });
  const { theme, palette } = useTheme();
  const [webglFailed, setWebglFailed] = useState(false);

  useEffect(() => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      setWebglFailed(true);
      return;
    }

    const canvas = canvasRef.current;
    if (!canvas) return;
    const gl = canvas.getContext('webgl', { alpha: true, antialias: false });
    if (!gl) {
      setWebglFailed(true);
      return;
    }

    const vsSource = `
      attribute vec2 a_position;
      void main() {
        gl_Position = vec4(a_position, 0.0, 1.0);
      }
    `;

    const fsSource = `
      precision mediump float;
      uniform vec2 u_resolution;
      uniform float u_time;
      uniform vec2 u_mouse;
      uniform vec3 u_primary;
      uniform vec3 u_accent;
      uniform vec3 u_bg;

      void main() {
        vec2 st = gl_FragCoord.xy / u_resolution.xy;
        float dist = distance(st, u_mouse);
        float wave1 = sin(st.x * 3.5 + u_time * 0.45 + dist * 2.5) * 0.5 + 0.5;
        float wave2 = cos(st.y * 4.0 - u_time * 0.35 + st.x * 2.0) * 0.5 + 0.5;
        float blend = smoothstep(0.0, 1.0, wave1 * 0.55 + wave2 * 0.45);
        vec3 color = mix(u_bg, mix(u_primary, u_accent, wave2), blend * 0.32);
        float cursorGlow = smoothstep(0.45, 0.0, dist) * 0.18;
        color += u_primary * cursorGlow;
        gl_FragColor = vec4(color, 1.0);
      }
    `;

    const compile = (type, src) => {
      const s = gl.createShader(type);
      gl.shaderSource(s, src);
      gl.compileShader(s);
      return s;
    };

    const program = gl.createProgram();
    gl.attachShader(program, compile(gl.VERTEX_SHADER, vsSource));
    gl.attachShader(program, compile(gl.FRAGMENT_SHADER, fsSource));
    gl.linkProgram(program);
    gl.useProgram(program);

    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
      gl.STATIC_DRAW
    );

    const posLoc = gl.getAttribLocation(program, 'a_position');
    gl.enableVertexAttribArray(posLoc);
    gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);

    const uRes = gl.getUniformLocation(program, 'u_resolution');
    const uTime = gl.getUniformLocation(program, 'u_time');
    const uMouse = gl.getUniformLocation(program, 'u_mouse');
    const uPrimary = gl.getUniformLocation(program, 'u_primary');
    const uAccent = gl.getUniformLocation(program, 'u_accent');
    const uBg = gl.getUniformLocation(program, 'u_bg');

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = canvas.clientWidth * dpr;
      canvas.height = canvas.clientHeight * dpr;
      gl.viewport(0, 0, canvas.width, canvas.height);
    };
    resize();
    window.addEventListener('resize', resize);

    const onMove = (e) => {
      const rect = canvas.getBoundingClientRect();
      mouseRef.current = {
        x: (e.clientX - rect.left) / (rect.width || 1),
        y: 1.0 - (e.clientY - rect.top) / (rect.height || 1),
      };
    };
    window.addEventListener('pointermove', onMove, { passive: true });

    let rafId;
    const start = performance.now();
    const render = (now) => {
      const t = (now - start) * 0.001;
      const pRgb = hexToRgbNorm(palette.primary);
      const aRgb = hexToRgbNorm(palette.accent);
      const bgRgb = theme === 'dark' ? [0.07, 0.05, 0.13] : [0.96, 0.94, 0.99];

      gl.uniform2f(uRes, canvas.width, canvas.height);
      gl.uniform1f(uTime, t);
      gl.uniform2f(uMouse, mouseRef.current.x, mouseRef.current.y);
      gl.uniform3fv(uPrimary, pRgb);
      gl.uniform3fv(uAccent, aRgb);
      gl.uniform3fv(uBg, bgRgb);

      gl.drawArrays(gl.TRIANGLES, 0, 6);
      rafId = requestAnimationFrame(render);
    };
    rafId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', onMove);
    };
  }, [palette, theme]);

  if (webglFailed) {
    return (
      <div
        className={`shader-fallback ${className}`}
        style={{
          background:
            theme === 'dark'
              ? `radial-gradient(circle at 30% 20%, ${palette.primary}33, #120D21 70%)`
              : `radial-gradient(circle at 30% 20%, ${palette.light}, #FFFFFF 70%)`,
        }}
      />
    );
  }

  return <canvas ref={canvasRef} className={`shader-canvas ${className}`} aria-hidden="true" />;
}
