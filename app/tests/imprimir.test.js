// «IMPRIMIR Y LLEVAR CONTIGO» (D119, encargo de la autora del 29/11): reunir la impresión en una zona.
// - Se llega desde Mis avatares y Mis sellos, con esa creación preseleccionada; se elige cualquier creación
//   PROPIA (el servidor lo comprueba: lo de otra cuenta no se ve ni se dibuja).
// - «Photocards»: las opciones que ya existían, con sus nombres y medidas, y LAS MISMAS funciones
//   (kme-impresion.js del editor para el avatar; sello-impresion.js para el sello): no se tocan.
// - «Diseños para otros productos»: solo avatar, solo sello o los dos, sobre camiseta, tote bag o taza; un
//   ejemplo orientativo y un PNG del diseño (transparente, a 300 ppp, sin el objeto ni la interfaz),
//   hecho desde el dibujo original. Los cálculos, en public/js/kme-productos.js (servidor y navegador).
// - Nada se compra ni se envía.
// Necesitan app/.env.local (las de la página). Ejecutar desde app/:  npm test

import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import zlib from 'node:zlib';
import { readFileSync } from 'node:fs';
import { recetaPorDefecto } from '../src/services/avatarCatalogo.js';
import {
  PRODUCTOS, COMPOSICIONES, ORDENES, DISPOSICIONES, PPP, componerDiseno, vistaPrevia, pngConPpp, nombreDiseno, cmA300, ampliacion, AMPLIACION_MAXIMA,
  RESOLUCIONES, pxDesdeCm, leerPpp, tamanoProducto, leerTamano, medidasTexto, LIBRE, leerAnchoLibre, disenoLibre, medidasLibre, nombreLibre, FORMATOS_PHOTOCARD,
} from '../public/js/kme-productos.js';
import { formatosPhotocard } from '../../editor-avatar/editor-avatar/js/kme-impresion.js';

const leer = (ruta) => readFileSync(new URL(ruta, import.meta.url), 'utf8');
// Dos creaciones de prueba con las proporciones reales: el avatar de cuerpo entero (350 × 450) y el sello
// (el lienzo del logo, 354 × 507).
const AVATAR = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="25 -5 350 450" width="350"><defs><linearGradient id="g1"/></defs><circle cx="200" cy="200" r="100" fill="url(#g1)"/></svg>';
const SELLO = '<svg class="sello" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 354 507" width="300" role="img" aria-label="Sello"><rect width="354" height="507" fill="#ffd000"/></svg>';
const piezas = (svg) => [...svg.matchAll(/<svg\b[^>]*data-pieza="(avatar|sello)"[^>]*>/g)].map((m) => ({
  tipo: m[1], x: Number(/\sx="([\d.]+)"/.exec(m[0])[1]), y: Number(/\sy="([\d.]+)"/.exec(m[0])[1]),
  ancho: Number(/\swidth="([\d.]+)"/.exec(m[0])[1]), alto: Number(/\sheight="([\d.]+)"/.exec(m[0])[1]), etiqueta: m[0],
}));

// --- Sin base de datos: las composiciones y el PNG ---

test('tres productos y tres composiciones; 300 ppp', () => {
  assert.deepEqual(PRODUCTOS.map((p) => [p.id, p.nombre]), [['camiseta', 'Camiseta'], ['tote', 'Tote bag'], ['taza', 'Taza']]);
  assert.deepEqual(COMPOSICIONES.map((c) => [c.id, c.nombre]), [['avatar', 'Solo avatar'], ['sello', 'Solo sello'], ['ambos', 'Avatar y sello juntos']]);
  assert.equal(PPP, 300);
  assert.equal(cmA300(3000), 25.4);
  assert.equal(cmA300(900), 7.6);
});

