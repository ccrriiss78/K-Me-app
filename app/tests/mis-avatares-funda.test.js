// «MIS AVATARES» EN SU FUNDA DE PHOTOCARD (D144, E0152). Encargo de la autora preparado con ChatGPT
// (entrega avatar-studio-entrega-claude-01dic, fuera del proyecto), con la referencia «I» aceptada:
// - Fuera, el vestuario K-pop (la imagen entregada) con un velo; la página, dentro de una funda de PVC con
//   el borde fino y sellado (border-image: el centro, transparente; el borde no engorda), una anilla
//   pequeña con estrella; dentro, solo el fondo limpio carbón/burdeos/rosa. La decoración no recibe clics.
// - Ocho WebP tal cual (huellas de RECURSOS-WEB.json): cuatro para el ordenador (desde 761 px) y cuatro
//   para el móvil (hasta 760 px); solo se descargan los del ancho. Los PNG originales, en app/assets/.
// - Sin la cabecera con la fotografía de antes; el título, en blanco y rosa dentro de la funda (excepción
//   de esta pantalla a D128, como en Mi K-ME).
// - Un avatar grande a la izquierda, en una tarjeta de altura natural (unos 480 px con altura de sobra; en
//   portátiles, según la altura de la ventana); a la derecha, «Tu avatar», con «Abrir avatar» primero.
// - Las acciones, con los iconos que ya existen (lápiz de Connect, Mi K-ME y K-ME PRINT).
// Las primeras pruebas no necesitan base de datos; las demás, sí (app/.env.local). Desde app/:  npm test

import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { readFile, readdir, access } from 'node:fs/promises';

const APP = new URL('../', import.meta.url);
const HOJA = new URL('public/css/mis-avatares.css', APP);
const VISTA = new URL('src/views/avatares.ejs', APP);
const CARPETA = new URL('public/img/mis-avatares/ambiente-photocard/', APP);
const ORIGINALES = new URL('assets/mis-avatares/', APP);
const RUTA = '/img/mis-avatares/ambiente-photocard/';
// Los ocho recursos de la entrega: medidas, peso y huella.
const RECURSOS = {
  'exterior-desktop.webp': { w: 1122, h: 1402, bytes: 56150, sha256: 'daa561ee0f43cb65b4417ea112bae3c1a2bdf6046941db2e7e75ed28318ce44e' },
  'exterior-mobile.webp': { w: 768, h: 960, bytes: 28096, sha256: 'b62493a57ea02e2dc8e47478d6101a7a8d385efdf600cb908659e90f53466070' },
  'interior-desktop.webp': { w: 960, h: 1200, bytes: 10612, sha256: 'e4acca8e8015ddb84c02e684afc947a346d04018ef0eb149d7892ab5f8a18162' },
  'interior-mobile.webp': { w: 480, h: 600, bytes: 3844, sha256: 'eae2ca35a3b27935cca6fe4a5aa7c7e9f65deae515328a1874df601be632efd0' },
  'funda-borde-desktop.webp': { w: 1024, h: 748, bytes: 129272, sha256: '809c76ffcbf23ed5eb28bdcbedf2bf403859099be93b017950fc3b599e0c63c1' },
  'funda-borde-mobile.webp': { w: 512, h: 374, bytes: 37280, sha256: 'aa371bbb18118b73677f1001b2c73f7977c64451513bb33a01ed900ff5107b71' },
  'funda-anilla-desktop.webp': { w: 220, h: 330, bytes: 11240, sha256: '82dfa6b0256365d8c3de3a9650b3717a0c12e43365095e51d162aa72e47fc401' },
  'funda-anilla-mobile.webp': { w: 160, h: 240, bytes: 6756, sha256: '89cdab522018dd82d2fbcc2f41fc6aa71ff96a4138e7e57ab96cd363fb676c2b' },
};
const FUENTES = {
  'fondo-F-identidad.png': 'e0b53d76bccca7ab06c39fdceaf9a2e5079d3c71a3410b24ab465042b8387930',
  'fondo-H-limpio.png': '9d4215c5270abd09bda0263343b63cc59096a0b423e3bec7072f6ac98b4b7f84',
  'marco-G-funda.png': 'a73623e31dce6ccc418605a871d7f474101441b07950c27465d02ae48776361e',
  'anilla-fuente.png': '85326459fc92c11d8309498fbb922eb0aac1a784868b19a0ecd667a97302ca47',
};
const ICONOS = ['/img/connect/mensaje/lapiz.svg', '/img/menu/mi-kme.svg', '/img/tu-decides/tu-decides-kme-print.svg'];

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
const hoja = async () => readFile(HOJA, 'utf8');

