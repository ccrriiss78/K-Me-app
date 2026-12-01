// La pestaña de la pantalla actual (encargo de la autora del 30/11; E0128, D128):
// - Las cinco pestañas conservan su marcado (<a href="…">Texto</a>), su material, su icono y su forma; cada
//   una va dentro de un <span class="menu__pestana">, donde se dibuja el indicador sin tocar los ::before y
//   ::after del botón (icono, costura, canto irisado).
// - La actual lleva aria-current="page" y, por CSS gobernado por él, las comillas fucsias del logo (sus
//   trazos, copiados tal cual) a los lados y un halo rosa por fuera del botón. Sin la esquina fucsia de antes,
//   sin textos («Estás aquí») y quieto. El foco del teclado, distinto del halo.
// - Una sola función decide la sección de cada ruta, así que nunca se marcan dos. Colección «K» marca Avatar
//   Studio; «Imprimir» marca Sello Studio si se abre con un sello (y sin avatar) y, si no, Avatar Studio
//   (la autora, 30/11: «Avatar Studio; Imprimir, según»).
// Las comprobaciones con páginas de verdad necesitan app/.env.local; las demás, no.  Desde app/:  npm test

import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { readFile, stat } from 'node:fs/promises';
import ejs from 'ejs';
import { seccionDeRuta } from '../src/services/navegacion.js';

const leer = (ruta) => readFile(new URL(ruta, import.meta.url), 'utf8');
const PESTANAS = [
  ['mi-kme', '/mi-kme', 'Mi K-ME'],
  ['avatares', '/studio/avatares', 'Avatar Studio'],
  ['sellos', '/studio/sellos', 'Sello Studio'],
  ['connect', '/connect', 'Connect'],
  ['escenario', '/escenario', 'Mi escenario'],
];
// Las pestañas marcadas, solo en el menú principal (Connect tiene además sus filtros con aria-current).
const menuPrincipal = (html) => /<nav class="menu" aria-label="Principal">([\s\S]*?)<\/nav>/.exec(html)?.[1] ?? '';
const actuales = (html) => [...menuPrincipal(html).matchAll(/<a href="([^"]+)" aria-current="page">/g)].map((m) => m[1]);

test('Cada ruta interior señala una sola sección (y las de fuera, ninguna)', () => {
  const casos = [
    ['/mi-kme', {}, 'mi-kme'],
    ['/studio/avatares', {}, 'avatares'], ['/studio/avatares/nuevo', {}, 'avatares'], ['/studio/avatares/12', {}, 'avatares'],
    ['/studio/avatares/borrar', {}, 'avatares'],
    ['/studio/coleccion-k', {}, 'avatares'],
    ['/studio/sellos', {}, 'sellos'], ['/studio/sellos/nuevo', {}, 'sellos'], ['/studio/sellos/3', {}, 'sellos'], ['/studio/sellos/borrar', {}, 'sellos'],
    ['/studio/imprimir', {}, 'avatares'], ['/studio/imprimir', { avatar: '2' }, 'avatares'],
    ['/studio/imprimir', { sello: '3' }, 'sellos'], ['/studio/imprimir', { sello: '3', avatar: '' }, 'sellos'],
    ['/studio/imprimir', { sello: '3', avatar: '2' }, 'avatares'], ['/studio/imprimir', { sello: ['3', '4'] }, 'avatares'],
    ['/connect', {}, 'connect'], ['/connect/hangul', {}, 'connect'], ['/connect', { tipo: 'reto' }, 'connect'],
    ['/escenario', {}, 'escenario'], ['/escenario/hangul-live-001', {}, 'connect'], ['/escenario/hangul-live-001/preguntas/2', {}, 'connect'],
    ['/escenario/encuentros/primer-encore-001', {}, 'escenario'],
    ['/', {}, null], ['/entrar', {}, null], ['/registro', {}, null], ['/studio', {}, null], ['/studio/avataresx', {}, null],
    ['/mi-kmex', {}, null], ['/connectx', {}, null], ['/no-existe', {}, null], [undefined, undefined, null],
  ];
  for (const [ruta, consulta, esperada] of casos) assert.equal(seccionDeRuta(ruta, consulta), esperada, `${ruta} ${JSON.stringify(consulta)}`);
});

