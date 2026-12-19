// Lupa Rayos X: inspecciona la celda bajo el cursor (o el dedo) y explica su carácter.
import { getSampledReferenceCanvas } from '../sobelEngine.js';
import { L } from './i18n.js';
import { invalidateCanvasLayout, isCompactLayout } from './layout.js';
import { state } from './state.js';

export function resolveInspectedCell(col, row, isTouch = false) {
  if (!state.gridData) return null;
  const { grid, cols, rows } = state.gridData;
  const c0 = Math.max(0, Math.min(cols - 1, col));
  const r0 = Math.max(0, Math.min(rows - 1, row));
  const direct = grid[r0][c0];
  if (direct.char !== ' ' || direct.edgeChar !== ' ') {
    return { col: c0, row: r0, cell: direct };
  }

  // En pantallas táctiles (dedo más ancho que un carácter), buscamos el pétalo más cercano en un radio de 3 celdas
  const maxRadius = isTouch ? 3 : 1;
  let best = null;
  let bestDist = Infinity;
  for (let dy = -maxRadius; dy <= maxRadius; dy++) {
    const rr = r0 + dy;
    if (rr < 0 || rr >= rows) continue;
    for (let dx = -maxRadius; dx <= maxRadius; dx++) {
      const cc = c0 + dx;
      if (cc < 0 || cc >= cols) continue;
      const cand = grid[rr][cc];
      if (cand.char !== ' ' || cand.edgeChar !== ' ') {
        const d = dx * dx + dy * dy - (cand.isEdge ? 0.35 : 0);
        if (d < bestDist) {
          bestDist = d;
          best = { col: cc, row: rr, cell: cand };
        }
      }
    }
  }
  return best || { col: c0, row: r0, cell: direct };
}

function getDefaultSampleCell() {
  if (!state.gridData) return null;
  const { cols, rows } = state.gridData;
  return resolveInspectedCell(Math.round(cols * 0.46), Math.round(rows * 0.44), true);
}

function positionXRayLens(card) {
  const wrapper = document.getElementById('ascii-viewport-wrapper');
  const p = state.lastPointer;
  const shouldDock = Boolean(!p || p.isTouch || isCompactLayout());
  card.classList.toggle('is-docked', shouldDock);
  if (shouldDock || !wrapper) {
    card.style.left = '';
    card.style.top = '';
    return;
  }

  const wRect = wrapper.getBoundingClientRect();
  const cardW = card.offsetWidth || 248;
  const cardH = card.offsetHeight || 120;
  const gap = 22;
  const px = p.clientX - wRect.left;
  const py = p.clientY - wRect.top;

  // Por defecto a la derecha y abajo del cursor; si no cabe, cambia de lado
  let left = px + gap;
  if (left + cardW > wRect.width - 8) left = px - gap - cardW;
  let top = py + gap;
  if (top + cardH > wRect.height - 8) top = py - gap - cardH;

  left = Math.max(8, Math.min(wRect.width - cardW - 8, left));
  top = Math.max(8, Math.min(wRect.height - cardH - 8, top));
  card.style.left = `${Math.round(left)}px`;
  card.style.top = `${Math.round(top)}px`;
}

