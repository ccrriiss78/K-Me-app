// CONNECT DEFINITIVO (D146, E0157). Encargo de la autora preparado con ChatGPT (entrega
// connect-entrega-claude-02dic, fuera del proyecto), con las referencias REFERENCIA-DESKTOP y -ESTRECHA:
// - Ambiente rosa ahumado, granate y carbón (hasta #272226 hacia el pie), con la fotografía entregada
//   (personas inventadas, discretas en los márgenes) arriba y con su proporción: una sola imagen por ancho
//   (la del ordenador desde 761 px; la del móvil hasta 760 px), decorativa y sin recibir clics. El PNG
//   original, en app/assets/connect/ (fuera de public/).
// - Fuera el ambiente lavanda, los círculos y el recorte de concierto con cinta; las sombras violetas y el
//   papel lila de los avatares pasan al rosa suave. Las tarjetas, blancas. ambiente-kme.css no repone nada.
// - «Connect», el lema y «Lo último de los fans», en blanco sobre el fondo oscuro.
// - Hangul Live, en una franja blanca fina bajo el título: un único enlace a /connect/hangul con el libro
//   fucsia, «Hangul Live», «Aprende coreano a tu ritmo.» y «Entrar →», que es un botón de la misma familia
//   que «Crear publicación» y «Participar» (negro, texto blanco y filo fucsia), sin enlaces anidados.
// Las primeras pruebas no necesitan base de datos; la última, sí (app/.env.local). Desde app/:  npm test

import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { readFile, readdir } from 'node:fs/promises';

const APP = new URL('../', import.meta.url);
const HOJA = new URL('public/css/connect-ac.css', APP);
const AMBIENTE = new URL('public/css/ambiente-kme.css', APP);
const VISTA = new URL('src/views/connect.ejs', APP);
const CARPETA = new URL('public/img/connect/ambiente/', APP);
const ORIGINALES = new URL('assets/connect/', APP);
const RUTA = '/img/connect/ambiente/';
// Desde E0165 (D156, con permiso de la autora): la foto del encuentro de fans (photocards, conversación y
// abrazos). Los dos WebP salen de su PNG (el del móvil, la mitad derecha: el abrazo); medidas, peso y huella.
const RECURSOS = {
  'connect-encuentro-desktop.webp': { w: 1536, h: 1024, bytes: 44704, sha256: 'e7c69fa63f430e35f1294ff4017e77e78532af76aaa09c0ad8e8bd214ce42f50' },
  'connect-encuentro-mobile.webp': { w: 720, h: 960, bytes: 19076, sha256: 'ba4c66da71e0ec87d56cd8fab8a2733d3f887a38337920404c8b460ae15353e2' },
};
// La fuente nueva y la de D146, que se conserva como original sin uso.
const FUENTES = {
  'connect-encuentro-original.png': 'ff565ee16c613985d344150252295e497cf2d69307c8be4fde5b69af9d4eb011',
  'connect-fondo-original.png': 'fb091fdfe94d794b128f5d0d95970429db9436a81f66718e80d10e2474d96aa2',
};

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
const regla = (lista, selector, media = null) => lista.find((r) => r.selector === selector && r.media === media)?.cuerpo ?? '';

test('1. Los dos WebP de la entrega, byte a byte, con sus medidas y su peso, y nada más en su carpeta', async () => {
  assert.deepEqual((await readdir(CARPETA)).sort(), Object.keys(RECURSOS).sort());
  for (const [nombre, r] of Object.entries(RECURSOS)) {
    const b = await readFile(new URL(nombre, CARPETA));
    assert.equal(huella(b), r.sha256, `${nombre}, sin regenerar`);
    assert.deepEqual(medidasWebp(b), { w: r.w, h: r.h }, nombre);
    assert.equal(b.length, r.bytes, nombre);
  }
});

