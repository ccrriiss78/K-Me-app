// RECUPERAR EL ACCESO CON UN CÓDIGO (D149, E0159), de principio a fin, con la app y la base de datos de verdad:
// - al crear la cuenta, «Guarda tu código» con el código REAL (una sola vez, sin caché, sin abrir sesión); en
//   la base de datos, solo su representación segura; reenviar el formulario no crea otra cuenta;
// - /recuperar: alias público + código. Mismo mensaje si el alias no existe, la cuenta no tiene código o el
//   código no vale. Si vale, un permiso de 10 minutos SOLO para recuperar (no abre la sesión normal);
// - con el permiso: ver el usuario privado o poner una contraseña nueva. Hacerlo gasta el código y da uno
//   nuevo, de una vez (si llegan dos a la vez, solo vale una); un error del formulario no lo gasta; un código
//   sustituido ya no vale; la cuenta la decide el servidor (nunca un id del navegador);
// - con la contraseña nueva se cierran las sesiones de la cuenta, y sus creaciones, publicaciones y progreso
//   siguen intactos.
// Límites: 3 POST /registro, 5 intentos fallidos de recuperar (el límite es de 10) y 4 entradas (los
// límites, en recuperacion-limite.test.js, con su propio contador). Necesitan app/.env.local.  Desde app/:  npm test

import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';

const NO_VALE = /El alias o el código no son válidos\./;
const YA_USADO = /Este código ya no vale: se ha usado o se ha cambiado\. Vuelve a empezar\./;
const FORMATO = /id="codigo-valor"[^>]*>([0-9A-HJKMNP-TV-Z]{5}(?:-[0-9A-HJKMNP-TV-Z]{5}){5})</;

let servidor, base, cerrarPool, consulta, auth, R, avatares, sellos, connect, recetaPorDefecto;
const sufijo = crypto.randomBytes(4).toString('hex');
const password = 'Prueba-' + crypto.randomBytes(6).toString('hex');
const otraPassword = 'Otra-clave-' + crypto.randomBytes(6).toString('hex');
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
  const token = async (ruta = '/entrar') => /name="_csrf" value="([a-f0-9]+)"/.exec((await pedir(ruta)).html)?.[1];
  const enviar = async (ruta, datos, desde) => pedir(ruta, { metodo: 'POST', datos: { _csrf: await token(desde), ...datos } });
  return { pedir, token, enviar, cookie: () => cookie };
}
const datosCuenta = (n) => { const usuario = `test_${sufijo}_${n}`; usuarios.push(usuario); return { usuario, alias: `fan${sufijo}${n}` }; };
const fila = async (usuario) => (await consulta('SELECT id::text AS id, hash_password, recuperacion_hash, recuperacion_version FROM usuarios WHERE usuario = $1', [usuario])).rows[0];
const entrar = (nav, usuario, clave) => nav.enviar('/entrar', { usuario, password: clave });
const recuperar = (nav, alias, codigo) => nav.enviar('/recuperar', { alias, codigo }, '/recuperar');
const completar = (nav, datos) => nav.enviar('/recuperar/acceso', datos, '/recuperar/acceso');

