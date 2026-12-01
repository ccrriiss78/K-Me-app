import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import ejs from 'ejs';
import { ICONOS_MENSAJE, REACCIONES, buscarReaccion } from '../src/catalogos/connect.js';

test('Mensajes y reacciones comparten exactamente los mismos 59 dibujos e identifican su correspondencia', () => {
  assert.equal(ICONOS_MENSAJE.length, 59);
  assert.equal(REACCIONES.length, ICONOS_MENSAJE.length);
  assert.deepEqual(REACCIONES.map(r => r.icono).sort(), ICONOS_MENSAJE.map(i => i.icono).sort());
  assert.equal(new Set(REACCIONES.map(r => r.id)).size, 59);
  for (const i of ICONOS_MENSAJE) {
    const r = REACCIONES.find(r => r.idMensaje === i.id);
    assert.equal(r?.icono, i.icono);
    assert.equal(buscarReaccion(r.id), r);
    assert.ok(r.id.length <= 30, 'cabe en las columnas existentes');
  }
});

test('Las quince reacciones anteriores conservan sus IDs y los nuevos dibujos se reconocen sin cambiar los mensajes guardados', () => {
  const anteriores = ['corazon', 'aplauso', 'lightstick', 'minicorazon', 'brillas', 'fuego', 'fanchant', 'corona', 'flores', 'llorar', 'emocion', 'tristeza', 'abrazo', 'risa', 'sorpresa'];
  assert.deepEqual(REACCIONES.slice(0, 15).map(r => r.id), anteriores);
  for (const id of anteriores) assert.equal(buscarReaccion(id)?.idMensaje, `reaccion-${id}`);
  for (const id of ['cara-emocion', 'kpop-nota', 'plan-baile', 'simbolo-bucle']) assert.equal(buscarReaccion(id)?.idMensaje, id);
});

test('Más reacciones agrupa el catálogo compartido y las caritas conservan su dibujo completo en vez de una silueta', async () => {
  const html = await ejs.renderFile(fileURLToPath(new URL('../src/views/_reacciones.ejs', import.meta.url)), {
    csrfToken: 'ficticio', p: { id: 1, alias: 'Fan_Muestra', reacciones: REACCIONES.map(r => ({ ...r, total: 0, mias: 0, completa: false, etiqueta: r.texto })) },
  });
  assert.match(html, /class="reacciones-mas__grupo"/);
  assert.match(html, /<img[^>]*class="reaccion__imagen"[^>]*src="\/img\/connect\/emociones\/feliz.svg"/);
  for (const r of REACCIONES) assert.equal((html.match(new RegExp(`name="tipo" value="${r.id}"`, 'g')) ?? []).length, 1);
  assert.match(html, /name="_csrf" value="ficticio"/);
});
