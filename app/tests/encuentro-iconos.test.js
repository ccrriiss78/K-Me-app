import { test } from 'node:test';
import assert from 'node:assert/strict';
import ejs from 'ejs';
import { fileURLToPath } from 'node:url';
import { ICONOS_MENSAJE, GRUPOS_ICONOS, REACCIONES } from '../src/catalogos/connect.js';
import { catalogoIconosActuacion } from '../src/catalogos/encuentro-iconos.js';

test('La primera selección reúne dieciséis iconos de emoción, música y apoyo sin perder ni repetir los 59 existentes', () => {
  const originales = JSON.stringify({ ICONOS_MENSAJE, GRUPOS_ICONOS });
  const sala = catalogoIconosActuacion();
  assert.equal(sala.gruposIconos[0].id, 'actuacion');
  const primero = sala.iconos.filter(i => i.grupo === 'actuacion');
  assert.equal(primero.length, 16);
  assert.deepEqual(primero.slice(0, 4).map(i => i.id), ['reaccion-corazon', 'reaccion-aplauso', 'reaccion-lightstick', 'reaccion-fuego']);
  for (const id of ['cara-emocion', 'cara-lagrimas', 'plan-auriculares', 'plan-baile', 'kpop-nota', 'simbolo-bucle']) assert.ok(primero.some(i => i.id === id));
  assert.equal(sala.iconos.length, ICONOS_MENSAJE.length);
  assert.equal(new Set(sala.iconos.map(i => i.id)).size, ICONOS_MENSAJE.length);
  for (const original of ICONOS_MENSAJE) {
    const i = sala.iconos.find(i => i.id === original.id);
    assert.equal(i?.icono, original.icono);
    assert.equal(i?.texto, original.texto);
    assert.ok(sala.gruposIconos.some(g => g.id === i.grupo));
  }
  assert.equal(JSON.stringify({ ICONOS_MENSAJE, GRUPOS_ICONOS }), originales, 'Connect conserva sus catálogos y su orden');
});

test('Las ocho reacciones más relacionadas con la actuación aparecen primero sin cambiar el catálogo compartido', () => {
  const originales = REACCIONES.map(r => r.id);
  const sala = catalogoIconosActuacion();
  assert.deepEqual(sala.reaccionesDestacadas, ['corazon', 'aplauso', 'lightstick', 'fuego', 'fanchant', 'emocion', 'brillas', 'minicorazon']);
  assert.deepEqual(sala.ordenReacciones.slice(0, 8), sala.reaccionesDestacadas);
  assert.deepEqual([...sala.ordenReacciones].sort(), [...originales].sort());
  assert.deepEqual(REACCIONES.map(r => r.id), originales);
});

test('La sala ofrece ocho reacciones directas y el resto del catálogo compartido en Más reacciones, todas una sola vez y con CSRF', async () => {
  const configuracion = {
    reaccionesDestacadas: ['corazon', 'aplauso', 'lightstick', 'fuego', 'fanchant', 'emocion', 'brillas', 'minicorazon'],
    ordenReacciones: ['corazon', 'aplauso', 'lightstick', 'fuego', 'fanchant', 'emocion', 'brillas', 'minicorazon', 'llorar', 'sorpresa', 'abrazo', 'corona', 'flores', 'risa', 'tristeza'],
  };
  const html = await ejs.renderFile(fileURLToPath(new URL('../src/views/_reacciones.ejs', import.meta.url)), {
    csrfToken: 'ficticio', accesosReacciones: configuracion.reaccionesDestacadas, ordenReacciones: configuracion.ordenReacciones,
    p: { id: 1, alias: 'Fan_Muestra', reacciones: REACCIONES.map(r => ({ ...r, total: 0, mias: 0, completa: false, etiqueta: r.texto })) },
  });
  const primeras = html.slice(0, html.indexOf('<details'));
  assert.deepEqual([...primeras.matchAll(/name="tipo" value="([^"]+)"/g)].map(m => m[1]), configuracion.reaccionesDestacadas);
  for (const r of REACCIONES) assert.equal((html.match(new RegExp(`name="tipo" value="${r.id}"`, 'g')) ?? []).length, 1);
  assert.match(html, /Más reacciones/);
  assert.match(html, /name="_csrf" value="ficticio"/);
});
