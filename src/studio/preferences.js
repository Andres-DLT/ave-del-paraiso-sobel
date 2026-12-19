// Preferencias del navegador: almacenamiento local y movimiento reducido.

export const ONBOARDING_STORAGE_KEY = 'ave-sobel-onboarding-v2';
export const NEON_STORAGE_KEY = 'ave-sobel-neon-v1';
export const CURTAIN_HINT_STORAGE_KEY = 'ave-sobel-curtain-hint-v1';

export function safeStorageGet(key) {
  try {
    return window.localStorage?.getItem(key);
  } catch {
    return null;
  }
}

export function safeStorageSet(key, value) {
  try {
    window.localStorage?.setItem(key, value);
  } catch {
    /* almacenamiento no disponible (modo privado): ignorar */
  }
}

export function prefersReducedMotion() {
  return typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
}

// Movimiento reducido: menos polen, sin viento del cursor, sin ráfagas y animación más lenta.
// Los demás módulos leen este valor en vivo; solo cambia aquí, cuando cambia la preferencia del sistema.
export let reducedMotion = prefersReducedMotion();

export function watchReducedMotion(onChange) {
  window.matchMedia?.('(prefers-reduced-motion: reduce)').addEventListener?.('change', e => {
    reducedMotion = e.matches;
    onChange(reducedMotion);
  });
}
