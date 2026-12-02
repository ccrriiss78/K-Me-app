// «MIS SELLOS» DEFINITIVO Y EL BOTÓN «IMPRIMIR Y LLEVAR CONTIGO» (D148, E0158). Encargo de la autora preparado
// con ChatGPT (entrega sellos-entrega-claude-02dic, fuera del proyecto; referencias SELLOS-DESKTOP y -MOVIL):
// - El fondo: rosa humo hacia carbón/burdeos, con el fragmento del bolso y un sello de K-ME en su funda de
//   photocard, anclado abajo con su proporción (no se estira con muchas filas) y una franja reservada bajo la
//   última fila para que la funda no quede tapada. Una sola imagen por ancho (la del móvil hasta 600 px),
//   decorativa y con 7 días de caché; el PNG original, en app/assets/mis-sellos/.
// - La misma colección, en el mismo orden; la cabecera más compacta, los textos y acciones de cada tarjeta
//   centrados y «Borrar todos» como botón secundario de peligro (claro, granate).
// - «Imprimir y llevar contigo» de los sellos, el mismo botón secundario que el de «Mis avatares»: el icono
//   de impresora entero (imagen, no máscara), 18 px, 44 px de alto, sin cambiar su HTML (lo fija imprimir).
// - ambiente-kme.css e identidad.css ya no ponen el ambiente anterior de esta pantalla (lavanda y collage).
// Las primeras pruebas no necesitan base de datos; la última, sí (app/.env.local). Desde app/:  npm test

import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { readFile, readdir } from 'node:fs/promises';

const APP = new URL('../', import.meta.url);
const CARPETA = new URL('public/img/mis-sellos/ambiente/', APP);
const ORIGINALES = new URL('assets/mis-sellos/', APP);
const RUTA = '/img/mis-sellos/ambiente/';
const RECURSOS = {
  'sellos-ambiente-desktop.webp': { w: 1440, h: 901, bytes: 15538, sha256: 'ad8e1ab6a5234a9e0e65936109bcc5bf1a7a07e5d3f9f528bfd4107588167d0b' },
  'sellos-ambiente-mobile.webp': { w: 720, h: 960, bytes: 11028, sha256: 'bf67813b668505f65a962b036673f2bb87d31c461a73d7ec65a6f847b658e8e0' },
};
const FUENTES = { 'sellos-ambiente-original.png': 'de9b5ccf75ab069f15b804ca0ad1385d7c2cd9c08d5ab9e09ba885985258d267' };

