// Polen ASCII y ondas de choque vectoriales sobre la flor.
import { isAnimating, startAnimationLoop } from './loop.js';
import { reducedMotion } from './preferences.js';
import { state } from './state.js';

export function initPollenParticles(count = 28) {
  const glyphs = ['*', '+', '·', '°'];
  const colors = [
    [253, 224, 71],  // Polen dorado
    [251, 146, 60],  // Naranja fuego
    [96, 165, 250],  // Azul cobalto
    [74, 222, 128],  // Verde esmeralda
    [244, 63, 94]    // Carmesí
  ];
  state.pollenParticles = Array.from({ length: count }, (_, i) => ({
    x: 0.18 + Math.random() * 0.68,
    y: 0.15 + Math.random() * 0.65,
    vx: (Math.random() - 0.5) * 0.0025,
    vy: -0.0022 - Math.random() * 0.0032,
    glyph: glyphs[i % glyphs.length],
    rgb: colors[i % colors.length],
    phase: Math.random() * Math.PI * 2,
    sizeBoost: (i % 3) * 0.15
  }));
}

export function spawnPollenBurst(normX, normY, count = 7) {
  const glyphs = ['*', '+', '·'];
  const colors = [
    [253, 224, 71],
    [251, 146, 60],
    [96, 165, 250]
  ];
  for (let i = 0; i < count; i++) {
    const angle = (Math.PI * 2 * i) / count + Math.random() * 0.5;
    const speed = 0.004 + Math.random() * 0.005;
    state.pollenParticles.push({
      x: normX,
      y: normY,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 0.002,
      glyph: glyphs[i % glyphs.length],
      rgb: colors[i % colors.length],
      phase: Math.random() * Math.PI * 2,
      sizeBoost: 0.35,
      ttl: 55
    });
  }
  if (state.pollenParticles.length > 64) {
    state.pollenParticles.splice(0, state.pollenParticles.length - 64);
  }
}

export function updateParticlesAndShockwaves() {
  // Actualizar partículas de polen bioluminiscente
  for (let i = state.pollenParticles.length - 1; i >= 0; i--) {
    const p = state.pollenParticles[i];
    p.x += p.vx + Math.sin(state.phase * 1.4 + p.phase) * 0.0018;
    p.y += p.vy;
    if (state.pointerWind.active) {
      const dy = Math.abs(p.y - state.pointerWind.normY);
      if (dy < 0.25) {
        p.x += state.pointerWind.forceX * 0.006;
      }
    }
    if (typeof p.ttl === 'number') {
      p.ttl--;
      if (p.ttl <= 0) {
        state.pollenParticles.splice(i, 1);
        continue;
      }
    }
    if (p.y < 0.03 || p.x < 0.04 || p.x > 0.96) {
      p.y = 0.48 + Math.random() * 0.22;
      p.x = 0.22 + Math.random() * 0.54;
    }
  }

  // Actualizar ondas de choque radiales
  for (let i = state.shockwaves.length - 1; i >= 0; i--) {
    const sw = state.shockwaves[i];
    sw.radius += 1.45;
    if (sw.radius > sw.maxRadius) {
      state.shockwaves.splice(i, 1);
    }
  }

  // Decaimiento suave del viento del cursor
  if (state.pointerWind.active) {
    state.pointerWind.forceX *= 0.9;
    if (Math.abs(state.pointerWind.forceX) < 0.01) {
      state.pointerWind.active = false;
    }
  }
}

export function triggerRadialShockwave(colOverride = null, rowOverride = null) {
  if (!state.gridData) return;
  const col = colOverride !== null ? colOverride : Math.round(state.gridData.cols * 0.45);
  const row = rowOverride !== null ? rowOverride : Math.round(state.gridData.rows * 0.5);
  state.shockwaves.push({
    col,
    row,
    radius: 1,
    maxRadius: Math.hypot(state.gridData.cols, state.gridData.rows) * 0.85
  });
  if (!reducedMotion) spawnPollenBurst(col / state.gridData.cols, row / state.gridData.rows, 9);
  if (!isAnimating()) startAnimationLoop();
}
