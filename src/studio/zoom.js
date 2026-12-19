// Zoom del escenario: acerca la flor sin agrandar el lienzo. La rejilla se dibuja `zoom` veces más
// grande dentro del mismo rectángulo visible y se desplaza según el foco, que sigue al cursor o al
// dedo: así se recorre la flor de cerca y se leen los caracteres aunque haya muchas columnas.
// Funciones puras (sin DOM ni estado) para poder probarlas con Node.

export const ZOOM_LEVELS = Object.freeze([1, 2, 3]);

const clamp01 = v => (Number.isFinite(v) ? Math.min(1, Math.max(0, v)) : 0.5);

/** El nivel de zoom válido más cercano (1 si no es un número). */
export function clampZoom(zoom) {
  if (!Number.isFinite(zoom)) return 1;
  return ZOOM_LEVELS.reduce((best, z) => (Math.abs(z - zoom) < Math.abs(best - zoom) ? z : best), 1);
}

/** Siguiente nivel hacia arriba (+1) o hacia abajo (-1), sin pasarse de los extremos. */
export function stepZoom(zoom, direction) {
  const i = ZOOM_LEVELS.indexOf(clampZoom(zoom));
  const next = Math.min(ZOOM_LEVELS.length - 1, Math.max(0, i + Math.sign(direction)));
  return ZOOM_LEVELS[next];
}

/** El botón recorre los niveles en círculo: 1× → 2× → 3× → 1×. */
export function cycleZoom(zoom) {
  const i = ZOOM_LEVELS.indexOf(clampZoom(zoom));
  return ZOOM_LEVELS[(i + 1) % ZOOM_LEVELS.length];
}

/**
 * Foco del zoom a partir de la posición del puntero en el rectángulo visible (0..1). Los bordes
 * tienen un margen para que se llegue a las orillas de la flor sin poner el cursor justo en ellas.
 */
export function focusFromPointer(viewNorm, margin = 0.12) {
  return clamp01((clamp01(viewNorm) - margin) / (1 - 2 * margin));
}

/**
 * Dónde se dibuja la rejilla con zoom.
 * - `view`: rectángulo visible, el mismo que ocupa la flor sin zoom (la cortina se mide en él).
 * - `x`, `y`, `w`, `h`, `charW`, `charH`: la rejilla agrandada y desplazada según el foco (0..1):
 *   con foco 0 se ve su esquina izquierda/superior, con 1 la derecha/inferior.
 * Con zoom 1 la rejilla coincide con `view`.
 */
export function zoomGeometry({ padX, padY, cols, rows, charW, charH, zoom = 1, focusX = 0.5, focusY = 0.5 }) {
  const z = clampZoom(zoom);
  const view = { x: padX, y: padY, w: cols * charW, h: rows * charH };
  const w = view.w * z;
  const h = view.h * z;
  return {
    zoom: z,
    view,
    charW: charW * z,
    charH: charH * z,
    w,
    h,
    x: view.x - (w - view.w) * clamp01(focusX),
    y: view.y - (h - view.h) * clamp01(focusY)
  };
}
