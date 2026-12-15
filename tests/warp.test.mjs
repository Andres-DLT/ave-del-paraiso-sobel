import assert from 'node:assert/strict';
import test from 'node:test';
import { drawWarpedSourceHD } from '../src/sobelEngine.js';

// Contexto 2D mínimo que registra las llamadas a drawImage (Node no trae <canvas>)
function createRecordingContext(scale = 1) {
  return {
    draws: [],
    fillStyle: '#123456',
    imageSmoothingEnabled: false,
    imageSmoothingQuality: 'low',
    getTransform: () => ({ a: scale, d: scale }),
    fillRect() {},
    drawImage(...args) {
      this.draws.push(args);
    }
  };
}

const source = { width: 896, height: 1200 };
const grid = { cols: 88, rows: 53 };

test('Foto HD sin brisa: una sola copia que llena el rectángulo destino', () => {
  const ctx = createRecordingContext();
  drawWarpedSourceHD(ctx, source, 10, 20, 400, 500, { ...grid, breezePhase: null, bloomFactor: 1.0 });
  assert.equal(ctx.draws.length, 1);
  assert.deepEqual(ctx.draws[0], [source, 10, 20, 400, 500]);
});

test('Foto HD con brisa: franjas ordenadas de arriba abajo que cubren todo el alto', () => {
  const ctx = createRecordingContext();
  drawWarpedSourceHD(ctx, source, 10, 20, 400, 500, { ...grid, breezePhase: 1.7, bloomFactor: 0.8 });

  const slices = ctx.draws.length;
  assert.ok(slices >= grid.rows && slices <= grid.rows * 3, `franjas: ${slices}`);

  // Cada franja lee la fuente de arriba abajo y la última llega al tallo
  const sourceYs = ctx.draws.map(args => args[2]);
  for (let i = 1; i < sourceYs.length; i++) assert.ok(sourceYs[i] > sourceYs[i - 1]);
  assert.equal(sourceYs[0], 0);
  assert.ok(sourceYs.at(-1) > source.height * 0.95);

  // Ninguna franja se sale mucho del rectángulo: la brisa solo desplaza unas pocas celdas
  const cellW = 400 / grid.cols;
  const cellH = 500 / grid.rows;
  for (const [, , , , , dx, dy, dw, dh] of ctx.draws) {
    assert.ok(dx > 10 - cellW * 8 && dx + dw < 10 + 400 + cellW * 8);
    assert.ok(dy > 20 - cellH * 2 && dy + dh < 20 + 500 + cellH * 12);
  }
});

test('Foto HD restaura el estado del contexto que modifica', () => {
  const ctx = createRecordingContext();
  drawWarpedSourceHD(ctx, source, 0, 0, 300, 360, { ...grid, breezePhase: 0.4, bloomFactor: 1.0 });
  assert.equal(ctx.fillStyle, '#123456');
  assert.equal(ctx.imageSmoothingEnabled, false);
  assert.equal(ctx.imageSmoothingQuality, 'low');
});

test('Foto HD no dibuja nada sin rejilla o con rectángulo vacío', () => {
  const ctx = createRecordingContext();
  drawWarpedSourceHD(ctx, source, 0, 0, 0, 360, { ...grid, breezePhase: 0.4 });
  drawWarpedSourceHD(ctx, source, 0, 0, 300, 360, { breezePhase: 0.4 });
  drawWarpedSourceHD(ctx, null, 0, 0, 300, 360, { ...grid, breezePhase: 0.4 });
  assert.equal(ctx.draws.length, 0);
});
