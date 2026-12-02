// «Mi ambiente» empieza en «Rosa humo» (E0156). La autora: fondo general #D2B8BF «Rosa humo», tarjetas y
// paneles #FFFFFF y el acento fucsia de siempre, para unir el editor con los ambientes rosados de las
// pantallas aprobadas. «Mi ambiente» sigue funcionando: son los valores iniciales, no una capa fija.
// - «Rosa humo» entra en las muestras de fondo y «Blanco» en las de paneles; al entrar salen marcadas con su
//   nombre (nunca «Color anterior»), y «Restaurar estilo K-ME» vuelve a ellas.
// - Se conservan las demás opciones. «Marfil» (#fffdf9, casi igual que el blanco) deja de ser muestra, pero se
//   sigue aceptando, como los colores de la primera muestra.
// - La hoja del editor empieza con los mismos valores que pone el script: sin destello del fondo antiguo.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { AmbienteVisual, montarAmbienteVisual } from '../js/kme-ambiente-visual.js';
import { documentoVisual } from './helpers/dom-visual.js';

function documento() {
  const doc = documentoVisual(), reglas = new Map();
  doc.documentElement = { style: { setProperty: (k, v) => reglas.set(k, v) } };
  const ids = Object.fromEntries(['mi-ambiente', 'opciones-ambiente', 'abrir-ambiente', 'cerrar-ambiente'].map((id) => [id, doc.createElement('div')]));
  ids['mi-ambiente'].append(ids['abrir-ambiente'], ids['cerrar-ambiente'], ids['opciones-ambiente']);
  ids['mi-ambiente'].open = true;
  const get = doc.getElementById; doc.getElementById = (id) => ids[id] || get(id);
  doc.addEventListener = () => {};
  const buscar = (n, f) => (f(n) ? n : n.children.map((c) => buscar(c, f)).find(Boolean));
  doc.buscar = (f) => buscar(ids['mi-ambiente'], f);
  return { doc, reglas };
}

test('Empieza en Rosa humo, con paneles blancos y el fucsia de siempre', () => {
  const { doc, reglas } = documento();
  const a = new AmbienteVisual(doc);
  assert.deepEqual(a.valores, { fondo: '#d2b8bf', acento: '#e83475', paneles: '#ffffff' });
  assert.equal(reglas.get('--ui-background'), '#d2b8bf');
  assert.equal(reglas.get('--ui-panel'), '#ffffff');
  assert.equal(reglas.get('--ui-accent'), '#e83475');
});

test('Rosa humo y Blanco son muestras, y se conservan las demás (Marfil, aceptado sin ser muestra)', () => {
  const { doc } = documento();
  const a = new AmbienteVisual(doc);
  assert.deepEqual(a.opciones.fondo.find((o) => o.color === '#d2b8bf'), { color: '#d2b8bf', nombre: 'Rosa humo' });
  assert.deepEqual(a.opciones.paneles.find((o) => o.color === '#ffffff'), { color: '#ffffff', nombre: 'Blanco' });
  for (const c of ['#f7f3ef', '#f7a9cf', '#c8b0f0', '#afd6f4', '#afe0bf', '#ffc799', '#eef1a2', '#d5d5d5']) assert.ok(a.opciones.fondo.some((o) => o.color === c), `fondo ${c}`);
  for (const c of ['#f7a9cf', '#c8b0f0', '#afd6f4', '#afe0bf', '#f9e3a7', '#d5d5d5']) assert.ok(a.opciones.paneles.some((o) => o.color === c), `paneles ${c}`);
  assert.ok(!a.opciones.paneles.some((o) => o.color === '#fffdf9'), 'Marfil ya no es muestra');
  for (const [campo, color] of [['paneles', '#fffdf9'], ['fondo', '#f5edf3'], ['paneles', '#fff4f7'], ['acento', '#296f98']]) {
    assert.doesNotThrow(() => a.elegir(campo, color), `${campo} ${color}, aceptado por compatibilidad`);
  }
});

test('Al entrar, Rosa humo y Blanco salen marcados con su nombre; Restaurar vuelve a ellos', () => {
  const { doc, reglas } = documento();
  const a = montarAmbienteVisual(doc);
  const muestra = (label) => doc.buscar((n) => n.getAttribute?.('aria-label') === label);
  assert.equal(muestra('Fondo general: Rosa humo').getAttribute('aria-pressed'), 'true');
  assert.equal(muestra('Tarjetas y paneles: Blanco').getAttribute('aria-pressed'), 'true');
  const textos = [];
  const recorrer = (n) => { if (n.className === 'nombre-color-ambiente') textos.push(n.textContent); n.children.forEach(recorrer); };
  recorrer(doc.getElementById('opciones-ambiente'));
  assert.deepEqual(textos, ['Rosa humo', 'Fucsia K-ME', 'Blanco'], 'sus nombres, nunca «Color anterior»');
  muestra('Fondo general: Cielo').click();
  muestra('Tarjetas y paneles: Lavanda').click();
  assert.equal(reglas.get('--ui-background'), '#afd6f4');
  doc.buscar((n) => n.textContent === 'Restaurar estilo K-ME').click();
  assert.deepEqual(a.valores, { fondo: '#d2b8bf', acento: '#e83475', paneles: '#ffffff' });
  assert.equal(reglas.get('--ui-background'), '#d2b8bf');
});

test('La hoja del editor empieza con los mismos valores que pone el script (sin destello del fondo antiguo)', async () => {
  const { doc, reglas } = documento();
  new AmbienteVisual(doc);
  const raiz = /:root\{([\s\S]*?)\}/.exec(await readFile(new URL('../css/kme-muestras.css', import.meta.url), 'utf8'))?.[1] ?? '';
  for (const v of ['--ui-background', '--ui-panel', '--ui-accent', '--ui-accent-soft', '--ui-accent-text']) {
    assert.match(raiz, new RegExp(`${v}:${reglas.get(v)}[;\\s]`, 'i'), `${v} = ${reglas.get(v)}`);
  }
});
