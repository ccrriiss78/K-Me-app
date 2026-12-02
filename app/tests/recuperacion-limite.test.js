// LÍMITES DE INTENTOS DE LA RECUPERACIÓN Y DE «GESTIONAR MI CUENTA» (D149, E0159), en su propio archivo
// (node --test lo ejecuta en su proceso, con sus propios contadores):
// - /recuperar: como mucho 10 intentos fallidos cada 15 minutos por dirección IP; el 11.º da 429, también con
//   el código bueno (los aciertos no cuentan);
// - /mi-cuenta: como mucho 10 intentos fallidos (la contraseña actual mal) cada 15 minutos; el 11.º, 429.
// Necesitan app/.env.local.  Desde app/:  npm test

import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';

const LIMITE = /Demasiados intentos\. Espera unos minutos antes de volver a probar\./;
let servidor, base, cerrarPool, consulta, auth;
const sufijo = crypto.randomBytes(4).toString('hex');
const password = 'Prueba-' + crypto.randomBytes(6).toString('hex');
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
    return { estado: res.status, html: await res.text() };
  }
  const token = async (ruta) => /name="_csrf" value="([a-f0-9]+)"/.exec((await pedir(ruta)).html)?.[1];
  return { pedir, token };
}

before(async () => {
  if (!hayConfiguracion()) return;
  const { crearApp } = await import('../src/app.js');
  ({ cerrarPool, consulta } = await import('../src/config/db.js'));
  auth = await import('../src/services/authService.js');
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

test('Límites de intentos de la recuperación y de Mi cuenta', { skip: !hayConfiguracion() && 'falta app/.env.local' }, async (t) => {
  const F = { usuario: `test_${sufijo}_f`, alias: `fan${sufijo}f`, password };
  usuarios.push(F.usuario);
  const codigo = (await auth.crearCuenta(F)).codigoRecuperacion;

  await t.test('1. /recuperar: 10 intentos fallidos dan 400; el 11.º, 429, aunque el código sea el bueno', async () => {
    const nav = navegador();
    const tk = await nav.token('/recuperar');
    // Un acierto no cuenta como intento fallido.
    assert.equal((await nav.pedir('/recuperar', { metodo: 'POST', datos: { _csrf: tk, alias: F.alias, codigo } })).estado, 302);
    const nav2 = navegador();
    const tk2 = await nav2.token('/recuperar');
    for (let i = 1; i <= 10; i++) {
      const r = await nav2.pedir('/recuperar', { metodo: 'POST', datos: { _csrf: tk2, alias: F.alias, codigo: 'ABCDE-FGHJK-MNPQR-STVWX-YZ012-34567' } });
      assert.equal(r.estado, 400, `intento ${i}`);
    }
    const r = await nav2.pedir('/recuperar', { metodo: 'POST', datos: { _csrf: tk2, alias: F.alias, codigo } });
    assert.equal(r.estado, 429);
    assert.match(r.html, LIMITE);
  });

  await t.test('2. /mi-cuenta: 10 contraseñas actuales mal dan 400; la 11.ª, 429', async () => {
    const nav = navegador();
    const tk = await nav.token('/entrar');
    assert.equal((await nav.pedir('/entrar', { metodo: 'POST', datos: { _csrf: tk, usuario: F.usuario, password } })).estado, 302);
    const tk2 = await nav.token('/mi-cuenta');
    for (let i = 1; i <= 10; i++) {
      assert.equal((await nav.pedir('/mi-cuenta/codigo', { metodo: 'POST', datos: { _csrf: tk2, actual: 'no-es-la-mia-123' } })).estado, 400, `intento ${i}`);
    }
    const r = await nav.pedir('/mi-cuenta/codigo', { metodo: 'POST', datos: { _csrf: tk2, actual: password } });
    assert.equal(r.estado, 429);
    assert.match(r.html, LIMITE);
  });
});
