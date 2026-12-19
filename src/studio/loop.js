// Bucle de animación: avanza la fase de la brisa, la historia, el polen y redibuja cada cuadro.
import { recomputeAndRender } from './frame.js';
import { updateParticlesAndShockwaves } from './particles.js';
import { reducedMotion } from './preferences.js';
import { drawAsciiGridToCanvas } from './renderer.js';
import { pullCameraFrame } from './sources.js';
import { state } from './state.js';
import { advanceStory, startStoryClock } from './story.js';

let animFrameId = null;
let lastTickTime = 0;

export function isAnimating() {
  return animFrameId !== null;
}

export function startAnimationLoop() {
  if (animFrameId) cancelAnimationFrame(animFrameId);
  lastTickTime = performance.now();
  startStoryClock(lastTickTime);

  const tick = now => {
    const dt = Math.min(64, now - lastTickTime);
    lastTickTime = now;

    if (state.motionPlaying && state.renderTarget === 'canvas') {
      state.phase += dt * (reducedMotion ? 0.0011 : 0.0032);

      advanceStory(now);

      // Calcular factor de apertura cinética (bloomFactor) según la coreografía
      if (state.choreography === 'bloom') {
        // Ciclo continuo de floración: capullo -> apertura total de la cresta -> respiración
        const cycle = (state.phase * 0.32) % (Math.PI * 2);
        state.bloomFactor = 0.42 + 0.62 * Math.pow(Math.sin(cycle * 0.5), 2);
      } else if (state.choreography === 'story' && state.storyAct === 5) {
        state.bloomFactor = 0.48 + 0.54 * Math.min(1.0, state.storyActProgress * 1.45);
      } else {
        // Respiración orgánica continua
        state.bloomFactor = 0.96 + Math.sin(state.phase * 0.85) * 0.06;
      }

      updateParticlesAndShockwaves();
      if (state.sourceType === 'camera') pullCameraFrame();
      recomputeAndRender(state.phase, state.bloomFactor);
      animFrameId = requestAnimationFrame(tick);
    } else if (state.shockwaves.length > 0) {
      updateParticlesAndShockwaves();
      drawAsciiGridToCanvas();
      animFrameId = requestAnimationFrame(tick);
    } else {
      animFrameId = null;
    }
  };

  animFrameId = requestAnimationFrame(tick);
}
