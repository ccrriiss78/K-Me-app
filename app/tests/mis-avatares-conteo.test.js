// «MIS AVATARES»: EL CONTEO, DEBAJO DE LA TARJETA DEL AVATAR (la autora, 2/12, E0163): el «N de M» de dentro
// de la tarjeta sobraba junto a «N de 20 avatares · Guardados en tu cuenta». Ahora:
// - dentro de la tarjeta, la posición ya no se ve (sigue para los lectores de pantalla, que la anuncian al
//   cambiar de avatar);
// - «N de 20 avatares · Guardados en tu cuenta», debajo de la tarjeta, centrado con ella y con aire.
// Necesitan app/.env.local. Ejecutar desde app/:  npm test

import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { readFileSync } from 'node:fs';
import { recetaPorDefecto } from '../src/services/avatarCatalogo.js';

let servidor, base, cerrarPool, consulta;
const sufijo = crypto.randomBytes(4).toString('hex');
const password = 'Prueba-' + crypto.randomBytes(6).toString('hex');
const A = { usuario: `test_${sufijo}_ac`, alias: `fan_${sufijo}_ac` };
const hayConfiguracion = () => ['PGHOST', 'PGDATABASE', 'PGUSER', 'PGPASSWORD', 'SESSION_SECRET'].every((k) => process.env[k] && !process.env[k].startsWith('CAMBIAR_POR'));

function navegador() {
  let cookie = '';
  async function pedir(ruta, { metodo = 'GET', datos, cuerpoJson } = {}) {
    const tipo = cuerpoJson !== undefined ? { 'content-type': 'application/json', accept: 'application/json' } : datos ? { 'content-type': 'application/x-www-form-urlencoded' } : {};
    const res = await fetch(base + ruta, { method: metodo, redirect: 'manual', headers: { cookie, ...tipo }, body: cuerpoJson !== undefined ? JSON.stringify(cuerpoJson) : datos ? new URLSearchParams(datos).toString() : undefined });
    const c = res.headers.get('set-cookie'); if (c) cookie = c.split(';')[0];
    return { estado: res.status, html: await res.text() };
  }
  const token = async () => /name="_csrf" value="([a-f0-9]+)"/.exec((await pedir(cookie ? '/mi-kme' : '/entrar')).html)[1];
  return {
    pedir,
    enviar: async (ruta, datos = {}) => pedir(ruta, { metodo: 'POST', datos: { _csrf: await token(), ...datos } }),
    api: async (ruta, json) => pedir(ruta, { metodo: 'POST', cuerpoJson: { _csrf: await token(), ...json } }),
  };
}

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
    await consulta(`DELETE FROM sesiones WHERE sess->>'usuarioId' IN (SELECT id::text FROM usuarios WHERE usuario = $1)`, [A.usuario]);
    await consulta('DELETE FROM usuarios WHERE usuario = $1', [A.usuario]);
  } finally { await new Promise((ok) => servidor.close(ok)); await cerrarPool(); }
});

test('la hoja: el conteo, centrado bajo la tarjeta del avatar y con aire', () => {
  const css = readFileSync(new URL('../public/css/mis-avatares.css', import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  assert.match(css, /\.mis-avatares__pie \{[^}]*margin: 18px 0 0;[^}]*text-align: center;/);
});

test('Mis avatares: el conteo, una sola vez y debajo de la tarjeta', { skip: !hayConfiguracion() && 'falta app/.env.local' }, async () => {
  const nav = navegador();
  await nav.enviar('/entrar', { usuario: A.usuario, password });
  for (const n of ['Uno', 'Dos']) await nav.api('/studio/avatares', { nombre: n, receta: recetaPorDefecto() });
  const html = (await nav.pedir('/studio/avatares')).html;
  // La columna del avatar: la tarjeta y, debajo, el conteo.
  const columna = /<div class="mis-avatares__columna">([\s\S]*?)<\/footer>\s*<\/div>/.exec(html)?.[1] ?? '';
  assert.ok(columna.indexOf('<section class="mis-avatares__visor"') >= 0 && columna.indexOf('<footer class="mis-avatares__pie">') > columna.indexOf('</section>'), 'debajo de la tarjeta, fuera de ella');
  assert.match(columna, /2 de 20 avatares · Guardados en tu cuenta/);
  assert.equal((html.match(/de 20 avatares/g) ?? []).length, 1, 'una sola vez');
  // Dentro de la tarjeta, la posición solo para los lectores de pantalla.
  assert.match(html, /<p class="nota">Tu creación<span class="solo-lectores"> · <span data-posicion>1 de 2<\/span><\/span><\/p>/);
});
