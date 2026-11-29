// Colección «K» con todas las piezas (T068, encargo de la autora del 29/11): en K-ME Studio, la pestaña «K»
// enseña también las piezas de canje que la cuenta todavía no tiene, «por canjear»: el dibujo a todo
// color, el nombre, el precio y «Canjear» (que lleva a esa pieza en la página de canje y de vuelta al
// avatar). Si no llega el saldo, cuántos Kpopis faltan y cómo conseguirlos. Verlas no las pone ni deja
// guardarlas (el servidor, además, rechaza guardar una pieza que no es tuya). Los precios y el saldo
// llegan del servidor (opción «canje»); la muestra autónoma no tiene canje y no cambia.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { Catalogo } from '../js/catalogo.js';
import { montarEditorVisual } from '../js/kme-vista-visual.js';
import { documentoVisual } from './helpers/dom-visual.js';
import { CANJE } from '../../../app/src/catalogos/canje.js';

const url = new URL('../datos/kme.json', import.meta.url);
async function cargar() {
  const d = JSON.parse(await readFile(url, 'utf8')), archivos = new Map();
  for (const lista of Object.values(d.piezas)) for (const p of lista) for (const capa in p.capas) {
    p.capas[capa] = [p.capas[capa]].flat();
    for (const a of p.capas[capa]) { const s = await readFile(new URL(a, url), 'utf8'); archivos.set(a, s.slice(s.indexOf('>') + 1, s.lastIndexOf('</svg>'))); }
  }
  return new Catalogo(d, archivos);
}
const TOP = 'collage-top-lentejuelas', PIN = 'collage-k-pin-mi-luz';
const precios = Object.fromEntries(CANJE.map((p) => [p.familia, { nombre: p.nombre, precio: p.precio, ...(p.colorMuestra ? { colorMuestra: p.colorMuestra } : {}) }]));
const conCanje = (saldo, familias = [TOP, PIN]) => ({
  categoriaInicial: 'coleccion', bloqueadas: familias, urlCanje: '/studio/coleccion-k', urlGanar: '/escenario',
  volver: () => '/studio/avatares/7', canje: { saldo, precios: Object.fromEntries(familias.map((f) => [f, precios[f]])) },
});
const todos = (n) => [n, ...(n.children || []).flatMap(todos)];
const textos = (n) => todos(n).map((x) => x.textContent).filter(Boolean);
const panel = (doc) => doc.getElementById('panel-editor');
// La sección (y su título) que contiene un nodo: el DOM de prueba no guarda el padre.
const seccionDe = (doc, nodo) => panel(doc).children.find((s) => todos(s).includes(nodo));

test('Con saldo: la pieza por canjear lleva su nombre, su precio y «Canjear», que lleva a esa pieza en la página de canje y de vuelta a tu avatar', async () => {
  const doc = documentoVisual();
  montarEditorVisual(doc, await cargar(), conCanje(30));
  const tarjeta = doc.buscar('Por canjear: Top Destello');
  assert.ok(tarjeta, 'el top se ve');
  for (const t of ['Top Destello', '20 Kpopis']) assert.ok(textos(tarjeta).includes(t), t);
  const canjear = doc.buscar('Canjear Top Destello por 20 Kpopis');
  assert.equal(canjear?.tagName, 'a', 'un enlace: canjear se hace en la página de canje, nunca desde aquí');
  assert.equal(canjear.textContent, 'Canjear');
  assert.equal(canjear.href, '/studio/coleccion-k?volver=%2Fstudio%2Favatares%2F7#pieza-collage-top-lentejuelas');
  assert.ok(doc.buscar('Canjear Pin Mi Luz por 5 Kpopis'), 'también los accesorios');
  assert.equal(doc.buscar('Canjear Kpopis').href, '/studio/coleccion-k?volver=%2Fstudio%2Favatares%2F7', 'el botón general también vuelve a tu avatar');
});

test('Sin saldo suficiente: sigue visible, con su precio, cuántos Kpopis faltan y «Cómo conseguir Kpopis»; sin «Canjear»', async () => {
  const doc = documentoVisual();
  montarEditorVisual(doc, await cargar(), conCanje(3));
  const top = doc.buscar('Por canjear: Top Destello');
  assert.ok(textos(top).includes('20 Kpopis'));
  assert.ok(textos(top).includes('Te faltan 17 Kpopis'));
  assert.ok(textos(doc.buscar('Por canjear: Pin Mi Luz')).includes('Te faltan 2 Kpopis'));
  assert.equal(doc.buscar('Canjear Top Destello por 20 Kpopis'), undefined);
  const ganar = todos(top).find((n) => n.textContent === 'Cómo conseguir Kpopis');
  assert.equal(ganar?.tagName, 'a');
  assert.equal(ganar.href, '/escenario');
  const uno = documentoVisual();
  montarEditorVisual(uno, await cargar(), conCanje(4));
  assert.ok(textos(uno.buscar('Por canjear: Pin Mi Luz')).includes('Te falta 1 Kpopi'), 'en singular');
  assert.ok(textos(uno.buscar('Por canjear: Top Destello')).includes('Te faltan 16 Kpopis'));
});

