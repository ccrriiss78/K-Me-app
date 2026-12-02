// GESTIONAR MI CUENTA (D149, E0159): un acceso discreto desde Mi K-ME (sin pestaña nueva) a /mi-cuenta, con
// - cambiar la contraseña (la actual, la nueva y su repetición): cierra las demás sesiones de la cuenta y
//   renueva la actual, que sigue abierta;
// - generar un código de recuperación nuevo (con la contraseña actual): el anterior deja de funcionar y el
//   nuevo se enseña una sola vez, sin caché. Las cuentas de antes, sin código, lo configuran aquí;
// - solo la propia cuenta (la de la sesión, nunca un id del navegador); con el token CSRF.
// Necesitan app/.env.local.  Desde app/:  npm test

import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';

const FORMATO = /id="codigo-valor"[^>]*>([0-9A-HJKMNP-TV-Z]{5}(?:-[0-9A-HJKMNP-TV-Z]{5}){5})</;
const MAL_ACTUAL = /La contraseña actual no es correcta\./;

let servidor, base, cerrarPool, consulta, auth, avatares;
const sufijo = crypto.randomBytes(4).toString('hex');
const password = 'Prueba-' + crypto.randomBytes(6).toString('hex');
const nueva = 'Nueva-clave-' + crypto.randomBytes(6).toString('hex');
const usuarios = [];
const hayConfiguracion = () => ['PGHOST', 'PGDATABASE', 'PGUSER', 'PGPASSWORD', 'SESSION_SECRET']
  .every((k) => process.env[k] && !process.env[k].startsWith('CAMBIAR_POR'));

function navegador() {
  let cookie = '';
  async function pedir(ruta, { metodo = 'GET', datos } = {}) {
    const res = await fetch(base + ruta, {
      method: metodo, redirect: 'manual',
      headers: { cookie, ...(datos ? { 'content-type': 'application/x-www-form-urlencoded' } : {}) },
      body: datos ? new URLSearchParams(datos).toString() : undefined,
    });
    const setCookie = res.headers.get('set-cookie');
    if (setCookie) cookie = setCookie.split(';')[0];
    return { estado: res.status, destino: res.headers.get('location'), cache: res.headers.get('cache-control') ?? '', html: await res.text() };
  }
  const token = async (ruta) => /name="_csrf" value="([a-f0-9]+)"/.exec((await pedir(ruta)).html)?.[1];
  const enviar = async (ruta, datos, desde = '/mi-cuenta') => pedir(ruta, { metodo: 'POST', datos: { _csrf: await token(desde), ...datos } });
  return { pedir, enviar, cookie: () => cookie };
}
const cuenta = (n) => { const usuario = `test_${sufijo}_${n}`; usuarios.push(usuario); return { usuario, alias: `fan${sufijo}${n}`, password }; };
const fila = async (usuario) => (await consulta('SELECT id::text AS id, hash_password, recuperacion_hash, recuperacion_version FROM usuarios WHERE usuario = $1', [usuario])).rows[0];
async function entrar(c, clave = c.password) {
  const nav = navegador();
  const r = await nav.enviar('/entrar', { usuario: c.usuario, password: clave }, '/entrar');
  return { nav, estado: r.estado };
}

before(async () => {
  if (!hayConfiguracion()) return;
  const { crearApp } = await import('../src/app.js');
  ({ cerrarPool, consulta } = await import('../src/config/db.js'));
  auth = await import('../src/services/authService.js');
  avatares = await import('../src/services/avatarService.js');
  const { app } = crearApp();
  await new Promise((ok) => { servidor = app.listen(0, '127.0.0.1', ok); });
  base = `http://127.0.0.1:${servidor.address().port}`;
});
after(async () => {
  if (!servidor) return;
  try {
    await consulta(`DELETE FROM sesiones WHERE sess->>'usuarioId' IN (SELECT id::text FROM usuarios WHERE usuario = ANY($1))`, [usuarios]);
    await consulta('DELETE FROM usuarios WHERE usuario = ANY($1)', [usuarios]);
  } finally {
    await new Promise((ok) => servidor.close(ok));
    await cerrarPool();
  }
});