test('La cabecera: las cinco pestañas, cada una en su <span>, con el marcado de siempre y una sola actual', async () => {
  const cabecera = await leer('../src/views/_cabecera.ejs');
  const pintar = (seccionActual) => ejs.render(cabecera, { titulo: 'Prueba', aliasSesion: 'fan_prueba', rutaActual: '/', seccionActual, perfilSesion: null, kpopisSesion: null, csrfToken: 'ficticio' });
  for (const [seccion, href, texto] of PESTANAS) {
    const html = pintar(seccion);
    const menu = /<nav class="menu" aria-label="Principal">([\s\S]*?)<\/nav>/.exec(html)?.[1] ?? '';
    const pestanas = [...menu.matchAll(/<span class="menu__pestana"><a href="([^"]+)"( aria-current="page")?>([^<]+)<\/a><\/span>/g)];
    assert.deepEqual(pestanas.map((m) => [m[1], m[3]]), PESTANAS.map(([, h, t]) => [h, t]), `${seccion}: las cinco, en su orden, cada una en su <span>`);
    assert.deepEqual(actuales(html), [href], `${seccion}: solo «${texto}» es la actual`);
    assert.match(menu, new RegExp(`<a href="${href.replace(/\//g, '\\/')}" aria-current="page">${texto}</a>`), 'el enlace de siempre');
    assert.doesNotMatch(menu, /Estás aquí|Actual|✓|✔/i, 'sin textos ni ticks');
  }
  assert.deepEqual(actuales(pintar(null)), [], 'fuera de las secciones, ninguna');
});

