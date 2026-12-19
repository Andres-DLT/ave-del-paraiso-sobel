// Conecta los botones, menús, atajos de teclado y controles deslizantes con sus acciones.
import { gridToAnsiText, gridToPlainText } from '../sobelEngine.js';
import { copyText, handleExportMedia, handleExportPng, handleRunPyodide } from './actions.js';
import { flashCodeStages, renderKernelMatrices, renderLiveCodeDock, setCodeFocus } from './codeDock.js';
import { recomputeAndRender } from './frame.js';
import { L, switchLanguage } from './i18n.js';
import { bindImageDropAndPaste } from './imageDrop.js';
import { invalidateCanvasLayout, isCompactLayout } from './layout.js';
import { startAnimationLoop } from './loop.js';
import { initPollenParticles, triggerRadialShockwave } from './particles.js';
import { bindCanvasPointer } from './pointer.js';
import { watchReducedMotion } from './preferences.js';
import { buildStandalonePythonScript } from './pythonExport.js';
import { drawAsciiGridToCanvas } from './renderer.js';
import { buildShareUrl, scheduleAddressBarSync } from './shareLink.js';
import {
  bindCameraControls,
  loadPhotoPreset,
  loadProceduralPreset,
  loadUploadedImage,
  startCameraSource
} from './sources.js';
import {
  dismissCoachMark,
  markStageActive,
  setExportMenuOpen,
  setImmersive,
  setMobileTab,
  setNeonGlow,
  setViewMode,
  setZoom,
  toggleSelectableMode
} from './stage.js';
import { state } from './state.js';
import {
  bindTimelineScrubbing,
  selectStoryAct,
  setChoreography,
  setMotionPlaying,
  stepStory,
  toggleStoryPlayback
} from './story.js';
import { cycleZoom, stepZoom } from './zoom.js';