// La autora (29/11): con los dos, SIEMPRE uno al lado del otro, con la misma altura y sobre la misma línea
// de base horizontal; la separación, según el producto; y quien diseña elige cuál va primero.
test('los dos: uno al lado del otro, misma altura y misma línea de base, sin recortar ni deformar; fondo transparente', () => {
  for (const producto of ['camiseta', 'tote', 'taza']) {
    const d = componerDiseno({ avatar: AVATAR, sello: SELLO, composicion: 'ambos', producto });
    const [a, s] = piezas(d.svg);
    assert.deepEqual([a.tipo, s.tipo], ['avatar', 'sello'], `${producto}: el avatar primero, por defecto`);
    assert.ok(a.x + a.ancho < s.x, `${producto}: uno al lado del otro, separados`);
    assert.ok(Math.abs(a.alto - s.alto) < 0.01, `${producto}: la misma altura`);
    assert.ok(Math.abs((a.y + a.alto) - (s.y + s.alto)) < 0.01, `${producto}: la misma línea de base`);
    assert.ok(Math.abs(a.ancho / a.alto - 350 / 450) < 0.001 && Math.abs(s.ancho / s.alto - 354 / 507) < 0.001, `${producto}: con sus proporciones`);
    assert.match(a.etiqueta, /viewBox="25 -5 350 450"/, 'el avatar entero, con su propio encuadre');
    assert.match(a.etiqueta, /preserveAspectRatio="xMidYMid meet"/);
    assert.match(s.etiqueta, /viewBox="0 0 354 507"/);
    assert.ok(a.x >= 60 && a.y >= 60, `${producto}: con margen alrededor`);
    assert.doesNotMatch(d.svg.replace(/<svg\b[^>]*data-pieza[\s\S]*?<\/svg>/g, ''), /<rect|<path|fill=/, 'nada más: ni fondo ni el dibujo del producto');
    assert.ok(d.svg.includes('fill="#ffd000"'), 'el fondo propio del sello se conserva');
  }
  const camiseta = componerDiseno({ avatar: AVATAR, sello: SELLO, composicion: 'ambos', producto: 'camiseta' });
  assert.deepEqual([camiseta.anchoPx, camiseta.altoPx], [3000, 1913], 'camiseta: 3000 px en el lado largo (25,4 cm a 300 ppp)');
  assert.match(camiseta.svg, /^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg" width="3000" height="1913" viewBox="0 0 1756 1120"/);
  assert.deepEqual([componerDiseno({ avatar: AVATAR, sello: SELLO, composicion: 'ambos', producto: 'tote' }).anchoPx], [2700], 'tote bag: 2700');
  const taza = componerDiseno({ avatar: AVATAR, sello: SELLO, composicion: 'ambos', producto: 'taza' });
  assert.deepEqual([taza.anchoPx, taza.altoPx], [1604, 900], 'taza: 900 px de alto (7,6 cm)');
});

test('la separación depende del producto (en la taza, más: se ven a cada lado)', () => {
  const hueco = (producto) => { const [a, s] = piezas(componerDiseno({ avatar: AVATAR, sello: SELLO, composicion: 'ambos', producto }).svg); return (s.x - (a.x + a.ancho)) / a.alto; };
  assert.equal(PRODUCTOS.find((p) => p.id === 'camiseta').hueco, 160);
  assert.ok(Math.abs(hueco('camiseta') - 0.16) < 0.001 && Math.abs(hueco('tote') - 0.12) < 0.001 && Math.abs(hueco('taza') - 0.4) < 0.001);
});

// La autora (29/11, después): otra opción, uno encima del otro, eligiendo cuál va arriba; siempre al lado
// si el soporte no lo permite (la taza: unos 7,6 cm de alto).
test('los dos, uno encima del otro (camiseta y tote bag): el mismo ancho, centrados en el mismo eje; arriba, el elegido', () => {
  assert.deepEqual(DISPOSICIONES.map((d) => [d.id, d.nombre]), [['fila', 'Uno al lado del otro'], ['columna', 'Uno encima del otro']]);
  for (const producto of ['camiseta', 'tote']) {
    for (const [orden, arriba, abajo] of [['avatar', 'avatar', 'sello'], ['sello', 'sello', 'avatar']]) {
      const d = componerDiseno({ avatar: AVATAR, sello: SELLO, composicion: 'ambos', producto, orden, disposicion: 'columna' });
      assert.equal(d.disposicion, 'columna');
      const [a, b] = piezas(d.svg);
      assert.deepEqual([a.tipo, b.tipo], [arriba, abajo], `${producto}: arriba ${arriba}`);
      assert.ok(a.y + a.alto < b.y, `${producto}: uno encima del otro, separados`);
      assert.ok(Math.abs(a.ancho - b.ancho) < 0.01, `${producto}: el mismo ancho`);
      assert.ok(Math.abs((a.x + a.ancho / 2) - (b.x + b.ancho / 2)) < 0.01, `${producto}: en el mismo eje`);
      assert.ok(a.x >= 60 && a.y >= 60, `${producto}: con margen`);
    }
  }
  const camiseta = componerDiseno({ avatar: AVATAR, sello: SELLO, composicion: 'ambos', producto: 'camiseta', disposicion: 'columna' });
  assert.equal(camiseta.altoPx, 3000, 'en vertical, el lado largo es el alto');
  const [a, b] = piezas(camiseta.svg);
  assert.ok(Math.abs((b.y - (a.y + a.alto)) / a.ancho - PRODUCTOS.find((p) => p.id === 'camiseta').huecoColumna / 1000) < 0.001, 'la separación de la camiseta');
});

test('en la taza no caben uno encima del otro: van uno al lado del otro', () => {
  assert.equal(PRODUCTOS.find((p) => p.id === 'taza').huecoColumna, null);
  const d = componerDiseno({ avatar: AVATAR, sello: SELLO, composicion: 'ambos', producto: 'taza', disposicion: 'columna', orden: 'sello' });
  assert.equal(d.disposicion, 'fila');
  const [s, a] = piezas(d.svg);
  assert.ok(s.tipo === 'sello' && s.x + s.ancho < a.x && Math.abs(s.alto - a.alto) < 0.01, 'en fila, con el orden elegido');
  assert.equal(componerDiseno({ avatar: AVATAR, sello: SELLO, composicion: 'ambos', producto: 'camiseta', disposicion: 'otra' }).disposicion, 'fila', 'una disposición que no existe: en fila');
  assert.equal(componerDiseno({ avatar: AVATAR, sello: SELLO, composicion: 'avatar', producto: 'camiseta', disposicion: 'columna' }).disposicion, null, 'con uno solo, no hay disposición');
});

test('con los dos, el orden lo elige quien diseña: el sello primero, si lo pide', () => {
  assert.deepEqual(ORDENES.map((o) => [o.id, o.nombre]), [['avatar', 'El avatar'], ['sello', 'El sello']]);
  for (const producto of ['camiseta', 'tote', 'taza']) {
    const [s, a] = piezas(componerDiseno({ avatar: AVATAR, sello: SELLO, composicion: 'ambos', producto, orden: 'sello' }).svg);
    assert.deepEqual([s.tipo, a.tipo], ['sello', 'avatar'], producto);
    assert.ok(s.x + s.ancho < a.x && Math.abs((s.y + s.alto) - (a.y + a.alto)) < 0.01, `${producto}: el sello a la izquierda, sobre la misma línea`);
  }
  const otro = componerDiseno({ avatar: AVATAR, sello: SELLO, composicion: 'ambos', producto: 'taza', orden: 'cualquiera' });
  assert.equal(piezas(otro.svg)[0].tipo, 'avatar', 'un orden que no existe: el de siempre');
  assert.equal(componerDiseno({ avatar: AVATAR, sello: SELLO, composicion: 'ambos', producto: 'taza', orden: 'sello' }).orden, 'sello');
});

test('solo avatar o solo sello: una pieza; sin la creación que hace falta, no hay diseño', () => {
  for (const producto of ['camiseta', 'tote', 'taza']) {
    assert.deepEqual(piezas(componerDiseno({ avatar: AVATAR, sello: SELLO, composicion: 'avatar', producto }).svg).map((p) => p.tipo), ['avatar'], producto);
    assert.deepEqual(piezas(componerDiseno({ avatar: AVATAR, sello: SELLO, composicion: 'sello', producto }).svg).map((p) => p.tipo), ['sello'], producto);
  }
  assert.equal(componerDiseno({ avatar: null, sello: SELLO, composicion: 'ambos', producto: 'taza' }), null);
  assert.equal(componerDiseno({ avatar: AVATAR, sello: null, composicion: 'sello', producto: 'taza' }), null);
  assert.equal(componerDiseno({ avatar: AVATAR, sello: SELLO, composicion: 'otra', producto: 'taza' }), null);
  assert.equal(componerDiseno({ avatar: AVATAR, sello: SELLO, composicion: 'avatar', producto: 'gorra' }), null);
});

test('la vista previa pone el diseño sobre el ejemplo del producto, con ids propios; el diseño no lleva el producto', () => {
  const d = componerDiseno({ avatar: AVATAR, sello: SELLO, composicion: 'ambos', producto: 'taza' });
  const v = vistaPrevia({ diseno: d, producto: 'taza' });
  assert.match(v, /^<svg[^>]*data-producto="taza"/);
  // El navegador la lee como XML (DOMParser): todos los atributos, con valor.
  assert.doesNotMatch(v.replace(/="[^"]*"/g, '=""'), /<[a-zA-Z][^>]*\s[\w:-]+(?=[\s>/])(?!=)/, 'ningún atributo sin valor');
  assert.match(v, /data-pieza="avatar"/);
  assert.ok(v.includes('id="g1-vista"') && v.includes('url(#g1-vista)'), 'los ids de la copia, renombrados');
  assert.ok(!d.svg.includes('data-producto-dibujo'), 'el archivo no lleva el dibujo del producto');
  assert.ok(v.includes('data-producto-dibujo'), 'la vista previa sí');
  for (const p of ['camiseta', 'tote', 'taza']) {
    const vista = vistaPrevia({ diseno: componerDiseno({ avatar: AVATAR, sello: SELLO, composicion: 'ambos', producto: p }), producto: p });
    assert.match(vista, new RegExp(`data-producto="${p}"`));
    // XML válido: ninguna etiqueta repite un atributo ni lo deja sin valor.
    for (const [etiqueta] of vista.matchAll(/<[a-zA-Z][^>]*>/g)) {
      const nombres = [...etiqueta.matchAll(/\s([\w:-]+)=/g)].map((m) => m[1]);
      assert.equal(new Set(nombres).size, nombres.length, `${p}: atributo repetido en ${etiqueta.slice(0, 80)}`);
    }
    assert.doesNotMatch(vista.replace(/="[^"]*"/g, '=""'), /<[a-zA-Z][^>]*\s[\w:-]+(?=[\s>/])(?!=)/, `${p}: atributo sin valor`);
  }
});

test('el PNG dice que es de 300 ppp (bloque pHYs, justo después de IHDR, con su CRC)', () => {
  const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=', 'base64');
  const con = Buffer.from(pngConPpp(new Uint8Array(png), 300));
  assert.equal(con.length, png.length + 21);
  assert.equal(con.subarray(37, 41).toString('latin1'), 'pHYs', 'después de la firma (8) y de IHDR (25)');
  assert.equal(con.readUInt32BE(33), 9);
  assert.equal(con.readUInt32BE(41), 11811, '300 ppp = 11811 píxeles por metro');
  assert.equal(con.readUInt32BE(45), 11811);
  assert.equal(con[49], 1, 'en metros');
  assert.equal(con.readUInt32BE(50), zlib.crc32(con.subarray(37, 50)), 'CRC correcto');
  assert.deepEqual(con.subarray(0, 33), png.subarray(0, 33));
  assert.deepEqual(con.subarray(54), png.subarray(33));
  assert.deepEqual(Buffer.from(pngConPpp(new Uint8Array(con), 300)), con, 'si ya lo lleva, no lo repite');
});

// Un trozo de PNG (largo, tipo, datos y CRC) y los trozos de un archivo, para las pruebas de pHYs.
const trozoPng = (tipo, datos) => {
  const largo = Buffer.alloc(4); largo.writeUInt32BE(datos.length);
  const cuerpo = Buffer.concat([Buffer.from(tipo, 'latin1'), datos]);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(zlib.crc32(cuerpo));
  return Buffer.concat([largo, cuerpo, crc]);
};
const datosPhys = (ppm, unidad = 1) => { const d = Buffer.alloc(9); d.writeUInt32BE(ppm, 0); d.writeUInt32BE(ppm, 4); d[8] = unidad; return d; };
function trozosDe(png) {
  const lista = [];
  for (let pos = 8; pos < png.length;) {
    const largo = png.readUInt32BE(pos);
    lista.push({ tipo: png.subarray(pos + 4, pos + 8).toString('latin1'), datos: png.subarray(pos + 8, pos + 8 + largo), crc: png.readUInt32BE(pos + 8 + largo), cuerpo: png.subarray(pos + 4, pos + 8 + largo) });
    pos += 12 + largo;
  }
  return lista;
}

test('pngConPpp (E0123): un pHYs de 96 ppp pasa a ser el pedido; si coincide, no cambia; nunca hay dos; los píxeles no cambian', () => {
  const base = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=', 'base64');
  const [ihdr, ...resto] = [base.subarray(8, 33), base.subarray(33)];
  // Como los que dan algunos programas: 96 ppp (3780 píxeles por metro), y otro trozo delante.
  const de96 = Buffer.concat([base.subarray(0, 8), ihdr, trozoPng('sRGB', Buffer.from([0])), trozoPng('pHYs', datosPhys(3780)), ...resto]);
  for (const [ppp, ppm] of [[300, 11811], [150, 5906]]) {
    const salida = Buffer.from(pngConPpp(new Uint8Array(de96), ppp));
    const trozos = trozosDe(salida);
    const phys = trozos.filter((t) => t.tipo === 'pHYs');
    assert.equal(phys.length, 1, `${ppp} ppp: un solo pHYs`);
    assert.equal(phys[0].datos.readUInt32BE(0), ppm, `${ppp} ppp en horizontal`);
    assert.equal(phys[0].datos.readUInt32BE(4), ppm, `${ppp} ppp en vertical`);
    assert.equal(phys[0].datos[8], 1, 'en metros');
    for (const t of trozos) assert.equal(t.crc, zlib.crc32(t.cuerpo), `CRC de ${t.tipo}`);
    assert.equal(salida.length, de96.length, 'se cambia en su sitio, sin añadir otro');
    assert.deepEqual(trozos.filter((t) => t.tipo === 'IDAT').map((t) => t.datos), trozosDe(de96).filter((t) => t.tipo === 'IDAT').map((t) => t.datos), 'los píxeles (IDAT), iguales');
    assert.deepEqual(trozos.map((t) => t.tipo), ['IHDR', 'sRGB', 'pHYs', 'IDAT', 'IEND'], 'el orden de los trozos, igual');
  }
  // Sin unidad (solo la proporción): también se cambia.
  const sinUnidad = Buffer.concat([base.subarray(0, 33), trozoPng('pHYs', datosPhys(1, 0)), base.subarray(33)]);
  assert.equal(trozosDe(Buffer.from(pngConPpp(new Uint8Array(sinUnidad), 300))).find((t) => t.tipo === 'pHYs').datos[8], 1);
  // Si ya es el pedido, el archivo sale igual.
  const de300 = Buffer.concat([base.subarray(0, 33), trozoPng('pHYs', datosPhys(11811)), base.subarray(33)]);
  assert.deepEqual(Buffer.from(pngConPpp(new Uint8Array(de300), 300)), de300);
  // Lo que no es un PNG sale igual.
  assert.deepEqual(Buffer.from(pngConPpp(new Uint8Array(Buffer.from('no soy un png')), 300)), Buffer.from('no soy un png'));
});

test('nombres de archivo comprensibles y el aviso de texturas pequeñas', () => {
  assert.equal(nombreDiseno({ producto: 'camiseta', composicion: 'ambos', nombres: ['Mi avatar', 'Sello «Amor»'] }), 'kme-camiseta-avatar-y-sello-mi-avatar-sello-amor.png');
  assert.equal(nombreDiseno({ producto: 'camiseta', composicion: 'ambos', orden: 'sello', nombres: ['Sello «Amor»', 'Mi avatar'] }), 'kme-camiseta-sello-y-avatar-sello-amor-mi-avatar.png', 'con el sello primero');
  assert.equal(nombreDiseno({ producto: 'tote', composicion: 'ambos', disposicion: 'columna', nombres: ['A', 'B'] }), 'kme-tote-bag-avatar-sobre-sello-a-b.png', 'uno encima del otro');
  assert.equal(nombreDiseno({ producto: 'tote', composicion: 'ambos', disposicion: 'columna', orden: 'sello', nombres: ['B', 'A'] }), 'kme-tote-bag-sello-sobre-avatar-b-a.png');
  assert.equal(nombreDiseno({ producto: 'taza', composicion: 'sello', nombres: ['Ñandú ★'] }), 'kme-taza-sello-nandu.png');
  assert.equal(nombreDiseno({ producto: 'tote', composicion: 'avatar', nombres: [''] }), 'kme-tote-bag-avatar.png');
  assert.equal(AMPLIACION_MAXIMA, 2);
  assert.equal(ampliacion(256, 1024), 4, 'una textura de 256 px mostrada a 1024: ×4');
  assert.equal(ampliacion(256, 200), 1, 'reducir no es ampliar');
  assert.equal(ampliacion(0, 100), Infinity);
});

test('el PNG de la photocard del sello también lleva sus 300 ppp en el archivo (E0123), sin cambiar su tamaño', async () => {
  const script = leer('../public/js/sello-impresion.js');
  assert.match(script, /import \{[^}]*pngConPpp[^}]*\} from '\.\/png-ppp\.js'/);
  assert.match(script, /pngConPpp\(new Uint8Array\(await \(await comoBlob\(lienzo, 'image\/png'\)\)\.arrayBuffer\(\)\), 300\)/, 'el PNG que se descarga pasa por pngConPpp con 300 ppp');
  const { PIXELES } = await import('../public/js/kme-photocard.js');
  assert.deepEqual({ ...PIXELES }, { ancho: 650, alto: 1004 }, 'la tarjeta sigue siendo de 650 × 1004 píxeles');
});

// --- E0123: tamaño y resolución (la autora, 30/11) ---

test('C: el tamaño en cm y la resolución del archivo: píxeles = cm / 2,54 × ppp; sin tocarlos, los de siempre', () => {
  assert.deepEqual(RESOLUCIONES, [300, 150]);
  assert.equal(pxDesdeCm(25.4, 300), 3000);
  assert.equal(pxDesdeCm(10, 150), 591);
  assert.deepEqual(PRODUCTOS.map((p) => tamanoProducto(p.id)), [
    { medida: 'largo', cmMin: 5, cmMax: 40, cmPorDefecto: 25.4, pxPorDefecto: 3000 },
    { medida: 'largo', cmMin: 5, cmMax: 38, cmPorDefecto: 22.9, pxPorDefecto: 2700 },
    { medida: 'alto', cmMin: 3, cmMax: 10, cmPorDefecto: 7.6, pxPorDefecto: 900 },
  ]);
  const base = componerDiseno({ avatar: AVATAR, sello: SELLO, composicion: 'ambos', producto: 'camiseta' });
  assert.equal(Math.max(base.anchoPx, base.altoPx), 3000, 'sin tocar nada, los 3000 px de siempre');
  assert.equal(base.ppp, 300);
  const a150 = componerDiseno({ avatar: AVATAR, sello: SELLO, composicion: 'ambos', producto: 'camiseta', ppp: 150 });
  assert.equal(Math.max(a150.anchoPx, a150.altoPx), 1500, 'a 150 ppp, la mitad de píxeles para el mismo tamaño');
  assert.equal(Math.max(a150.cm.ancho, a150.cm.alto), 25.4);
  assert.match(medidasTexto(a150), / a 150 ppp$/);
  const a30 = componerDiseno({ avatar: AVATAR, sello: SELLO, composicion: 'ambos', producto: 'camiseta', cm: 30 });
  assert.equal(Math.max(a30.anchoPx, a30.altoPx), pxDesdeCm(30, 300));
  assert.equal(Math.max(a30.cm.ancho, a30.cm.alto), 30);
  assert.deepEqual(a30.piezas, base.piezas, 'la composición aprobada no cambia: solo la escala');
  assert.equal(a30.svg.replace(/\swidth="\d+" height="\d+"/, ''), base.svg.replace(/\swidth="\d+" height="\d+"/, ''), 'el mismo dibujo');
  const taza = componerDiseno({ avatar: AVATAR, sello: SELLO, composicion: 'sello', producto: 'taza', cm: 9, ppp: 150 });
  assert.equal(taza.altoPx, pxDesdeCm(9, 150), 'en la taza, el alto');
});

test('C: el tamaño se valida (con coma o punto) y lo que no vale no se usa; la resolución, solo 300 o 150', () => {
  assert.deepEqual(leerTamano({ producto: 'camiseta', cm: '25,4' }), { cm: 25.4, error: null });
  assert.deepEqual(leerTamano({ producto: 'camiseta', cm: '30.04' }), { cm: 30, error: null });
  assert.deepEqual(leerTamano({ producto: 'camiseta', cm: '' }), { cm: null, error: null });
  assert.deepEqual(leerTamano({ producto: 'camiseta', cm: undefined }), { cm: null, error: null });
  for (const malo of ['4', '41', 'abc', '1e9', '-3', '25,4,1']) {
    const r = leerTamano({ producto: 'camiseta', cm: malo });
    assert.equal(r.cm, null, malo);
    assert.equal(r.error, 'Elige un tamaño entre 5 y 40 cm: mientras, se usa el de siempre.', malo);
  }
  assert.equal(leerTamano({ producto: 'taza', cm: '12' }).error, 'Elige un tamaño entre 3 y 10 cm: mientras, se usa el de siempre.');
  assert.equal(leerPpp('150'), 150);
  assert.equal(leerPpp('300'), 300);
  for (const malo of ['600', '', undefined, 'abc']) assert.equal(leerPpp(malo), 300, String(malo));
});

test('B: impresión libre: el ancho en cm, el alto sale solo (sin deformar) y los píxeles con los ppp; con límites', () => {
  assert.deepEqual({ ...LIBRE }, { anchoMin: 2, anchoMax: 18, altoMax: 25, anchoPorDefecto: 10 });
  const d = disenoLibre({ svg: AVATAR, anchoCm: 10, ppp: 300 });
  assert.equal(d.error, null);
  assert.deepEqual(d.cm, { ancho: 10, alto: 12.9 });
  assert.ok(Math.abs(d.altoCm - (10 * 450) / 350) < 1e-9, 'el alto exacto, con la proporción del dibujo');
  assert.deepEqual([d.anchoPx, d.altoPx], [1181, 1519]);
  assert.match(d.svg, /^<svg[^>]*\swidth="1181" height="1519"/);
  assert.match(d.svg, /viewBox="25 -5 350 450"/, 'el encuadre de la creación, entero');
  assert.match(d.svg, /preserveAspectRatio="xMidYMid meet"/);
  assert.equal((d.svg.match(/<svg\b[^>]*\swidth=/)[0].match(/\swidth=/g) ?? []).length, 1, 'un solo ancho');
  assert.equal(medidasLibre(d), '10 × 12,9 cm · 1181 × 1519 px a 300 ppp');
  const d150 = disenoLibre({ svg: AVATAR, anchoCm: 10, ppp: 150 });
  assert.deepEqual([d150.anchoPx, d150.altoPx], [591, 759]);
  assert.match(disenoLibre({ svg: AVATAR, anchoCm: 1.9, ppp: 300 }).error, /entre 2 y 18 cm/);
  assert.match(disenoLibre({ svg: AVATAR, anchoCm: 18.1, ppp: 300 }).error, /entre 2 y 18 cm/);
  const alto = disenoLibre({ svg: SELLO, anchoCm: 18, ppp: 300 });
  assert.match(alto.error, /25 cm de alto/);
  assert.match(alto.error, /17,4 cm/, 'dice el ancho más grande que cabe');
  assert.equal(disenoLibre({ svg: '<p>no</p>', anchoCm: 10, ppp: 300 }), null);
  assert.equal(leerAnchoLibre('8,5'), 8.5);
  assert.equal(leerAnchoLibre(''), 10);
  assert.equal(leerAnchoLibre(undefined), 10);
  assert.ok(Number.isNaN(leerAnchoLibre('abc')));
  assert.equal(nombreLibre({ tipo: 'avatar', nombre: 'Look de concierto', cm: { ancho: 10, alto: 12.9 }, ppp: 300 }), 'kme-avatar-look-de-concierto-10x12,9cm-300ppp.png');
});

test('A: las photocards siguen con los formatos del editor (mismas medidas) y sus píxeles a 300 ppp', () => {
  assert.deepEqual(FORMATOS_PHOTOCARD.map(({ id, ancho, alto }) => ({ id, ancho, alto })), formatosPhotocard);
  assert.deepEqual(FORMATOS_PHOTOCARD.map((f) => [f.anchoPx, f.altoPx]), [[650, 1004], [638, 1016]]);
});

test('B: la hoja de impresión: solo la creación, a su medida, con el diálogo del navegador; sin HTML', () => {
  const hoja = leer('../public/js/imprimir-hoja.js');
  assert.match(hoja, /export async function imprimirHoja/);
  assert.match(hoja, /\.decode\(\)/, 'la imagen, lista antes de imprimir');
  assert.match(hoja, /window\.print\(\)/);
  assert.match(hoja, /afterprint/, 'al imprimir o cancelar, todo vuelve a su sitio');
  assert.match(hoja, /cm`/, 'la medida, en centímetros');
  assert.doesNotMatch(hoja, /innerHTML|outerHTML|insertAdjacentHTML|document\.write|window\.open/);
  const css = leer('../public/css/imprimir.css');
  assert.match(css, /@media print\s*\{[\s\S]*html\.imprimiendo-hoja body > :not\(\.hoja-impresion\)\s*\{\s*display: none;/, 'al imprimir, nada de la página');
  assert.match(css, /\.hoja-impresion\s*\{\s*display: none;/, 'en pantalla, la hoja no se ve');
  assert.match(leer('../public/js/imprimir.js'), /from '\.\/imprimir-hoja\.js'/);
});

test('el script de la página usa las funciones de siempre y no pinta HTML del navegador', () => {
  const script = leer('../public/js/imprimir.js');
  assert.match(script, /import \{[^}]*montarImpresion[^}]*\} from '\/editor\/js\/kme-impresion\.js'/, 'el avatar, con el módulo del editor');
  assert.match(script, /from '\.\/kme-productos\.js'/);
  assert.doesNotMatch(script, /innerHTML|outerHTML|insertAdjacentHTML|document\.write/);
});

// --- Con la base de datos: la página ---

let servidor, base, cerrarPool, consulta;
const sufijo = crypto.randomBytes(4).toString('hex');
const password = 'Prueba-' + crypto.randomBytes(6).toString('hex');
const cuenta = (l) => ({ usuario: `test_${sufijo}_im${l}`, alias: `fan_${sufijo}_im${l}` });
const A = cuenta('a'), B = cuenta('b'), C = cuenta('c');
const hayConfiguracion = () => ['PGHOST', 'PGDATABASE', 'PGUSER', 'PGPASSWORD', 'SESSION_SECRET'].every((k) => process.env[k] && !process.env[k].startsWith('CAMBIAR_POR'));

function navegador() {
  let cookie = '';
  async function pedir(ruta, { metodo = 'GET', datos, json, cuerpoJson } = {}) {
    const tipo = cuerpoJson !== undefined ? { 'content-type': 'application/json' } : datos ? { 'content-type': 'application/x-www-form-urlencoded' } : {};
    const res = await fetch(base + ruta, { method: metodo, redirect: 'manual', headers: { cookie, ...tipo, ...(json ? { accept: 'application/json' } : {}) }, body: cuerpoJson !== undefined ? JSON.stringify(cuerpoJson) : datos ? new URLSearchParams(datos).toString() : undefined });
    const c = res.headers.get('set-cookie'); if (c) cookie = c.split(';')[0];
    const html = await res.text();
    let cuerpo = null; try { cuerpo = JSON.parse(html); } catch { /* HTML */ }
    return { estado: res.status, destino: res.headers.get('location'), html, cuerpo };
  }
  const token = async () => /name="_csrf" value="([a-f0-9]+)"/.exec((await pedir(cookie ? '/mi-kme' : '/entrar')).html)[1];
  return {
    pedir,
    enviar: async (ruta, datos = {}) => pedir(ruta, { metodo: 'POST', datos: { _csrf: await token(), ...datos } }),
    api: async (ruta, json) => pedir(ruta, { metodo: 'POST', cuerpoJson: { _csrf: await token(), ...json }, json: true }),
  };
}
async function entrar(c) { const n = navegador(); assert.equal((await n.enviar('/entrar', { usuario: c.usuario, password })).estado, 302); return n; }
const texto = (html) => html.replace(/<(script|style|svg)[\s\S]*?<\/\1>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ');
const sello = (nombre) => ({ nombre, borde: 'negro', fondo: 'blanco', palabra: 'amor', color_palabra: 'fucsia', avatar: '', encuadre: 'rostro', mostrar_alias: 'si', color_alias: 'negro', motivo1: 'corazon', color_motivo1: 'fucsia', motivo2: '', color_motivo2: 'negro', motivo3: '', color_motivo3: 'negro' });
const bloque = (html, foto) => new RegExp(`<div class="imprimir-foto" data-foto-opciones="${foto}"[^>]*>[\\s\\S]*?<!-- fin ${foto} -->`).exec(html)?.[0] ?? '';

before(async () => {
  if (!hayConfiguracion()) return;
  const { crearApp } = await import('../src/app.js');
  ({ cerrarPool, consulta } = await import('../src/config/db.js'));
  const { crearCuenta } = await import('../src/services/authService.js');
  for (const c of [A, B, C]) c.id = (await crearCuenta({ ...c, password })).id;
  const { app } = crearApp();
  await new Promise((ok) => { servidor = app.listen(0, '127.0.0.1', ok); });
  base = `http://127.0.0.1:${servidor.address().port}`;
});
after(async () => {
  if (!servidor) return;
  try {
    const usuarios = [A, B, C].map((c) => c.usuario);
    await consulta(`DELETE FROM sesiones WHERE sess->>'usuarioId' IN (SELECT id::text FROM usuarios WHERE usuario = ANY($1))`, [usuarios]);
    await consulta('DELETE FROM usuarios WHERE usuario = ANY($1)', [usuarios]);
  } finally { await new Promise((ok) => servidor.close(ok)); await cerrarPool(); }
});

test('Imprimir y llevar contigo', { skip: !hayConfiguracion() && 'falta app/.env.local' }, async (t) => {
  const navA = await entrar(A), navB = await entrar(B), navC = await entrar(C);
  const crearAvatar = async (nav, nombre) => (await nav.api('/studio/avatares', { nombre, receta: recetaPorDefecto() })).cuerpo.id;
  const crearSello = async (nav, nombre) => Number(/\/studio\/sellos\/(\d+)/.exec((await nav.enviar('/studio/sellos', sello(nombre))).destino)[1]);
  const avA = await crearAvatar(navA, 'Avatar de A'), seA = await crearSello(navA, 'Sello de A');
  const avB = await crearAvatar(navB, 'Avatar de B'), seB = await crearSello(navB, 'Sello de B');

  await t.test('se llega desde Mis avatares y Mis sellos, con esa creación', async () => {
    // En «Mis avatares» se ve un avatar cada vez (E0123): su enlace lleva su id. En «Mis sellos», una lista:
    // cada enlace lleva el nombre de su creación para los lectores.
    assert.match((await navA.pedir('/studio/avatares')).html, new RegExp(`<a class="boton boton--secundario mis-avatares__accion" href="/studio/imprimir\\?avatar=${avA}" data-accion-avatar>Imprimir y llevar contigo</a>`));
    assert.match((await navA.pedir('/studio/sellos')).html, new RegExp(`<a class="enlace imprimir-enlace" href="/studio/imprimir\\?sello=${seA}">Imprimir y llevar contigo<span class="solo-lectores">: Sello de A</span></a>`));
    const sinSesion = await navegador().pedir('/studio/imprimir');
    assert.equal(sinSesion.estado, 302);
    assert.equal(sinSesion.destino, '/entrar');
  });

  // Cambiada con permiso de la autora (E0162, D154): una sola introducción y los nombres de los tres accesos.
  await t.test('la página: una introducción, los apartados con sus nombres, y nada se compra', async () => {
    const r = await navA.pedir(`/studio/imprimir?avatar=${avA}`);
    assert.equal(r.estado, 200);
    const leido = texto(r.html);
    for (const frase of ['Imprimir y llevar contigo', 'Prepara tus creaciones para imprimirlas donde quieras', 'Photocards', 'A tu medida', 'Para productos',
      'Descarga tu diseño y consulta con tu imprenta el tamaño y el formato que necesita', 'Ejemplo orientativo']) assert.ok(leido.includes(frase), frase);
    assert.ok(leido.includes('Aquí no se compra nada'), 'ni compras ni envíos');
    assert.doesNotMatch(leido, /carrito|añadir al carrito|comprar ahora|pagar|dirección de envío|haz tu pedido/i);
  });

  await t.test('desde un avatar: preseleccionado, con las photocards del avatar de siempre (y no las del sello)', async () => {
    const r = await navA.pedir(`/studio/imprimir?avatar=${avA}`);
    assert.match(r.html, new RegExp(`<option value="${avA}" selected>Avatar de A</option>`));
    const av = bloque(r.html, 'avatar'), se = bloque(r.html, 'sello');
    assert.ok(av && !/data-foto-opciones="avatar"[^>]*hidden/.test(av), 'el del avatar, a la vista');
    assert.match(se, /data-foto-opciones="sello"[^>]*hidden/, 'el del sello, escondido');
    for (const [id, nombre, medida] of [['imprimir-avatar', 'Imprimir avatar', 'Tamaño libre'], ['imprimir-55x85', 'Photocard', 'PDF · 55 × 85 mm'], ['imprimir-54x86', 'Photocard', 'PDF · 54 × 86 mm']]) {
      assert.match(av, new RegExp(`<button type="button" id="${id}"[^>]*>[\\s\\S]*?<strong>${nombre}</strong><span>${medida}</span></button>`), id);
    }
    assert.match(av, /<p id="estado-impresion" role="status"><\/p>/);
    assert.doesNotMatch(se, /54 × 86/, 'el sello no gana el tamaño del avatar');
    assert.match(r.html, /<script type="module" src="\/js\/imprimir\.js"><\/script>/);
  });

  await t.test('desde un sello: preseleccionado, con sus tres opciones de siempre y su dibujo', async () => {
    const r = await navA.pedir(`/studio/imprimir?sello=${seA}`);
    assert.match(r.html, new RegExp(`<option value="${seA}" selected>Sello de A</option>`));
    const se = bloque(r.html, 'sello');
    assert.ok(se && !/data-foto-opciones="sello"[^>]*hidden/.test(se));
    assert.match(bloque(r.html, 'avatar'), /data-foto-opciones="avatar"[^>]*hidden/);
    for (const [accion, nombre] of [['imprimir', 'Imprimir'], ['pdf', 'Photocard 55 × 85 mm \\(PDF\\)'], ['png', 'Descargar PNG']]) {
      assert.match(se, new RegExp(`<button type="button" class="boton boton--secundario" data-imprimir="${accion}">${nombre}</button>`), accion);
    }
    assert.match(se, /data-sello-impresion/);
    assert.match(se, /data-sello-dibujo[^>]*>\s*<svg class="sello/);
    assert.match(se, /<input type="hidden" id="nombre" value="Sello de A">/, 'el nombre del archivo, como en el editor');
    assert.match(r.html, /<script type="module" src="\/js\/sello-impresion\.js"><\/script>/);
  });

  await t.test('solo las creaciones propias: lo de otra cuenta no se elige ni se dibuja (404 en JSON)', async () => {
    const r = await navA.pedir(`/studio/imprimir?avatar=${avB}&sello=${seB}`);
    assert.equal(r.estado, 200);
    assert.doesNotMatch(r.html, /Avatar de B|Sello de B/);
    assert.doesNotMatch(r.html, new RegExp(`value="${avB}"|value="${seB}"`));
    const ajeno = await navA.pedir(`/studio/imprimir/diseno/avatar/${avB}`, { json: true });
    assert.equal(ajeno.estado, 404);
    assert.equal(ajeno.cuerpo.error, 'Esa creación no existe.');
    assert.equal((await navA.pedir(`/studio/imprimir/diseno/sello/${seB}`, { json: true })).estado, 404);
    assert.equal((await navA.pedir(`/studio/imprimir/diseno/otra/${avA}`, { json: true })).estado, 404);
    const mio = await navA.pedir(`/studio/imprimir/diseno/sello/${seA}`, { json: true });
    assert.equal(mio.estado, 200);
    assert.match(mio.cuerpo.svg, /^<svg class="sello/);
    assert.equal(mio.cuerpo.nombre, 'Sello de A');
    const av = await navA.pedir(`/studio/imprimir/diseno/avatar/${avA}`, { json: true });
    assert.match(av.cuerpo.svg, /^<svg[^>]*viewBox="25 -5 350 450"/, 'el avatar de cuerpo entero, sin recortar');
    assert.equal((await navegador().pedir(`/studio/imprimir/diseno/sello/${seA}`, { json: true })).estado, 401);
  });

  await t.test('otros productos: la composición pedida sobre el producto, con sus píxeles y su tamaño a 300 ppp', async () => {
    const r = await navA.pedir(`/studio/imprimir?avatar=${avA}&sello=${seA}&composicion=ambos&producto=taza`);
    assert.match(r.html, /<input type="radio" name="composicion" value="ambos" checked>/);
    assert.match(r.html, /<input type="radio" name="producto" value="taza" checked>/);
    assert.match(r.html, /<svg[^>]*data-producto="taza"/);
    const [ancho, alto] = /data-medidas>(\d+) × (\d+) px/.exec(r.html)?.slice(1).map(Number) ?? [];
    assert.equal(alto, 900);
    assert.ok(ancho > 1200 && ancho < 2000, `${ancho}`);
    assert.ok(texto(r.html).includes(`${ancho} × ${alto} px · ${String(cmA300(ancho)).replace('.', ',')} × 7,6 cm a 300 ppp`));
    assert.match(r.html, /<button type="button" class="boton" data-descargar-diseno>Descargar PNG<\/button>/);
    const camiseta = await navA.pedir(`/studio/imprimir?avatar=${avA}&sello=${seA}&composicion=avatar&producto=camiseta`);
    assert.match(camiseta.html, /data-medidas>\d+ × 3000 px/);
  });

  await t.test('con los dos, «¿Cuál va primero?»: el avatar, por defecto, o el sello; solo cuenta con los dos', async () => {
    const vista = (html) => [.../<figure[^>]*data-vista-producto[\s\S]*?<\/figure>/.exec(html)[0].matchAll(/data-pieza="(avatar|sello)"/g)].map((m) => m[1]);
    const porDefecto = await navA.pedir(`/studio/imprimir?avatar=${avA}&sello=${seA}&composicion=ambos&producto=camiseta`);
    assert.match(porDefecto.html, /<input type="radio" name="orden" value="avatar" checked>/);
    assert.match(porDefecto.html, /<input type="radio" name="orden" value="sello">/);
    assert.deepEqual(vista(porDefecto.html), ['avatar', 'sello']);
    const alReves = await navA.pedir(`/studio/imprimir?avatar=${avA}&sello=${seA}&composicion=ambos&producto=camiseta&orden=sello`);
    assert.match(alReves.html, /<input type="radio" name="orden" value="sello" checked>/);
    assert.deepEqual(vista(alReves.html), ['sello', 'avatar']);
    const uno = await navA.pedir(`/studio/imprimir?avatar=${avA}&sello=${seA}&composicion=avatar&producto=camiseta&orden=sello`);
    assert.match(uno.html, /<input type="radio" name="orden" value="avatar"[^>]*disabled>/, 'con uno solo, no hace falta');
  });

  await t.test('con los dos, «al lado» o «encima»: arriba, el elegido; en la taza, solo al lado', async () => {
    const piezasVista = (html) => [.../<figure[^>]*data-vista-producto[\s\S]*?<\/figure>/.exec(html)[0].matchAll(/data-pieza="(avatar|sello)" x="([\d.]+)" y="([\d.]+)"/g)].map((m) => ({ tipo: m[1], x: Number(m[2]), y: Number(m[3]) }));
    const fila = await navA.pedir(`/studio/imprimir?avatar=${avA}&sello=${seA}&composicion=ambos&producto=tote`);
    assert.match(fila.html, /<input type="radio" name="disposicion" value="fila" checked>/);
    assert.match(fila.html, /<input type="radio" name="disposicion" value="columna">/);
    assert.match(fila.html, /<legend data-orden-pregunta>¿Cuál va a la izquierda\?<\/legend>/);
    const columna = await navA.pedir(`/studio/imprimir?avatar=${avA}&sello=${seA}&composicion=ambos&producto=tote&disposicion=columna&orden=sello`);
    assert.match(columna.html, /<input type="radio" name="disposicion" value="columna" checked>/);
    assert.match(columna.html, /<legend data-orden-pregunta>¿Cuál va arriba\?<\/legend>/);
    const [arriba, abajo] = piezasVista(columna.html);
    assert.ok(arriba.tipo === 'sello' && abajo.tipo === 'avatar' && arriba.y < abajo.y, 'el sello arriba');
    const taza = await navA.pedir(`/studio/imprimir?avatar=${avA}&sello=${seA}&composicion=ambos&producto=taza&disposicion=columna`);
    assert.match(taza.html, /<input type="radio" name="disposicion" value="fila" checked>/, 'en la taza, al lado');
    assert.match(taza.html, /<input type="radio" name="disposicion" value="columna" disabled>/);
    assert.ok(texto(taza.html).includes('En la taza no caben uno encima del otro'));
    const [a, s] = piezasVista(taza.html);
    assert.ok(a.x < s.x && a.y === s.y);
  });

  await t.test('sin creaciones: cómo crearlas, y lo que falta no se puede elegir', async () => {
    const r = await navC.pedir('/studio/imprimir');
    assert.equal(r.estado, 200);
    const leido = texto(r.html);
    assert.ok(leido.includes('Todavía no tienes avatares'));
    assert.ok(leido.includes('Todavía no tienes sellos'));
    assert.match(r.html, /<a class="enlace" href="\/studio\/avatares\/nuevo">Crea uno en Avatar Studio<\/a>/);
    assert.match(r.html, /<a class="enlace" href="\/studio\/sellos\/nuevo">Crea uno en Sello Studio<\/a>/);
    for (const c of ['avatar', 'sello', 'ambos']) assert.match(r.html, new RegExp(`<input type="radio" name="composicion" value="${c}"[^>]*disabled`), c);
    assert.doesNotMatch(r.html, /data-descargar-diseno/);
    // Con solo un sello, «solo sello» se puede; «solo avatar» y «los dos», no.
    const seC = await crearSello(navC, 'Sello de C');
    const s = await navC.pedir('/studio/imprimir');
    assert.match(s.html, /<input type="radio" name="composicion" value="sello" checked>/);
    assert.match(s.html, /<input type="radio" name="composicion" value="ambos"[^>]*disabled/);
    assert.match(s.html, new RegExp(`<option value="${seC}" selected>Sello de C</option>`));
  });

  // --- E0123 ---
  const titulos = (html) => [...html.matchAll(/<h2 class="solo-lectores" id="([\w-]+)">([^<]+)<\/h2>/g)].map((m) => [m[1], m[2]]);

  // Cambiada con permiso de la autora (E0162, D154): el botón «Imprimir y llevar contigo →» en vez del enlace.
  await t.test('también se llega desde los editores, con lo guardado (un avatar o sello nuevo, todavía no)', async () => {
    assert.match((await navA.pedir(`/studio/avatares/${avA}`)).html, new RegExp(`<a class="acceso-imprimir__boton" href="/studio/imprimir\\?avatar=${avA}">`), 'Avatar Studio');
    assert.doesNotMatch((await navA.pedir('/studio/avatares/nuevo')).html, /href="\/studio\/imprimir/);
    assert.match((await navA.pedir(`/studio/sellos/${seA}`)).html, new RegExp(`<a class="acceso-imprimir__boton" href="/studio/imprimir\\?sello=${seA}">`), 'Sello Studio');
    assert.doesNotMatch((await navA.pedir('/studio/sellos/nuevo')).html, /href="\/studio\/imprimir/);
  });

  // Cambiada con permiso de la autora (E0162, D154): tres accesos en vez del índice A/B/C, con los ids de siempre.
  await t.test('tres apartados, en orden: Photocards, A tu medida y Para productos', async () => {
    const r = await navA.pedir(`/studio/imprimir?avatar=${avA}`);
    assert.deepEqual(titulos(r.html), [['titulo-photocards', 'Photocards'], ['titulo-libre', 'A tu medida'], ['titulo-productos', 'Para productos']]);
    for (const id of ['photocards', 'impresion-libre', 'otros-productos']) assert.match(r.html, new RegExp(`<section class="imprimir-apartado" id="${id}"`), id);
    assert.match(r.html, /<nav class="imprimir-accesos"[^>]*>[\s\S]*data-apartado="photocards"[\s\S]*data-apartado="impresion-libre"[\s\S]*data-apartado="otros-productos"[\s\S]*<\/nav>/);
    assert.doesNotMatch(r.html, /imprimir-indice|A · Para tu portaphotocard/);
  });

  await t.test('A: los formatos fijos dicen su medida y sus píxeles, y que los PDF se imprimen al 100 %', async () => {
    const r = await navA.pedir(`/studio/imprimir?avatar=${avA}&sello=${seA}`);
    const av = texto(bloque(r.html, 'avatar')), se = texto(bloque(r.html, 'sello'));
    for (const frase of ['55 × 85 mm · 650 × 1004 px a 300 ppp', '54 × 86 mm · 638 × 1016 px a 300 ppp', 'Imprime los PDF al 100 %, sin ajustar a la página']) assert.ok(av.includes(frase), frase);
    assert.ok(/Imprimir avatar[^.]*diálogo de impresión/.test(av), '«Imprimir avatar» dice lo que hace');
    for (const frase of ['55 × 85 mm · 650 × 1004 px a 300 ppp', 'Imprime el PDF al 100 %, sin ajustar a la página']) assert.ok(se.includes(frase), frase);
    assert.ok(!se.includes('54 × 86'), 'el sello no gana el tamaño del avatar');
  });

  await t.test('B: impresión libre: qué, el ancho (el alto sale solo), la resolución del archivo, «Imprimir» y «Descargar PNG»', async () => {
    const r = await navA.pedir(`/studio/imprimir?avatar=${avA}&sello=${seA}`);
    assert.match(r.html, /<input type="radio" name="libre" value="avatar" checked>/);
    assert.match(r.html, /<input type="radio" name="libre" value="sello">/);
    assert.match(r.html, /<input type="number" id="ancho-libre" name="ancho_libre" min="2" max="18" step="0\.1" value="10" inputmode="decimal"/);
    assert.match(r.html, /<input type="radio" name="ppp_libre" value="300" checked>/);
    assert.match(r.html, /<input type="radio" name="ppp_libre" value="150">/);
    assert.match(r.html, /data-medidas-libre>10 × 12,9 cm · 1181 × 1519 px a 300 ppp</);
    assert.match(r.html, /<button type="button" class="boton" data-imprimir-libre>Imprimir<\/button>/);
    assert.match(r.html, /<button type="button" class="boton boton--secundario" data-descargar-libre>Descargar PNG<\/button>/);
    const leido = texto(r.html);
    for (const frase of ['el diálogo de impresión de tu navegador', 'Guardar como PDF', 'al 100 %', 'no cambia la calidad de tu impresora']) assert.ok(leido.includes(frase), frase);
    const sello = await navA.pedir(`/studio/imprimir?avatar=${avA}&sello=${seA}&libre=sello&ancho_libre=8,5&ppp_libre=150`);
    assert.match(sello.html, /<input type="radio" name="libre" value="sello" checked>/);
    assert.match(sello.html, /name="ancho_libre"[^>]*value="8\.5"/);
    const [, ancho, alto, px1, px2] = /data-medidas-libre>([\d,]+) × ([\d,]+) cm · (\d+) × (\d+) px a 150 ppp</.exec(sello.html) ?? [];
    assert.equal(ancho, '8,5');
    assert.equal(Number(px1), pxDesdeCm(8.5, 150));
    assert.ok(Number(alto.replace(',', '.')) > 8.5 && Number(px2) > Number(px1), 'el sello es más alto que ancho');
    const malo = await navA.pedir(`/studio/imprimir?avatar=${avA}&ancho_libre=50`);
    assert.ok(texto(malo.html).includes('El ancho tiene que estar entre 2 y 18 cm'), 'avisa');
    assert.match(malo.html, /data-medidas-libre>10 × 12,9 cm/, 'y usa el de siempre');
  });

  await t.test('C: el tamaño del diseño (lado largo o alto) y la resolución, con los píxeles que salen', async () => {
    const r = await navA.pedir(`/studio/imprimir?avatar=${avA}&sello=${seA}&composicion=avatar&producto=camiseta`);
    assert.match(r.html, /<label for="tamano-diseno" data-tamano-etiqueta>Lado largo del diseño \(cm\)<\/label>/);
    assert.match(r.html, /<input type="number" id="tamano-diseno" name="tamano" min="5" max="40" step="0\.1" value="25\.4" inputmode="decimal"/);
    assert.match(r.html, /<input type="radio" name="ppp" value="300" checked>/);
    assert.match(r.html, /data-medidas>\d+ × 3000 px · [\d,]+ × 25,4 cm a 300 ppp</);
    const otro = await navA.pedir(`/studio/imprimir?avatar=${avA}&sello=${seA}&composicion=avatar&producto=camiseta&tamano=30&ppp=150`);
    assert.match(otro.html, new RegExp(`data-medidas>\\d+ × ${pxDesdeCm(30, 150)} px · [\\d,]+ × 30 cm a 150 ppp<`));
    const taza = await navA.pedir(`/studio/imprimir?avatar=${avA}&sello=${seA}&composicion=sello&producto=taza`);
    assert.match(taza.html, /<label for="tamano-diseno" data-tamano-etiqueta>Alto del diseño \(cm\)<\/label>/);
    assert.match(taza.html, /name="tamano" min="3" max="10" step="0\.1" value="7\.6"/);
    const fuera = await navA.pedir(`/studio/imprimir?avatar=${avA}&sello=${seA}&composicion=sello&producto=taza&tamano=25`);
    assert.ok(texto(fuera.html).includes('Elige un tamaño entre 3 y 10 cm: mientras, se usa el de siempre.'));
    assert.match(fuera.html, /data-medidas>\d+ × 900 px/);
    assert.ok(texto(r.html).includes('Más ppp no mejoran una textura de foto pequeña'), 'no promete lo que no da');
  });
});
