// HANGUL LIVE CON SU FONDO (D157, E0167; la autora, 2/12/2026): el fondo editorial vino con detalles de
// estudio (cuaderno, cinta, lápiz y funda de photocard en los bordes; el centro, libre) en la lista de clases
// (/connect/hangul) y en todas las páginas de cada clase (la miniclase y sus preguntas). Una foto por ancho,
// decorativa; el título, sus vueltas y el lema, en blanco; las tarjetas, sin cambios. Sustituye al lavanda
// de ambiente-kme.css, que solo veían estas páginas.
// Las primeras pruebas no necesitan base de datos; la última, sí (app/.env.local). Desde app/:  npm test
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { readFile, readdir } from 'node:fs/promises';

const APP = new URL('../', import.meta.url);
const leer = (p) => readFile(new URL(p, APP), 'utf8');
const huella = (b) => crypto.createHash('sha256').update(b).digest('hex');
const sinComentarios = (css) => css.replace(/\/\*[\s\S]*?\*\//g, '');
const CARPETA = new URL('public/img/hangul/', APP);
const RUTA = '/img/hangul/';
const RECURSOS = {
  'hangul-fondo-desktop.webp': { w: 1536, h: 1024, bytes: 33586, sha256: 'bdaa43e45eb9cac979ba0c785fd2c78f5704511a9bdf6f67177ea71c77f93642' },
  'hangul-fondo-mobile.webp': { w: 720, h: 960, bytes: 10778, sha256: '9bbde18608ca4f67d71780d87064656672a2eb1937a6527792ce942323de3c42' },
};
const FUENTE = { nombre: 'hangul-fondo-original.png', sha256: '76be1e06dc272edaa8f8c9de5b0263483150f67c27e46b0cfc353811d5c11549' };
const PAGINA = '.contenido:has(> .tarjeta.escenario)';
const TITULO = '.contenido > .titulo-pantalla:has(+ .tarjeta.escenario)';

function medidasWebp(b) {
  assert.equal(b.toString('ascii', 8, 12), 'WEBP');
  const tipo = b.toString('ascii', 12, 16);
  if (tipo === 'VP8 ') return { w: b.readUInt16LE(26) & 0x3fff, h: b.readUInt16LE(28) & 0x3fff };
  if (tipo === 'VP8L') { const n = b.readUInt32LE(21); return { w: (n & 0x3fff) + 1, h: ((n >> 14) & 0x3fff) + 1 }; }
  return { w: b.readUIntLE(24, 3) + 1, h: b.readUIntLE(27, 3) + 1 };
}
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

test('1. Los dos WebP, con sus medidas, peso y huella, solos en su carpeta; la fuente, tal cual en app/assets/hangul/', async () => {
  assert.deepEqual((await readdir(CARPETA)).sort(), Object.keys(RECURSOS).sort());
  for (const [nombre, r] of Object.entries(RECURSOS)) {
    const b = await readFile(new URL(nombre, CARPETA));
    assert.equal(huella(b), r.sha256, nombre);
    assert.deepEqual(medidasWebp(b), { w: r.w, h: r.h }, nombre);
    assert.equal(b.length, r.bytes, nombre);
  }
  assert.equal(huella(await readFile(new URL(`assets/hangul/${FUENTE.nombre}`, APP))), FUENTE.sha256, 'la fuente, sin tocar');
});

test('2. La hoja la cargan la lista de clases, la miniclase y sus preguntas; los encuentros, no', async () => {
  const escenario = await leer('src/controllers/escenarioController.js');
  assert.match(escenario, /const ESTILOS_HANGUL = \[[^\]]*'\/css\/hangul-ambiente\.css'/);
  // Cada página que pinta este controlador (también la pregunta con error, 400), salvo la portada de Mi escenario.
  const estilos = [...escenario.matchAll(/estilosExtra: ([^,}]+(?:\][^,}]*)?)/g)].map((m) => m[1].trim());
  assert.equal(estilos.length, 6, `las seis llamadas (${estilos})`);
  for (const e of estilos) {
    if (e.includes('escenario-portada.css')) continue;
    assert.match(e, /ESTILOS_HANGUL/, `con la hoja del fondo: ${e}`);
  }
  assert.equal(estilos.filter((e) => e.includes('escenario-portada.css')).length, 1, 'la portada, aparte');
  assert.doesNotMatch(await leer('src/controllers/encuentroController.js'), /hangul-ambiente/, 'los encuentros conservan su fondo');
  assert.match(await leer('src/app.js'), /app\.use\('\/img\/hangul', express\.static\([^)]*'img', 'hangul'\), \{ index: false, maxAge: '7d' \}\)\)/);
});

