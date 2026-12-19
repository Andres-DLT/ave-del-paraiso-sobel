// Zoom del escenario: la rejilla se agranda dentro del mismo rectángulo y se desplaza según el foco.
import assert from 'node:assert/strict';
import test from 'node:test';

import { clampZoom, cycleZoom, focusFromPointer, stepZoom, ZOOM_LEVELS, zoomGeometry } from '../src/studio/zoom.js';

const BASE = { padX: 10, padY: 10, cols: 88, rows: 53, charW: 5, charH: 9.6 };

test('Zoom: niveles 1×, 2× y 3×; los valores raros se ajustan', () => {
  assert.deepEqual([...ZOOM_LEVELS], [1, 2, 3]);
  assert.equal(clampZoom(2), 2);
  assert.equal(clampZoom(2.4), 2);
  assert.equal(clampZoom(9), 3);
  assert.equal(clampZoom(0), 1);
  assert.equal(clampZoom(NaN), 1);
  assert.equal(clampZoom(undefined), 1);
});

test('Zoom: + y − se detienen en los extremos; el botón da la vuelta', () => {
  assert.equal(stepZoom(1, 1), 2);
  assert.equal(stepZoom(3, 1), 3);
  assert.equal(stepZoom(2, -1), 1);
  assert.equal(stepZoom(1, -1), 1);
  assert.equal(cycleZoom(1), 2);
  assert.equal(cycleZoom(2), 3);
  assert.equal(cycleZoom(3), 1);
});

test('Zoom: con 1× la rejilla es el rectángulo visible', () => {
  const g = zoomGeometry({ ...BASE, zoom: 1, focusX: 0.9, focusY: 0.1 });
  assert.deepEqual(g.view, { x: 10, y: 10, w: 440, h: 53 * 9.6 });
  assert.equal(g.x, 10);
  assert.equal(g.y, 10);
  assert.equal(g.w, 440);
  assert.equal(g.charW, 5);
});

test('Zoom: el foco elige qué parte se ve sin dejar huecos', () => {
  const izquierda = zoomGeometry({ ...BASE, zoom: 2, focusX: 0, focusY: 0 });
  assert.equal(izquierda.charW, 10);
  assert.equal(izquierda.w, 880);
  assert.equal(izquierda.x, 10); // se ve la orilla izquierda
  assert.equal(izquierda.y, 10);

  const derecha = zoomGeometry({ ...BASE, zoom: 2, focusX: 1, focusY: 1 });
  // La orilla derecha de la rejilla coincide con la del rectángulo visible
  assert.equal(derecha.x + derecha.w, derecha.view.x + derecha.view.w);
  assert.ok(Math.abs(derecha.y + derecha.h - (derecha.view.y + derecha.view.h)) < 1e-9);

  const centro = zoomGeometry({ ...BASE, zoom: 3, focusX: 0.5, focusY: 0.5 });
  const centroRejilla = centro.x + centro.w / 2;
  assert.ok(Math.abs(centroRejilla - (centro.view.x + centro.view.w / 2)) < 1e-9);

  // Un foco fuera de rango se ajusta a la orilla
  assert.equal(zoomGeometry({ ...BASE, zoom: 2, focusX: -3 }).x, 10);
});

test('Zoom: el puntero llega a las orillas antes de tocar el borde', () => {
  assert.equal(focusFromPointer(0), 0);
  assert.equal(focusFromPointer(0.1), 0);
  assert.equal(focusFromPointer(0.5), 0.5);
  assert.equal(focusFromPointer(0.9), 1);
  assert.equal(focusFromPointer(1.4), 1);
  assert.equal(focusFromPointer(NaN), 0.5);
});
