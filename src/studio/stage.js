// Controles del escenario y de la página: vistas, texto seleccionable, brillo neón, pantalla
// completa, barra que se atenúa, menú Exportar, pestañas del teléfono y guía de primera visita.
import { recomputeAndRender } from './frame.js';
import { L } from './i18n.js';
import { invalidateCanvasLayout, isCompactLayout } from './layout.js';
import { isAnimating, startAnimationLoop } from './loop.js';
import {
  NEON_STORAGE_KEY,
  ONBOARDING_STORAGE_KEY,
  reducedMotion,
  safeStorageGet,
  safeStorageSet
} from './preferences.js';
import { drawAsciiGridToCanvas, renderSelectablePre } from './renderer.js';
import { scheduleAddressBarSync } from './shareLink.js';
import { state } from './state.js';
import { clampZoom } from './zoom.js';

const STAGE_IDLE_MS = 2600;

export function setViewMode(mode) {
  state.viewMode = mode;
  document.querySelectorAll('[data-view-mode]').forEach(btn => {
    const active = btn.getAttribute('data-view-mode') === mode;
    btn.classList.toggle('active', active);
    btn.setAttribute('aria-pressed', String(active));
  });
  recomputeAndRender(state.motionPlaying ? state.phase : null, state.bloomFactor);
  scheduleAddressBarSync(state);
}

export function toggleSelectableMode(forcePre) {
  const canvas = document.getElementById('ascii-canvas');
  const pre = document.getElementById('ascii-pre');
  const btn = document.getElementById('btn-toggle-selectable');

  const toPre = typeof forcePre === 'boolean' ? forcePre : state.renderTarget === 'canvas';
  state.renderTarget = toPre ? 'pre' : 'canvas';

  const frame = document.getElementById('ascii-canvas-frame');
  btn?.setAttribute('aria-pressed', String(toPre));
  if (toPre) {
    canvas.hidden = true;
    if (frame) frame.hidden = true;
    pre.hidden = false;
    btn?.classList.add('active');
    renderSelectablePre();
  } else {
    canvas.hidden = false;
    if (frame) frame.hidden = false;
    pre.hidden = true;
    btn?.classList.remove('active');
    invalidateCanvasLayout();
    drawAsciiGridToCanvas();
    if (state.motionPlaying) startAnimationLoop();
  }
}

export function setExportMenuOpen(open) {
  const menu = document.getElementById('export-menu');
  const btn = document.getElementById('btn-export-menu');
  if (!menu || !btn) return;
  menu.hidden = !open;
  btn.setAttribute('aria-expanded', String(open));
  if (open) menu.querySelector('.menu-item')?.focus();
}

export function setMobileTab(tab) {
  state.mobileTab = tab;
  const workspace = document.getElementById('studio-workspace');
  if (workspace) workspace.dataset.mobileTab = tab;
  document.querySelectorAll('.mobile-tab[data-mobile-tab]').forEach(btn => {
    const isActive = btn.getAttribute('data-mobile-tab') === tab;
    btn.classList.toggle('active', isActive);
    btn.setAttribute('aria-pressed', String(isActive));
  });
  invalidateCanvasLayout();
  drawAsciiGridToCanvas();
  if (tab !== 'escena' && isCompactLayout()) {
    // Lleva la flor arriba para que se vea mientras se ajusta en el panel inferior
    document
      .getElementById('sobel-split-stage')
      ?.scrollIntoView({ block: 'start', behavior: reducedMotion ? 'auto' : 'smooth' });
  }
}

export function dismissCoachMark() {
  const coach = document.getElementById('coach-mark');
  if (!coach || coach.hidden) return;
  coach.hidden = true;
  safeStorageSet(ONBOARDING_STORAGE_KEY, '1');
}

export function maybeShowCoachMark() {
  if (safeStorageGet(ONBOARDING_STORAGE_KEY)) return;
  const coach = document.getElementById('coach-mark');
  if (!coach) return;
  coach.hidden = false;
  setTimeout(dismissCoachMark, 5000);
}

