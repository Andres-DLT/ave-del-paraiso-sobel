// Dibujo del arte ASCII en el lienzo: pasos de la historia, cortina Foto ↔ ASCII, ondas, polen,
// retícula del kernel, texto seleccionable y miniatura de la foto original.
import { drawWarpedSourceHD, getSampledReferenceCanvas, KERNEL_PRESETS } from '../sobelEngine.js';
import { updateGlowLayer } from './glow.js';
import { L } from './i18n.js';
import { computeAvailableCanvasHeight, isMobileViewport, liveBadgeBox } from './layout.js';
import { reducedMotion } from './preferences.js';
import { state } from './state.js';
import { zoomGeometry } from './zoom.js';

const CURTAIN_HANDLE_RADIUS = 16;
// Altura actual de las etiquetas de la cortina: se deslizan (no saltan) al bajar o subir
let curtainLabelY = null;

export function computeEffectiveCurtainRatio() {
  if (state.curtainEnabled || state.choreography === 'curtain') {
    if (state.isDraggingCurtain || state.curtainEnabled) {
      return state.curtainPos;
    }
    return 0.18 + (Math.sin(state.phase * 0.55) + 1) * 0.5 * 0.64;
  }
  if (state.choreography === 'story') {
    if (state.storyAct === 1) {
      // En el Paso 1 mostramos la foto real y la cortina va descubriendo los vectores
      return Math.max(0.18, 0.92 - state.storyActProgress * 0.55);
    }
    if (state.storyAct === 5 && state.storyActProgress > 0.35) {
      // En el Paso 5 hacemos un barrido suave de cortina Rayos X para comparar Foto vs ASCII
      const subT = (state.storyActProgress - 0.35) / 0.65;
      return Math.sin(subT * Math.PI) * 0.58;
    }
  }
  return 0;
}

