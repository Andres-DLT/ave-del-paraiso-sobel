// Historia en 5 pasos y modos de animación: subtítulos, línea de tiempo, reproducción y avance
// automático de cada paso.
import { renderLiveCodeDock } from './codeDock.js';
import { CAMERA_CAPTIONS, CHOREO_CAPTIONS, STORY_ACTS } from './content.js';
import { recomputeAndRender } from './frame.js';
import { startAnimationLoop } from './loop.js';
import { triggerRadialShockwave } from './particles.js';
import { reducedMotion } from './preferences.js';
import { syncCameraUI } from './sources.js';
import { toggleSelectableMode } from './stage.js';
import { state } from './state.js';
import { L } from './i18n.js';
import { showToast } from './toast.js';

// Duración de cada acto en el Modo Historia automático (ms)
const ACT_DURATIONS_MS = [2900, 2900, 2900, 3200, 6500];
let storyActStartTime = 0;
let lastStoryBannerSig = '';

// Obliga a redibujar el subtítulo y la línea de tiempo en el próximo cuadro
export function invalidateStoryBanner() {
  lastStoryBannerSig = '';
}

// El reloj del paso arranca con el primer cuadro de la animación
export function startStoryClock(now) {
  if (!storyActStartTime) storyActStartTime = now;
}

// Avance automático por los 5 pasos del Modo Historia (se llama en cada cuadro)
export function advanceStory(now) {
  if (state.choreography !== 'story' || !state.storyAutoCycle) return;
  const actDur = ACT_DURATIONS_MS[state.storyAct - 1] || 3200;
  const elapsed = now - storyActStartTime;
  const prog = Math.min(1.0, elapsed / actDur);
  state.storyActProgress = prog;
  const actMeta = STORY_ACTS[state.storyAct - 1];
  if (actMeta) state.activeCodeLine = actMeta.codeLine;

  if (elapsed >= actDur) {
    state.storyAct = (state.storyAct % 5) + 1;
    state.storyActProgress = 0;
    storyActStartTime = now;
  }
  updateStoryBannerUI();
}

let lastStoryActRendered = 0;
export function updateStoryBannerUI() {
  const isStory = state.choreography === 'story';
  const actObj = STORY_ACTS[Math.max(0, Math.min(4, state.storyAct - 1))];
  const overall = isStory ? (state.storyAct - 1 + state.storyActProgress) / 5 : 0;
  const permille = Math.round(overall * 1000);
  const playing = isStory && state.storyAutoCycle && state.motionPlaying;
  const sig = `${state.storyAct}|${permille}|${state.choreography}|${playing}`;
  if (sig === lastStoryBannerSig) return;
  lastStoryBannerSig = sig;

  // Línea de tiempo: capítulos ya vistos llenos, el actual según su avance, los siguientes vacíos
  for (let i = 1; i <= 5; i++) {
    const fill = document.getElementById(`chapter-fill-${i}`);
    if (!fill) continue;
    let pct = 0;
    if (isStory) pct = i < state.storyAct ? 100 : i === state.storyAct ? state.storyActProgress * 100 : 0;
    fill.style.transform = `scaleX(${(pct / 100).toFixed(4)})`;
  }
  const playhead = document.getElementById('timeline-playhead');
  if (playhead) playhead.style.left = `${(overall * 100).toFixed(2)}%`;

  const timeline = document.getElementById('story-timeline');
  if (timeline) {
    timeline.setAttribute('aria-valuenow', String(Math.round(overall * 100)));
    timeline.setAttribute(
      'aria-valuetext',
      isStory
        ? L(`Paso ${state.storyAct} de 5: ${actObj.chapter}`, `Step ${state.storyAct} of 5: ${actObj.chapter}`)
        : L('Historia en pausa: elige un paso para empezar', 'Story paused: pick a step to start')
    );
  }

  const player = document.getElementById('story-player');
  if (player) player.classList.toggle('is-idle', !isStory);
  const bar = document.getElementById('stage-control-bar');
  if (bar) bar.classList.toggle('is-story', isStory);

  const autoBtn = document.getElementById('btn-story-autoplay');
  if (autoBtn) {
    autoBtn.classList.toggle('is-playing', playing);
    autoBtn.setAttribute('aria-pressed', String(playing));
    autoBtn.setAttribute(
      'aria-label',
      playing ? L('Pausar avance automático', 'Pause autoplay') : L('Reproducir la historia', 'Play the story')
    );
  }

  const captionKey = isStory ? `story-${state.storyAct}` : state.choreography;
  const isCamera = state.sourceType === 'camera';
  if (`${captionKey}|${isCamera}` === lastStoryActRendered) return;
  lastStoryActRendered = `${captionKey}|${isCamera}`;

  for (let i = 1; i <= 5; i++) {
    document.getElementById(`chapter-label-${i}`)?.classList.toggle('active', isStory && i === state.storyAct);
  }

  const baseCaption = isStory ? actObj : CHOREO_CAPTIONS[state.choreography] || actObj;
  const caption = isCamera ? { ...baseCaption, ...(CAMERA_CAPTIONS[captionKey] || {}) } : baseCaption;
  const badgeEl = document.getElementById('story-banner-badge');
  const titleEl = document.getElementById('story-banner-title');
  const subEl = document.getElementById('story-banner-subtitle');
  if (badgeEl) badgeEl.textContent = caption.badge.replace(/\s•.*$/, '');
  if (titleEl) {
    titleEl.textContent = caption.title;
    titleEl.title = caption.title;
  }
  if (subEl) {
    subEl.textContent = caption.subtitle;
    subEl.title = caption.subtitle;
  }
  const captionEl = document.getElementById('story-explainer-banner');
  if (captionEl && !reducedMotion) {
    captionEl.classList.remove('caption-enter');
    void captionEl.offsetWidth; // reinicia la animación de entrada del subtítulo
    captionEl.classList.add('caption-enter');
  }
}

