// Un color propio para cada accesorio de Colección «K» (la autora, por ChatGPT, E0115).
// - El catálogo dice qué piezas se pueden recolorear y qué color de su dibujo es la «zona principal»
//   (el fucsia de la tela, la estrella o la luz): «coloresPropios». El metal, las texturas y los brillos
//   no cambian. El gorro sigue con su propio color (colorGorro, lote 02).
// - Las piezas que son una foto (Pin Mi Luz y Pulsera Primera Fila) se tiñen con un filtro solo en lo
//   rosado, sin tocar el blanco, el negro ni el metal.
// - La receta gana «coloresAccesorio»: un color por pieza; vacío, el avatar se ve como siempre.
// - Cada pieza lleva el suyo: pintar el lazo no cambia el bolso.
// - En Colección «K», un apartado de color por cada pieza recoloreable que llevas puesta, con su nombre.
// - Solo valen colores de la paleta única y piezas recoloreables (la misma regla en el servidor).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { Catalogo } from '../js/catalogo.js';
import { normalizarAvatar } from '../js/estado.js';
import { svgDelAvatar } from '../js/renderizador.js';
import { EditorVisual } from '../js/kme-editor-visual.js';
import { montarEditorVisual } from '../js/kme-vista-visual.js';
import { coloresAccesorioValidos } from '../js/kme-receta.js';
import { documentoVisual } from './helpers/dom-visual.js';

async function cargar() {
  const url = new URL('../datos/kme.json', import.meta.url), d = JSON.parse(await readFile(url, 'utf8')), archivos = new Map();
  for (const lista of Object.values(d.piezas)) for (const p of lista) for (const capa in p.capas) {
    p.capas[capa] = [p.capas[capa]].flat();
    for (const a of p.capas[capa]) { const s = await readFile(new URL(a, url), 'utf8'); archivos.set(a, s.slice(s.indexOf('>') + 1, s.lastIndexOf('</svg>'))); }
  }
  return new Catalogo(d, archivos);
}
const LAZO = 'collage-k06-lazo-saten', BOLSO = 'collage-k06-bolso-encore', LAZO_ENCORE = 'collage-k-lazo-saten';
const PIN = 'collage-k-pin-mi-luz', LUZ = 'collage-lightstick-estudio';
const AZUL = '#2457d6', CARMIN = '#b5122e', FUCSIA = '#e83475';
const veces = (svg, texto) => svg.split(texto).length - 1;
const avatar = (c, extra) => normalizarAvatar({ ...c.porDefecto, accesoriosExtra: [], ...extra }, c.porDefecto);

test('Catálogo: todos los accesorios de Colección «K» se pueden recolorear (menos el gorro, que ya tenía su color); las fotos, con tinte', async () => {
  const c = await cargar();
  const propios = c.datos.coloresPropios;
  assert.ok(propios, 'falta «coloresPropios» en el catálogo');
  const especiales = c.piezas('accesorio').filter((p) => (p.coleccion ?? '').startsWith('collage-') && p.id !== 'collage-gorro-punto').map((p) => p.id);
  assert.deepEqual(Object.keys(propios).sort(), especiales.sort());
  for (const [id, regla] of Object.entries(propios)) {
    if (id === PIN || id === 'collage-k-pulsera-primera-fila') assert.equal(regla.tinte, true, `${id}: es una foto, con tinte`);
    else assert.ok(regla.cambia?.[FUCSIA] === 0, `${id}: cambia su fucsia (la zona principal)`);
  }
  assert.deepEqual(c.porDefecto.coloresAccesorio, {}, 'la receta gana el campo, vacío');
});

test('Sin color elegido, el avatar se dibuja igual que antes del campo nuevo', async () => {
  const c = await cargar();
  const sinCampo = { ...c.porDefecto, accesorio: LAZO, accesoriosExtra: [BOLSO] };
  delete sinCampo.coloresAccesorio;
  const antes = svgDelAvatar(c, normalizarAvatar(sinCampo, c.porDefecto), { id: 'x' });
  const ahora = svgDelAvatar(c, avatar(c, { accesorio: LAZO, accesoriosExtra: [BOLSO], coloresAccesorio: {} }), { id: 'x' });
  assert.equal(ahora, antes);
});