test('3. El fondo: una sola foto por ancho, decorativa y con su proporción, sobre el vino que acaba en el carbón del pie', async () => {
  const lista = reglas(await leer('public/css/hangul-ambiente.css'));
  const CAPA = `${PAGINA}::before`;
  const conFoto = (nombre) => lista.filter((r) => r.cuerpo.includes(nombre)).map((r) => [r.media, r.selector]);
  assert.deepEqual(conFoto('hangul-fondo-desktop.webp'), [['@media (min-width: 761px)', CAPA]]);
  assert.deepEqual(conFoto('hangul-fondo-mobile.webp'), [['@media (max-width: 760px)', CAPA]]);
  const capa = regla(lista, CAPA);
  for (const r of [/z-index: -1;/, /pointer-events: none;/, /aspect-ratio: 3 \/ 2;/]) assert.match(capa, r);
  assert.doesNotMatch(capa, /url\(|opacity|filter/, 'sin foto fuera de su consulta ni apagarla');
  assert.match(regla(lista, PAGINA), /background:[^;]*#272226/, 'el vino termina en el carbón');
  assert.match(regla(lista, `${PAGINA} + .pie`), /background: #272226;/);
});

test('4. El título, sus vueltas y el lema, en blanco (también el anillo del foco); «← Clase anterior» sigue siendo un botón blanco con letra oscura', async () => {
  const lista = reglas(await leer('public/css/hangul-ambiente.css'));
  const titulo = regla(lista, TITULO);
  assert.match(titulo, /--kme-tinta: #fff;/, 'el h1 y el anillo del foco usan esta tinta');
  assert.match(titulo, /color: #fff;/);
  assert.match(regla(lista, `${TITULO} :is(.enlace, p)`), /color: #fff;/);
  assert.match(regla(lista, `${TITULO} .boton--secundario`), /color: var\(--color-texto\);/);
  // En el móvil, el lema cae sobre la nota con cinta (4,22 sin velo, medido): un velo granate suave detrás
  // del bloque del título, en su propia capa (encima de la foto y debajo del texto) y sin clics.
  assert.match(regla(lista, TITULO, '@media (max-width: 760px)'), /position: relative;[^}]*z-index: 0;/);
  const velo = regla(lista, `${TITULO}::before`, '@media (max-width: 760px)');
  for (const r of [/z-index: -1;/, /pointer-events: none;/, /background: rgb\(39 21 29 \/ \.35\);/]) assert.match(velo, r);
  // En la lista, la tarjeta es transparente: «Tus clases» va sobre el fondo oscuro, en blanco.
  assert.match(regla(lista, `${PAGINA} .hangul-lista > .escenario__subtitulo`), /color: #fff;/);
});

test('5. Todo acotado a estas páginas, y fuera el lavanda que ya no usaba nadie', async () => {
  for (const r of reglas(await leer('public/css/hangul-ambiente.css'))) {
    for (const s of r.selector.split(/,(?![^(]*\))/)) assert.ok(s.trim().startsWith(PAGINA) || s.trim().startsWith(TITULO), `acotado: ${s.trim()}`);
  }
  const ambiente = sinComentarios(await leer('public/css/ambiente-kme.css'));
  assert.doesNotMatch(ambiente, /\.contenido:has\(> \.escenario\)|#e9e0f3/, 'sin el fondo lavanda de antes');
  // Las tarjetas y las vistas no cambian (los títulos de pantalla, en su sitio).
  for (const vista of ['hangul', 'reto', 'reto-pregunta']) assert.doesNotMatch(await leer(`src/views/${vista}.ejs`), /hangul-fondo|hangul-ambiente/, vista);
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

test('6. Los WebP se sirven con 7 días de caché; la fuente no se puede pedir', { skip: !hayConfiguracion() && 'falta app/.env.local' }, async () => {
  for (const nombre of Object.keys(RECURSOS)) {
    const r = await fetch(base + RUTA + nombre);
    assert.equal(r.status, 200, nombre);
    assert.match(r.headers.get('content-type'), /^image\/webp/);
    assert.match(r.headers.get('cache-control') ?? '', /max-age=604800/, `${nombre}: 7 días`);
  }
  for (const ruta of [RUTA + FUENTE.nombre, `/assets/hangul/${FUENTE.nombre}`]) assert.equal((await fetch(base + ruta)).status, 404, ruta);
});
