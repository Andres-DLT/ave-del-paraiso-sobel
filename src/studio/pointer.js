// Gestos sobre el lienzo: lupa y viento al pasar o deslizar, arrastrar la cortina ↔, tocar
// un pétalo para lanzar una onda vectorial y, con zoom, recorrer la flor siguiendo al cursor.
import { isMobileViewport } from './layout.js';
import { triggerRadialShockwave } from './particles.js';
import { CURTAIN_HINT_STORAGE_KEY, reducedMotion, safeStorageSet } from './preferences.js';
import { drawAsciiGridToCanvas } from './renderer.js';
import { dismissCoachMark, setZoom } from './stage.js';
import { state } from './state.js';
import { resolveInspectedCell, updateHoverHud } from './xray.js';
import { focusFromPointer, stepZoom, zoomGeometry } from './zoom.js';

const CURTAIN_GRAB_TOLERANCE_PX = 22; // zona de agarre alrededor de la línea de la cortina

export function bindCanvasPointer() {
  const canvas = document.getElementById('ascii-canvas');
  if (canvas) {
    let lastNormX = null;
    let downInfo = null; // { x, y, onHandle, moved }

    const toLogical = pt => {
      const rect = canvas.getBoundingClientRect();
      const logicalW = parseFloat(canvas.style.width) || rect.width;
      const scale = logicalW / Math.max(1, rect.width);
      return { lx: (pt.x - rect.left) * scale, ly: (pt.y - rect.top) * scale };
    };

    const isNearCurtainLine = (pt, isTouch = false) => {
      const splitX = Number(canvas.dataset.splitX || -1);
      if (splitX < 0) return false;
      const { lx } = toLogical(pt);
      const tol = isTouch ? 44 : CURTAIN_GRAB_TOLERANCE_PX;
      return Math.abs(lx - splitX) <= tol;
    };

    const inspectPointer = (pt, isTouch) => {
      if (!state.gridData) return;
      state.lastPointer = { clientX: pt.x, clientY: pt.y, isTouch };
      const charW = Number(canvas.dataset.charW || 8.6);
      const charH = Number(canvas.dataset.charH || 16.5);
      const padX = Number(canvas.dataset.padX || 10);
      const padY = Number(canvas.dataset.padY || 10);

      const { cols, rows } = state.gridData;

      // Posición en el rectángulo visible de la flor (0..1): la cortina se mide aquí
      const { lx, ly } = toLogical(pt);
      const viewNormX = Math.max(0, Math.min(1, (lx - padX) / Math.max(1, cols * charW)));
      const viewNormY = Math.max(0, Math.min(1, (ly - padY) / Math.max(1, rows * charH)));
      // Con zoom, el foco sigue al puntero: mover el cursor recorre la flor de cerca
      const panning = state.zoom > 1 && !state.isDraggingCurtain;
      if (panning) state.zoomFocus = { x: focusFromPointer(viewNormX), y: focusFromPointer(viewNormY) };

      // Celda de la rejilla bajo el puntero, con el zoom y el foco de este momento
      const geo = zoomGeometry({
        padX,
        padY,
        cols,
        rows,
        charW,
        charH,
        zoom: state.zoom,
        focusX: state.zoomFocus.x,
        focusY: state.zoomFocus.y
      });
      const relX = lx - geo.x;
      const relY = ly - geo.y;
      const normX = Math.max(0, Math.min(1, relX / Math.max(1, geo.w)));
      const normY = Math.max(0, Math.min(1, relY / Math.max(1, geo.h)));

      if (state.isDraggingCurtain) {
        state.curtainPos = Math.max(0.05, Math.min(0.95, viewNormX));
      } else if (!reducedMotion && lastNormX !== null) {
        const deltaX = normX - lastNormX;
        if (Math.abs(deltaX) > 0.002) {
          state.pointerWind.active = true;
          state.pointerWind.normX = normX;
          state.pointerWind.normY = normY;
          state.pointerWind.forceX = Math.max(-1.2, Math.min(1.2, deltaX * 18));
        }
      }
      lastNormX = normX;

      const rawCol = Math.floor(relX / geo.charW);
      const rawRow = Math.floor(relY / geo.charH);
      const inBounds = rawCol >= 0 && rawCol < cols && rawRow >= 0 && rawRow < rows;

      let redraw = panning;
      if (inBounds || isTouch || downInfo) {
        const clampedCol = Math.max(0, Math.min(cols - 1, rawCol));
        const clampedRow = Math.max(0, Math.min(rows - 1, rawRow));
        const resolved = resolveInspectedCell(clampedCol, clampedRow, isTouch);
        if (resolved) {
          state.hoveredCell = { col: resolved.col, row: resolved.row };
          updateHoverHud(resolved);
          redraw = true;
        }
      }
      if (redraw && !state.motionPlaying) drawAsciiGridToCanvas();
    };

    let touchLensTimer = null;
    let touchInspectTimer = null;

    const handleGestureStart = (pt, isTouch, pointerId = null) => {
      dismissCoachMark();
      clearTimeout(touchInspectTimer);
      const onHandle = isNearCurtainLine(pt, isTouch);
      downInfo = { x: pt.x, y: pt.y, onHandle, moved: false };
      if (pointerId !== null) {
        try {
          canvas.setPointerCapture?.(pointerId);
        } catch {
          /* ignorar si el puntero es sintético o no está activo */
        }
      }
      if (onHandle) {
        state.isDraggingCurtain = true;
        state.curtainEnabled = true; // fija la posición manual
        if (!state.curtainHintSeen) {
          state.curtainHintSeen = true;
          safeStorageSet(CURTAIN_HINT_STORAGE_KEY, '1');
        }
      }
      inspectPointer(pt, isTouch);
    };

    const handleGestureMove = (pt, isTouch) => {
      if (downInfo) {
        const dx = pt.x - downInfo.x;
        const dy = pt.y - downInfo.y;
        if (Math.hypot(dx, dy) > 8) {
          downInfo.moved = true;
          // En modo Cortina, cualquier arrastre horizontal mueve la cortina sin exigir atinarle a la línea
          if (!state.isDraggingCurtain && state.choreography === 'curtain' && Math.abs(dx) >= Math.abs(dy)) {
            state.isDraggingCurtain = true;
            state.curtainEnabled = true;
            downInfo.onHandle = true;
          }
        }
      }
      if (!state.isDraggingCurtain && !isTouch) {
        canvas.classList.toggle('over-handle', isNearCurtainLine(pt, false));
      }
      if (isTouch && !downInfo) return;
      inspectPointer(pt, isTouch);
    };

    const handleGestureEnd = (isTouch, isCancel = false) => {
      if (!downInfo && !state.isDraggingCurtain) return;
      const wasTap = downInfo && !downInfo.onHandle && !downInfo.moved && !isCancel;
      state.isDraggingCurtain = false;
      downInfo = null;
      if (wasTap && state.hoveredCell) {
        triggerRadialShockwave(state.hoveredCell.col, state.hoveredCell.row);
      }
      if (isTouch) {
        clearTimeout(touchLensTimer);
        touchLensTimer = setTimeout(() => {
          lastNormX = null;
          if (!state.motionPlaying) drawAsciiGridToCanvas();
        }, 2500);
        // En móvil, unos segundos después de soltar, la lupa deja su franja al subtítulo del paso
        if (isMobileViewport()) {
          clearTimeout(touchInspectTimer);
          touchInspectTimer = setTimeout(() => {
            if (downInfo) return;
            state.hoveredCell = null;
            updateHoverHud(null);
            if (!state.motionPlaying) drawAsciiGridToCanvas();
          }, 5000);
        }
      }
      if (!state.motionPlaying) drawAsciiGridToCanvas();
    };

    // Soporte directo para Touch Events (iOS Safari, Android Chrome y WebViews de redes sociales)
    canvas.addEventListener(
      'touchstart',
      e => {
        if (e.touches.length === 1) {
          e.preventDefault();
          const t = e.touches[0];
          handleGestureStart({ x: t.clientX, y: t.clientY }, true);
        }
      },
      { passive: false }
    );
    canvas.addEventListener(
      'touchmove',
      e => {
        if (e.touches.length === 1) {
          e.preventDefault();
          const t = e.touches[0];
          handleGestureMove({ x: t.clientX, y: t.clientY }, true);
        }
      },
      { passive: false }
    );
    canvas.addEventListener('touchend', () => handleGestureEnd(true, false));
    canvas.addEventListener('touchcancel', () => handleGestureEnd(true, true));

    canvas.addEventListener('pointerdown', e => {
      handleGestureStart({ x: e.clientX, y: e.clientY }, e.pointerType !== 'mouse', e.pointerId);
    });
    canvas.addEventListener('pointermove', e => {
      handleGestureMove({ x: e.clientX, y: e.clientY }, e.pointerType !== 'mouse');
    });
    canvas.addEventListener('pointerup', e => handleGestureEnd(e.pointerType !== 'mouse', false));
    canvas.addEventListener('pointercancel', e => handleGestureEnd(e.pointerType !== 'mouse', true));

    // Ctrl + rueda (o pellizcar en el trackpad) acerca y aleja la flor alrededor del cursor
    let wheelDelta = 0;
    let wheelTimer = null;
    canvas.addEventListener(
      'wheel',
      e => {
        if (!e.ctrlKey && !e.metaKey) return;
        e.preventDefault();
        wheelDelta += e.deltaMode === 1 ? e.deltaY * 16 : e.deltaY;
        clearTimeout(wheelTimer);
        wheelTimer = setTimeout(() => {
          wheelDelta = 0;
        }, 220);
        if (Math.abs(wheelDelta) < 40) return;
        const direction = wheelDelta < 0 ? 1 : -1;
        wheelDelta = 0;
        const next = stepZoom(state.zoom, direction);
        if (next === state.zoom) return;
        const { lx, ly } = toLogical({ x: e.clientX, y: e.clientY });
        const charW = Number(canvas.dataset.charW || 8.6);
        const charH = Number(canvas.dataset.charH || 16.5);
        const padX = Number(canvas.dataset.padX || 10);
        const padY = Number(canvas.dataset.padY || 10);
        const cols = state.gridData?.cols || 1;
        const rows = state.gridData?.rows || 1;
        setZoom(next, {
          x: focusFromPointer((lx - padX) / (cols * charW)),
          y: focusFromPointer((ly - padY) / (rows * charH))
        });
      },
      { passive: false }
    );

    canvas.addEventListener('pointerleave', e => {
      if (state.isDraggingCurtain) return;
      if (e.pointerType === 'mouse') {
        state.hoveredCell = null;
        lastNormX = null;
        canvas.classList.remove('over-handle');
        updateHoverHud(null);
        if (!state.motionPlaying) drawAsciiGridToCanvas();
      }
    });
  }
}
