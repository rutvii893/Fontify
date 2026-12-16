export async function exportCanvasToPNG(canvas, { filename = 'fontify-design.png', transparent = false } = {}) {
  if (!canvas) return;

  await document.fonts.ready;

  const prevBg = canvas.backgroundColor;
  if (transparent) {
    canvas.backgroundColor = null;
    canvas.renderAll();
  }

  const dataUrl = canvas.toDataURL({
    format: 'png',
    quality: 1,
    multiplier: 2,
  });

  if (transparent) {
    canvas.backgroundColor = prevBg;
    canvas.renderAll();
  }

  const link = document.createElement('a');
  link.download = filename;
  link.href = dataUrl;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

export function generateCanvasCSS(canvas, canvasSize) {
  if (!canvas) return '/* No canvas available */';

  const objects = canvas.getObjects().filter((obj) => obj.type === 'i-text' || obj.type === 'textbox' || obj.type === 'text');

  if (objects.length === 0) {
    return '/* Add text elements to the canvas to generate CSS */';
  }

  const containerCSS = `.fontify-canvas {\n  position: relative;\n  width: ${canvasSize.width}px;\n  height: ${canvasSize.height}px;\n  overflow: hidden;\n}\n`;

  const elementRules = objects.map((obj, idx) => {
    const className = `.fontify-text-${idx + 1}`;
    const left = Math.round(obj.left || 0);
    const top = Math.round(obj.top || 0);
    const fontSize = Math.round((obj.fontSize || 40) * (obj.scaleY || 1));
    const letterSpacing = obj.charSpacing ? `${(obj.charSpacing / 1000).toFixed(3)}em` : 'normal';
    const lineHeight = obj.lineHeight ? Number(obj.lineHeight).toFixed(2) : '1.20';
    const opacity = obj.opacity !== undefined ? Number(obj.opacity).toFixed(2) : '1.00';
    const angle = obj.angle ? Math.round(obj.angle) : 0;

    const lines = [
      `${className} {`,
      `  position: absolute;`,
      `  left: ${left}px;`,
      `  top: ${top}px;`,
      `  font-family: '${obj.fontFamily || 'Inter'}', sans-serif;`,
      `  font-size: ${fontSize}px;`,
      `  font-weight: ${obj.fontWeight || 400};`,
      `  color: ${obj.fill || '#30234A'};`,
      `  text-align: ${obj.textAlign || 'left'};`,
      `  letter-spacing: ${letterSpacing};`,
      `  line-height: ${lineHeight};`,
      `  opacity: ${opacity};`,
    ];

    if (obj.fontStyle === 'italic') {
      lines.push(`  font-style: italic;`);
    }
    if (obj.underline) {
      lines.push(`  text-decoration: underline;`);
    }
    if (obj.shadow) {
      const s = obj.shadow;
      lines.push(
        `  text-shadow: ${Math.round(s.offsetX || 0)}px ${Math.round(s.offsetY || 0)}px ${Math.round(s.blur || 0)}px ${s.color || 'rgba(0,0,0,0.25)'};`
      );
    }
    if (obj.stroke && obj.strokeWidth > 0) {
      lines.push(`  -webkit-text-stroke: ${obj.strokeWidth}px ${obj.stroke};`);
    }
    if (angle !== 0) {
      lines.push(`  transform: rotate(${angle}deg);`);
    }

    lines.push(`}`);
    return lines.join('\n');
  });

  return [containerCSS, ...elementRules].join('\n');
}

export function downloadCSSFile(cssText, filename = 'fontify-styles.css') {
  const blob = new Blob([cssText], { type: 'text/css;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
