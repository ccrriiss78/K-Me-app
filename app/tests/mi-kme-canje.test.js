// «Canjear Kpopis» en «Mis Kpopis» (D093, E0109). La autora: «Dentro de «Mis Kpopis», añade un botón
// con el texto: «Canjear Kpopis». Debajo, como texto de ayuda discreto y legible: «Ropa y accesorios de
// Colección «K».» El botón debe llevar al catálogo existente /studio/coleccion-k. Usa el acabado dorado
// relacionado con los Kpopis y una respuesta suave al interactuar, conservando foco visible y
// accesibilidad. No uses la expresión «piezas especiales». Conserva el saldo, los movimientos y el
// enlace para ganar Kpopis en Mi escenario. No recuperes los cuatro accesos generales… Reutiliza el
// sistema de canje existente. No cambies precios ni disponibilidad de los artículos».
// - Es un enlace (lleva a otra página) con aspecto de botón; la ayuda, unida a él (aria-describedby).
// - Dorado: los dos amarillos de la moneda Kpopi (public/img/kpopi.svg), con texto negro.
// - Se mueve solo con ratón y sin «prefers-reduced-motion»; el foco, el de toda la app.
// Las comprobaciones de la página necesitan app/.env.local; la de la hoja, no.  Desde app/:  npm test

import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { CANJE } from '../src/catalogos/canje.js';

let servidor, base, cerrarPool, consulta;
const sufijo = crypto.randomBytes(4).toString('hex');
const password = 'Prueba-' + crypto.randomBytes(6).toString('hex');
const A = { usuario: `test_${sufijo}_cnj`, alias: `fan_${sufijo}_cnj` };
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
    await consulta('DELETE FROM usuarios WHERE usuario = $1', [A.usuario]); // borra también sus movimientos
  } finally {
    await new Promise((ok) => servidor.close(ok));
    await cerrarPool();
  }
});

test('«Canjear Kpopis» en «Mis Kpopis»: lleva a Colección «K», con su ayuda, sin cambiar el saldo, los movimientos ni el enlace de Mi escenario', { skip: !hayConfiguracion() && 'falta app/.env.local' }, async (t) => {
  let cookie = '';
  async function pedir(ruta, datos) {
    const res = await fetch(base + ruta, { method: datos ? 'POST' : 'GET', redirect: 'manual', headers: { cookie, ...(datos ? { 'content-type': 'application/x-www-form-urlencoded' } : {}) }, body: datos ? new URLSearchParams(datos).toString() : undefined });
    const c = res.headers.get('set-cookie'); if (c) cookie = c.split(';')[0];
    return { estado: res.status, html: await res.text() };
  }
  const token = /name="_csrf" value="([a-f0-9]+)"/.exec((await pedir('/entrar')).html)[1];
  assert.equal((await pedir('/entrar', { _csrf: token, usuario: A.usuario, password })).estado, 302);
  const kpopis = (html) => /<section class="kpopis" id="mis-kpopis"[\s\S]*?<\/section>/.exec(html)?.[0] ?? '';
  const BOTON = '<a class="kpopis__canjear" href="/studio/coleccion-k" aria-describedby="ayuda-canjear"><img src="/img/kpopi.svg" alt="" width="22" height="22">Canjear Kpopis</a>';
  const AYUDA = '<p class="kpopis__ayuda" id="ayuda-canjear">Ropa y accesorios de Colección «K».</p>';

  function comprobar(html, { conMovimientos }) {
    const s = kpopis(html);
    assert.ok(s, 'la sección Mis Kpopis');
    assert.ok(s.includes(BOTON), 'el botón, con el icono de la moneda (decorativo) y su texto');
    assert.ok(s.includes(AYUDA), 'la ayuda, debajo');
    assert.equal(html.split('Canjear Kpopis').length - 1, 1, 'un solo botón');
    // El orden: el saldo, «Se ganan en Hangul Live…», el botón, su ayuda y los movimientos.
    const marcas = ['class="kpopis__saldo"', 'href="/connect/hangul">Hangul Live</a>', 'class="kpopis__canjear"', 'class="kpopis__ayuda"', conMovimientos ? 'class="kpopis__movimientos"' : 'Todavía no tienes movimientos.'];
    const posiciones = marcas.map((m) => s.indexOf(m));
    assert.ok(posiciones.every((p) => p >= 0), `falta algo: ${marcas.filter((m, i) => posiciones[i] < 0).join(', ')}`);
    assert.deepEqual([...posiciones].sort((a, b) => a - b), posiciones, `en orden: ${marcas.join(', ')}`);
    assert.doesNotMatch(html, /piezas especiales/i, 'sin «piezas especiales»');
    assert.doesNotMatch(html, /mi-kme__accesos|Ir a Mi escenario|Ir al muro de Connect/, 'sin los cuatro accesos');
  }

  await t.test('1. sin movimientos (0 Kpopis): el botón también está, para ver el catálogo', async () => {
    const html = (await pedir('/mi-kme')).html;
    comprobar(html, { conMovimientos: false });
    assert.match(kpopis(html), /<strong>0 Kpopis<\/strong>/, 'el saldo');
  });

  await t.test('2. con Kpopis: el saldo y los movimientos siguen igual', async () => {
    await consulta("INSERT INTO kpopis_movimientos (id_usuario, cantidad, clave) VALUES ($1, 20, 'reto:hangul-live-001')", [A.id]);
    const html = (await pedir('/mi-kme')).html;
    comprobar(html, { conMovimientos: true });
    assert.match(kpopis(html), /<strong>20 Kpopis<\/strong>/, 'el saldo');
    assert.match(kpopis(html), /<li><strong>\+20 Kpopis<\/strong> · HANGUL LIVE 001 completado · /, 'el movimiento');
  });

  await t.test('3. el destino es el catálogo de siempre, con sus precios', async () => {
    const r = await pedir('/studio/coleccion-k');
    assert.equal(r.estado, 200);
    for (const p of CANJE) assert.ok(r.html.includes(p.nombre), `${p.nombre}, en el catálogo`);
  });
});