test('2. La fotografía original, tal cual, en app/assets/connect/ (fuera de public/)', async () => {
  assert.deepEqual((await readdir(ORIGINALES)).sort(), Object.keys(FUENTES).sort());
  for (const [nombre, sha256] of Object.entries(FUENTES)) assert.equal(huella(await readFile(new URL(nombre, ORIGINALES))), sha256, nombre);
});

test('3. El fondo: rosa ahumado, granate y carbón hasta #272226, con una sola foto por ancho, decorativa y con su proporción', async () => {
  const css = await readFile(HOJA, 'utf8');
  const lista = reglas(css);
  const CAPA = '.contenido:has(> .connect--ac)::before';
  // Una sola regla con cada foto, y cada una solo en su ancho (consultas excluyentes: se descarga una).
  const conFoto = (nombre) => lista.filter((r) => r.cuerpo.includes(nombre));
  assert.deepEqual(conFoto('connect-encuentro-desktop.webp').map((r) => [r.media, r.selector]), [['@media (min-width: 761px)', CAPA]], 'la del ordenador, desde 761 px');
  assert.deepEqual(conFoto('connect-encuentro-mobile.webp').map((r) => [r.media, r.selector]), [['@media (max-width: 760px)', CAPA]], 'la del móvil, hasta 760 px');
  for (const nombre of Object.keys(RECURSOS)) assert.match(conFoto(nombre)[0].cuerpo, new RegExp(`url\\('${RUTA}${nombre}'\\)`), nombre);
  // La capa: detrás de todo, sin clics, sin estirar la foto a la altura del muro (proporción de la imagen).
  const capa = regla(lista, CAPA);
  assert.match(capa, /z-index: -1;/);
  assert.match(capa, /pointer-events: none;/, 'decorativa: no intercepta clics');
  assert.match(capa, /aspect-ratio: 3 \/ 2;/, 'con la proporción de la foto del ordenador (1536 × 1024)');
  assert.doesNotMatch(capa, /url\(/, 'sin foto fuera de su consulta');
  // El ambiente de la página, hacia el carbón del pie, y el pie oscuro a continuación.
  assert.match(regla(lista, '.contenido:has(> .connect--ac)'), /background:[^;]*#272226/, 'termina en #272226');
  assert.match(regla(lista, '.contenido:has(> .connect--ac) + .pie'), /background: #272226;/, 'el pie sigue el carbón');
  // Nada incrustado ni el PNG; y fuera el ambiente anterior de esta pantalla.
  assert.doesNotMatch(css, /data:|base64|\.png'|connect-(fondo|encuentro)-original|connect-fondo-(desktop|mobile)/, 'ni incrustado, ni los originales, ni las fotos de antes');
  assert.doesNotMatch(sinComentarios(css), /#e6dcf6|franja-fans|mi-kme-luz|papel-fibras|connect__adornos|connect__recorte|connect__cinta/, 'sin el lavanda, los círculos ni el recorte con cinta');
  assert.doesNotMatch(sinComentarios(css), /rgb\(88 56 140|rgb\(40 20 60|#ece3f8|#ddd0f1|#f6e8f8|#f3edfb/, 'sin sombras violetas ni soportes lilas');
  // ambiente-kme.css (que se carga después) no repone el tratamiento anterior.
  assert.doesNotMatch(sinComentarios(await readFile(AMBIENTE, 'utf8')), /connect--ac|connect__/, 'ambiente-kme.css, sin reglas de Connect');
});

test('4. Sobre el fondo oscuro, «Connect», el lema y «Lo último de los fans» en blanco; las tarjetas, blancas', async () => {
  const lista = reglas(await readFile(HOJA, 'utf8'));
  for (const clase of ['connect__titulo', 'connect__subtitulo', 'muro__titulo']) {
    const r = lista.find((x) => x.media === null && x.selector.split(',').some((s) => s.trim() === `.contenido:has(> .connect--ac) .${clase}`));
    assert.match(r?.cuerpo ?? '', /color: #fff;/, `${clase}, en blanco`);
  }
  for (const selector of ['.iniciador', '.reto-connect', '.connect--ac .publicacion', '.hangul-franja', '.connect--ac .muro__vacio']) {
    assert.match(regla(lista, selector), /background: #fff;/, `${selector}, blanca`);
  }
});

test('5. Hangul Live, en una franja: un único enlace a /connect/hangul con el libro, su nombre, la ayuda y «Entrar», sin nada pulsable dentro', async () => {
  const vista = await readFile(VISTA, 'utf8');
  const franja = /<a class="hangul-franja" href="\/connect\/hangul">([\s\S]*?)<\/a>/.exec(vista)?.[1] ?? '';
  assert.match(franja, /<span class="hangul-franja__icono" aria-hidden="true"><\/span>/, 'el libro, decorativo');
  assert.match(franja, /<strong class="hangul-franja__nombre">Hangul Live<\/strong>/);
  assert.match(franja, /<span class="hangul-franja__ayuda">Aprende coreano a tu ritmo\.<\/span>/);
  assert.match(franja, /<span class="boton hangul-franja__accion">Entrar <span aria-hidden="true">→<\/span><\/span>/, '«Entrar», un botón de la familia común (y parte del nombre del enlace)');
  assert.doesNotMatch(franja, /<(a|button)\b/, 'sin enlaces ni botones anidados');
  assert.equal((vista.match(/\/connect\/hangul/g) ?? []).length, 1, 'un solo acceso a Hangul Live');
  assert.doesNotMatch(vista, /connect__hangul|Aprende coreano · Hangul Live|connect__adornos/, 'sin el acceso pequeño de antes ni los adornos');
  // Su sitio: justo bajo el título y antes del iniciador.
  const orden = ['class="connect__cabeza titulo-pantalla"', 'class="hangul-franja"', 'class="iniciador"', 'class="reto-connect"', 'class="muro"'].map((s) => vista.indexOf(s));
  assert.ok(orden.every((n, i) => n > 0 && (i === 0 || n > orden[i - 1])), `el orden: título, Hangul, iniciador, reto y muro (${orden})`);
});

test('6. «Entrar» lleva exactamente el tratamiento de «Crear publicación» y «Participar»; el libro, fucsia', async () => {
  const lista = reglas(await readFile(HOJA, 'utf8'));
  for (const selector of ['.iniciador__boton', '.reto-connect__participar', '.hangul-franja__accion']) {
    assert.match(regla(lista, selector), /border-bottom: 3px solid var\(--kme-acento\);/, `${selector}: el filo fucsia`);
  }
  // Como un .boton con el ratón encima (identidad.css: #333), al pasar por la franja o enfocarla.
  assert.match(regla(lista, '.hangul-franja:is(:hover, :focus-visible) .hangul-franja__accion'), /background: #333;/);
  const icono = regla(lista, '.hangul-franja__icono');
  assert.match(icono, /background: var\(--kme-acento\);/);
  assert.match(icono, /mask: url\('\/img\/connect\/mensaje\/libro\.svg'\)/, 'el libro de los iconos de Connect');
  // Sin altura rígida: crece con la letra.
  assert.doesNotMatch(regla(lista, '.hangul-franja'), /(^|[\s;])height:/, 'sin altura fija');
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

test('7. Los WebP se sirven con 7 días de caché; el original no se puede pedir', { skip: !hayConfiguracion() && 'falta app/.env.local' }, async () => {
  for (const nombre of Object.keys(RECURSOS)) {
    const r = await fetch(base + RUTA + nombre);
    assert.equal(r.status, 200, nombre);
    assert.match(r.headers.get('content-type'), /^image\/webp/);
    assert.match(r.headers.get('cache-control') ?? '', /max-age=604800/, `${nombre}: 7 días`);
  }
  for (const nombre of Object.keys(FUENTES)) {
    for (const ruta of [RUTA + nombre, `/assets/connect/${nombre}`, `/img/connect/${nombre}`]) assert.equal((await fetch(base + ruta)).status, 404, ruta);
  }
});
