// Idioma del estudio: la dirección manda, luego lo que eligió la persona y al final el navegador.
import assert from 'node:assert/strict';
import test from 'node:test';

import { detectLanguage, L, LANG, LANGUAGES } from '../src/studio/i18n.js';

test('Idioma: ?lang= en la dirección gana a todo lo demás', () => {
  assert.equal(detectLanguage({ search: '?lang=en', stored: 'es', browserLanguages: ['es-MX'] }), 'en');
  assert.equal(detectLanguage({ search: '?width=96&lang=es', stored: 'en', browserLanguages: ['en-US'] }), 'es');
});

test('Idioma: sin ?lang= vale lo que se eligió con el botón ES / EN', () => {
  assert.equal(detectLanguage({ stored: 'en', browserLanguages: ['es-ES'] }), 'en');
  assert.equal(detectLanguage({ stored: 'es', browserLanguages: ['en-US'] }), 'es');
});

test('Idioma: si no hay elección, sigue al navegador (español si empieza por «es»)', () => {
  assert.equal(detectLanguage({ browserLanguages: ['es-MX', 'en-US'] }), 'es');
  assert.equal(detectLanguage({ browserLanguages: ['ES'] }), 'es');
  assert.equal(detectLanguage({ browserLanguages: ['en-US', 'es'] }), 'en');
  assert.equal(detectLanguage({ browserLanguages: ['fr-FR'] }), 'en');
  assert.equal(detectLanguage({ browserLanguages: [] }), 'es');
  assert.equal(detectLanguage(), 'es');
});

test('Idioma: valores desconocidos se ignoran', () => {
  assert.equal(detectLanguage({ search: '?lang=fr', stored: 'de', browserLanguages: ['en-GB'] }), 'en');
  assert.equal(detectLanguage({ search: '?lang=', stored: '', browserLanguages: ['es-AR'] }), 'es');
  assert.deepEqual([...LANGUAGES], ['es', 'en']);
});

test('Idioma: fuera del navegador el estudio habla español', () => {
  assert.equal(LANG, 'es');
  assert.equal(L('Pausar', 'Pause'), 'Pausar');
});
