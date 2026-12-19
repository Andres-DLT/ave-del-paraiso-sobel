// Punto de entrada del estudio web. Cada parte vive en su módulo de src/studio/:
//
//   state.js        estado compartido (parámetros de cv2.Sobel, modo, historia, fuente)
//   shell.js        estructura HTML de la página
//   frame.js        cálculo de cada cuadro con cv2.Sobel      renderer.js  dibujo en el lienzo
//   loop.js         bucle de animación                        story.js     historia en 5 pasos
//   sources.js      foto, flor cinética, imagen subida, cámara particles.js polen y ondas
//   codeDock.js     código Python en vivo                     xray.js      lupa Rayos X
//   stage.js        controles del escenario y de la página    pointer.js   gestos sobre el lienzo
//   events.js       conecta botones, atajos y deslizadores    actions.js   exportar y Python real
//   i18n.js         idioma (español / inglés) y textos con L('es', 'en')
//   zoom.js         zoom del escenario (1×, 2×, 3×) que sigue al cursor
import { renderKernelMatrices, setCodeFocus } from './studio/codeDock.js';
import { bindEvents } from './studio/events.js';
import { LANG } from './studio/i18n.js';
import { isCompactLayout } from './studio/layout.js';
import { initPollenParticles } from './studio/particles.js';
import { CURTAIN_HINT_STORAGE_KEY, NEON_STORAGE_KEY, reducedMotion, safeStorageGet } from './studio/preferences.js';
import { buildShellHTML } from './studio/shell.js';
import { loadPhotoPreset } from './studio/sources.js';
import { maybeShowCoachMark, setNeonGlow } from './studio/stage.js';
import { paramsFromQuery } from './studio/shareLink.js';
import { state } from './studio/state.js';
import { syncChoreoButtons } from './studio/story.js';

// El HTML llega en español; en inglés se cambian el idioma del documento, el título y la descripción
function applyDocumentLanguage() {
  document.documentElement.lang = LANG;
  if (LANG !== 'en') return;
  document.title = 'Bird of Paradise — ASCII Art with cv2.Sobel & Live Code';
  document
    .querySelector('meta[name="description"]')
    ?.setAttribute(
      'content',
      'Interactive studio and Python terminal script that turns the Bird of Paradise flower (Strelitzia reginae) into directional ASCII art using cv2.Sobel, np.hypot and np.arctan2, step by step with live code below.'
    );
}

function init() {
  applyDocumentLanguage();
  // Un enlace compartido trae sus parámetros de cv2.Sobel en la URL (?width=96&threshold=40…)
  Object.assign(state, paramsFromQuery(window.location.search));
  initPollenParticles(reducedMotion ? 8 : 28);
  // Con movimiento reducido nada arranca solo: la flor y la historia empiezan en pausa
  if (reducedMotion) {
    state.motionPlaying = false;
    state.storyAutoCycle = false;
  }
  state.curtainHintSeen = Boolean(safeStorageGet(CURTAIN_HINT_STORAGE_KEY));
  state.neonGlow = safeStorageGet(NEON_STORAGE_KEY) !== '0';
  buildShellHTML();
  setNeonGlow(state.neonGlow);
  renderKernelMatrices();
  setCodeFocus((window.innerHeight || 900) < 1000 || isCompactLayout());
  syncChoreoButtons();
  bindEvents();
  loadPhotoPreset();
  maybeShowCoachMark();
}

init();