before(async () => {
  if (!hayConfiguracion()) return;
  const { crearApp } = await import('../src/app.js');
  ({ cerrarPool, consulta } = await import('../src/config/db.js'));
  auth = await import('../src/services/authService.js');
  R = await import('../src/services/recuperacionService.js');
  avatares = await import('../src/services/avatarService.js');
  sellos = await import('../src/services/selloService.js');
  connect = await import('../src/services/connectService.js');
  ({ recetaPorDefecto } = await import('../src/services/avatarCatalogo.js'));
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

test('Recuperar el acceso con el código de K-ME', { skip: !hayConfiguracion() && 'falta app/.env.local' }, async (t) => {
  const A = { ...datosCuenta('a'), password };
  const B = { ...datosCuenta('b'), password };
  const C = { ...datosCuenta('c'), password }; // una cuenta de antes, sin recuperación
  A.codigo = (await auth.crearCuenta(A)).codigoRecuperacion;
  B.codigo = (await auth.crearCuenta(B)).codigoRecuperacion;
  await auth.crearCuenta(C);
  await consulta('UPDATE usuarios SET recuperacion_hash = NULL, recuperacion_version = 0 WHERE usuario = $1', [C.usuario]);

  await t.test('1. registro: «Guarda tu código» con un código real, una sola vez y sin caché; sin abrir sesión; en la base de datos, solo su hash', async () => {
    const N = { ...datosCuenta('n'), password, password_repetida: password };
    const nav = navegador();
    const r = await nav.enviar('/registro', N);
    assert.equal(r.estado, 200);
    assert.equal(r.destino, null, 'sin redirección: el código no pasa por ninguna URL ni por la sesión');
    assert.match(r.html, /<h1[^>]*>Guarda tu código<\/h1>/);
    const codigo = FORMATO.exec(r.html)?.[1];
    assert.ok(codigo, 'el código real, en su formato');
    assert.doesNotMatch(r.html, /XXXX/, 'nunca los XXXX de la maqueta');
    assert.match(r.cache, /no-store/);
    assert.match(r.html, /Guárdalo en un lugar seguro\. Si pierdes la contraseña y este código, no podremos recuperar tu cuenta\./);
    assert.match(r.html, /<a class="[^"]*" href="\/entrar\?registro=1">Ya lo he guardado · Ir a entrar<\/a>/);
    assert.equal((await nav.pedir('/mi-kme')).estado, 302, 'registrarse no abre sesión');
    const f = await fila(N.usuario);
    assert.match(f.recuperacion_hash, /^\$argon2id\$/);
    assert.ok(!f.recuperacion_hash.includes(codigo.replace(/-/g, '')), 'el código no se guarda en claro');
    assert.equal(await R.verificarCodigo(f.recuperacion_hash, codigo), true);
    const sesiones = await consulta('SELECT sess::text AS s FROM sesiones');
    assert.ok(!sesiones.rows.some((x) => x.s.includes(codigo.replace(/-/g, '')) || x.s.includes(codigo)), 'ni en las sesiones');
    // 2. Reenviar el mismo formulario (recargar la página): no hay otra cuenta. A ese navegador se le explica;
    //    a otro, el mensaje general de siempre (no se revela que el usuario existe).
    const otra = await nav.enviar('/registro', N);
    assert.equal(otra.estado, 409);
    assert.match(otra.html, /Tu cuenta ya está creada\. Entra con tu contraseña; si no guardaste el código, genera otro en «Gestionar mi cuenta»\./);
    assert.doesNotMatch(otra.html, FORMATO, 'el código no vuelve a salir');
    const ajena = await navegador().enviar('/registro', N);
    assert.equal(ajena.estado, 400);
    assert.match(ajena.html, /No se ha podido crear la cuenta\. Revisa los datos y vuelve a intentarlo\./);
    assert.equal(Number((await consulta('SELECT count(*) FROM usuarios WHERE lower(usuario) = lower($1)', [N.usuario])).rows[0].count), 1);
  });

  const nav1 = navegador();
  await t.test('3. alias y código correctos (escrito como sea) dan permiso para recuperar, sin abrir la sesión normal', async () => {
    const r = await recuperar(nav1, A.alias.toUpperCase(), A.codigo.toLowerCase().replace(/-/g, ' '));
    assert.equal(r.estado, 302);
    assert.equal(r.destino, '/recuperar/acceso');
    const p = await nav1.pedir('/recuperar/acceso');
    assert.equal(p.estado, 200);
    assert.match(p.html, /<button[^>]*name="accion" value="usuario"[^>]*>Ver mi usuario<\/button>/);
    assert.match(p.html, /<input[^>]*name="password"[^>]*autocomplete="new-password"/);
    assert.match(p.html, /<input[^>]*name="password_repetida"/);
    assert.doesNotMatch(p.html, new RegExp(A.usuario), 'el usuario solo sale al pedirlo');
    assert.equal((await nav1.pedir('/mi-kme')).estado, 302, 'no es una sesión normal');
  });

  await t.test('4. el mismo mensaje y el mismo estado si el código no vale, el alias no existe o la cuenta no tiene recuperación', async () => {
    for (const [alias, codigo] of [[A.alias, B.codigo], [`nadie${sufijo}`, A.codigo], [C.alias, A.codigo]]) {
      const nav = navegador();
      const r = await recuperar(nav, alias, codigo);
      assert.equal(r.estado, 400, alias);
      assert.match(r.html, NO_VALE);
      assert.doesNotMatch(r.html, /no existe|no tiene|sin código/i, 'sin pistas');
      const p = await nav.pedir('/recuperar/acceso');
      assert.equal(p.estado, 302, 'sin permiso');
      assert.equal(p.destino, '/recuperar');
    }
  });

  await t.test('5. ver mi usuario: lo enseña con un código nuevo, sin caché; el anterior deja de valer y el nuevo vale', async () => {
    const antes = await fila(A.usuario);
    const r = await completar(nav1, { accion: 'usuario' });
    assert.equal(r.estado, 200);
    assert.match(r.cache, /no-store/);
    assert.match(r.html, new RegExp(`<strong class="recuperado__usuario">${A.usuario}</strong>`));
    const nuevo = FORMATO.exec(r.html)?.[1];
    assert.ok(nuevo && nuevo !== A.codigo, 'un código nuevo');
    const despues = await fila(A.usuario);
    assert.equal(despues.recuperacion_version, antes.recuperacion_version + 1);
    assert.equal(despues.hash_password, antes.hash_password, 'la contraseña no cambia');
    assert.equal((await nav1.pedir('/recuperar/acceso')).estado, 302, 'el permiso se ha usado');
    assert.equal((await recuperar(navegador(), A.alias, A.codigo)).estado, 400, 'el código usado ya no vale');
    A.codigo = nuevo;
    assert.equal((await recuperar(navegador(), A.alias, A.codigo)).estado, 302, 'el nuevo sí');
  });

  await t.test('6. contraseña nueva: un error del formulario no gasta el código; la buena la cambia, cierra las sesiones, da un código nuevo y lo creado sigue', async () => {
    const enSesion = navegador();
    assert.equal((await entrar(enSesion, A.usuario, A.password)).estado, 302);
    const idA = (await fila(A.usuario)).id;
    await avatares.crear({ idUsuario: idA, nombre: 'Mi luz', receta: recetaPorDefecto() });
    await sellos.crear({ idUsuario: idA, cuerpo: { nombre: 'Mi sello', borde: 'negro', fondo: 'blanco', palabra: 'amor', color_palabra: 'fucsia', avatar: '', encuadre: 'rostro', mostrar_alias: 'si', color_alias: 'negro' } });
    await connect.publicar({ idUsuario: idA, emocion: 'feliz', diseno: '', iconos: [] });
    await consulta('INSERT INTO kpopis_movimientos (id_usuario, clave, cantidad) VALUES ($1, $2, 5)', [idA, `prueba:${sufijo}`]);
    const contar = async () => (await consulta(`SELECT (SELECT count(*) FROM avatares WHERE id_usuario = $1) AS a, (SELECT count(*) FROM sellos WHERE id_usuario = $1) AS s,
      (SELECT count(*) FROM publicaciones WHERE id_usuario = $1) AS p, (SELECT coalesce(sum(cantidad), 0) FROM kpopis_movimientos WHERE id_usuario = $1) AS k`, [idA])).rows[0];
    const creado = await contar();

    const nav = navegador();
    assert.equal((await recuperar(nav, A.alias, A.codigo)).estado, 302);
    const antes = await fila(A.usuario);
    const corta = await completar(nav, { accion: 'password', password: 'corta', password_repetida: 'corta' });
    assert.equal(corta.estado, 400);
    assert.match(corta.html, /La contraseña debe tener al menos 12 caracteres\./);
    const distinta = await completar(nav, { accion: 'password', password: otraPassword, password_repetida: otraPassword + 'x' });
    assert.equal(distinta.estado, 400);
    assert.match(distinta.html, /Las dos contraseñas no coinciden\./);
    assert.equal((await fila(A.usuario)).recuperacion_version, antes.recuperacion_version, 'los errores no gastan el código');

    const r = await completar(nav, { accion: 'password', password: otraPassword, password_repetida: otraPassword });
    assert.equal(r.estado, 200);
    assert.match(r.cache, /no-store/);
    assert.match(r.html, /Contraseña cambiada\./);
    assert.match(r.html, new RegExp(`<strong class="recuperado__usuario">${A.usuario}</strong>`));
    const nuevo = FORMATO.exec(r.html)?.[1];
    assert.ok(nuevo && nuevo !== A.codigo);
    assert.doesNotMatch(r.html, new RegExp(otraPassword), 'la contraseña no vuelve en la página');
    assert.equal((await enSesion.pedir('/mi-kme')).estado, 302, 'las sesiones de la cuenta se han cerrado');
    assert.equal((await entrar(navegador(), A.usuario, A.password)).estado, 401, 'la anterior ya no vale');
    assert.equal((await entrar(navegador(), A.usuario, otraPassword)).estado, 302, 'la nueva, sí');
    assert.deepEqual(await contar(), creado, 'avatares, sellos, publicaciones y Kpopis, intactos');
    A.password = otraPassword;
    A.codigo = nuevo;
  });

  await t.test('7. dos permisos con el mismo código enviados a la vez: solo uno lo gasta', async () => {
    const x = navegador(), y = navegador();
    assert.equal((await recuperar(x, A.alias, A.codigo)).estado, 302);
    assert.equal((await recuperar(y, A.alias, A.codigo)).estado, 302);
    const antes = await fila(A.usuario);
    const [tx, ty] = [await x.token('/recuperar/acceso'), await y.token('/recuperar/acceso')];
    const [rx, ry] = await Promise.all([
      x.pedir('/recuperar/acceso', { metodo: 'POST', datos: { _csrf: tx, accion: 'usuario' } }),
      y.pedir('/recuperar/acceso', { metodo: 'POST', datos: { _csrf: ty, accion: 'usuario' } }),
    ]);
    assert.deepEqual([rx.estado, ry.estado].sort(), [200, 409]);
    assert.match((rx.estado === 409 ? rx : ry).html, YA_USADO);
    assert.equal((await fila(A.usuario)).recuperacion_version, antes.recuperacion_version + 1, 'gastado una sola vez');
    A.codigo = FORMATO.exec((rx.estado === 200 ? rx : ry).html)[1];
  });

  await t.test('8. un código sustituido después de validarlo ya no vale', async () => {
    const nav = navegador();
    assert.equal((await recuperar(nav, A.alias, A.codigo)).estado, 302);
    const idA = (await fila(A.usuario)).id;
    A.codigo = await R.renovarCodigo({ idUsuario: idA, password: A.password });
    const r = await completar(nav, { accion: 'usuario' });
    assert.equal(r.estado, 409);
    assert.match(r.html, YA_USADO);
  });

  await t.test('9. el navegador no elige la cuenta: con el permiso de B, un id o un alias de A no cambian nada de A', async () => {
    const nav = navegador();
    assert.equal((await recuperar(nav, B.alias, B.codigo)).estado, 302);
    const antesA = await fila(A.usuario);
    const r = await completar(nav, { accion: 'password', password: otraPassword, password_repetida: otraPassword, idUsuario: antesA.id, id: antesA.id, alias: A.alias });
    assert.equal(r.estado, 200);
    assert.match(r.html, new RegExp(`<strong class="recuperado__usuario">${B.usuario}</strong>`));
    const despuesA = await fila(A.usuario);
    assert.equal(despuesA.hash_password, antesA.hash_password);
    assert.equal(despuesA.recuperacion_version, antesA.recuperacion_version);
    assert.equal((await entrar(navegador(), B.usuario, otraPassword)).estado, 302, 'cambia la de B');
  });

  await t.test('10. sin permiso, /recuperar/acceso lleva a /recuperar; sin el token CSRF, 403 y nada cambia', async () => {
    const nav = navegador();
    const g = await nav.pedir('/recuperar/acceso');
    assert.equal(g.estado, 302);
    assert.equal(g.destino, '/recuperar');
    const p = await nav.enviar('/recuperar/acceso', { accion: 'usuario' }, '/recuperar');
    assert.equal(p.estado, 302);
    assert.equal(p.destino, '/recuperar');
    const antes = await fila(A.usuario);
    assert.equal((await nav.pedir('/recuperar', { metodo: 'POST', datos: { alias: A.alias, codigo: A.codigo } })).estado, 403);
    assert.equal((await recuperar(nav, A.alias, A.codigo)).estado, 302);
    assert.equal((await nav.pedir('/recuperar/acceso', { metodo: 'POST', datos: { accion: 'usuario' } })).estado, 403);
    assert.equal((await fila(A.usuario)).recuperacion_version, antes.recuperacion_version, 'el código sigue sin gastar');
  });
});
