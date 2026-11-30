// «Luces que nos unen» ampliado (D118): el catálogo de 12 actuaciones y la búsqueda de grupos.
// Encargo de la autora (29/11): 12 grupos, 6 masculinos y 6 femeninos (BTS, Stray Kids y ENHYPEN,
// obligatorios), un vídeo por grupo de un canal oficial (del grupo, su agencia o un programa musical),
// comprobado (existe, título, canal y se puede insertar: oEmbed de YouTube, 29/11; la reproducción, en
// Chrome). Identificadores estables: un id ya usado nunca cambia de vídeo (los mensajes lo guardan).
// La búsqueda, solo dentro de los 12 grupos, sin distinguir mayúsculas, y reconoce TXT y TOMORROW X
// TOGETHER. Sin base de datos. Ejecutar desde app/:  npm test

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ACTUACIONES, buscarActuacion, actuacionElegida } from '../src/catalogos/actuaciones.js';
import { buscarEncuentro } from '../src/catalogos/encuentros.js';
import { buscarGrupos, normalizar } from '../public/js/encuentro-buscar.js';

// Lo comprobado el 29/11 (oEmbed): id estable → vídeo, grupo y canal. Si cambias uno, cambia también
// esta lista: así un cambio nunca pasa sin querer (los mensajes guardados apuntan al id).
const COMPROBADAS = [
  ['bts-dynamite', 'BTS', 'gdZLi9oWNZg', 'HYBE LABELS', 'masculino'],
  ['stray-kids-gods-menu', 'Stray Kids', 'TQTlCHxyuu8', 'JYP Entertainment', 'masculino'],
  ['enhypen-drunk-dazed', 'ENHYPEN', 'Fc7-Oe0tj5k', 'HYBE LABELS', 'masculino'],
  ['seventeen-super', 'SEVENTEEN', '-GQg25oP0S4', 'HYBE LABELS', 'masculino'],
  ['txt-0x1-lovesong', 'TOMORROW X TOGETHER (TXT)', 'd5bbqKYu51w', 'HYBE LABELS', 'masculino'],
  ['ateez-bouncy', 'ATEEZ', 'U0G5OA6ZH5w', 'KQ ENTERTAINMENT', 'masculino'],
  ['blackpink-ddu-du-ddu-du', 'BLACKPINK', 'IHNzOHi8sJs', 'BLACKPINK', 'femenino'],
  ['twice-tt', 'TWICE', 'ePpPVE-GGJw', 'JYP Entertainment', 'femenino'],
  ['aespa-next-level', 'aespa', '4TWR90KJl84', 'SMTOWN', 'femenino'],
  ['ive-love-dive', 'IVE', 'Y8JFxS1HlDo', 'STARSHIP', 'femenino'],
  ['le-sserafim-antifragile', 'LE SSERAFIM', 'pyf8cbqyfPs', 'HYBE LABELS', 'femenino'],
  ['itzy-dalla-dalla', 'ITZY', 'pNfTK39k55U', 'JYP Entertainment', 'femenino'],
];

test('los doce grupos y sus doce vídeos comprobados, con ids estables', () => {
  assert.equal(ACTUACIONES.length, 12);
  assert.deepEqual(ACTUACIONES.map((a) => [a.id, a.grupo, a.video.id, a.video.canal, a.tipo]), COMPROBADAS);
  assert.equal(new Set(ACTUACIONES.map((a) => a.id)).size, 12, 'ids distintos');
  assert.equal(new Set(ACTUACIONES.map((a) => a.video.id)).size, 12, 'vídeos distintos');
  for (const a of ACTUACIONES) {
    assert.match(a.id, /^[a-z0-9]+(-[a-z0-9]+)*$/, a.id);
    assert.ok(a.id.length <= 60, a.id);
    assert.match(a.video.id, /^[A-Za-z0-9_-]{11}$/, a.id);
    assert.ok(typeof a.titulo === 'string' && a.titulo.length > 0, `${a.id}: su título`);
    // Nada de hangul fuera del catálogo validado (CLAUDE.md): los títulos van con su nombre latino.
    assert.doesNotMatch(`${a.grupo} ${a.titulo}`, /[ᄀ-ᇿ㄰-㆏가-힯]/, `${a.id}: sin hangul`);
  }
});

test('seis grupos masculinos y seis femeninos; BTS, Stray Kids y ENHYPEN están', () => {
  assert.equal(ACTUACIONES.filter((a) => a.tipo === 'masculino').length, 6);
  assert.equal(ACTUACIONES.filter((a) => a.tipo === 'femenino').length, 6);
  for (const grupo of ['BTS', 'Stray Kids', 'ENHYPEN']) assert.ok(ACTUACIONES.some((a) => a.grupo === grupo), grupo);
});

test('«Luces que nos unen» tiene las 12 actuaciones (y ya no un vídeo fijo); Primer Encore, ninguna', () => {
  const luces = buscarEncuentro('luces-que-nos-unen-001');
  assert.equal(luces.actuaciones, ACTUACIONES);
  assert.equal(luces.video ?? null, null, 'sin el vídeo fijo de antes');
  assert.equal(buscarEncuentro('primer-encore-001').actuaciones ?? null, null);
});

test('la actuación elegida: solo un id del catálogo; si no vale, la primera', () => {
  assert.equal(buscarActuacion('twice-tt').grupo, 'TWICE');
  for (const malo of [undefined, '', 'no-existe', '<script>', ['twice-tt'], 7]) assert.equal(buscarActuacion(malo), null, String(malo));
  assert.equal(actuacionElegida('ive-love-dive').id, 'ive-love-dive');
  assert.equal(actuacionElegida('no-existe').id, 'bts-dynamite', 'la primera del catálogo');
  assert.equal(actuacionElegida(['ive-love-dive', 'twice-tt']).id, 'bts-dynamite', 'dos a la vez: la primera');
});

test('buscar grupo: sin distinguir mayúsculas, espacios ni signos, y TXT o TOMORROW X TOGETHER', () => {
  const grupos = (texto) => buscarGrupos(ACTUACIONES, texto).map((a) => a.grupo);
  assert.equal(grupos('').length, 12, 'sin texto, todas');
  assert.equal(grupos('   ').length, 12);
  for (const texto of ['txt', 'TXT', 'Txt', 'tomorrow x together', 'TOMORROW', 'together'])
    assert.deepEqual(grupos(texto), ['TOMORROW X TOGETHER (TXT)'], texto);
  assert.deepEqual(grupos('bts'), ['BTS']);
  assert.deepEqual(grupos('stray'), ['Stray Kids']);
  assert.deepEqual(grupos('STRAYKIDS'), ['Stray Kids']);
  assert.deepEqual(grupos('le sse'), ['LE SSERAFIM']);
  assert.deepEqual(grupos('BlackPink'), ['BLACKPINK']);
  assert.deepEqual(grupos('AESPA'), ['aespa']);
  assert.deepEqual(grupos('svt'), ['SEVENTEEN'], 'su abreviatura');
  for (const nada of ['xyz', 'dynamite', '방탄', '!!']) assert.deepEqual(grupos(nada), [], `«${nada}»: solo grupos del catálogo`);
  assert.equal(normalizar('LE  SSERAFIM!'), 'lesserafim');
});