test('Gestionar mi cuenta', { skip: !hayConfiguracion() && 'falta app/.env.local' }, async (t) => {
  const D = cuenta('d'); // una cuenta de antes, sin recuperación
  const E = cuenta('e');
  await auth.crearCuenta(D);
  await consulta('UPDATE usuarios SET recuperacion_hash = NULL, recuperacion_version = 0 WHERE usuario = $1', [D.usuario]);
  E.codigo = (await auth.crearCuenta(E)).codigoRecuperacion;

  await t.test('1. sin sesión, /mi-cuenta lleva a Entrar', async () => {
    const r = await navegador().pedir('/mi-cuenta');
    assert.equal(r.estado, 302);
    assert.equal(r.destino, '/entrar');
  });

  let navE;
  await t.test('2. Mi K-ME tiene el acceso discreto «Gestionar mi cuenta»; una cuenta sin código ve el aviso para configurarlo', async () => {
    ({ nav: navE } = await entrar(E));
    const conCodigo = (await navE.pedir('/mi-kme')).html;
    assert.match(conCodigo, /<a class="[^"]*" href="\/mi-cuenta">Gestionar mi cuenta<\/a>/);
    assert.doesNotMatch(conCodigo, /todavía no tiene código de recuperación/);
    assert.doesNotMatch(conCodigo.match(/<nav class="menu"[\s\S]*?<\/nav>/)?.[0] ?? '', /mi-cuenta/, 'sin pestaña nueva');
    const { nav: navD } = await entrar(D);
    const sinCodigo = (await navD.pedir('/mi-kme')).html;
    assert.match(sinCodigo, /Tu cuenta todavía no tiene código de recuperación/);
    const pagina = await navD.pedir('/mi-cuenta');
    assert.equal(pagina.estado, 200);
    assert.match(pagina.html, /<h1[^>]*>Gestionar mi cuenta<\/h1>/);
    assert.match(pagina.html, /Tu cuenta todavía no tiene código de recuperación/);
    assert.doesNotMatch(pagina.html, FORMATO, 'nunca se enseña un código guardado');
  });

  await t.test('3. cambiar la contraseña con la actual mal, la nueva corta o distinta: 400 y nada cambia', async () => {
    const antes = await fila(E.usuario);
    for (const [datos, mensaje] of [
      [{ actual: 'no-es-la-mia-123', password: nueva, password_repetida: nueva }, MAL_ACTUAL],
      [{ actual: E.password, password: 'corta', password_repetida: 'corta' }, /La contraseña debe tener al menos 12 caracteres\./],
      [{ actual: E.password, password: nueva, password_repetida: nueva + 'x' }, /Las dos contraseñas no coinciden\./],
    ]) {
      const r = await navE.enviar('/mi-cuenta/contrasena', datos);
      assert.equal(r.estado, 400);
      assert.match(r.html, mensaje);
      assert.doesNotMatch(r.html, new RegExp(nueva), 'las contraseñas no vuelven en la página');
    }
    assert.equal((await fila(E.usuario)).hash_password, antes.hash_password);
  });

  await t.test('4. cambiarla bien: sigue en esta sesión (renovada), cierra las demás y lo creado sigue', async () => {
    const { nav: otra } = await entrar(E);
    const idE = (await fila(E.usuario)).id;
    await avatares.crear({ idUsuario: idE, nombre: 'Mi luz', receta: (await import('../src/services/avatarCatalogo.js')).recetaPorDefecto() });
    const galletaAntes = navE.cookie();
    const r = await navE.enviar('/mi-cuenta/contrasena', { actual: E.password, password: nueva, password_repetida: nueva });
    assert.equal(r.estado, 302);
    assert.equal(r.destino, '/mi-cuenta?contrasena=1');
    assert.notEqual(navE.cookie(), galletaAntes, 'la sesión de aquí se renueva');
    assert.match((await navE.pedir(r.destino)).html, /Contraseña cambiada\. Las demás sesiones se han cerrado\./);
    assert.equal((await navE.pedir('/mi-kme')).estado, 200, 'esta sigue abierta');
    assert.equal((await otra.pedir('/mi-kme')).estado, 302, 'la otra, cerrada');
    assert.equal((await entrar(E)).estado, 401);
    E.password = nueva;
    assert.equal((await entrar(E)).estado, 302);
    assert.equal(Number((await consulta('SELECT count(*) FROM avatares WHERE id_usuario = $1', [idE])).rows[0].count), 1);
  });

  await t.test('5. un código nuevo pide la contraseña actual; se enseña una vez, sin caché; el anterior deja de valer y el nuevo vale', async () => {
    const antes = await fila(E.usuario);
    const mal = await navE.enviar('/mi-cuenta/codigo', { actual: 'no-es-la-mia-123' });
    assert.equal(mal.estado, 400);
    assert.match(mal.html, MAL_ACTUAL);
    assert.equal((await fila(E.usuario)).recuperacion_version, antes.recuperacion_version);
    const r = await navE.enviar('/mi-cuenta/codigo', { actual: E.password });
    assert.equal(r.estado, 200);
    assert.match(r.cache, /no-store/);
    assert.match(r.html, /El código anterior ya no funciona\./);
    const codigo = FORMATO.exec(r.html)?.[1];
    assert.ok(codigo && codigo !== E.codigo);
    assert.doesNotMatch((await navE.pedir('/mi-cuenta')).html, FORMATO, 'al volver, ya no se ve');
    const recuperarCon = async (c) => navegador().enviar('/recuperar', { alias: E.alias, codigo: c }, '/recuperar');
    assert.equal((await recuperarCon(E.codigo)).estado, 400, 'el anterior ya no vale');
    assert.equal((await recuperarCon(codigo)).estado, 302, 'el nuevo, sí');
  });

  await t.test('6. una cuenta de antes configura aquí su recuperación', async () => {
    const { nav } = await entrar(D);
    const r = await nav.enviar('/mi-cuenta/codigo', { actual: D.password });
    assert.equal(r.estado, 200);
    const codigo = FORMATO.exec(r.html)?.[1];
    assert.ok(codigo);
    assert.match((await fila(D.usuario)).recuperacion_hash, /^\$argon2id\$/);
    assert.doesNotMatch((await nav.pedir('/mi-kme')).html, /todavía no tiene código de recuperación/);
    assert.equal((await navegador().enviar('/recuperar', { alias: D.alias, codigo }, '/recuperar')).estado, 302);
  });

  await t.test('7. solo la propia cuenta: un id del navegador no cambia otra; sin el token CSRF, 403', async () => {
    const antesD = await fila(D.usuario);
    const otraClave = nueva + '-2';
    const r = await navE.enviar('/mi-cuenta/contrasena', { actual: E.password, password: otraClave, password_repetida: otraClave, idUsuario: antesD.id, id: antesD.id });
    assert.equal(r.estado, 302);
    E.password = otraClave;
    assert.equal((await fila(D.usuario)).hash_password, antesD.hash_password, 'la de D no cambia');
    const c = await navE.enviar('/mi-cuenta/codigo', { actual: E.password, idUsuario: antesD.id });
    assert.equal(c.estado, 200);
    assert.equal((await fila(D.usuario)).recuperacion_version, antesD.recuperacion_version, 'el código de D no cambia');
    for (const ruta of ['/mi-cuenta/contrasena', '/mi-cuenta/codigo']) {
      assert.equal((await navE.pedir(ruta, { metodo: 'POST', datos: { actual: E.password, password: nueva, password_repetida: nueva } })).estado, 403, ruta);
    }
  });
});
