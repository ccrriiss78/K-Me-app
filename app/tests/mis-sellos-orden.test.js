// «MIS SELLOS»: EL ORDEN NUEVO (la autora, 2/12, E0163): «el apartado de borrado que hay en cada tarjeta…
// debería ir bajo de duplicar y donde ahora se encuentra el cuadrado de selección… debería ir seleccionar
// para perfil»; y, debajo de las tarjetas, primero «Tienes N de 20 sellos» y debajo, a la izquierda, «Borrar
// los seleccionados» y a su lado «Borrar todos».
// Necesitan app/.env.local. Ejecutar desde app/:  npm test

import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { readFileSync } from 'node:fs';

let servidor, base, cerrarPool, consulta;
const sufijo = crypto.randomBytes(4).toString('hex');
const password = 'Prueba-' + crypto.randomBytes(6).toString('hex');
const A = { usuario: `test_${sufijo}_so`, alias: `fan_${sufijo}_so` };
const hayConfiguracion = () => ['PGHOST', 'PGDATABASE', 'PGUSER', 'PGPASSWORD', 'SESSION_SECRET'].every((k) => process.env[k] && !process.env[k].startsWith('CAMBIAR_POR'));

function navegador() {
  let cookie = '';
  async function pedir(ruta, { metodo = 'GET', datos } = {}) {
    const res = await fetch(base + ruta, { method: metodo, redirect: 'manual', headers: { cookie, ...(datos ? { 'content-type': 'application/x-www-form-urlencoded' } : {}) }, body: datos ? new URLSearchParams(datos).toString() : undefined });
    const c = res.headers.get('set-cookie'); if (c) cookie = c.split(';')[0];
    return { estado: res.status, destino: res.headers.get('location'), html: await res.text() };
  }
  const token = async () => /name="_csrf" value="([a-f0-9]+)"/.exec((await pedir(cookie ? '/mi-kme' : '/entrar')).html)[1];
  return { pedir, enviar: async (ruta, datos = {}) => pedir(ruta, { metodo: 'POST', datos: { _csrf: await token(), ...datos } }) };
}
const sello = (nombre) => ({ nombre, borde: 'negro', fondo: 'blanco', palabra: 'amor', color_palabra: 'fucsia', avatar: '', encuadre: 'rostro', mostrar_alias: 'si', color_alias: 'negro', motivo1: 'corazon', color_motivo1: 'fucsia', motivo2: '', color_motivo2: 'negro', motivo3: '', color_motivo3: 'negro' });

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

test('la hoja: el borrado de abajo, a la izquierda; «Usar en mi perfil», arriba de la tarjeta', () => {
  const css = readFileSync(new URL('../public/css/mis-sellos.css', import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  assert.match(css, /\.sellos-studio \.borrar-varios \{[^}]*justify-content: flex-start;/);
  assert.match(css, /\.sellos-studio \.sellos-lista__elemento > form\[action="\/perfil\/sello"\] \{[^}]*padding: \.9rem 1rem 0;/);
});

test('Mis sellos: el orden nuevo', { skip: !hayConfiguracion() && 'falta app/.env.local' }, async (t) => {
  const nav = navegador();
  assert.equal((await nav.enviar('/entrar', { usuario: A.usuario, password })).estado, 302);
  await nav.enviar('/studio/sellos', sello('Uno'));
  await nav.enviar('/studio/sellos', sello('Dos'));
  const html = (await nav.pedir('/studio/sellos')).html;

  await t.test('en cada tarjeta: «Usar en mi perfil» arriba y «Elegir para borrar» debajo de «Duplicar»', () => {
    const tarjetas = [...html.matchAll(/<li class="sellos-lista__elemento">([\s\S]*?)<\/li>/g)].map((m) => m[1]);
    assert.equal(tarjetas.length, 2);
    for (const li of tarjetas) {
      const pos = ['action="/perfil/sello"', 'class="sello-card__abrir"', 'class="enlace imprimir-enlace"', '/duplicar"', 'class="borrar-varios__casilla"'].map((p) => li.indexOf(p));
      assert.ok(pos.every((p) => p >= 0), `todo en la tarjeta: ${pos}`);
      assert.deepEqual([...pos].sort((a, b) => a - b), pos, 'perfil, sello, imprimir, duplicar y la casilla, en ese orden');
    }
  });

  await t.test('debajo de las tarjetas: primero cuántos sellos tienes y después los dos botones de borrar', () => {
    const fin = html.indexOf('</ul>', html.indexOf('<ul class="sellos-lista">'));
    const conteo = html.indexOf('<p class="sellos-conteo">');
    const borrar = html.indexOf('<form method="post" id="borrar-varios"');
    assert.ok(fin > 0 && conteo > fin && borrar > conteo, `lista ${fin}, conteo ${conteo}, borrar ${borrar}`);
    assert.match(html, /<form method="post" id="borrar-varios"[^>]*>\s*<input type="hidden" name="_csrf"[^>]*>\s*<button type="submit" class="boton boton--pequeno boton--secundario">Borrar los seleccionados<\/button>\s*<button type="submit" name="todos" value="si" class="boton boton--pequeno boton--peligro">Borrar todos<\/button>/);
  });
});