export function syncChoreoButtons() {
  document.querySelectorAll('[data-choreo]').forEach(btn => {
    const isActive = btn.getAttribute('data-choreo') === state.choreography;
    btn.classList.toggle('active', isActive);
    btn.setAttribute('aria-checked', String(isActive));
  });
  const wrapper = document.getElementById('ascii-viewport-wrapper');
  if (wrapper) wrapper.classList.toggle('curtain-mode', state.choreography === 'curtain');
  lastStoryBannerSig = '';
  updateStoryBannerUI();
}

// Va al paso `actNum`. `progress` (0..1) fija el avance dentro del paso; si se omite, al reproducir
// empieza desde el inicio y en pausa muestra el paso casi completo para que se vea el resultado.
export function selectStoryAct(actNum, autoCycle = false, progress = null) {
  const wasStory = state.choreography === 'story';
  const prevAct = state.storyAct;
  state.choreography = 'story';
  state.curtainEnabled = false;
  state.storyAct = Math.max(1, Math.min(5, actNum));
  state.storyActProgress = progress !== null ? Math.max(0, Math.min(0.999, progress)) : autoCycle ? 0.02 : 0.72;
  state.storyAutoCycle = autoCycle;
  // Al reanudar, el reloj del paso continúa desde el avance actual en vez de reiniciarlo
  storyActStartTime = performance.now() - state.storyActProgress * (ACT_DURATIONS_MS[state.storyAct - 1] || 3200);

  const actMeta = STORY_ACTS[state.storyAct - 1];
  if (actMeta) {
    state.activeCodeLine = actMeta.codeLine;
  }

  if (!wasStory) {
    syncChoreoButtons();
  } else {
    lastStoryBannerSig = '';
    updateStoryBannerUI();
  }
  if (!wasStory || prevAct !== state.storyAct) renderLiveCodeDock(true);

  if (state.renderTarget !== 'canvas') {
    toggleSelectableMode(false);
  }
  if (!state.motionPlaying) {
    recomputeAndRender(state.phase, 1.0);
  } else {
    startAnimationLoop();
  }
}

// Anterior / siguiente conservan el estado de reproducción, como en un reproductor de video
export function stepStory(delta) {
  const isStory = state.choreography === 'story';
  const next = isStory ? ((state.storyAct - 1 + delta + 5) % 5) + 1 : delta > 0 ? 1 : 5;
  selectStoryAct(next, isStory && state.storyAutoCycle);
}

// Posición 0..1 en la línea de tiempo completa (5 capítulos iguales)
export function seekTimeline(overall, playing) {
  const clamped = Math.min(0.9999, Math.max(0, overall));
  const act = Math.floor(clamped * 5) + 1;
  selectStoryAct(act, playing, clamped * 5 - (act - 1));
}

