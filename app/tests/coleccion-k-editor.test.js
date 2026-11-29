// Colección «K» con todas las piezas en el editor (T068, encargo de la autora del 29/11), parte del servidor:
// - la página del editor lleva, de las piezas de canje que la cuenta no tiene, su nombre y su precio (del
//   catálogo del servidor) y el saldo de la cuenta: con eso, la pestaña «K» las enseña «por canjear»;
// - la página de canje tiene un ancla por pieza (#pieza-<familia>) y recuerda de qué avatar vienes
//   (?volver=): «Volver a tu avatar» y «Usar en Avatar Studio» te devuelven a él. Solo admite direcciones de
//   avatares (/studio/avatares/nuevo o /studio/avatares/<número>): nada de webs de fuera;
// - las tarjetas «por canjear» no se atenúan ni se ponen en gris.
// Los precios y las reglas del canje no cambian (canje.test.js). Necesitan app/.env.local.

import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { readFileSync } from 'node:fs';
import { CANJE } from '../src/catalogos/canje.js';

let servidor, base, cerrarPool, consulta;
const sufijo = crypto.randomBytes(4).toString('hex');
const password = 'Prueba-' + crypto.randomBytes(6).toString('hex');
const A = { usuario: `test_${sufijo}_cke`, alias: `fan_${sufijo}_cke` };
const PIN = 'collage-k-pin-mi-luz';

function hayConfiguracion() {
  return ['PGHOST', 'PGDATABASE', 'PGUSER', 'PGPASSWORD', 'SESSION_SECRET']
    .every((k) => process.env[k] && !process.env[k].startsWith('CAMBIAR_POR'));
}
function navegador() {
  let cookie = '';
  async function pedir(ruta, { metodo = 'GET', datos } = {}) {
    const tipo = datos ? { 'content-type': 'application/x-www-form-urlencoded' } : {};
    const res = await fetch(base + ruta, { method: metodo, redirect: 'manual', headers: { cookie, ...tipo }, body: datos ? new URLSearchParams(datos).toString() : undefined });
    const c = res.headers.get('set-cookie'); if (c) cookie = c.split(';')[0];
    return { estado: res.status, destino: res.headers.get('location'), html: await res.text() };
  }
  const token = async () => /name="_csrf" value="([a-f0-9]+)"/.exec((await pedir(cookie ? '/mi-kme' : '/entrar')).html)[1];
  return { pedir, enviar: async (ruta, datos = {}) => pedir(ruta, { metodo: 'POST', datos: { _csrf: await token(), ...datos } }) };
}
const desescapar = (t) => t.replace(/&#34;/g, '"').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
const datosCanje = (html) => JSON.parse(desescapar(/data-canje="([^"]*)"/.exec(html)?.[1] ?? 'null'));
const enlaceUsar = (html, familia) => new RegExp(`<li class="pieza-k" data-pieza="${familia}">[\\s\\S]*?<a class="enlace pieza-k__usar" href="([^"]+)">Usar en Avatar Studio</a>`).exec(html)?.[1];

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
  } finally { await new Promise((ok) => servidor.close(ok)); await cerrarPool(); }
});

test('Las tarjetas «por canjear» del editor no se atenúan ni se ponen en gris', () => {
  const css = readFileSync(new URL('../public/css/avatar-studio.css', import.meta.url), 'utf8');
  const bloque = css.slice(css.indexOf('/* Por canjear (T068)'), css.indexOf('/* fin por canjear */'));
  assert.ok(bloque.length > 200, 'falta el bloque «Por canjear (T068)» … «/* fin por canjear */» de avatar-studio.css');
  assert.doesNotMatch(bloque, /opacity|grayscale|saturate|not-allowed/);
  const script = readFileSync(new URL('../public/js/avatar-studio.js', import.meta.url), 'utf8');
  assert.match(script, /canje,/, 'el editor recibe los precios y el saldo');
  assert.match(script, /urlGanar: '\/escenario'/, '«Cómo conseguir Kpopis» lleva a Mi escenario');
  assert.match(script, /volver: \(\) => location\.pathname/, 'y vuelve al avatar en el que estás');
});