test('Las comillas son las del logo, tal cual: sus trazos fucsias, sin redibujar ni engrosar', async () => {
  const logo = await leer('../public/img/logo-kme.svg');
  const delLogo = logo.match(/<path fill="#E83475" d="[^"]+"\/>/g);
  assert.equal(delLogo.length, 4, 'el logo tiene dos comillas de dos trazos');
  for (const [nombre, trazos] of [['comilla-izquierda', delLogo.slice(0, 2)], ['comilla-derecha', delLogo.slice(2)]]) {
    const ruta = new URL(`../public/img/menu/${nombre}.svg`, import.meta.url);
    const svg = await readFile(ruta, 'utf8');
    assert.deepEqual(svg.match(/<path[^>]*\/>/g), trazos, `${nombre}: los mismos trazos del logo, byte a byte`);
    assert.match(svg, /^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg" viewBox="[\d. ]+">/, `${nombre}: solo un recorte (viewBox), sin escalar los trazos`);
    assert.doesNotMatch(svg, /<script|<image|<foreignObject|href=|<style|\son[a-z]+=|transform|stroke/i, `${nombre}: nada externo, ejecutable ni que cambie el grosor`);
    assert.ok((await stat(ruta)).size <= 1500, `${nombre}: ligero`);
  }
});

test('El indicador: comillas y halo por fuera del botón, gobernados por aria-current, quietos y sin tocar los ::before y ::after del botón', async () => {
  const css = await leer('../public/css/identidad.css');
  const bloque = /\/\* Pestañas con material[\s\S]*?\/\* fin pestañas \*\//.exec(css)?.[0] ?? '';
  assert.ok(bloque, 'el bloque de las pestañas');
  assert.doesNotMatch(css, /linear-gradient\(135deg, transparent calc\(100% - 14px\)/, 'sin la esquina fucsia de antes');
  const ACTUAL = '.menu__pestana:has(> a[aria-current="page"])';
  const regla = (sufijo) => new RegExp(`${(ACTUAL + sufijo).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')} \\{([^}]*)\\}`).exec(bloque)?.[1] ?? '';
  assert.doesNotMatch(regla(''), /padding|margin|width|height/, 'activar la pestaña no cambia su espacio');
  assert.match(bloque, /\.menu__pestana \{[^}]*padding-inline:/, 'el sitio de las comillas se reserva siempre');
  const halo = regla('::before');
  assert.match(halo, /inset: -[\d.]+(px|rem) -[\d.]+(px|rem);/, 'el halo sobresale del contorno');
  assert.match(halo, /radial-gradient\(/, 'en degradado');
  assert.match(halo, /box-shadow: 0 0 [\d.]+px/, 'con el borde suavizado');
  assert.match(halo, /z-index: -1;/, 'detrás del botón');
  assert.match(halo, /pointer-events: none;/);
  const comillas = regla('::after');
  assert.match(comillas, /url\('\/img\/menu\/comilla-izquierda\.svg'\) left/, 'la izquierda');
  assert.match(comillas, /url\('\/img\/menu\/comilla-derecha\.svg'\) right/, 'la derecha');
  assert.match(comillas, /pointer-events: none;/);
  assert.doesNotMatch(bloque, /\.menu a(\[[^\]]*\])*::(before|after) \{[^}]*content: none/, 'no anula los adornos del botón');
  assert.match(bloque, /\.menu a::before \{[^}]*mask: var\(--icono\)/, 'el icono sigue');
  assert.match(bloque, /\.menu a\[href="\/studio\/avatares"\]::after \{[^}]*dashed/, 'la costura sigue');
  assert.match(bloque, /\.menu a\[href="\/escenario"\]::after \{[^}]*lamina-irisada/, 'el canto irisado sigue');
  assert.doesNotMatch(bloque, /animation|@keyframes|transition/, 'quieto');
  // El foco del teclado en la pestaña actual: un anillo oscuro, distinto del halo rosa.
  assert.match(bloque, /\.menu__pestana:has\(> a\[aria-current="page"\]\) > a:focus-visible \{ outline-color: var\(--kme-tinta\); \}/);
  // Separación para que el halo y las comillas no lleguen a las vecinas.
  assert.match(bloque, /\.menu \{[^}]*gap: [\d.]+rem/);
});

// --- Con páginas de verdad ---
let servidor, base, cerrarPool, consulta;
const sufijo = crypto.randomBytes(4).toString('hex');
const password = 'Prueba-' + crypto.randomBytes(6).toString('hex');
const A = { usuario: `test_${sufijo}_pst`, alias: `fan_${sufijo}_pst` };
const hayConfiguracion = () => ['PGHOST', 'PGDATABASE', 'PGUSER', 'PGPASSWORD', 'SESSION_SECRET']
  .every((k) => process.env[k] && !process.env[k].startsWith('CAMBIAR_POR'));

before(async () => {
  if (!hayConfiguracion()) return;
  const { crearApp } = await import('../src/app.js');
  ({ cerrarPool, consulta } = await import('../src/config/db.js'));
  const { crearCuenta } = await import('../src/services/authService.js');
  A.id = (await crearCuenta({ ...A, password })).id;
  const { app } = crearApp();
  await new Promise((ok) => { servidor = app.listen(0, '127.0.0.1', ok); });
  base = `http://127.0.0.1:${servidor.address().port}`;
});

after(async () => {
  if (!servidor) return;
  try {
    await consulta(`DELETE FROM sesiones WHERE sess->>'usuarioId' = $1`, [String(A.id)]);
    await consulta('DELETE FROM usuarios WHERE usuario = $1', [A.usuario]);
  } finally {
    await new Promise((ok) => servidor.close(ok));
    await cerrarPool();
  }
});

test('En las páginas de verdad, cada pantalla señala su pestaña, y solo una', { skip: !hayConfiguracion() && 'falta app/.env.local' }, async () => {
  let cookie = '';
  async function pedir(ruta, datos) {
    const res = await fetch(base + ruta, { method: datos ? 'POST' : 'GET', redirect: 'manual', headers: { cookie, ...(datos ? { 'content-type': 'application/x-www-form-urlencoded' } : {}) }, body: datos ? new URLSearchParams(datos) : undefined });
    const c = res.headers.get('set-cookie'); if (c) cookie = c.split(';')[0];
    return { estado: res.status, html: await res.text() };
  }
  const token = /name="_csrf" value="([a-f0-9]+)"/.exec((await pedir('/entrar')).html)[1];
  assert.equal((await pedir('/entrar', { _csrf: token, usuario: A.usuario, password })).estado, 302);
  for (const [ruta, href] of [
    ['/mi-kme', '/mi-kme'], ['/studio/avatares', '/studio/avatares'], ['/studio/coleccion-k', '/studio/avatares'],
    ['/studio/sellos', '/studio/sellos'], ['/studio/sellos/nuevo', '/studio/sellos'],
    ['/studio/imprimir', '/studio/avatares'],
    ['/connect', '/connect'], ['/connect?tipo=reto', '/connect'],
    ['/escenario', '/escenario'], ['/escenario/hangul-live-001', '/connect'], ['/escenario/encuentros/primer-encore-001', '/escenario'],
  ]) {
    const r = await pedir(ruta);
    assert.equal(r.estado, 200, ruta);
    assert.deepEqual(actuales(r.html), [href], `${ruta}: marca ${href}`);
  }
});
