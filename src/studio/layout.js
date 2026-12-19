// Medidas del escenario: cuánto espacio queda para el lienzo ASCII en cada pantalla.
import { state } from './state.js';

export function isCompactLayout() {
  return window.matchMedia?.('(max-width: 1080px)').matches;
}

export function isMobileViewport() {
  return window.matchMedia?.('(max-width: 720px)').matches;
}

// Medidas del escenario que no cambian cuadro a cuadro: se recalculan al redimensionar, al cargar
// las fuentes o cuando cambian las barras, nunca al pasar el cursor ni en cada cuadro.
let canvasLayout = null;

// Esquina que ocupa la insignia EN VIVO, en coordenadas del lienzo: las etiquetas de la cortina
// que caerían debajo de ella bajan para no quedar tapadas. Se mide al mostrarla y al redimensionar.
export let liveBadgeBox = null;

export function invalidateCanvasLayout() {
  canvasLayout = null;
  measureLiveBadge();
}

export function measureLiveBadge() {
  const badge = document.getElementById('live-camera-badge');
  const canvas = document.getElementById('ascii-canvas');
  if (!badge || badge.hidden || !canvas || !canvas.offsetWidth) {
    liveBadgeBox = null;
    return;
  }
  // Si el CSS encoge el lienzo (max-width), pasamos de píxeles de pantalla a píxeles del lienzo
  const k = (parseFloat(canvas.style.width) || canvas.offsetWidth) / canvas.offsetWidth;
  liveBadgeBox = {
    left: (badge.offsetLeft - canvas.offsetLeft) * k,
    right: (badge.offsetLeft + badge.offsetWidth - canvas.offsetLeft) * k,
    top: (badge.offsetTop - canvas.offsetTop) * k,
    bottom: (badge.offsetTop + badge.offsetHeight - canvas.offsetTop) * k
  };
}

function visibleHeight(el) {
  // getClientRects() también cuenta los elementos fijos (las pestañas de móvil), que no tienen offsetParent
  return el && !el.hidden && el.getClientRects().length > 0 ? el.offsetHeight : 0;
}

function measureCanvasLayout() {
  const wrapper = document.getElementById('ascii-viewport-wrapper');
  const frame = document.getElementById('ascii-canvas-frame');
  if (!wrapper || !frame || frame.hidden || frame.offsetHeight === 0) return null;

  // Todo lo que ocupa el escenario aparte de la flor: márgenes, barra flotante, subtítulo y la
  // lupa acoplada (táctil y pantallas medianas). Se suma pieza por pieza, no con la altura del
  // contenedor, porque en pantalla completa el contenedor se estira y ese espacio libre no cuenta.
  const cs = getComputedStyle(wrapper);
  const gap = parseFloat(cs.rowGap) || 0;
  const lens = document.getElementById('xray-lens-card');
  const parts = [
    visibleHeight(document.getElementById('stage-control-bar')),
    visibleHeight(document.getElementById('story-explainer-banner')),
    lens && lens.classList.contains('is-docked') && visibleHeight(lens)
      ? visibleHeight(lens) + (parseFloat(getComputedStyle(lens).marginTop) || 0)
      : 0
  ].filter(h => h > 0);
  const stageChrome =
    (parseFloat(cs.paddingTop) || 0) +
    (parseFloat(cs.paddingBottom) || 0) +
    wrapper.clientTop * 2 +
    parts.reduce((sum, h) => sum + h + gap, 0);

  return {
    top: wrapper.getBoundingClientRect().top + (state.immersive ? 0 : window.scrollY),
    stageChrome,
    playerH: visibleHeight(document.getElementById('story-player')),
    noteH: visibleHeight(document.getElementById('code-plain-explainer')),
    tabbarH: visibleHeight(document.getElementById('mobile-tabbar'))
  };
}

// Altura disponible para el lienzo ASCII. En escritorio la flor ocupa la pantalla desde su
// posición hasta dejar visible el reproductor; en pantalla completa, toda la pantalla. En móvil
// se descuentan la lupa acoplada, la nota del código y las pestañas inferiores.
export function computeAvailableCanvasHeight() {
  const vh = window.innerHeight || 900;
  if (state.verticalFraming && !state.immersive) return Math.max(420, vh - 120);
  if (!canvasLayout) canvasLayout = measureCanvasLayout();
  const layout = canvasLayout;
  if (!layout) return Math.max(320, vh - 400);

  if (state.immersive) {
    return Math.max(200, vh - layout.top - layout.stageChrome - layout.playerH - 8);
  }
  if (isMobileViewport()) {
    if (state.mobileTab !== 'escena') {
      return Math.max(125, vh * 0.52 - layout.top - layout.stageChrome - 8);
    }
    return Math.max(
      190,
      vh - layout.top - layout.stageChrome - layout.playerH - layout.noteH - layout.tabbarH - 8
    );
  }
  if (isCompactLayout()) return Math.max(240, vh * 0.5);
  return Math.max(320, vh - layout.top - layout.stageChrome - layout.playerH - 12);
}