test('El color elegido cambia solo la zona principal de esa pieza: el lazo azul, el bolso sigue fucsia', async () => {
  const c = await cargar();
  const base = avatar(c, { accesorio: LAZO, accesoriosExtra: [BOLSO] });
  const pintado = avatar(c, { accesorio: LAZO, accesoriosExtra: [BOLSO], coloresAccesorio: { [LAZO]: AZUL } });
  const a = svgDelAvatar(c, base, { id: 'x' }), b = svgDelAvatar(c, pintado, { id: 'x' });
  const fucsiaDelLazo = veces(c.archivos.get(c.pieza('accesorio', LAZO).capas.accesorio[0]), `"${FUCSIA}"`);
  assert.ok(fucsiaDelLazo > 0);
  assert.equal(veces(b, `"${AZUL}"`) - veces(a, `"${AZUL}"`), fucsiaDelLazo, 'el fucsia del lazo pasa a azul');
  assert.equal(veces(a, `"${FUCSIA}"`) - veces(b, `"${FUCSIA}"`), fucsiaDelLazo, 'y solo el del lazo: el bolso conserva el suyo');
  // También en una pieza de Encore y en el lightstick (su luz).
  for (const id of [LAZO_ENCORE, LUZ]) {
    const x = svgDelAvatar(c, avatar(c, { accesorio: id, coloresAccesorio: { [id]: CARMIN } }), { id: 'x' });
    assert.ok(x.includes(`"${CARMIN}"`), `${id}: con carmín`);
  }
});

test('Una pieza que es una foto (el pin) se tiñe con un filtro del color elegido, sin cambiar el archivo', async () => {
  const c = await cargar();
  const svg = svgDelAvatar(c, avatar(c, { accesorio: PIN, coloresAccesorio: { [PIN]: AZUL } }), { id: 'x' });
  assert.match(svg, /<filter id="x-collage-tinte-collage-k-pin-mi-luz"[\s\S]*?flood-color="#2457d6"[\s\S]*?<\/filter>/);
  assert.match(svg, /<g filter="url\(#x-collage-tinte-collage-k-pin-mi-luz\)">/);
  assert.doesNotMatch(svgDelAvatar(c, avatar(c, { accesorio: PIN }), { id: 'x' }), /collage-tinte/, 'sin color, sin filtro');
});

test('Elegir el color de una pieza en el editor: se guarda en la receta y solo vale con colores de la paleta y piezas recoloreables', async () => {
  const c = await cargar(), e = new EditorVisual(c);
  e.elegirPieza('accesorio', LAZO);
  e.elegirColor(`coloresAccesorio.${LAZO}`, AZUL);
  assert.deepEqual(e.avatar.coloresAccesorio, { [LAZO]: AZUL });
  assert.throws(() => e.elegirColor(`coloresAccesorio.${LAZO}`, '#123456'), /Color no válido/);
  assert.throws(() => e.elegirColor('coloresAccesorio.gafas', AZUL), /Color no válido/);
  // La regla común (editor y servidor).
  assert.equal(coloresAccesorioValidos(c, {}), true);
  assert.equal(coloresAccesorioValidos(c, { [LAZO]: AZUL, [BOLSO]: CARMIN }), true);
  assert.equal(coloresAccesorioValidos(c, { gafas: AZUL }), false);
  assert.equal(coloresAccesorioValidos(c, { [LAZO]: '#123456' }), false);
  assert.equal(coloresAccesorioValidos(c, [AZUL]), false);
  assert.equal(coloresAccesorioValidos(c, null), false);
});

test('En Colección «K», un apartado de color por cada pieza recoloreable que llevas, con su nombre', async () => {
  const c = await cargar(), doc = documentoVisual();
  const vista = montarEditorVisual(doc, c, { categoriaInicial: 'coleccion' });
  vista.estado.elegirPieza('accesorio', LAZO);
  vista.estado.alternarAccesorio(BOLSO);
  vista.actualizar();
  assert.ok(doc.buscar('Color de Lazo Satén Spotlight: Azul eléctrico'), 'el color del lazo');
  assert.ok(doc.buscar('Color de Bolso Spotlight con photocard: Carmín'), 'el color del bolso, aparte');
  doc.buscar('Color de Lazo Satén Spotlight: Azul eléctrico').click();
  assert.deepEqual(vista.estado.avatar.coloresAccesorio, { [LAZO]: AZUL }, 'el clic pinta solo el lazo');
});
