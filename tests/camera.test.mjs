import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { CAMERA_MAX_ASPECT, CAMERA_MIN_ASPECT, computeCameraCrop, describeCameraError } from '../src/camera.js';
import { readStudioSource } from './studioSource.mjs';

const aspectOf = crop => crop.sw / crop.sh;

test('Cámara: un cuadro 16:9 se recorta al centro a 4:3', () => {
  const crop = computeCameraCrop(1280, 720);
  assert.deepEqual(crop, { sx: 160, sy: 0, sw: 960, sh: 720 });
  assert.ok(Math.abs(aspectOf(crop) - CAMERA_MAX_ASPECT) < 0.01);
});

test('Cámara: un cuadro vertical 9:16 (teléfono) se recorta al centro a 3:4', () => {
  const crop = computeCameraCrop(720, 1280);
  assert.deepEqual(crop, { sx: 0, sy: 160, sw: 720, sh: 960 });
  assert.ok(Math.abs(aspectOf(crop) - CAMERA_MIN_ASPECT) < 0.01);
});

test('Cámara: proporciones dentro de 3:4 a 4:3 se usan completas', () => {
  for (const [w, h] of [
    [640, 480],
    [480, 640],
    [800, 800],
    [1000, 900]
  ]) {
    assert.deepEqual(computeCameraCrop(w, h), { sx: 0, sy: 0, sw: w, sh: h });
  }
});

test('Cámara: un cuadro sin tamaño (video aún sin datos) no recorta nada', () => {
  for (const [w, h] of [
    [0, 0],
    [640, 0],
    [NaN, 480],
    [undefined, undefined]
  ]) {
    assert.deepEqual(computeCameraCrop(w, h), { sx: 0, sy: 0, sw: 0, sh: 0 });
  }
});

test('Cámara: cada error de getUserMedia tiene un mensaje claro en español', () => {
  const error = name => Object.assign(new Error('x'), { name });
  assert.match(describeCameraError(error('NotAllowedError')), /Permiso de cámara denegado/);
  assert.match(describeCameraError(error('SecurityError')), /Permiso de cámara denegado/);
  assert.match(describeCameraError(error('NotFoundError')), /No se encontró ninguna cámara/);
  assert.match(describeCameraError(error('OverconstrainedError')), /No se encontró ninguna cámara/);
  assert.match(describeCameraError(error('NotReadableError')), /ocupada por otra aplicación/);
  assert.match(describeCameraError(error('NotSupportedError')), /no permite usar la cámara/);
  assert.equal(describeCameraError(new Error('falló el driver')), 'No se pudo abrir la cámara: falló el driver');
  assert.equal(describeCameraError(null), 'No se pudo abrir la cámara.');
});

test('UX/UI: botón de cámara en la barra flotante, fuente "Cámara en vivo" con aviso de privacidad e insignia EN VIVO', () => {
  const mainJs = readStudioSource();
  const styleCss = readFileSync(new URL('../src/style.css', import.meta.url), 'utf-8');
  const cameraJs = readFileSync(new URL('../src/camera.js', import.meta.url), 'utf-8');

  assert.match(mainJs, /id="btn-toggle-camera"/);
  assert.match(mainJs, /data-source="camera" id="btn-src-camera"/);
  assert.match(mainJs, /id="camera-privacy-note"/);
  assert.match(mainJs, /id="live-camera-badge"/);
  assert.match(mainJs, /id="btn-camera-stop"/);
  assert.match(mainJs, /id="btn-camera-switch"/);
  assert.match(mainJs, /function startCameraSource/);
  assert.match(mainJs, /function releaseCamera/);
  assert.match(mainJs, /function pullCameraFrame/);
  assert.match(mainJs, /cv2\.<span class="tok-fn">VideoCapture<\/span>/);
  assert.match(styleCss, /\.live-badge/);
  // Las etiquetas de la cortina bajan en vez de quedar tapadas por la insignia EN VIVO
  assert.match(mainJs, /function measureLiveBadge/);
  assert.match(mainJs, /targetLabelY = Math\.round\(badge\.bottom \+ 6\)/);

  // La cámara se apaga al ocultar la pestaña y el video oculto queda en la página (Safari en iPhone)
  assert.match(mainJs, /setPaused\(document\.hidden\)/);
  assert.match(cameraJs, /document\.body\.appendChild\(video\)/);
  // Solo video: nunca se pide el micrófono
  assert.match(cameraJs, /audio: false/);
});