// Decide según lo que se ve: la historia solo avanza si el paso está en automático y la flor se mueve
export function toggleStoryPlayback() {
  const wasPlaying = state.choreography === 'story' && state.storyAutoCycle && state.motionPlaying;
  if (!state.motionPlaying) setMotionPlaying(true);
  if (state.choreography !== 'story') {
    selectStoryAct(1, true, 0);
    return;
  }
  if (wasPlaying) {
    selectStoryAct(state.storyAct, false, state.storyActProgress);
    return;
  }
  const resumeFrom = state.storyActProgress >= 0.98 ? 0 : state.storyActProgress;
  selectStoryAct(state.storyAct, true, resumeFrom);
}

export function setMotionPlaying(playing) {
  // Al reanudar, el paso sigue donde quedó en vez de saltar por el tiempo que estuvo en pausa
  if (playing && !state.motionPlaying && state.choreography === 'story' && state.storyAutoCycle) {
    storyActStartTime = performance.now() - state.storyActProgress * (ACT_DURATIONS_MS[state.storyAct - 1] || 3200);
  }
  state.motionPlaying = playing;
  const motionBtn = document.getElementById('btn-toggle-motion');
  if (motionBtn) {
    motionBtn.classList.toggle('active', playing);
    motionBtn.setAttribute('aria-pressed', String(playing));
    motionBtn.textContent = playing ? L('Flor Viva', 'Live Flower') : L('Flor en pausa', 'Flower paused');
  }
  updateStoryBannerUI();
  syncCameraUI();
}

export function setChoreography(choreoKey) {
  state.choreography = choreoKey;
  state.curtainEnabled = false; // la cortina arranca en barrido automático hasta que se arrastra el asa
  syncChoreoButtons();

  if (choreoKey === 'story') {
    selectStoryAct(1, true);
  } else if (choreoKey === 'bloom') {
    state.storyAct = 5;
    state.storyActProgress = 1;
  } else if (choreoKey === 'curtain') {
    state.storyAct = 5;
    state.storyActProgress = 1;
    if (!state.curtainHintSeen) {
      showToast(
        L(
          'Arrastra el asa amarilla ↔ para comparar la foto con el arte ASCII',
          'Drag the yellow handle ↔ to compare the photo with the ASCII art'
        ),
        3600
      );
    }
  } else if (choreoKey === 'pulse') {
    state.storyAct = 5;
    state.storyActProgress = 1;
    triggerRadialShockwave();
  }

  if (!state.motionPlaying) setMotionPlaying(true);
  startAnimationLoop();
}

// --- Línea de tiempo: clic para saltar, arrastre para recorrer los 5 pasos ---------------------
export function bindTimelineScrubbing() {
  const timeline = document.getElementById('story-timeline');
  const track = timeline?.querySelector('.timeline-track');
  if (!timeline || !track) return;

  let scrub = null;
  const positionOf = e => {
    const rect = track.getBoundingClientRect();
    return rect.width > 0 ? (e.clientX - rect.left) / rect.width : 0;
  };

  timeline.addEventListener('pointerdown', e => {
    if (e.button !== 0) return;
    e.preventDefault();
    timeline.focus({ preventScroll: true });
    const wasPlaying = state.choreography === 'story' && state.storyAutoCycle;

    // Un clic en el nombre de un capítulo salta a su inicio
    const label = e.target.closest('.chapter-label');
    if (label) {
      const act = Number(label.getAttribute('data-chapter'));
      selectStoryAct(act, wasPlaying || state.choreography !== 'story', wasPlaying ? 0.02 : null);
      return;
    }

    scrub = { pointerId: e.pointerId, wasPlaying };
    timeline.setPointerCapture?.(e.pointerId);
    timeline.classList.add('is-scrubbing');
    seekTimeline(positionOf(e), false);
  });

  timeline.addEventListener('pointermove', e => {
    if (scrub && e.pointerId === scrub.pointerId) seekTimeline(positionOf(e), false);
  });

  const endScrub = e => {
    if (!scrub || e.pointerId !== scrub.pointerId) return;
    const { wasPlaying } = scrub;
    scrub = null;
    timeline.classList.remove('is-scrubbing');
    // Si estaba reproduciendo, sigue desde donde soltaste
    if (wasPlaying) selectStoryAct(state.storyAct, true, state.storyActProgress);
  };
  timeline.addEventListener('pointerup', endScrub);
  timeline.addEventListener('pointercancel', endScrub);

  timeline.addEventListener('keydown', e => {
    if (e.key === 'Home') {
      e.preventDefault();
      seekTimeline(0, state.storyAutoCycle);
    } else if (e.key === 'End') {
      e.preventDefault();
      selectStoryAct(5, false);
    }
  });
}
