// Enlace para compartir: los parámetros de cv2.Sobel viajan en la URL con los mismos nombres que
// las opciones del script (?width=96&threshold=40&mode=edges). Solo van los que cambian respecto a
// los valores por defecto, así el enlace de la configuración inicial queda limpio.
import { CHAR_RAMPS, DEFAULT_PARAMS } from '../sobelEngine.js';

// Los mismos límites que los deslizadores del panel (min, max, paso)
export const PARAM_LIMITS = Object.freeze({
  cols: { min: 48, max: 140, step: 2 },
  edgeThreshold: { min: 14, max: 150, step: 1 },
  saturationBoost: { min: 0.5, max: 2.2, step: 0.02 },
  contrastBoost: { min: 0.7, max: 1.8, step: 0.02 },
  bgCutoff: { min: 0, max: 160, step: 1 }
});

export const VIEW_MODES = Object.freeze(['combined', 'edges', 'vectors', 'magnitude']);
export const BACKGROUNDS = Object.freeze(['dark', 'light']);

// kernelKey del estudio <-> valor de --ksize del script
const KSIZE_BY_KERNEL = { 3: '3', 5: '5', scharr: '-1' };
const KERNEL_BY_KSIZE = { 3: '3', 5: '5', '-1': 'scharr' };

const NUMERIC_PARAMS = [
  ['width', 'cols'],
  ['threshold', 'edgeThreshold'],
  ['saturation', 'saturationBoost'],
  ['contrast', 'contrastBoost'],
  ['bg-cutoff', 'bgCutoff']
];

const sameValue = (a, b) => Math.abs(a - b) < 0.005;

// Ajusta un número al rango y al paso del deslizador (sin errores de coma flotante)
function snapToSlider(value, { min, max, step }) {
  const clamped = Math.min(max, Math.max(min, value));
  const snapped = min + Math.round((clamped - min) / step) * step;
  return Math.round(Math.min(max, snapped) * 100) / 100;
}

/** Parámetros que trae la URL, ya validados. Lo que falte o no sea válido se ignora. */
export function paramsFromQuery(search) {
  const query = new URLSearchParams(search);
  const params = {};

  for (const [name, key] of NUMERIC_PARAMS) {
    const raw = query.get(name);
    if (raw === null || raw.trim() === '') continue;
    const value = Number(raw);
    if (Number.isFinite(value)) params[key] = snapToSlider(value, PARAM_LIMITS[key]);
  }

  const ksize = query.get('ksize');
  if (ksize !== null && Object.hasOwn(KERNEL_BY_KSIZE, ksize)) params.kernelKey = KERNEL_BY_KSIZE[ksize];

  const ramp = query.get('ramp');
  if (ramp && Object.hasOwn(CHAR_RAMPS, ramp)) params.rampKey = ramp;

  const mode = query.get('mode');
  if (mode && VIEW_MODES.includes(mode)) params.viewMode = mode;

  const background = query.get('background');
  if (background && BACKGROUNDS.includes(background)) params.background = background;

  return params;
}

/** Texto de la consulta (sin «?») con los parámetros que no son los de por defecto. */
export function paramsToQuery(given) {
  const params = { ...DEFAULT_PARAMS, ...given }; // lo que falte cuenta como valor por defecto
  const query = new URLSearchParams();
  for (const [name, key] of NUMERIC_PARAMS) {
    if (!sameValue(params[key], DEFAULT_PARAMS[key])) query.set(name, String(params[key]));
  }
  if (params.kernelKey !== DEFAULT_PARAMS.kernelKey && Object.hasOwn(KSIZE_BY_KERNEL, params.kernelKey)) {
    query.set('ksize', KSIZE_BY_KERNEL[params.kernelKey]);
  }
  if (params.rampKey !== DEFAULT_PARAMS.rampKey) query.set('ramp', params.rampKey);
  if (params.viewMode !== DEFAULT_PARAMS.viewMode) query.set('mode', params.viewMode);
  if (params.background !== DEFAULT_PARAMS.background) query.set('background', params.background);
  return query.toString();
}

const SHARE_PARAM_NAMES = [...NUMERIC_PARAMS.map(([name]) => name), 'ksize', 'ramp', 'mode', 'background'];

/** El enlace completo: la dirección dada con estos parámetros (conserva el #ancla y otros datos). */
export function buildShareUrl(href, params) {
  const url = new URL(href);
  for (const name of SHARE_PARAM_NAMES) url.searchParams.delete(name);
  for (const [name, value] of new URLSearchParams(paramsToQuery(params))) url.searchParams.set(name, value);
  return url.toString();
}

// La barra de direcciones sigue a los controles: recargar o copiar la URL conserva tus ajustes.
// Se espera a que el deslizador se quede quieto porque algunos navegadores limitan replaceState.
let addressBarTimer = null;
export function scheduleAddressBarSync(params) {
  clearTimeout(addressBarTimer);
  addressBarTimer = setTimeout(() => {
    try {
      const next = buildShareUrl(window.location.href, params);
      if (next !== window.location.href) window.history.replaceState(window.history.state, '', next);
    } catch {
      // Si el navegador no deja cambiar la dirección, «Copiar enlace» sigue funcionando
    }
  }, 350);
}