test('Colección «K» con todas las piezas (servidor)', { skip: !hayConfiguracion() && 'falta app/.env.local' }, async (t) => {
  const nav = navegador();
  assert.equal((await nav.enviar('/entrar', { usuario: A.usuario, password })).estado, 302);

  await t.test('el editor lleva el saldo y, de cada pieza que no tienes, su nombre, su precio y su color de muestra del servidor (nada más)', async () => {
    const canje = datosCanje((await nav.pedir('/studio/avatares/nuevo')).html);
    assert.equal(canje.saldo, 0);
    assert.deepEqual(Object.keys(canje.precios).sort(), CANJE.map((p) => p.familia).sort());
    for (const p of CANJE) assert.deepEqual(canje.precios[p.familia], { nombre: p.nombre, precio: p.precio, ...(p.colorMuestra ? { colorMuestra: p.colorMuestra } : {}) }, p.familia);
  });

  await t.test('tras canjear, esa pieza ya no está por canjear y el saldo baja', async () => {
    await consulta("INSERT INTO kpopis_movimientos (id_usuario, cantidad, clave) VALUES ($1, 12, 'prueba:coleccion-k-editor')", [A.id]);
    assert.equal((await nav.enviar('/studio/coleccion-k/canjear', { familia: PIN })).estado, 200);
    const canje = datosCanje((await nav.pedir('/studio/avatares/nuevo')).html);
    assert.equal(canje.saldo, 7);
    assert.equal(canje.precios[PIN], undefined);
  });

  await t.test('la página de canje: un ancla por pieza y, viniendo de un avatar, «Volver a tu avatar» y «Usar en Avatar Studio» a él', async () => {
    const html = (await nav.pedir('/studio/coleccion-k?volver=%2Fstudio%2Favatares%2F12')).html;
    // El ancla, vacía y la primera dentro de cada pieza (el <li> lo vigilan, tal cual, otros tests).
    for (const p of CANJE) assert.match(html, new RegExp(`<li class="pieza-k" data-pieza="${p.familia}">\\s*<span class="pieza-k__ancla" id="pieza-${p.familia}"></span>`), p.familia);
    assert.match(html, /<a class="enlace" href="\/studio\/avatares\/12">← Volver a tu avatar<\/a>/);
    assert.equal(enlaceUsar(html, PIN), '/studio/avatares/12');
    const formularios = [...html.matchAll(/<form method="post" action="\/studio\/coleccion-k\/canjear"[\s\S]*?<\/form>/g)].map((m) => m[0]);
    assert.ok(formularios.length > 0);
    for (const f of formularios) assert.match(f, /<input type="hidden" name="volver" value="\/studio\/avatares\/12">/, 'canjear no olvida de dónde vienes');
  });

  await t.test('al canjear con «volver», la página sigue llevándote a tu avatar', async () => {
    await consulta("INSERT INTO kpopis_movimientos (id_usuario, cantidad, clave) VALUES ($1, 5, 'prueba:coleccion-k-editor-2')", [A.id]);
    const r = await nav.enviar('/studio/coleccion-k/canjear', { familia: 'collage-k-pulsera-primera-fila', volver: '/studio/avatares/nuevo' });
    assert.equal(r.estado, 200);
    assert.equal(enlaceUsar(r.html, 'collage-k-pulsera-primera-fila'), '/studio/avatares/nuevo');
    assert.match(r.html, /<a class="enlace" href="\/studio\/avatares\/nuevo">← Volver a tu avatar<\/a>/);
  });

  await t.test('«volver» solo admite tus avatares: cualquier otra dirección se ignora', async () => {
    for (const malo of ['https://ejemplo.com', '//ejemplo.com', '/studio/avatares/12/eliminar', '/studio/avatares/abc', 'javascript:alert(1)', '/mi-kme', '/studio/avatares/12?x=1']) {
      const html = (await nav.pedir('/studio/coleccion-k?volver=' + encodeURIComponent(malo))).html;
      assert.doesNotMatch(html, /Volver a tu avatar/, malo);
      assert.doesNotMatch(html, /name="volver"/, malo);
      assert.equal(enlaceUsar(html, PIN), '/studio/avatares/nuevo', malo);
    }
  });
});
