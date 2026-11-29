// Pruebas del script del encuentro «PRIMER ENCORE» (E0115), sin navegador:
// - los cálculos (public/js/encuentro-estado.js): qué zonas se renuevan cuando cambia lo compartido;
// - el script (public/js/encuentro.js): consulta cada 5 s sin solaparse, se para al ocultar la página,
//   conserva lo último si falla la red y no pinta HTML escrito por el navegador;
// - la página: los avisos en role="status" y el movimiento, solo sin prefers-reduced-motion.
// No necesitan la base de datos.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { zonasQueCambian, clavePremio, leerEstado, ZONAS } from '../public/js/encuentro-estado.js';

const leer = (ruta) => readFileSync(new URL(ruta, import.meta.url), 'utf8');
const SCRIPT = leer('../public/js/encuentro.js');
const VISTA = leer('../src/views/encuentro.ejs');
const CSS = leer('../public/css/escenario.css');
const BLOQUE = CSS.slice(CSS.indexOf('/* ENCUENTRO (E0115)'), CSS.indexOf('/* fin encuentro */'));

const base = {
  aportaciones: 3, meta: 6, energia: 50, alcanzada: false, abierto: true, mias: ['aplauso'], recogido: false, puedeRecoger: false,
  fans: [{ alias: 'fan_uno', acciones: ['aplauso'], esMio: true }, { alias: 'fan_dos', acciones: ['corazon', 'luz'], esMio: false }],
};
const con = (cambios) => ({ ...structuredClone(base), ...cambios });

test('sin estado anterior se renuevan todas las zonas; si nada cambia, ninguna', () => {
  assert.deepEqual(zonasQueCambian(null, base), ZONAS);
  assert.deepEqual(zonasQueCambian(base, structuredClone(base)), []);
});

test('cada cambio renueva solo su zona: la energía, tus apoyos, el premio o los fans', () => {
  assert.deepEqual(zonasQueCambian(base, con({ aportaciones: 4, energia: 67 })), ['energia']);
  assert.deepEqual(zonasQueCambian(base, con({ mias: ['aplauso', 'luz'] })), ['acciones']);
  assert.deepEqual(zonasQueCambian(base, con({ mias: ['aplauso'] })), [], 'los mismos apoyos: nada');
  assert.deepEqual(zonasQueCambian(base, con({ abierto: false })), ['acciones', 'premio']);
  assert.deepEqual(zonasQueCambian(base, con({ puedeRecoger: true })), ['premio']);
  const otroFan = con({ fans: [...base.fans, { alias: 'fan_tres', acciones: ['luz'], esMio: false }] });
  assert.deepEqual(zonasQueCambian(base, otroFan), ['fans']);
  const otroSimbolo = con({}); otroSimbolo.fans[1].acciones.push('aplauso');
  assert.deepEqual(zonasQueCambian(base, otroSimbolo), ['fans']);
});

test('la clave del premio es la misma en la vista y en el script', () => {
  assert.equal(clavePremio(base), 'false|false|false|true');
  assert.match(VISTA, /const clavePremio = \[e\.alcanzada, e\.puedeRecoger, e\.recogido, e\.abierto\]\.join\('\|'\)/);
});

test('el estado escrito en la página se lee; si no vale, null (y el script lo pide)', () => {
  assert.deepEqual(leerEstado(JSON.stringify(base)), base);
  for (const malo of ['', 'no es json', '{"fans":3}', 'null']) assert.equal(leerEstado(malo), null, malo);
});

test('el script consulta cada 5 segundos, de una en una, y se para con la página oculta o al salir', () => {
  assert.match(SCRIPT, /const CADA = 5000;/);
  assert.match(SCRIPT, /setTimeout\(consultar, CADA\)/, 'la siguiente consulta se programa al terminar la anterior');
  assert.doesNotMatch(SCRIPT, /setInterval/, 'sin setInterval: nunca dos consultas a la vez');
  assert.match(SCRIPT, /if \(enMarcha > 0\) \{ programar\(\); return; \}/, 'si hay algo en marcha, espera');
  assert.match(SCRIPT, /visibilitychange/);
  assert.match(SCRIPT, /document\.visibilityState !== 'visible'/);
  assert.match(SCRIPT, /pagehide/);
});

test('si falla la red, se queda lo último que llegó y se avisa una vez', () => {
  assert.match(SCRIPT, /ultimo = estado; \/\/ solo si la página ya lo enseña/, 'el estado solo cambia cuando ya se ve');
  assert.match(SCRIPT, /if \(!fallando\) \{\s*fallando = true;/);
  assert.match(SCRIPT, /Ves lo último que llegó/);
});

test('el script no pinta HTML del navegador: trae las zonas de la página del servidor y escribe los avisos como texto', () => {
  assert.doesNotMatch(SCRIPT, /innerHTML|outerHTML|insertAdjacentHTML|document\.write/);
  assert.match(SCRIPT, /new DOMParser\(\)\.parseFromString/);
  assert.match(SCRIPT, /p\.textContent = texto;/);
});

test('la página: tus avisos y los de la red en role="status", y «Actualizar» sin JavaScript', () => {
  assert.match(VISTA, /<div class="encuentro__avisos" id="encuentro-aviso" role="status">/);
  assert.match(VISTA, /<div class="encuentro__avisos" role="status" data-aviso-red><\/div>/);
  for (const zona of ZONAS) assert.match(VISTA, new RegExp(`data-zona="${zona}"`), zona);
  assert.match(VISTA, /Para ver los apoyos nuevos, pulsa «Actualizar»\./);
});

test('el movimiento (la barra al crecer y el salto de un apoyo nuevo), solo sin prefers-reduced-motion', () => {
  assert.ok(BLOQUE.length > 500, 'falta el bloque «ENCUENTRO» … «/* fin encuentro */» de escenario.css');
  const quieto = BLOQUE.replace(/@media \(prefers-reduced-motion: no-preference\) \{[\s\S]*?\n\}/, '');
  assert.doesNotMatch(quieto, /animation|transition|@keyframes/);
  assert.match(BLOQUE, /@media \(prefers-reduced-motion: no-preference\) \{[\s\S]*animation: encuentro-salto/);
});