export function bindEvents() {
  const relayoutCanvas = () => {
    invalidateCanvasLayout();
    if (state.renderTarget === 'canvas' && !state.motionPlaying) {
      drawAsciiGridToCanvas();
    }
  };
  window.addEventListener('resize', relayoutCanvas);
  // Las fuentes web y la leyenda de cada paso cambian la altura de lo que hay sobre el lienzo
  document.fonts?.ready?.then(relayoutCanvas);
  if (typeof ResizeObserver !== 'undefined') {
    const aboveCanvas = new ResizeObserver(relayoutCanvas);
    ['.studio-header', '#stage-control-bar', '#story-explainer-banner', '#story-player'].forEach(sel => {
      const el = document.querySelector(sel);
      if (el) aboveCanvas.observe(el);
    });
  }

  watchReducedMotion(reduce => initPollenParticles(reduce ? 8 : 28));

  // Menú Exportar / Compartir
  document.getElementById('btn-export-menu')?.addEventListener('click', e => {
    e.stopPropagation();
    setExportMenuOpen(document.getElementById('export-menu')?.hidden ?? false);
  });
  document.getElementById('export-menu')?.addEventListener('click', e => {
    if (e.target.closest('.menu-item')) setExportMenuOpen(false);
  });
  document.addEventListener('click', e => {
    if (!e.target.closest('#export-menu-wrap')) setExportMenuOpen(false);
  });
  document.getElementById('export-menu-wrap')?.addEventListener('keydown', e => {
    const items = Array.from(document.querySelectorAll('#export-menu .menu-item'));
    const idx = items.indexOf(document.activeElement);
    if (e.key === 'Escape') {
      setExportMenuOpen(false);
      document.getElementById('btn-export-menu')?.focus();
    } else if (e.key === 'ArrowDown' && items.length) {
      e.preventDefault();
      if (document.getElementById('export-menu').hidden) setExportMenuOpen(true);
      else items[(idx + 1) % items.length].focus();
    } else if (e.key === 'ArrowUp' && items.length) {
      e.preventDefault();
      items[(idx - 1 + items.length) % items.length].focus();
    }
  });

  document.getElementById('btn-story-prev')?.addEventListener('click', () => stepStory(-1));
  document.getElementById('btn-story-next')?.addEventListener('click', () => stepStory(1));
  document.getElementById('btn-story-autoplay')?.addEventListener('click', toggleStoryPlayback);
  bindTimelineScrubbing();

  // Atajos de teclado (fuera de campos de formulario): ← → paso, Espacio pausa, F pantalla completa, N neón
  document.addEventListener('keydown', e => {
    if (e.target.closest('input, select, textarea, [role="menu"]')) return;
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    markStageActive();
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      if (state.choreography !== 'story') return;
      e.preventDefault();
      stepStory(e.key === 'ArrowRight' ? 1 : -1);
    } else if (e.key === ' ' && !e.target.closest('button, a')) {
      e.preventDefault();
      toggleStoryPlayback();
    } else if (e.key === 'f' || e.key === 'F') {
      setImmersive(!state.immersive);
    } else if (e.key === 'n' || e.key === 'N') {
      setNeonGlow(!state.neonGlow);
    } else if (e.key === '+' || e.key === '=') {
      setZoom(stepZoom(state.zoom, 1));
    } else if (e.key === '-' || e.key === '_') {
      setZoom(stepZoom(state.zoom, -1));
    } else if (e.key === '0') {
      setZoom(1);
    } else if (e.key === 'Escape' && state.immersive) {
      setImmersive(false);
    }
  });

  document.getElementById('btn-toggle-neon')?.addEventListener('click', () => setNeonGlow(!state.neonGlow));
  document.getElementById('btn-zoom')?.addEventListener('click', () => setZoom(cycleZoom(state.zoom)));
  // ES / EN: guarda la elección y recarga; los ajustes de cv2.Sobel siguen en la dirección
  document.getElementById('btn-language')?.addEventListener('click', e => {
    switchLanguage(e.currentTarget.dataset.lang, buildShareUrl(window.location.href, state));
  });
  document.getElementById('btn-toggle-immersive')?.addEventListener('click', () => setImmersive(!state.immersive));
  document.addEventListener('fullscreenchange', () => {
    if (!document.fullscreenElement && state.immersive) setImmersive(false);
  });

  // La barra flotante se atenúa cuando no mueves el cursor (y desaparece en pantalla completa)
  const stageSection = document.getElementById('sobel-split-stage');
  stageSection?.addEventListener('pointermove', markStageActive, { passive: true });
  stageSection?.addEventListener('pointerdown', markStageActive, { passive: true });
  stageSection?.addEventListener('focusin', markStageActive);
  markStageActive();

  document.querySelectorAll('[data-choreo]').forEach(btn => {
    btn.addEventListener('click', () => {
      setChoreography(btn.getAttribute('data-choreo'));
    });
  });

  document.getElementById('btn-trigger-shockwave')?.addEventListener('click', () => {
    triggerRadialShockwave();
  });

  document.getElementById('btn-toggle-motion')?.addEventListener('click', () => {
    setMotionPlaying(!state.motionPlaying);
    if (state.motionPlaying) {
      if (state.renderTarget !== 'canvas') toggleSelectableMode(false);
      startAnimationLoop();
    } else {
      recomputeAndRender(null, 1.0);
    }
  });

  document.getElementById('btn-toggle-code-focus')?.addEventListener('click', () => {
    setCodeFocus(!state.codeFocus);
  });

  document.querySelectorAll('.mobile-tab[data-mobile-tab]').forEach(btn => {
    btn.addEventListener('click', () => {
      const tab = btn.getAttribute('data-mobile-tab');
      setMobileTab(state.mobileTab === tab ? 'escena' : tab);
    });
  });
  document.querySelectorAll('[data-close-sheet]').forEach(btn => {
    btn.addEventListener('click', () => setMobileTab('escena'));
  });

  document.getElementById('btn-coach-dismiss')?.addEventListener('click', dismissCoachMark);

  document.getElementById('btn-toggle-framing')?.addEventListener('click', e => {
    state.verticalFraming = !state.verticalFraming;
    e.currentTarget.classList.toggle('active', state.verticalFraming);
    e.currentTarget.setAttribute('aria-pressed', String(state.verticalFraming));
    document.getElementById('studio-workspace')?.classList.toggle('vertical-framing', state.verticalFraming);
    invalidateCanvasLayout();
    drawAsciiGridToCanvas();
  });

  document.getElementById('btn-export-webm')?.addEventListener('click', () => handleExportMedia('webm'));
  document.getElementById('btn-export-gif')?.addEventListener('click', () => handleExportMedia('gif'));
  document.getElementById('btn-export-png')?.addEventListener('click', handleExportPng);
  document.getElementById('btn-run-pyodide')?.addEventListener('click', () => handleRunPyodide());

  document.querySelectorAll('[data-view-mode]').forEach(btn => {
    btn.addEventListener('click', () => {
      setViewMode(btn.getAttribute('data-view-mode'));
    });
  });

  document.getElementById('btn-toggle-selectable')?.addEventListener('click', () => {
    toggleSelectableMode();
  });

  document.getElementById('reference-pip')?.addEventListener('click', e => {
    state.pipExpanded = !state.pipExpanded;
    e.currentTarget.classList.toggle('expanded', state.pipExpanded);
  });

  // Delegated click listener for Live Code Dock lines
  document.getElementById('live-code-lines')?.addEventListener('click', e => {
    const rowEl = e.target.closest('[data-code-idx]');
    if (!rowEl) return;
    const idx = Number(rowEl.getAttribute('data-code-idx'));
    const stage = rowEl.getAttribute('data-stage');
    state.activeCodeLine = idx;

    if (stage === 'sobel_x') {
      selectStoryAct(2, false);
    } else if (stage === 'sobel_y') {
      selectStoryAct(3, false);
    } else if (stage === 'angle' || stage === 'map_edge') {
      selectStoryAct(4, false);
    } else if (stage === 'mag') {
      setViewMode('magnitude');
    } else if (stage === 'compose' || stage === 'render') {
      setViewMode('combined');
      selectStoryAct(5, false);
    }
    renderLiveCodeDock(true);
  });

  // Source switchers
  document.querySelectorAll('[data-source]').forEach(btn => {
    btn.addEventListener('click', () => {
      const src = btn.getAttribute('data-source');
      if (src === 'camera') {
        startCameraSource();
        return;
      }
      document.querySelectorAll('[data-source]').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      if (src === 'photo') loadPhotoPreset(true);
      else loadProceduralPreset(true);
      flashCodeStages(['input']);
    });
  });

  bindCameraControls();
  bindImageDropAndPaste();

  document.getElementById('input-upload-image')?.addEventListener('change', e => {
    const file = e.target.files?.[0];
    if (file) loadUploadedImage(file);
  });

  // Controles deslizantes de los parámetros de cv2.Sobel
  document.getElementById('slider-cols')?.addEventListener('input', e => {
    state.cols = Number(e.target.value);
    document.getElementById('val-cols').textContent = `${state.cols} cols`;
    state.activeCodeLine = 2;
    recomputeAndRender(state.motionPlaying ? state.phase : null, state.bloomFactor);
    flashCodeStages(['resize']);
    scheduleAddressBarSync(state);
  });

  document.getElementById('slider-threshold')?.addEventListener('input', e => {
    state.edgeThreshold = Number(e.target.value);
    document.getElementById('val-threshold').textContent = String(state.edgeThreshold);
    state.activeCodeLine = 10;
    recomputeAndRender(state.motionPlaying ? state.phase : null, state.bloomFactor);
    flashCodeStages(['compose']);
    scheduleAddressBarSync(state);
  });

  document.getElementById('select-kernel')?.addEventListener('change', e => {
    state.kernelKey = e.target.value;
    state.activeCodeLine = 5;
    renderKernelMatrices();
    recomputeAndRender(state.motionPlaying ? state.phase : null, state.bloomFactor);
    flashCodeStages(['sobel_x', 'sobel_y']);
    scheduleAddressBarSync(state);
  });

  document.getElementById('slider-saturation')?.addEventListener('input', e => {
    state.saturationBoost = Number(e.target.value);
    document.getElementById('val-saturation').textContent = `${state.saturationBoost.toFixed(2)}×`;
    state.activeCodeLine = 3;
    recomputeAndRender(state.motionPlaying ? state.phase : null, state.bloomFactor);
    flashCodeStages(['hsv']);
    scheduleAddressBarSync(state);
  });

  document.getElementById('slider-contrast')?.addEventListener('input', e => {
    state.contrastBoost = Number(e.target.value);
    document.getElementById('val-contrast').textContent = `${state.contrastBoost.toFixed(2)}×`;
    state.activeCodeLine = 3;
    recomputeAndRender(state.motionPlaying ? state.phase : null, state.bloomFactor);
    flashCodeStages(['hsv']);
    scheduleAddressBarSync(state);
  });

  document.getElementById('select-ramp')?.addEventListener('change', e => {
    state.rampKey = e.target.value;
    state.activeCodeLine = 10;
    recomputeAndRender(state.motionPlaying ? state.phase : null, state.bloomFactor);
    flashCodeStages(['compose']);
    scheduleAddressBarSync(state);
  });

  // Recorte de fondo: borra el fondo de la cámara o de una foto (oscuro o claro) donde no hay borde
  document.getElementById('slider-bg-cutoff')?.addEventListener('input', e => {
    state.bgCutoff = Number(e.target.value);
    document.getElementById('val-bg-cutoff').textContent = String(state.bgCutoff);
    state.activeCodeLine = 10;
    recomputeAndRender(state.motionPlaying ? state.phase : null, state.bloomFactor);
    flashCodeStages(['compose']);
    scheduleAddressBarSync(state);
  });

  document.getElementById('select-background')?.addEventListener('change', e => {
    state.background = e.target.value;
    state.activeCodeLine = 10;
    recomputeAndRender(state.motionPlaying ? state.phase : null, state.bloomFactor);
    flashCodeStages(['compose']);
    scheduleAddressBarSync(state);
  });

  // En móvil, tocar la barra de explicación de código abre el cajón de código completo
  document.getElementById('code-plain-explainer')?.addEventListener('click', () => {
    if (isCompactLayout()) {
      setMobileTab(state.mobileTab === 'codigo' ? 'escena' : 'codigo');
    }
  });

  bindCanvasPointer();

  // Botones de copiar al portapapeles
  document.getElementById('btn-copy-ascii')?.addEventListener('click', () => {
    if (!state.gridData) return;
    copyText(
      gridToPlainText(state.gridData),
      L('Arte ASCII copiado al portapapeles', 'ASCII art copied to the clipboard')
    );
  });

  document.getElementById('btn-copy-ansi')?.addEventListener('click', () => {
    if (!state.gridData) return;
    copyText(
      gridToAnsiText(state.gridData),
      L(
        'Arte ASCII con color ANSI 24-bit copiado para terminal',
        'ASCII art with 24-bit ANSI color copied for the terminal'
      )
    );
  });

  document.getElementById('btn-copy-python')?.addEventListener('click', () => {
    copyText(
      buildStandalonePythonScript(state),
      L(
        'Script Python cv2.Sobel copiado con tus parámetros actuales',
        'cv2.Sobel Python script copied with your current settings'
      )
    );
  });

  document.getElementById('btn-copy-link')?.addEventListener('click', () => {
    copyText(
      buildShareUrl(window.location.href, state),
      L(
        'Enlace copiado: abre la flor con tus mismos ajustes',
        'Link copied: it opens the flower with your same settings'
      )
    );
  });

  document.getElementById('btn-copy-cli')?.addEventListener('click', () => {
    const cliText = document.getElementById('live-cli-command')?.textContent?.replace(/^\$\s*/, '') || '';
    copyText(cliText, L('Comando de terminal copiado', 'Terminal command copied'));
  });
}