export function updateXRayMagnifierLens(cellInfo) {
  const card = document.getElementById('xray-lens-card');
  if (!card) return;

  const compact = isCompactLayout() || Boolean(state.lastPointer?.isTouch);
  const targetInfo = cellInfo || (compact ? getDefaultSampleCell() : null);

  const wasInFlow = card.classList.contains('is-docked') && !card.hidden;
  if (!targetInfo) {
    card.hidden = true;
    document.getElementById('ascii-viewport-wrapper')?.classList.remove('is-inspecting');
    if (wasInFlow) invalidateCanvasLayout();
    return;
  }

  card.hidden = false;
  positionXRayLens(card);
  if (wasInFlow !== card.classList.contains('is-docked')) invalidateCanvasLayout();
  const { col, row, cell } = targetInfo;
  const isPromptState = !cellInfo && compact;
  // En móvil el subtítulo y la lupa comparten franja: la lupa solo aparece mientras se inspecciona
  document.getElementById('ascii-viewport-wrapper')?.classList.toggle('is-inspecting', !isPromptState);
  const coordEl = document.getElementById('xray-coord-label');
  const arrowEl = document.getElementById('xray-arrow-char');
  const edgeEl = document.getElementById('xray-edge-char');
  const angleEl = document.getElementById('xray-angle-text');
  const explainEl = document.getElementById('xray-plain-explain');

  const displayChar = cell.char !== ' ' ? cell.char : cell.edgeChar !== ' ' ? cell.edgeChar : '·';
  const displayColor = cell.char !== ' ' || cell.edgeChar !== ' ' ? `rgb(${cell.r}, ${cell.g}, ${cell.b})` : '#94a3b8';

  if (coordEl) {
    coordEl.textContent = isPromptState
      ? L('Desliza sobre la flor', 'Slide over the flower')
      : `${L('celda', 'cell')} (${col}, ${row})`;
  }
  if (arrowEl) {
    arrowEl.textContent = cell.arrowChar !== ' ' ? cell.arrowChar : '•';
    arrowEl.style.color = displayColor;
  }
  if (edgeEl) {
    edgeEl.textContent = displayChar;
    edgeEl.style.color = displayColor;
  }
  if (angleEl) {
    angleEl.textContent = `Gx:${cell.gx}  Gy:${cell.gy}  θ:${cell.angle}°`;
  }
  if (explainEl) {
    if (isPromptState) {
      explainEl.textContent = L(
        'Toca o arrastra el dedo por los pétalos para inspeccionar y crear viento',
        'Tap or drag your finger across the petals to inspect them and make wind'
      );
    } else if (cell.isEdge) {
      const dirDesc =
        cell.edgeChar === '|'
          ? L('Borde vertical', 'Vertical edge')
          : cell.edgeChar === '-'
            ? L('Borde horizontal', 'Horizontal edge')
            : L('Borde diagonal', 'Diagonal edge');
      explainEl.textContent = `${dirDesc} (|G|=${cell.mag}) → ${L('traza', 'draws')} '${cell.edgeChar}'`;
    } else if (cell.char !== ' ') {
      explainEl.textContent = L(
        `Interior de pétalo (luz=${cell.lum}) → sombrea '${cell.char}'`,
        `Inside a petal (light=${cell.lum}) → shades '${cell.char}'`
      );
    } else {
      const bgName =
        state.background === 'light' ? L('Fondo claro', 'Light background') : L('Fondo oscuro', 'Dark background');
      explainEl.textContent = `${bgName} (|G|=${cell.mag}) → ${L('toca un pétalo', 'tap a petal')}`;
    }
  }

  // Dibujar parche 7x7 de la foto real con el vector gradiente encima
  const patchCanvas = document.getElementById('xray-patch-canvas');
  const refCanvas = getSampledReferenceCanvas() || state.sourceCanvas;
  if (patchCanvas && refCanvas && state.gridData) {
    const pCtx = patchCanvas.getContext('2d');
    const pw = patchCanvas.width;
    const ph = patchCanvas.height;
    pCtx.fillStyle = '#04060a';
    pCtx.fillRect(0, 0, pw, ph);

    pCtx.imageSmoothingEnabled = false;
    const sx = Math.max(0, col - 3);
    const sy = Math.max(0, row - 3);
    pCtx.drawImage(refCanvas, sx, sy, 7, 7, 0, 0, pw, ph);

    // Cuadrícula y celda central
    pCtx.strokeStyle = 'rgba(250, 204, 46, 0.85)';
    pCtx.lineWidth = 1.5;
    const cellPx = pw / 7;
    pCtx.strokeRect(cellPx * 3, cellPx * 3, cellPx, cellPx);
  }
}

// El detalle de la celda bajo el cursor vive en la Lupa Rayos X
export function updateHoverHud(cellInfo) {
  updateXRayMagnifierLens(cellInfo);
}