// --- Barra flotante que se atenúa en reposo ----------------------------------------------------
let stageIdleTimer = null;
export function markStageActive() {
  const stage = document.getElementById('sobel-split-stage');
  if (!stage) return;
  stage.classList.remove('is-idle-ui');
  clearTimeout(stageIdleTimer);
  stageIdleTimer = setTimeout(() => {
    // Con el teclado (foco visible dentro del escenario) la barra no se atenúa
    if (state.immersive || !stage.querySelector(':focus-visible')) stage.classList.add('is-idle-ui');
  }, STAGE_IDLE_MS);
}

// --- Brillo neón ---------------------------------------------------------------------------------
export function setNeonGlow(on) {
  state.neonGlow = on;
  safeStorageSet(NEON_STORAGE_KEY, on ? '1' : '0');
  const btn = document.getElementById('btn-toggle-neon');
  if (btn) {
    btn.classList.toggle('active', on);
    btn.setAttribute('aria-pressed', String(on));
  }
  document.getElementById('ascii-viewport-wrapper')?.classList.toggle('neon-on', on);
  if (!isAnimating()) drawAsciiGridToCanvas();
}

// --- Zoom del escenario ---------------------------------------------------------------------------
// Acerca la flor dentro del mismo lienzo (1×, 2×, 3×). `focus` (0..1) elige qué parte se ve; si no
// se da, se conserva la anterior. Al volver a 1× el foco regresa al centro.
export function setZoom(level, focus = null) {
  const zoom = clampZoom(level);
  if (zoom === state.zoom && !focus) return;
  state.zoom = zoom;
  if (focus) state.zoomFocus = { x: focus.x, y: focus.y };
  if (zoom === 1) state.zoomFocus = { x: 0.5, y: 0.5 };
  syncZoomButton();
  if (state.renderTarget === 'canvas' && !isAnimating()) drawAsciiGridToCanvas();
}

export function syncZoomButton() {
  const btn = document.getElementById('btn-zoom');
  if (!btn) return;
  const zoomed = state.zoom > 1;
  btn.classList.toggle('active', zoomed);
  btn.setAttribute('aria-pressed', String(zoomed));
  btn.setAttribute('aria-label', `${L('Zoom', 'Zoom')} ${state.zoom}×`);
  const level = btn.querySelector('.zoom-level');
  if (level) level.textContent = zoomed ? `${state.zoom}×` : '';
}

// --- Modo inmersivo (pantalla completa solo con la flor) ------------------------------------------
export function setImmersive(on) {
  if (state.immersive === on) return;
  state.immersive = on;
  document.body.classList.toggle('is-immersive', on);
  const btn = document.getElementById('btn-toggle-immersive');
  if (btn) {
    btn.classList.toggle('active', on);
    btn.setAttribute('aria-pressed', String(on));
    btn.setAttribute(
      'aria-label',
      on ? L('Salir de pantalla completa', 'Exit full screen') : L('Pantalla completa', 'Full screen')
    );
    btn.title = on
      ? L('Salir de pantalla completa (F o Esc)', 'Exit full screen (F or Esc)')
      : L('Modo inmersivo a pantalla completa (F)', 'Immersive full-screen mode (F)');
  }

  const stage = document.getElementById('sobel-split-stage');
  if (on) {
    setExportMenuOpen(false);
    const request = stage?.requestFullscreen || stage?.webkitRequestFullscreen;
    if (request && !document.fullscreenElement) {
      // Sin API de pantalla completa (iPhone) queda el modo inmersivo por CSS
      Promise.resolve(request.call(stage)).catch(() => {});
    }
  } else if (document.fullscreenElement) {
    Promise.resolve(document.exitFullscreen?.()).catch(() => {});
  }

  markStageActive();
  invalidateCanvasLayout();
  if (!isAnimating()) drawAsciiGridToCanvas();
}
