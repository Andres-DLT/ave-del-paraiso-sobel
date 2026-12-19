// Cálculo de cada cuadro: muestrea la fuente con la brisa y el viento, pasa por cv2.Sobel y
// actualiza el lienzo, la lupa, los datos del reproductor y el código.
import {
  computeSobelAsciiGrid,
  extractCroppedImageCanvas,
  KERNEL_PRESETS,
  renderProceduralStrelitziaToCanvas
} from '../sobelEngine.js';
import { renderLiveCodeDock } from './codeDock.js';
import { L } from './i18n.js';
import { isCompactLayout } from './layout.js';
import { drawAsciiGridToCanvas, renderPipPreview, renderSelectablePre } from './renderer.js';
import { state } from './state.js';
import { resolveInspectedCell, updateXRayMagnifierLens } from './xray.js';

let proceduralRawCanvas = null;
let proceduralCroppedCanvas = null;

// Dibuja la flor cinética 2D en la fase dada y devuelve el lienzo recortado listo para cv2.Sobel
export function renderProceduralFrame(breezePhase, bloomFactor) {
  if (!proceduralRawCanvas) proceduralRawCanvas = document.createElement('canvas');
  if (!proceduralCroppedCanvas) proceduralCroppedCanvas = document.createElement('canvas');
  renderProceduralStrelitziaToCanvas(proceduralRawCanvas, breezePhase, bloomFactor);
  return extractCroppedImageCanvas(proceduralRawCanvas, proceduralCroppedCanvas);
}

export function updateStatsAndHud() {
  if (!state.gridData) return;
  const { stats, cols, rows } = state.gridData;

  const dimLabel = document.getElementById('terminal-dim-label');
  if (dimLabel) dimLabel.textContent = `${cols}×${rows}`;

  const ratioEl = document.getElementById('stat-edge-ratio');
  if (ratioEl) ratioEl.textContent = `${stats.edgeRatio}% (${stats.edgeCount})`;

  const activeEl = document.getElementById('stat-active-cells');
  if (activeEl) activeEl.textContent = String(stats.activeCount);

  const preset = KERNEL_PRESETS[state.kernelKey] || KERNEL_PRESETS['3'];
  const summaryText = L(
    `Flor Ave del Paraíso en arte ASCII vivo (${cols} columnas por ${rows} filas), operador ${preset.label}, ${stats.activeCount} celdas activas y ${stats.edgeRatio}% de bordes direccionales.`,
    `Bird of Paradise flower in live ASCII art (${cols} columns by ${rows} rows), ${preset.label} operator, ${stats.activeCount} active cells and ${stats.edgeRatio}% directional edges.`
  );
  const canvas = document.getElementById('ascii-canvas');
  if (canvas) canvas.setAttribute('aria-label', summaryText);
}

// Parámetros de deformación (brisa, floración, viento) con los que se muestrea la fuente.
// La foto HD de la cortina se dibuja con los mismos para quedar alineada con el ASCII.
export function buildWarpOptions(breezePhaseOverride, bloomFactorOverride) {
  // La flor cinética ya se dibuja con su propio movimiento y la cámara no se deforma con la brisa
  // (solo el viento del cursor la empuja)
  const ownMotion = state.sourceType === 'procedural' || state.sourceType === 'camera';
  return {
    breezePhase: ownMotion ? null : breezePhaseOverride,
    bloomFactor: ownMotion ? 1.0 : bloomFactorOverride,
    pointerWind: state.pointerWind.active ? { ...state.pointerWind } : null
  };
}

export function computeFrameForPhase(breezePhaseOverride = null, bloomFactorOverride = 1.0) {
  if (!state.sourceCanvas) return null;

  let canvasToSample = state.sourceCanvas;
  if (state.sourceType === 'procedural' && (breezePhaseOverride !== null || bloomFactorOverride !== 1.0)) {
    canvasToSample = renderProceduralFrame(breezePhaseOverride || 0, bloomFactorOverride);
  }

  const warp = buildWarpOptions(breezePhaseOverride, bloomFactorOverride);
  const gridData = computeSobelAsciiGrid(canvasToSample, {
    cols: state.cols,
    edgeThreshold: state.edgeThreshold,
    kernelKey: state.kernelKey,
    saturationBoost: state.saturationBoost,
    contrastBoost: state.contrastBoost,
    rampKey: state.rampKey,
    viewMode: state.viewMode,
    bgCutoff: state.bgCutoff,
    background: state.background,
    ...warp,
    sourceVersion: state.sourceVersion
  });
  return { gridData, warp, sampledCanvas: canvasToSample };
}

export function recomputeAndRender(breezePhaseOverride = null, bloomFactorOverride = 1.0) {
  if (!state.sourceCanvas) return;

  if (state.sourceType === 'procedural' && (breezePhaseOverride !== null || bloomFactorOverride !== 1.0)) {
    state.sourceCanvas = renderProceduralFrame(breezePhaseOverride || 0, bloomFactorOverride);
    state.sourceVersion++;
    renderPipPreview();
  }

  const frame = computeFrameForPhase(breezePhaseOverride, bloomFactorOverride);
  state.gridData = frame?.gridData || null;
  state.gridWarp = frame?.warp || null;

  updateStatsAndHud();
  if (state.hoveredCell && state.gridData) {
    const resolved = resolveInspectedCell(
      state.hoveredCell.col,
      state.hoveredCell.row,
      Boolean(state.lastPointer?.isTouch)
    );
    if (resolved) updateXRayMagnifierLens(resolved);
  } else if (isCompactLayout()) {
    updateXRayMagnifierLens(null);
  }
  if (state.renderTarget === 'canvas') {
    drawAsciiGridToCanvas();
  } else {
    renderSelectablePre();
  }
  renderLiveCodeDock();
}
