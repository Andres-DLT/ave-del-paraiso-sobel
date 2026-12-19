// Enlace para compartir: los parámetros de la URL se leen, validan y escriben con los mismos
// nombres que las opciones de ave_del_paraiso_sobel.py.
import assert from 'node:assert/strict';
import test from 'node:test';

import { DEFAULT_PARAMS } from '../src/sobelEngine.js';
import { buildShareUrl, paramsFromQuery, paramsToQuery } from '../src/studio/shareLink.js';
import { buildCliArgs } from '../src/studio/pythonExport.js';

const BASE = 'https://andres-dlt.github.io/ave-del-paraiso-sobel/';

test('Enlace: con los valores por defecto la URL queda limpia', () => {
  assert.equal(paramsToQuery(DEFAULT_PARAMS), '');
  assert.equal(paramsToQuery({ cols: 88 }), '');
  assert.equal(buildShareUrl(BASE, DEFAULT_PARAMS), BASE);
  assert.deepEqual(paramsFromQuery(''), {});
});

test('Enlace: ida y vuelta de todos los parámetros', () => {
  const params = {
    cols: 112,
    edgeThreshold: 37,
    kernelKey: 'scharr',
    saturationBoost: 1.9,
    contrastBoost: 0.84,
    rampKey: 'blocks',
    viewMode: 'vectors',
    bgCutoff: 70,
    background: 'light'
  };
  const url = buildShareUrl(BASE, params);
  assert.equal(
    url,
    `${BASE}?width=112&threshold=37&saturation=1.9&contrast=0.84&bg-cutoff=70&ksize=-1&ramp=blocks&mode=vectors&background=light`
  );
  assert.deepEqual(paramsFromQuery(new URL(url).search), params);
});

test('Enlace: los nombres coinciden con las opciones del script', () => {
  const params = {
    ...DEFAULT_PARAMS,
    cols: 96,
    edgeThreshold: 40,
    kernelKey: '5',
    viewMode: 'edges',
    bgCutoff: 60,
    background: 'light'
  };
  const query = new URLSearchParams(paramsToQuery(params));
  const cli = buildCliArgs(params);
  for (const [name, value] of query) assert.match(cli, new RegExp(`--${name} ${value}(\\s|$)`));
});

test('Enlace: valores fuera de rango se ajustan al deslizador y lo inválido se ignora', () => {
  assert.deepEqual(paramsFromQuery('?width=9999&threshold=-5&saturation=1.371&contrast=abc'), {
    cols: 140,
    edgeThreshold: 14,
    saturationBoost: 1.38
  });
  assert.deepEqual(paramsFromQuery('?width=91'), { cols: 92 });
  assert.deepEqual(paramsFromQuery('?ksize=7&ramp=nope&mode=selfie&background=gris'), {});
  assert.deepEqual(paramsFromQuery('?bg-cutoff=500'), { bgCutoff: 160 });
  assert.deepEqual(paramsFromQuery('?ksize=constructor&ramp=__proto__&mode=toString'), {});
  assert.deepEqual(paramsFromQuery('?width=&threshold=%20'), {});
});

test('Enlace: conserva el #ancla y otros parámetros de la dirección', () => {
  const url = buildShareUrl(`${BASE}?utm_source=x&width=60#codigo`, { ...DEFAULT_PARAMS, edgeThreshold: 70 });
  assert.equal(url, `${BASE}?utm_source=x&threshold=70#codigo`);
});