test('Los ocho WebP de la entrega, byte a byte, con sus medidas y su peso, y nada más en su carpeta', async () => {
  assert.deepEqual((await readdir(CARPETA)).sort(), Object.keys(RECURSOS).sort());
  for (const [nombre, r] of Object.entries(RECURSOS)) {
    const b = await readFile(new URL(nombre, CARPETA));
    assert.equal(huella(b), r.sha256, `${nombre}, sin regenerar`);
    assert.deepEqual(medidasWebp(b), { w: r.w, h: r.h }, nombre);
    assert.equal(b.length, r.bytes, nombre);
  }
});

test('Los cuatro PNG originales, tal cual, en app/assets/ (fuera de public/)', async () => {
  assert.deepEqual((await readdir(ORIGINALES)).sort(), Object.keys(FUENTES).sort());
  for (const [nombre, sha256] of Object.entries(FUENTES)) {
    const b = await readFile(new URL(nombre, ORIGINALES));
    assert.equal(b.toString('latin1', 1, 4), 'PNG', nombre);
    assert.equal(huella(b), sha256, nombre);
    await assert.rejects(access(new URL(nombre, CARPETA)), `${nombre}: nunca en public/`);
  }
});

test('La hoja: cada imagen, solo en su ancho (ordenador desde 761 px, móvil hasta 760), y ninguna de antes', async () => {
  const css = await hoja();
  const lista = reglas(css);
  for (const nombre of Object.keys(RECURSOS)) {
    const usan = lista.filter((r) => r.cuerpo.includes(RUTA + nombre));
    assert.equal(usan.length, 1, `${nombre}, en una sola regla`);
    assert.equal(usan[0].media, nombre.includes('-desktop') ? '@media (min-width: 761px)' : '@media (max-width: 760px)', nombre);
  }
  assert.doesNotMatch(sinComentarios(css), /material-unificado/, 'sin la fotografía de la cabecera de antes');
  assert.doesNotMatch(css, /data:|https?:\/\/|\.png'|!important|@keyframes|animation\s*:/, 'nada incrustado, de fuera, en PNG ni animado');
});

test('La funda: el borde con nueve cortes (centro transparente, ancho fijo) y la anilla entera; nada de la decoración recibe clics', async () => {
  const lista = reglas(await hoja());
  const borde = lista.filter((r) => /funda-borde-(desktop|mobile)\.webp/.test(r.cuerpo));
  for (const r of borde) {
    assert.match(r.cuerpo, /border-image: url\('[^']+'\) \d+ \/ \d+px/, `${r.media}: border-image con su corte y su ancho`);
    assert.doesNotMatch(r.cuerpo, /\bfill\b/, 'el centro, transparente');
  }
  for (const r of lista.filter((x) => /funda-anilla-(desktop|mobile)\.webp/.test(x.cuerpo))) assert.match(r.cuerpo, /contain/, `${r.media}: la anilla, con su proporción`);
  const capas = lista.filter((r) => /::(before|after)$/.test(r.selector) && r.media === null && /\.mis-avatares/.test(r.selector) && /content: ''/.test(r.cuerpo) && /position: absolute/.test(r.cuerpo));
  assert.ok(capas.length >= 2, 'el borde y la anilla, en capas aparte');
  for (const r of capas) assert.match(r.cuerpo, /pointer-events: none;/, `${r.selector}: sin clics`);
});

test('El avatar, grande y en una tarjeta de altura natural; en portátiles, según la altura de la ventana', async () => {
  const lista = reglas(await hoja());
  assert.ok(lista.some((r) => r.media === null && r.selector === '.mis-avatares__espacio' && /align-items: start;/.test(r.cuerpo)), 'cada tarjeta con su altura');
  assert.ok(lista.some((r) => r.media === null && r.selector === '.mis-avatares__escenario > svg' && /height: 480px;/.test(r.cuerpo)), 'unos 480 px con altura de sobra');
  assert.ok(lista.some((r) => /max-height: \d+px/.test(r.media ?? '') && r.selector === '.mis-avatares__escenario > svg' && /height: max\(\d+px, min\(\d+px, calc\(100vh - \d+px\)\)\);/.test(r.cuerpo)), 'en portátiles, según la altura útil');
});

test('El panel: un solo título visible, «Tu avatar», con «Abrir avatar» primero; las acciones, con los iconos de siempre', async () => {
  const vista = await readFile(VISTA, 'utf8');
  const panel = /<section class="mis-avatares__detalles"[\s\S]*?<\/section>/.exec(vista)?.[0] ?? '';
  assert.match(panel, /<h2 class="mis-avatares__titulo" id="titulo-nombre-acciones">Tu avatar<\/h2>\s*<a class="boton mis-avatares__accion mis-avatares__accion--principal" href="\/studio\/avatares\/<%= elegido\.id %>" data-accion-avatar>Abrir avatar<\/a>/, '«Abrir avatar», lo primero');
  assert.ok(panel.indexOf('Abrir avatar') < panel.indexOf('data-form-nombre'), 'antes del nombre');
  assert.doesNotMatch(vista, /Tu versión fan|Nombre y acciones|Con este avatar/, 'sin los titulares repetidos');
  assert.match(panel, /<div class="mis-avatares__acciones" role="group" aria-label="Acciones del avatar">/, 'las acciones, con su nombre para los lectores de pantalla');
  const css = await hoja();
  for (const icono of ICONOS) {
    assert.ok(css.includes(`url('${icono}')`), `el icono ${icono}`);
    await access(new URL('public' + icono, APP));
  }
});

// ---- Con la app ----
const hayConfiguracion = () => ['PGHOST', 'PGDATABASE', 'PGUSER', 'PGPASSWORD', 'SESSION_SECRET']
  .every((k) => process.env[k] && !process.env[k].startsWith('CAMBIAR_POR'));
let servidor, base, cerrarPool, consulta;
before(async () => {
  if (!hayConfiguracion()) return;
  const { crearApp } = await import('../src/app.js');
  ({ cerrarPool, consulta } = await import('../src/config/db.js'));
  const { app } = crearApp();
  await new Promise((ok) => { servidor = app.listen(0, '127.0.0.1', ok); });
  base = `http://127.0.0.1:${servidor.address().port}`;
});
after(async () => {
  if (!servidor) return;
  try { await new Promise((ok) => servidor.close(ok)); } finally { await cerrarPool(); }
});

test('Los WebP se sirven con 7 días de caché; los originales no se pueden pedir', { skip: !hayConfiguracion() && 'falta app/.env.local' }, async () => {
  for (const nombre of Object.keys(RECURSOS)) {
    const r = await fetch(base + RUTA + nombre);
    assert.equal(r.status, 200, nombre);
    assert.match(r.headers.get('content-type'), /^image\/webp/);
    assert.match(r.headers.get('cache-control') ?? '', /max-age=604800/, `${nombre}: 7 días`);
  }
  for (const nombre of Object.keys(FUENTES)) {
    for (const ruta of [RUTA + nombre, `/assets/mis-avatares/${nombre}`, `/img/mis-avatares/${nombre}`]) assert.equal((await fetch(base + ruta)).status, 404, ruta);
  }
});
