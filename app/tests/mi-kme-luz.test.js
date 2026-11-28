// Propuesta D «Tu luz, tu historia» (E0104, prueba en la app local, solo en «Mi K-ME»). La autora: «fondo
// de concierto suave, collage en los márgenes y pequeña entrada decorativa; resplandor suave y fijo
// detrás del avatar; tarjetas opacas y textos legibles; en móvil, simplifica los adornos; «Quitar del
// perfil» con poca presencia visual; conserva el logo, los recursos originales y las funciones».
// - La estética va en su propia hoja (/css/mi-kme-luz.css), que solo carga «Mi K-ME».
// - Los adornos van aparte (.luz-adornos): ocultos a los lectores de pantalla y sin recibir pulsaciones.
// - Sin animaciones ni nada de fuera: solo CSS, el grano de papel de siempre y, desde E0105 (con el
//   permiso de la autora), las fotos y los materiales locales de /img/mi-kme-luz/ (T056; sus reglas, en
//   tests/mi-kme-luz-recursos.test.js).
// - En el móvil, sin los adornos.
// - La cabecera no cambia (el logo y la imagen de perfil, con sus tamaños; tests/mi-kme-espacio.test.js).
// Necesitan una base de datos real configurada en app/.env.local. Desde app/:  npm test

import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { readFile } from 'node:fs/promises';

const HOJA = new URL('../public/css/mi-kme-luz.css', import.meta.url);
let servidor, base, cerrarPool, consulta;
const sufijo = crypto.randomBytes(4).toString('hex');
const password = 'Prueba-' + crypto.randomBytes(6).toString('hex');
const A = { usuario: `test_${sufijo}_luz`, alias: `fan_${sufijo}_luz` };
const hayConfiguracion = () => ['PGHOST', 'PGDATABASE', 'PGUSER', 'PGPASSWORD', 'SESSION_SECRET']
  .every((k) => process.env[k] && !process.env[k].startsWith('CAMBIAR_POR'));

test('La hoja de la propuesta D: adornos sin pulsaciones, sin animaciones, solo recursos locales aprobados, y sin adornos en el móvil', async () => {
  const css = await readFile(HOJA, 'utf8');
  assert.match(css, /\.luz-adornos \{[^}]*pointer-events: none;/, 'los adornos no reciben pulsaciones');
  assert.doesNotMatch(css, /@keyframes|animation\s*:|transition\s*:/, 'nada se mueve: el resplandor es fijo');
  const urls = [...css.matchAll(/url\(([^)]*)\)/g)].map((m) => m[1]);
  for (const u of urls) assert.match(u, /^var|^'\/img\/collage\/|^'\/img\/mi-kme-luz\//, `solo el grano de siempre y los recursos de T056: ${u}`);
  assert.doesNotMatch(css, /https?:\/\//, 'nada de fuera');
  const movil = /@media \(max-width: 759px\) \{([\s\S]*?)\n\}/.exec(css)?.[1] ?? '';
  assert.match(movil, /\.luz-adornos \{ display: none; \}/, 'en el móvil, sin adornos');
  assert.doesNotMatch(css, /\.cabecera|\.marca|\.perfil-cabecera/, 'la cabecera no se toca');
});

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

test('La propuesta D en «Mi K-ME»', { skip: !hayConfiguracion() && 'falta app/.env.local' }, async (t) => {
  let cookie = '';
  async function pedir(ruta, datos) {
    const res = await fetch(base + ruta, { method: datos ? 'POST' : 'GET', redirect: 'manual', headers: { cookie, ...(datos ? { 'content-type': 'application/x-www-form-urlencoded' } : {}) }, body: datos ? new URLSearchParams(datos).toString() : undefined });
    const c = res.headers.get('set-cookie'); if (c) cookie = c.split(';')[0];
    return { estado: res.status, html: await res.text() };
  }
  const token = /name="_csrf" value="([a-f0-9]+)"/.exec((await pedir('/entrar')).html)[1];
  assert.equal((await pedir('/entrar', { _csrf: token, usuario: A.usuario, password })).estado, 302);

  await t.test('1. «Mi K-ME» carga la hoja de la propuesta D, y las demás páginas no', async () => {
    const mi = (await pedir('/mi-kme')).html;
    assert.match(mi, /<link rel="stylesheet" href="\/css\/mi-kme-luz\.css">/);
    assert.match(mi, /<section class="tarjeta mi-kme mi-kme--luz"/);
    for (const ruta of ['/connect', '/escenario']) assert.doesNotMatch((await pedir(ruta)).html, /mi-kme-luz\.css/, ruta);
  });

  await t.test('2. los adornos van aparte, ocultos a los lectores de pantalla: el collage y la entrada de recuerdo', async () => {
    const mi = (await pedir('/mi-kme')).html;
    const adornos = /<div class="luz-adornos" aria-hidden="true">[\s\S]*?<\/div>\s*<!-- fin adornos -->/.exec(mi)?.[0] ?? '';
    assert.ok(adornos, 'el contenedor de adornos');
    for (const pieza of ['luz-adornos__tira', 'luz-adornos__cinta', 'luz-adornos__papel', 'luz-adornos__entrada', 'luz-adornos__destello']) assert.match(adornos, new RegExp(`class="${pieza}"`), pieza);
    assert.doesNotMatch(adornos, /<(a|button|input|img)\b/, 'ningún control ni imagen');
  });

  await t.test('3. la cabecera sigue con el logo original y la zona de la imagen de perfil; los controles, con sus textos', async () => {
    const mi = (await pedir('/mi-kme')).html;
    assert.match(mi, /<a class="marca" href="\/">\s*<img src="\/img\/logo-kme\.svg" alt="K-ME"/);
    assert.match(mi, /class="perfil-cabecera/);
    assert.match(mi, /<button type="submit" class="boton">¡Esta es mi favorita!<\/button>/);
    assert.match(mi, /<script src="\/js\/tu-decides\.js" defer><\/script>/, 'la votación, sin recargar');
  });
});