test('Estilos de «Canjear Kpopis»: dorado de la moneda con texto negro, se mueve solo con ratón y sin movimiento reducido, y el foco de siempre', async () => {
  const css = await readFile(new URL('../public/css/identidad.css', import.meta.url), 'utf8');
  const bloque = /\/\* «Canjear Kpopis»[\s\S]*?\/\* fin canjear \*\//.exec(css)?.[0] ?? '';
  assert.ok(bloque, 'el bloque en identidad.css');
  const base = /\n\.kpopis__canjear \{([^}]*)\}/.exec(bloque)?.[1] ?? '';
  assert.match(base, /#ffd000/i, 'el amarillo de la moneda');
  assert.match(base, /#f6ad19/i, 'el naranja dorado del canto');
  assert.match(base, /color: var\(--kme-tinta\);/, 'texto negro');
  assert.match(base, /min-height: 44px;/, 'fácil de pulsar');
  assert.doesNotMatch(bloque, /outline/, 'el foco, el de toda la app');
  assert.doesNotMatch(bloque, /animation|@keyframes/, 'sin animaciones');
  // Los movimientos (transform), solo dentro de su consulta de ratón y sin movimiento reducido.
  const fuera = bloque.replace(/@media \(hover: hover\) and \(prefers-reduced-motion: no-preference\) \{[\s\S]*?\n\}/g, '');
  assert.doesNotMatch(fuera, /transform:\s*(?!none)/, 'quieto fuera de la consulta');
  assert.match(bloque, /@media \(hover: hover\) and \(prefers-reduced-motion: no-preference\) \{[\s\S]*?\.kpopis__canjear:hover \{[^}]*transform: translateY\(-1px\)/, 'con ratón, sube un poco');
  const ayuda = /\n\.kpopis__ayuda \{([^}]*)\}/.exec(bloque)?.[1] ?? '';
  assert.match(ayuda, /font-size: \.85rem;/, 'discreta');
  assert.match(ayuda, /color: #3d3740;/, 'y legible (gris oscuro)');
});
