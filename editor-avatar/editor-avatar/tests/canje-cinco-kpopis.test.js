// Pin Mi Luz y Pulsera Primera Fila (entrega de ChatGPT `entrega-chatgpt-canje-5-kpopis-v1`, E0115):
// dos accesorios nuevos de Colección «K» que se canjean por 5 Kpopis en la app.
// - Entran en el catálogo del editor como piezas nuevas, con ids nuevos: no sustituyen nada.
// - El pin va en el pecho (ranura «pecho») y la pulsera en la muñeca (ranura «muneca»): se pueden
//   llevar juntos con el sistema de varios accesorios (D071).
// - Una variante por cuerpo; la pulsera, además, la de los brazos con camiseta (sin manga larga).
// - Sus dibujos solo incrustan PNG pequeños (20 KiB y 256 px como mucho), sin enlaces externos, y
//   con ids «collage-».
// - Se dibujan con los tres cuerpos.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { Catalogo } from '../js/catalogo.js';
import { normalizarAvatar } from '../js/estado.js';
import { svgDelAvatar } from '../js/renderizador.js';

const URL_DATOS = new URL('../datos/kme.json', import.meta.url);
const PIN = 'collage-k-pin-mi-luz', PULSERA = 'collage-k-pulsera-primera-fila';
const CUERPOS = { relajado: 'delgado', recto: 'medio', amplio: 'grueso' };

async function cargar() {
  const d = JSON.parse(await readFile(URL_DATOS, 'utf8')), archivos = new Map();
  for (const lista of Object.values(d.piezas)) for (const p of lista) for (const capa in p.capas) {
    p.capas[capa] = [p.capas[capa]].flat();
    for (const ruta of p.capas[capa]) { const s = await readFile(new URL(ruta, URL_DATOS), 'utf8'); archivos.set(ruta, s.slice(s.indexOf('>') + 1, s.lastIndexOf('</svg>'))); }
  }
  return new Catalogo(d, archivos);
}
const pieza = (d, id) => d.piezas.accesorio.find((p) => p.id === id);

test('Pin Mi Luz: accesorio nuevo de Colección «K», en el pecho, una variante por cuerpo', async () => {
  const d = JSON.parse(await readFile(URL_DATOS, 'utf8'));
  const p = pieza(d, PIN);
  assert.ok(p, 'falta Pin Mi Luz en el catálogo');
  assert.equal(p.nombre, 'Pin Mi Luz');
  assert.equal(p.coleccion, 'collage-mi-luz', 'su propia colección: Spotlight son propuestas sin canje (D077)');
  assert.equal(p.ranura, 'pecho');
  assert.equal(p.zona, 'cuerpo');
  assert.deepEqual(p.indicePorCuerpo, { relajado: 0, recto: 1, amplio: 2 });
  assert.deepEqual(p.capas.accesorio, Object.values(CUERPOS).map((v) => `../assets/kme/accesorio/collage-pin-mi-luz-${v}.svg`));
});

test('Pulsera Primera Fila: en la muñeca, una variante por cuerpo y otra con camiseta', async () => {
  const d = JSON.parse(await readFile(URL_DATOS, 'utf8'));
  const p = pieza(d, PULSERA);
  assert.ok(p, 'falta Pulsera Primera Fila en el catálogo');
  assert.equal(p.nombre, 'Pulsera Primera Fila');
  assert.equal(p.ranura, 'muneca');
  assert.equal(p.zona, 'muneca');
  assert.deepEqual(p.indicePorCuerpo, { relajado: 0, recto: 1, amplio: 2 });
  assert.deepEqual(p.indiceSinPerfilIntegrado, { relajado: 3, recto: 4, amplio: 5 });
  assert.deepEqual(p.capas.accesorio, [
    ...Object.values(CUERPOS).map((v) => `../assets/kme/accesorio/collage-pulsera-primera-fila-${v}.svg`),
    ...Object.values(CUERPOS).map((v) => `../assets/kme/accesorio/collage-pulsera-primera-fila-camiseta-${v}.svg`),
  ]);
  assert.ok(d.ranurasAccesorio.includes('pecho') && d.ranurasAccesorio.includes('muneca'), 'las dos ranuras existen');
});

test('Sus dibujos son seguros: viewBox 400 × 480, título, un PNG incrustado de 20 KiB y 256 px como mucho, ids «collage-»', async () => {
  const d = JSON.parse(await readFile(URL_DATOS, 'utf8'));
  for (const id of [PIN, PULSERA]) {
    for (const ruta of pieza(d, id).capas.accesorio) {
      const svg = await readFile(new URL(ruta, URL_DATOS), 'utf8');
      assert.match(svg, /viewBox="0 0 400 480"/, ruta);
      assert.match(svg, /<title>.+<\/title>/, ruta);
      assert.doesNotMatch(svg, /<script|<foreignObject|\bon\w+\s*=|\ssrc\s*=|https?:\/\/(?!www\.w3\.org)/i, ruta);
      const enlaces = [...svg.matchAll(/(?:xlink:)?href="([^"]*)"/g)].map((m) => m[1]);
      assert.equal(enlaces.length, 1, `${ruta}: una textura`);
      const m = /^data:image\/png;base64,([A-Za-z0-9+/]+={0,2})$/.exec(enlaces[0]);
      assert.ok(m, `${ruta}: solo PNG incrustado`);
      const png = Buffer.from(m[1], 'base64');
      assert.equal(png.subarray(0, 8).toString('hex'), '89504e470d0a1a0a', `${ruta}: firma PNG`);
      assert.ok(png.length <= 20 * 1024, `${ruta}: ${png.length} bytes`);
      assert.ok(png.readUInt32BE(16) <= 256 && png.readUInt32BE(20) <= 256, `${ruta}: 256 px como mucho`);
      for (const [, i] of svg.matchAll(/\sid="([^"]+)"/g)) assert.match(i, /^collage-/, `${ruta}: id ${i}`);
    }
  }
});

test('Con cada cuerpo, el pin y la pulsera se dibujan a la vez, cada uno con la variante de ese cuerpo', async () => {
  const c = await cargar();
  // La etiqueta <image> de un archivo (su posición y tamaño), para reconocerla en el dibujo.
  const imagen = (ruta) => /<image\b[^>]*?(?=\shref=)/.exec(c.archivos.get(ruta))[0];
  for (const cuerpo of Object.keys(CUERPOS)) {
    const a = normalizarAvatar({ cuerpo, accesorio: PULSERA, accesoriosExtra: [PIN] }, c.porDefecto);
    const svg = svgDelAvatar(c, a, { conFondo: false });
    const pin = c.pieza('accesorio', PIN), pulsera = c.pieza('accesorio', PULSERA);
    const rutaPin = pin.capas.accesorio[c.indiceVariante(pin, a)];
    const rutaPulsera = pulsera.capas.accesorio[c.indiceVariante(pulsera, a)];
    assert.ok(rutaPin && rutaPulsera, `${cuerpo}: hay variante para el cuerpo`);
    assert.ok(svg.includes(imagen(rutaPin)), `${cuerpo}: el pin, con su variante (${rutaPin})`);
    assert.ok(svg.includes(imagen(rutaPulsera)), `${cuerpo}: la pulsera, con su variante (${rutaPulsera})`);
  }
});