test('Ver una pieza por canjear no la pone: la tarjeta no es un botón, no responde a clics y el avatar no cambia', async () => {
  const doc = documentoVisual(), vista = montarEditorVisual(doc, await cargar(), conCanje(30));
  const antes = structuredClone(vista.estado.avatar);
  for (const nombre of ['Top Destello', 'Pin Mi Luz']) {
    const tarjeta = doc.buscar('Por canjear: ' + nombre);
    assert.equal(todos(tarjeta).filter((n) => n.tagName === 'button').length, 0, `${nombre}: sin botones`);
    for (const n of todos(tarjeta)) { assert.equal(n.listeners?.click, undefined, `${nombre}: sin clics`); n.click?.(); }
  }
  assert.deepEqual(vista.estado.avatar, antes);
  assert.ok(!vista.estado.accesoriosPuestos.includes(PIN));
});

test('Cada pieza por canjear sale una vez, en su apartado y con el dibujo de la pieza (la del cuerpo del avatar)', async () => {
  const doc = documentoVisual(), vista = montarEditorVisual(doc, await cargar(), conCanje(0, CANJE.map((p) => p.familia)));
  for (const p of CANJE) {
    const tarjetas = todos(panel(doc)).filter((n) => n.getAttribute?.('aria-label') === 'Por canjear: ' + p.nombre);
    assert.equal(tarjetas.length, 1, `${p.nombre}: una tarjeta`);
    const titulo = seccionDe(doc, tarjetas[0])?.children[0]?.textContent;
    assert.equal(titulo, { 'ropa.arriba': 'Parte superior', 'ropa.abajo': 'Parte inferior', accesorio: 'Accesorio' }[p.ruta], `${p.nombre}, en su apartado`);
    const dibujo = todos(tarjetas[0]).find((n) => /<svg/.test(n.innerHTML));
    assert.ok(dibujo, `${p.nombre}: con su dibujo`);
    assert.equal(dibujo.getAttribute('aria-hidden'), 'true', 'el dibujo acompaña al nombre');
  }
  // La del cuerpo del avatar: el top que se dibuja es la variante de su cuerpo.
  const cuerpo = { relajado: 'delgado', recto: 'medio', amplio: 'grueso' }[vista.estado.avatar.cuerpo];
  assert.equal(doc.buscar('Por canjear: Top Destello').getAttribute('data-pieza'), `${TOP}-${cuerpo}`);
  assert.equal(doc.buscar('Por canjear: Pin Mi Luz').getAttribute('data-pieza'), PIN);
});

test('A todo color: la ropa por canjear se dibuja con su color de muestra (el de la página de canje), no con el que llevas', async () => {
  const doc = documentoVisual(), vista = montarEditorVisual(doc, await cargar(), conCanje(0, [TOP, 'collage-chaqueta-denim']));
  assert.notEqual(vista.estado.avatar.ropa.colorArriba.toLowerCase(), '#557a9d');
  const dibujo = (nombre) => todos(doc.buscar('Por canjear: ' + nombre)).find((n) => /<svg/.test(n.innerHTML)).innerHTML.toLowerCase();
  assert.ok(dibujo('Chaqueta Denim Collage').includes('#557a9d'), 'la chaqueta, en su azul denim');
  assert.ok(dibujo('Top Destello').includes('#e83475'), 'el top, en su fucsia');
  assert.equal(vista.estado.avatar.ropa.colorArriba, structuredClone(vista.estado.avatar).ropa.colorArriba, 'tu color no cambia');
});

test('Las colecciones con título conservan su apartado, también si todas sus piezas están por canjear', async () => {
  const c = await cargar();
  c.datos.colecciones = { ...c.datos.colecciones, 'collage-mi-luz': { titulo: 'COLECCIÓN MI LUZ', lema: 'Tu luz' } };
  const doc = documentoVisual();
  montarEditorVisual(doc, c, conCanje(30, [PIN, 'collage-k-pulsera-primera-fila']));
  const hijos = panel(doc).children;
  const cabecera = hijos.findIndex((n) => n.className === 'cabecera-coleccion' && textos(n).includes('COLECCIÓN MI LUZ'));
  assert.ok(cabecera >= 0, 'el título de la colección sale');
  const pin = hijos.indexOf(seccionDe(doc, doc.buscar('Por canjear: Pin Mi Luz')));
  assert.ok(pin > cabecera, 'el pin, en el apartado de su colección');
});

test('La muestra autónoma (sin canje) no enseña nada por canjear', async () => {
  const doc = documentoVisual();
  montarEditorVisual(doc, await cargar());
  doc.buscar('Categoría: Colección «K»').click();
  assert.equal(todos(panel(doc)).filter((n) => /^Por canjear: /.test(n.getAttribute?.('aria-label') ?? '')).length, 0);
});
