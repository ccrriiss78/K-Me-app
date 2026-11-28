// La lupa en el catálogo de Colección «K» (D094, E0109). La autora: «la opción de la lupa para ver los
// detalles la quiero también dentro del catálogo de colección «K», el funcionamiento similar al que has
// hecho» (la lupa de «Mi K-ME», D091).
// - Cada artículo lleva su «Ver detalles» y su panel (ids propios), con el mismo marcado que en «Mi K-ME»;
//   una sola ayuda para toda la lista. Todo oculto sin JavaScript.
// - El mismo script (public/js/lupa-avatar.js), que ahora prepara todas las lupas de la página y abre una
//   cada vez. Solo para mirar: el canje, los precios y la disponibilidad no cambian.
// La página necesita app/.env.local.  Desde app/:  npm test

import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { CANJE } from '../src/catalogos/canje.js';

let servidor, base, cerrarPool, consulta;
const sufijo = crypto.randomBytes(4).toString('hex');
const password = 'Prueba-' + crypto.randomBytes(6).toString('hex');
const A = { usuario: `test_${sufijo}_clu`, alias: `fan_${sufijo}_clu` };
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

test('Colección «K»: cada artículo con su lupa («Ver detalles», panel con «Salir de lupa» y visor), una ayuda, el script, y el canje igual', { skip: !hayConfiguracion() && 'falta app/.env.local' }, async () => {
  let cookie = '';
  async function pedir(ruta, datos) {
    const res = await fetch(base + ruta, { method: datos ? 'POST' : 'GET', redirect: 'manual', headers: { cookie, ...(datos ? { 'content-type': 'application/x-www-form-urlencoded' } : {}) }, body: datos ? new URLSearchParams(datos).toString() : undefined });
    const c = res.headers.get('set-cookie'); if (c) cookie = c.split(';')[0];
    return { estado: res.status, html: await res.text() };
  }
  const token = /name="_csrf" value="([a-f0-9]+)"/.exec((await pedir('/entrar')).html)[1];
  assert.equal((await pedir('/entrar', { _csrf: token, usuario: A.usuario, password })).estado, 302);
  const r = await pedir('/studio/coleccion-k');
  assert.equal(r.estado, 200);
  const html = r.html;

  // Una ayuda para toda la lista, oculta sin JavaScript.
  assert.equal((html.match(/<p class="lupa__ayuda" id="lupa-ayuda" hidden>Pulsa «Ver detalles» para explorar cada prenda o accesorio con la lupa\.<\/p>/g) ?? []).length, 1, 'una ayuda');
  for (const p of CANJE) {
    const f = p.familia;
    const li = new RegExp(`<li class="pieza-k" data-pieza="${f}">([\\s\\S]*?)</li>`).exec(html)?.[1] ?? '';
    assert.ok(li, `${f}: su tarjeta`);
    assert.match(li, /<div class="pieza-k__vista" role="img" aria-label="Vista previa: [^"]+"><svg[\s\S]*?<\/svg><span class="lupa__marco" aria-hidden="true" hidden><\/span><\/div>/, `${f}: el marco, dentro de la vista previa`);
    assert.match(li, new RegExp(`<button type="button" class="lupa__abrir" aria-expanded="false" aria-controls="lupa-panel-${f}" aria-describedby="lupa-ayuda" hidden>\\s*<svg class="lupa__icono"[^>]*aria-hidden="true"[^>]*focusable="false"[\\s\\S]*?</svg>\\s*Ver detalles\\s*</button>`), `${f}: «Ver detalles»`);
    const panel = new RegExp(`<div class="lupa__panel" id="lupa-panel-${f}" role="group" aria-labelledby="lupa-titulo-${f}" hidden>([\\s\\S]*?)<!-- fin lupa -->`).exec(li)?.[1] ?? '';
    assert.ok(panel, `${f}: su panel`);
    assert.match(panel, new RegExp(`<p class="lupa__titulo" id="lupa-titulo-${f}">Lupa activa · 2,5×</p>`));
    assert.match(panel, /<button type="button" class="lupa__salir">Salir de lupa <span aria-hidden="true">×<\/span><\/button>/);
    assert.match(panel, new RegExp(`<div class="lupa__visor" tabindex="0" role="img" aria-label="Detalle ampliado de la vista previa" aria-describedby="lupa-instrucciones-${f}"></div>`));
    assert.match(panel, new RegExp(`<p class="lupa__instrucciones" id="lupa-instrucciones-${f}">Mueve el ratón por la vista previa, arrastra la imagen con un dedo o usa las flechas\\. Para salir, pulsa Escape\\.</p>`));
    // El orden en la tarjeta: la vista previa, «Ver detalles», su panel, el nombre y el precio.
    const marcas = ['class="pieza-k__vista"', 'class="lupa__abrir"', 'class="lupa__panel"', 'class="pieza-k__nombre"', 'class="pieza-k__precio"'];
    const posiciones = marcas.map((m) => li.indexOf(m));
    assert.ok(posiciones.every((x) => x >= 0) && posiciones.every((x, i) => i === 0 || x > posiciones[i - 1]), `${f}: en orden`);
    // El canje no cambia: el precio de siempre y su formulario.
    assert.ok(li.includes(p.precio === 1 ? '1 Kpopi' : `${p.precio} Kpopis`), `${f}: su precio`);
    assert.match(li, new RegExp(`<form method="post" action="/studio/coleccion-k/canjear" class="pieza-k__canjear">[\\s\\S]*?name="familia" value="${f}"`), `${f}: «Canjear»`);
  }
  // Ningún id repetido en la página (cada panel con los suyos).
  const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
  assert.deepEqual(ids.filter((id, i) => ids.indexOf(id) !== i), [], 'ids únicos');
  assert.equal((html.match(/<script type="module" src="\/js\/lupa-avatar\.js"><\/script>/g) ?? []).length, 1, 'el script, una vez');
});

test('El script prepara todas las lupas de la página y abre una cada vez', async () => {
  const js = await readFile(new URL('../public/js/lupa-avatar.js', import.meta.url), 'utf8');
  assert.match(js, /querySelectorAll\('\.lupa__abrir'\)/, 'todas las lupas');
  assert.match(js, /getAttribute\('aria-controls'\)/, 'cada botón encuentra su panel');
  assert.match(js, /if \(abierta\) cerrarLupa\(/, 'al abrir una, se cierra la otra');
});