const huella = (b) => crypto.createHash('sha256').update(b).digest('hex');
function medidasWebp(b) {
  assert.equal(b.toString('ascii', 0, 4), 'RIFF');
  assert.equal(b.toString('ascii', 8, 12), 'WEBP');
  const tipo = b.toString('ascii', 12, 16);
  if (tipo === 'VP8 ') return { w: b.readUInt16LE(26) & 0x3fff, h: b.readUInt16LE(28) & 0x3fff };
  if (tipo === 'VP8L') { const n = b.readUInt32LE(21); return { w: (n & 0x3fff) + 1, h: ((n >> 14) & 0x3fff) + 1 }; }
  if (tipo === 'VP8X') return { w: b.readUIntLE(24, 3) + 1, h: b.readUIntLE(27, 3) + 1 };
  throw new Error('WebP desconocido: ' + tipo);
}
const leer = (ruta) => readFile(new URL(ruta, APP), 'utf8');
const sinComentarios = (css) => css.replace(/\/\*[\s\S]*?\*\//g, '');
function reglas(css) {
  const lista = [];
  const bloque = /(@media[^{]*)\{((?:[^{}]*\{[^{}]*\})*[^{}]*)\}|([^{}@]+)\{([^{}]*)\}/g;
  for (const m of sinComentarios(css).matchAll(bloque)) {
    if (m[1]) for (const r of m[2].matchAll(/([^{}]+)\{([^{}]*)\}/g)) lista.push({ media: m[1].trim(), selector: r[1].trim(), cuerpo: r[2] });
    else lista.push({ media: null, selector: m[3].trim(), cuerpo: m[4] });
  }
  return lista;
}
const regla = (lista, selector, media = null) => lista.find((r) => r.selector === selector && r.media === media)?.cuerpo ?? '';

test('1. Los dos WebP de la entrega, byte a byte, y nada más en su carpeta; el original, en app/assets/', async () => {
  assert.deepEqual((await readdir(CARPETA)).sort(), Object.keys(RECURSOS).sort());
  for (const [nombre, r] of Object.entries(RECURSOS)) {
    const b = await readFile(new URL(nombre, CARPETA));
    assert.equal(huella(b), r.sha256, `${nombre}, sin regenerar`);
    assert.deepEqual(medidasWebp(b), { w: r.w, h: r.h }, nombre);
    assert.equal(b.length, r.bytes, nombre);
  }
  assert.deepEqual((await readdir(ORIGINALES)).sort(), Object.keys(FUENTES).sort());
  for (const [nombre, sha256] of Object.entries(FUENTES)) assert.equal(huella(await readFile(new URL(nombre, ORIGINALES))), sha256, nombre);
});

test('2. El fondo: una sola imagen por ancho, anclada abajo con su proporción, decorativa, con color de respaldo y sitio reservado', async () => {
  const css = await leer('public/css/mis-sellos.css');
  const lista = reglas(css);
  const CAPA = '.contenido:has(> .sellos-studio)::before';
  const conFoto = (n) => lista.filter((r) => r.cuerpo.includes(n)).map((r) => [r.media, r.selector]);
  assert.deepEqual(conFoto('sellos-ambiente-desktop.webp'), [['@media (min-width: 601px)', CAPA]], 'la del ordenador, desde 601 px');
  assert.deepEqual(conFoto('sellos-ambiente-mobile.webp'), [['@media (max-width: 600px)', CAPA]], 'la del móvil, hasta 600 px');
  const capa = regla(lista, CAPA);
  assert.match(capa, /pointer-events: none;/);
  assert.match(capa, /z-index: -1;/);
  assert.match(capa, /bottom: 0;/, 'anclada abajo');
  assert.match(capa, /aspect-ratio: 1440 \/ 901;/, 'con la proporción de la foto (no se estira)');
  assert.match(capa, /mask-image: linear-gradient/, 'la transición suave por arriba');
  assert.doesNotMatch(capa, /url\(/);
  assert.match(regla(lista, CAPA, '@media (max-width: 600px)'), /aspect-ratio: 720 \/ 960;/);
  const contenido = regla(lista, '.contenido:has(> .sellos-studio)');
  assert.match(contenido, /background-color: #503440;/, 'el color de respaldo (sin imágenes, todo se lee)');
  assert.match(contenido, /padding-bottom: \d+px;/, 'la franja reservada bajo la última fila');
  assert.match(regla(lista, '.contenido:has(> .sellos-studio) + .pie'), /background: #272226;/);
  assert.doesNotMatch(css, /data:|base64|\.png'|!important/);
});

test('3. El ambiente anterior ya no se aplica: ni el lavanda de ambiente-kme.css ni el collage de identidad.css', async () => {
  assert.doesNotMatch(sinComentarios(await leer('public/css/ambiente-kme.css')), /sellos-studio/, 'ambiente-kme.css (que se carga después) no repone nada');
  assert.doesNotMatch(sinComentarios(await leer('public/css/identidad.css')), /\.contenido:has\(> \.sellos-studio\)::before/, 'sin el collage');
  assert.match(await leer('src/controllers/selloController.js'), /'\/css\/mis-sellos\.css'/, 'la hoja de Mis sellos, en su controlador');
});

test('4. La tarjeta: textos y acciones centrados, la casilla a la izquierda; cabecera compacta; «Borrar todos», secundario de peligro', async () => {
  const lista = reglas(await leer('public/css/mis-sellos.css'));
  assert.match(regla(lista, '.sellos-studio .sellos-lista__nombre'), /text-align: center;/);
  assert.match(regla(lista, '.sellos-studio .borrar-varios__casilla'), /justify-content: center;/);
  // Cambiada con permiso de la autora (E0162): la casilla, pegada a su texto (antes, suelta a la izquierda).
  assert.doesNotMatch(regla(lista, '.sellos-studio .borrar-varios__casilla input'), /position: absolute;/, 'la casilla, al lado de su texto');
  assert.match(regla(lista, '.sellos-studio .borrar-varios__casilla'), /gap: \.5rem;/);
  assert.match(regla(lista, '.sellos-studio .studio-cabecera'), /padding: \.6rem 1\.1rem;/, 'la franja de la frase, más baja');
  assert.match(regla(lista, '.sellos-studio .studio-crear'), /margin: 0;/);
  const borrar = regla(lista, '.sellos-studio .borrar-varios .boton--peligro');
  for (const d of ['background: #fff7fa;', 'color: #8a1538;', 'border-color: #8a1538;']) assert.ok(borrar.includes(d), d);
});

test('5. «Imprimir y llevar contigo»: el mismo botón secundario en las dos colecciones, con el icono entero de 18 px', async () => {
  const css = await leer('public/css/mis-sellos.css');
  const lista = reglas(css);
  const boton = regla(lista, '.sellos-lista__elemento > .imprimir-enlace');
  for (const d of ['display: flex;', 'justify-content: center;', 'gap: 9px;', 'min-height: 44px;', 'border: 1.5px solid var(--kme-tinta);', 'background: #fff;', 'color: var(--kme-tinta);', 'font-weight: 800;', 'text-decoration: none;']) assert.ok(boton.includes(d), d);
  const icono = regla(lista, '.sellos-lista__elemento > .imprimir-enlace::before');
  assert.match(icono, /width: 18px; height: 18px;/);
  assert.match(icono, /background: url\('\/img\/tu-decides\/tu-decides-kme-print\.svg'\) center \/ contain no-repeat;/, 'el SVG entero, no como máscara');
  assert.doesNotMatch(icono, /mask/);
  assert.match(regla(lista, '.sellos-lista__elemento > .imprimir-enlace:hover'), /background: var\(--color-rosa-suave\);/);
  assert.doesNotMatch(sinComentarios(css), /imprimir-enlace[^{]*:hover[^{]*\{[^}]*transform/, 'sin moverse al pasar el ratón');
  // El de «Mis avatares» ya tiene su icono: el mismo archivo, sin duplicarlo.
  assert.match(await leer('public/css/mis-avatares.css'), /\.mis-avatares__accion\[href\^="\/studio\/imprimir"\]::before \{ background: url\('\/img\/tu-decides\/tu-decides-kme-print\.svg'\)/);
});

const hayConfiguracion = () => ['PGHOST', 'PGDATABASE', 'PGUSER', 'PGPASSWORD', 'SESSION_SECRET']
  .every((k) => process.env[k] && !process.env[k].startsWith('CAMBIAR_POR'));
let servidor, base, cerrarPool;
before(async () => {
  if (!hayConfiguracion()) return;
  const { crearApp } = await import('../src/app.js');
  ({ cerrarPool } = await import('../src/config/db.js'));
  const { app } = crearApp();
  await new Promise((ok) => { servidor = app.listen(0, '127.0.0.1', ok); });
  base = `http://127.0.0.1:${servidor.address().port}`;
});
after(async () => {
  if (!servidor) return;
  try { await new Promise((ok) => servidor.close(ok)); } finally { await cerrarPool(); }
});

test('6. Los WebP se sirven con 7 días de caché; el original no se puede pedir', { skip: !hayConfiguracion() && 'falta app/.env.local' }, async () => {
  for (const nombre of Object.keys(RECURSOS)) {
    const r = await fetch(base + RUTA + nombre);
    assert.equal(r.status, 200, nombre);
    assert.match(r.headers.get('cache-control') ?? '', /max-age=604800/, `${nombre}: 7 días`);
  }
  for (const nombre of Object.keys(FUENTES)) {
    for (const ruta of [RUTA + nombre, `/assets/mis-sellos/${nombre}`, `/img/mis-sellos/${nombre}`]) assert.equal((await fetch(base + ruta)).status, 404, ruta);
  }
});