export function drawAsciiGridToCanvas() {
  if (!state.gridData) return;
  const { grid, cols, rows } = state.gridData;

  const canvas = document.getElementById('ascii-canvas');
  if (!canvas) return;

  const mobile = isMobileViewport();
  const padX = mobile ? 6 : 10;
  const padY = mobile ? 6 : 10;

  const wrapper = document.getElementById('ascii-viewport-wrapper');
  const availW = wrapper && wrapper.clientWidth > 120 ? wrapper.clientWidth - (mobile ? 12 : 28) : 960;

  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const defaultCharW = cols > 110 ? 7.2 : cols > 85 ? 8.6 : 10.2;
  // En pantallas muy bajas (iPhone SE) la flor puede encoger un poco más para que el reproductor quepa
  const minCharFloor = mobile && state.mobileTab !== 'escena' ? 1.5 : mobile && window.innerHeight < 620 ? 2.1 : 2.6;
  const maxFitCharW = Math.max(minCharFloor, (availW - padX * 2) / cols);
  const availH = computeAvailableCanvasHeight();
  const maxFitByHeight = Math.max(minCharFloor, (availH - padY * 2) / rows / 1.92);
  const baseCharW = Math.min(defaultCharW, maxFitCharW, maxFitByHeight);
  const baseCharH = baseCharW * 1.92;

  const logicalW = Math.ceil(cols * baseCharW + padX * 2);
  const logicalH = Math.ceil(rows * baseCharH + padY * 2);

  const targetW = Math.round(logicalW * dpr);
  const targetH = Math.round(logicalH * dpr);
  if (canvas.width !== targetW) canvas.width = targetW;
  if (canvas.height !== targetH) canvas.height = targetH;
  canvas.style.width = `${logicalW}px`;
  canvas.style.height = `${logicalH}px`;

  const ctx = canvas.getContext('2d');
  ctx.save();
  ctx.scale(dpr, dpr);

  // Fondo transparente: la flor flota sobre el brillo ambiental del escenario
  ctx.clearRect(0, 0, logicalW, logicalH);

  // Rectángulo visible de la flor (sin zoom) y rejilla dibujada: con zoom la rejilla es más grande
  // y se desplaza según el foco, pero el lienzo, la cortina y sus etiquetas siguen en lo visible.
  const geo = zoomGeometry({
    padX,
    padY,
    cols,
    rows,
    charW: baseCharW,
    charH: baseCharH,
    zoom: state.zoom,
    focusX: state.zoomFocus.x,
    focusY: state.zoomFocus.y
  });
  const { view } = geo;
  const zoomed = geo.zoom > 1;
  const gridX = geo.x;
  const gridY = geo.y;
  const cellW = geo.charW;
  const cellH = geo.charH;
  const innerW = geo.w;
  const innerH = geo.h;

  const refCanvas = getSampledReferenceCanvas() || state.sourceCanvas;
  const curtainRatio = computeEffectiveCurtainRatio();
  const splitX = curtainRatio > 0.01 ? view.x + view.w * curtainRatio : -1;

  // Con zoom, la flor no se sale del rectángulo visible
  if (zoomed) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(view.x, view.y, view.w, view.h);
    ctx.clip();
  }

  // Foto de referencia a resolución completa (con la misma brisa que el ASCII); si no hay fuente, la muestreada
  const drawReferencePhoto = () => {
    const hdOk = drawReferencePhotoHD(
      ctx,
      gridX,
      gridY,
      innerW,
      innerH,
      state.gridData,
      state.sourceCanvas,
      state.gridWarp,
      state.sourceVersion
    );
    if (!hdOk) {
      ctx.drawImage(refCanvas, gridX, gridY, innerW, innerH);
    }
  };

  // En los pasos 2 y 3 mostramos una silueta tenue de la foto real de fondo para que se entienda dónde cae cada borde
  if (refCanvas && state.choreography === 'story' && (state.storyAct === 2 || state.storyAct === 3)) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(gridX, gridY, innerW, innerH);
    ctx.clip();
    ctx.globalAlpha = 0.26;
    drawReferencePhoto();
    ctx.restore();
  }

  // Si la cortina Foto Original <-> ASCII está activa, dibujar la foto HD en el lado izquierdo
  if (refCanvas && splitX > view.x + 2) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(view.x, view.y, splitX - view.x, view.h);
    ctx.clip();
    drawReferencePhoto();

    // Superponer vectores direccionales tenues en la franja cercana a la cortina para conectar Foto -> Sobel
    const vectorBandLeft = Math.max(view.x, splitX - cellW * 7);
    ctx.font = `700 ${Math.max(7, Math.round(cellH * 0.78))}px "JetBrains Mono", monospace`;
    ctx.textBaseline = 'top';
    for (let y = 0; y < rows; y += 2) {
      const row = grid[y];
      const py = gridY + y * cellH;
      for (let x = 0; x < cols; x += 2) {
        const px = gridX + x * cellW;
        if (px >= vectorBandLeft && px < splitX - 2) {
          const cell = row[x];
          if (cell.isEdge && cell.arrowChar !== ' ') {
            ctx.fillStyle = 'rgba(253, 224, 71, 0.9)';
            ctx.fillText(cell.arrowChar, px, py);
          }
        }
      }
    }
    ctx.restore();
  }

  ctx.font = `600 ${Math.max(6, Math.round(cellH * 0.82))}px "JetBrains Mono", ui-monospace, monospace`;
  ctx.textBaseline = 'top';

  // Pulso bioluminiscente viajando por las nervaduras desde el corazón de la espata
  const centerCol = cols * 0.44;
  const centerRow = rows * 0.52;
  const maxDist = Math.hypot(cols, rows) * 0.85;
  const pulseRadius = (state.phase * 16) % maxDist;
  const pulseStrength = state.choreography === 'pulse' ? 115 : 65;

  for (let y = 0; y < rows; y++) {
    const row = grid[y];
    const py = gridY + y * cellH;
    // Con zoom solo se dibujan las celdas que caen en lo visible
    if (zoomed && (py + cellH < view.y || py > view.y + view.h)) continue;

    for (let x = 0; x < cols; x++) {
      const px = gridX + x * cellW;
      if (zoomed && (px + cellW < view.x || px > view.x + view.w)) continue;
      if (splitX > view.x && px < splitX - cellW * 0.45) {
        continue;
      }

      const cell = row[x];
      if (cell.char === ' ' && cell.edgeChar === ' ') continue;

      let ch = cell.char;
      let r = cell.r;
      let g = cell.g;
      let b = cell.b;

      // Filtrado pedagógico según el Paso activo en Modo Historia
      if (state.choreography === 'story') {
        if (state.storyAct === 2) {
          // Paso 2: Solo derivada horizontal Gx -> bordes verticales '|'
          const scanCol = cols * (0.1 + 0.9 * state.storyActProgress);
          if (x > scanCol) continue;
          if (Math.abs(cell.gx) >= 36 && (cell.edgeChar === '|' || Math.abs(cell.gx) >= Math.abs(cell.gy))) {
            ch = '|';
            r = 255;
            g = 152;
            b = 46;
          } else {
            ch = '·';
            r = Math.trunc(r * 0.25);
            g = Math.trunc(g * 0.25);
            b = Math.trunc(b * 0.25);
          }
        } else if (state.storyAct === 3) {
          // Paso 3: Solo derivada vertical Gy -> bordes horizontales '-'
          const scanRow = rows * (0.1 + 0.9 * state.storyActProgress);
          if (y > scanRow) continue;
          if (Math.abs(cell.gy) >= 36 && (cell.edgeChar === '-' || Math.abs(cell.gy) > Math.abs(cell.gx))) {
            ch = '-';
            r = 76;
            g = 175;
            b = 255;
          } else {
            ch = '·';
            r = Math.trunc(r * 0.25);
            g = Math.trunc(g * 0.25);
            b = Math.trunc(b * 0.25);
          }
        } else if (state.storyAct === 4) {
          // Paso 4: Brújula de ángulos: flechas ∇I (→ ↗ ↑) transformándose en trazos tangentes (/ | \ -)
          if (cell.edgeChar === ' ') continue;
          const morphX = cols * state.storyActProgress;
          if (x < morphX) {
            ch = cell.edgeChar;
            r = Math.min(255, r + 30);
            g = Math.min(255, g + 30);
            b = Math.min(255, b + 30);
          } else {
            ch = cell.arrowChar || cell.edgeChar;
            r = 253;
            g = 224;
            b = 71;
          }
        }
      }

      // Ondas de choque interactivas al hacer clic sobre la flor
      for (let s = 0; s < state.shockwaves.length; s++) {
        const sw = state.shockwaves[s];
        const d = Math.hypot(x - sw.col, y - sw.row);
        const diff = Math.abs(d - sw.radius);
        if (diff < 3.5) {
          const wFactor = 1 - diff / 3.5;
          if (cell.edgeChar !== ' ') {
            ch = cell.arrowChar || cell.edgeChar;
          }
          r = Math.min(255, Math.round(r + 120 * wFactor));
          g = Math.min(255, Math.round(g + 110 * wFactor));
          b = Math.min(255, Math.round(b + 140 * wFactor));
        }
      }

      // Pulso bioluminiscente periódico por las nervaduras de los pétalos
      if (cell.isEdge) {
        const distFromHub = Math.hypot(x - centerCol, y - centerRow);
        const ringDiff = Math.abs(distFromHub - pulseRadius);
        if (ringDiff < 3.4) {
          const boost = (1 - ringDiff / 3.4) * pulseStrength;
          r = Math.min(255, Math.round(r + boost));
          g = Math.min(255, Math.round(g + boost * 0.9));
          b = Math.min(255, Math.round(b + boost));
        }
      }

      if (ch === ' ') continue;
      ctx.fillStyle = `rgb(${r}, ${g}, ${b})`;
      ctx.fillText(ch, px, py);
    }
  }

  // Dibujar partículas bioluminiscentes de polen ASCII flotando desde la cresta
  if (state.pollenParticles.length > 0) {
    ctx.font = `700 ${Math.max(9, Math.round(cellH * 0.92))}px "JetBrains Mono", monospace`;
    for (let i = 0; i < state.pollenParticles.length; i++) {
      const p = state.pollenParticles[i];
      const px = gridX + p.x * innerW;
      const py = gridY + p.y * innerH;
      if (px < splitX + 6) continue;
      const alpha = 0.45 + 0.55 * Math.sin(state.phase * 2.4 + p.phase);
      ctx.fillStyle = `rgba(${p.rgb[0]}, ${p.rgb[1]}, ${p.rgb[2]}, ${alpha.toFixed(2)})`;
      ctx.fillText(p.glyph, px, py);
    }
  }

  // Retícula de inspección del kernel Sobel al pasar el cursor
  if (state.hoveredCell) {
    const { col, row } = state.hoveredCell;
    const preset = KERNEL_PRESETS[state.kernelKey] || KERNEL_PRESETS['3'];
    const kDim = preset.size || 3;
    const kHalf = (kDim - 1) >> 1;
    if (col >= 0 && col < cols && row >= 0 && row < rows) {
      const rx = gridX + (col - kHalf) * cellW - 1;
      const ry = gridY + (row - kHalf) * cellH - 1;
      ctx.strokeStyle = 'rgba(250, 204, 46, 0.9)';
      ctx.lineWidth = 1.4;
      ctx.strokeRect(rx, ry, cellW * kDim + 2, cellH * kDim + 2);
    }
  }

  if (zoomed) ctx.restore();

  // Dibujar línea divisoria y tirador de la Cortina Interactiva Foto <-> ASCII
  const curtainVisible = splitX > view.x + 4 && splitX < view.x + view.w - 4;
  if (curtainVisible) {
    const grad = ctx.createLinearGradient(0, view.y, 0, view.y + view.h);
    grad.addColorStop(0, 'rgba(250, 122, 37, 0.2)');
    grad.addColorStop(0.5, 'rgba(250, 204, 46, 0.98)');
    grad.addColorStop(1, 'rgba(59, 130, 246, 0.2)');
    ctx.strokeStyle = grad;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(splitX, view.y);
    ctx.lineTo(splitX, view.y + view.h);
    ctx.stroke();

    // Etiquetas "FOTO HD" (o "CÁMARA") | "ASCII Sobel"
    ctx.font = `700 11px "JetBrains Mono", monospace`;
    ctx.textBaseline = 'middle';
    const showLeftLabel = splitX > view.x + 95;
    const showRightLabel = splitX < view.x + view.w - 125;
    // Si la insignia EN VIVO taparía alguna etiqueta, las dos bajan juntas justo debajo de ella
    const topY = view.y + 10;
    let targetLabelY = topY;
    const badge = state.sourceType === 'camera' ? liveBadgeBox : null;
    if (badge) {
      const overlaps = (x0, x1) => x0 < badge.right + 6 && x1 > badge.left - 6 && topY < badge.bottom + 4;
      if (
        (showLeftLabel && overlaps(splitX - 78, splitX - 8)) ||
        (showRightLabel && overlaps(splitX + 8, splitX + 104))
      ) {
        targetLabelY = Math.round(badge.bottom + 6);
      }
    }
    const easeLabels = state.motionPlaying && !reducedMotion && curtainLabelY !== null;
    curtainLabelY = easeLabels ? curtainLabelY + (targetLabelY - curtainLabelY) * 0.22 : targetLabelY;
    if (Math.abs(curtainLabelY - targetLabelY) < 0.5) curtainLabelY = targetLabelY;
    const labelY = Math.round(curtainLabelY);
    if (showLeftLabel) {
      ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
      ctx.fillRect(splitX - 78, labelY, 70, 22);
      ctx.strokeStyle = 'rgba(250, 204, 46, 0.6)';
      ctx.lineWidth = 1;
      ctx.strokeRect(splitX - 78, labelY, 70, 22);
      ctx.fillStyle = '#fde047';
      ctx.fillText(
        state.sourceType === 'camera' ? L('CÁMARA', 'CAMERA') : L('FOTO HD', 'HD PHOTO'),
        splitX - 68,
        labelY + 11
      );
    }
    if (showRightLabel) {
      ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
      ctx.fillRect(splitX + 8, labelY, 96, 22);
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.6)';
      ctx.lineWidth = 1;
      ctx.strokeRect(splitX + 8, labelY, 96, 22);
      ctx.fillStyle = '#38bdf8';
      ctx.fillText('ASCII Sobel', splitX + 16, labelY + 11);
    }

    // Tirador central circular (arrastrable siempre que la cortina esté visible)
    const handleY = view.y + view.h * 0.5;
    const handleR = CURTAIN_HANDLE_RADIUS;
    if (!state.curtainHintSeen && (state.choreography === 'curtain' || state.curtainEnabled)) {
      const pulseT = (performance.now() % 1400) / 1400;
      ctx.beginPath();
      ctx.arc(splitX, handleY, handleR + 4 + pulseT * 16, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(250, 204, 21, ${(0.75 * (1 - pulseT)).toFixed(2)})`;
      ctx.lineWidth = 2.5;
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.arc(splitX, handleY, handleR, 0, Math.PI * 2);
    ctx.fillStyle = state.isDraggingCurtain ? '#facc15' : '#0f172a';
    ctx.fill();
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 2.2;
    ctx.stroke();
    ctx.fillStyle = state.isDraggingCurtain ? '#0f172a' : '#fde047';
    ctx.font = '800 14px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText('↔', splitX, handleY + 0.5);
    ctx.textAlign = 'start';
  }
  canvas.dataset.splitX = String(curtainVisible ? splitX : -1);
  canvas.dataset.handleY = String(view.y + view.h * 0.5);

  ctx.restore();

  updateGlowLayer(canvas, splitX > view.x + 2 ? splitX : -1, dpr, cellW);

  canvas.dataset.charW = String(baseCharW);
  canvas.dataset.charH = String(baseCharH);
  canvas.dataset.padX = String(padX);
  canvas.dataset.padY = String(padY);
}

export function renderSelectablePre() {
  const pre = document.getElementById('ascii-pre');
  if (!pre || !state.gridData) return;

  const htmlRows = state.gridData.grid.map(row =>
    row
      .map(c => {
        if (c.char === ' ') return ' ';
        const safeChar = c.char === '<' ? '&lt;' : c.char === '>' ? '&gt;' : c.char === '&' ? '&amp;' : c.char;
        return `<span style="color:rgb(${c.r},${c.g},${c.b})">${safeChar}</span>`;
      })
      .join('')
  );
  pre.innerHTML = htmlRows.join('\n');
}

export function drawReferencePhotoHD(ctx, x, y, w, h, gridData, sourceCanvas, warp, sourceKey = null) {
  if (!gridData || !sourceCanvas || !warp) return false;
  drawWarpedSourceHD(ctx, sourceCanvas, x, y, w, h, { cols: gridData.cols, rows: gridData.rows, ...warp, sourceKey });
  return true;
}

export function renderPipPreview() {
  const pipCanvas = document.getElementById('pip-canvas');
  if (!pipCanvas || !state.sourceCanvas) return;
  // La cámara se actualiza muchas veces por segundo: su miniatura se dibuja a 240 px de ancho
  const scale = state.sourceType === 'camera' ? Math.min(1, 240 / state.sourceCanvas.width) : 1;
  const w = Math.max(1, Math.round(state.sourceCanvas.width * scale));
  const h = Math.max(1, Math.round(state.sourceCanvas.height * scale));
  if (pipCanvas.width !== w) pipCanvas.width = w;
  if (pipCanvas.height !== h) pipCanvas.height = h;
  pipCanvas.getContext('2d').drawImage(state.sourceCanvas, 0, 0, w, h);
}
