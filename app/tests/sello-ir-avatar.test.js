// SELLO STUDIO · ir a Avatar Studio y volver sin perder el sello (D115).
// La autora: «no funciona el enlace de ir a crear avatar studio». El enlace sí llevaba, pero con el sello
// a medias el navegador preguntaba «¿Salir del sitio?» (cancelar = no pasa nada; salir = se pierde el
// sello) y no había camino de vuelta. Ahora:
// - «Crea uno en Avatar Studio» lleva al editor de avatares con la vuelta a este sello (?volver=…);
// - Avatar Studio enseña «← Volver a tu sello» solo con una vuelta a un sello (ninguna otra dirección),
//   también después de guardar el avatar (la dirección cambia a /studio/avatares/<id>);
// - al volver, el avatar nuevo ya sale en la lista del sello;
// - el sello a medias se guarda en el navegador (public/js/sello-borrador.js, una comodidad): solo los
//   campos del sello, de esta cuenta y de este sello, y durante un día.
// Necesitan una base de datos real configurada en app/.env.local.
// Ejecutar desde app/:  npm test

import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import vm from 'node:vm';
import { readFile } from 'node:fs/promises';
import { recetaPorDefecto } from '../src/services/avatarCatalogo.js';

let servidor, base, cerrarPool, consulta;
const sufijo = crypto.randomBytes(4).toString('hex');
const password = 'Prueba-' + crypto.randomBytes(6).toString('hex');
const A = { usuario: `test_${sufijo}_a`, alias: `fan_${sufijo}_a` };

function hayConfiguracion() {
  return ['PGHOST', 'PGDATABASE', 'PGUSER', 'PGPASSWORD', 'SESSION_SECRET']
    .every((k) => process.env[k] && !process.env[k].startsWith('CAMBIAR_POR'));
}

function navegador() {
  let cookie = '';
  async function pedir(ruta, { metodo = 'GET', datos, json, cabeceras = {} } = {}) {
    const tipo = json !== undefined ? { 'content-type': 'application/json' } : datos ? { 'content-type': 'application/x-www-form-urlencoded' } : {};
    const res = await fetch(base + ruta, {
      method: metodo,
      redirect: 'manual',
      headers: { cookie, ...tipo, ...cabeceras },
      body: json !== undefined ? JSON.stringify(json) : datos ? new URLSearchParams(datos).toString() : undefined,
    });
    const setCookie = res.headers.get('set-cookie');
    if (setCookie) cookie = setCookie.split(';')[0];
    const html = await res.text();
    return { estado: res.status, destino: res.headers.get('location'), html, cuerpo: (() => { try { return JSON.parse(html); } catch { return null; } })() };
  }
  async function tokenCsrf() {
    let r = await pedir('/entrar');
    if (r.estado === 302) r = await pedir('/mi-kme');
    return /name="_csrf" value="([a-f0-9]+)"/.exec(r.html)[1];
  }
  return {
    pedir,
    enviar: async (ruta, datos = {}) => pedir(ruta, { metodo: 'POST', datos: { _csrf: await tokenCsrf(), ...datos } }),
    api: async (ruta, json) => pedir(ruta, { metodo: 'POST', json: { _csrf: await tokenCsrf(), ...json }, cabeceras: { accept: 'application/json' } }),
  };
}

const formulario = (cambios = {}) => ({
  nombre: 'Sello a medias', borde: 'negro', fondo: 'blanco', palabra: 'amor', color_palabra: 'fucsia', avatar: '',
  encuadre: 'rostro', mostrar_alias: 'si', color_alias: 'negro', motivo1: 'corazon', color_motivo1: 'fucsia',
  motivo2: '', color_motivo2: 'negro', motivo3: '', color_motivo3: 'negro', ...cambios,
});
const escapar = (texto) => texto.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&');
const VOLVER = (ruta) => new RegExp(`<p class="volver-sello"><a href="${escapar(ruta)}" data-volver-sello>← Volver a tu sello</a></p>`);

// El borrador del navegador, cargado como lo carga la página (un script clásico que deja window.KME_SELLO_BORRADOR).
async function borrador() {
  const ventana = {};
  vm.runInNewContext(await readFile(new URL('../public/js/sello-borrador.js', import.meta.url), 'utf8'), { window: ventana });
  return ventana.KME_SELLO_BORRADOR;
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
    await consulta(`DELETE FROM sesiones WHERE sess->>'usuarioId' = $1`, [String(A.id)]);
    await consulta('DELETE FROM usuarios WHERE usuario = $1', [A.usuario]); // borra también sus sellos y avatares
  } finally {
    await new Promise((ok) => servidor.close(ok));
    await cerrarPool();
  }
});

test('Sello Studio: ir a Avatar Studio y volver sin perder el sello (D115)', { skip: !hayConfiguracion() && 'Sin app/.env.local: prueba bloqueada, no fallida.' }, async (t) => {
  let nav, idSello;

  // El enlace sigue siendo /studio/avatares/nuevo en el HTML (lo exige sello-avatar.test.js, prueba 5b);
  // sello.js le añade la vuelta (?volver=) con la dirección de data-sello-ruta. Avatar Studio necesita
  // JavaScript de todos modos.
  await t.test('1. sin avatares, «Crea uno en Avatar Studio» lleva a Avatar Studio con la vuelta a este sello nuevo', async () => {
    nav = navegador();
    assert.equal((await nav.enviar('/entrar', { usuario: A.usuario, password })).estado, 302);
    const r = await nav.pedir('/studio/sellos/nuevo');
    assert.equal(r.estado, 200);
    assert.match(r.html, /<a href="\/studio\/avatares\/nuevo" data-sello-ir-avatar>Crea uno en Avatar Studio<\/a>/);
    // El borrador es de esta cuenta y de este sello: la página le dice al script cuáles son.
    assert.match(r.html, new RegExp(`<form[^>]*data-sello-editor[^>]*data-sello-ruta="/studio/sellos/nuevo" data-sello-cuenta="${A.alias}"`));
    const script = await readFile(new URL('../public/js/sello.js', import.meta.url), 'utf8');
    assert.match(script, /enlaceAvatar\.search = `\?volver=\$\{form\.dataset\.selloRuta\}`/, 'sello.js añade la vuelta al enlace');
  });

  await t.test('2. en un sello guardado, la vuelta es a ese mismo sello; tras un error al crear, al sello nuevo', async () => {
    const creado = await nav.enviar('/studio/sellos', formulario());
    assert.equal(creado.estado, 302);
    idSello = Number(/^\/studio\/sellos\/(\d+)/.exec(creado.destino)?.[1]);
    assert.ok(idSello > 0);
    const r = await nav.pedir(`/studio/sellos/${idSello}`);
    assert.match(r.html, /<a href="\/studio\/avatares\/nuevo" data-sello-ir-avatar>/);
    assert.match(r.html, new RegExp(`data-sello-ruta="/studio/sellos/${idSello}"`));
    // Un error vuelve a pintar el editor desde POST /studio/sellos: la vuelta sigue siendo al sello nuevo.
    const mal = await nav.enviar('/studio/sellos', formulario({ palabra: '' }));
    assert.equal(mal.estado, 400);
    assert.match(mal.html, /data-sello-ruta="\/studio\/sellos\/nuevo"/);
  });

  await t.test('3. Avatar Studio con la vuelta a un sello enseña «← Volver a tu sello» con esa dirección', async () => {
    for (const ruta of ['/studio/sellos/nuevo', `/studio/sellos/${idSello}`]) {
      const r = await nav.pedir(`/studio/avatares/nuevo?volver=${encodeURIComponent(ruta)}`);
      assert.equal(r.estado, 200, ruta);
      assert.match(r.html, VOLVER(ruta), ruta);
      assert.match(r.html, /<p class="volver-avatares"><a href="\/studio\/avatares">← Mis avatares<\/a><\/p>/, 'sigue «Mis avatares»');
    }
  });

  await t.test('4. sin vuelta, o con una que no es un sello de K-ME, Avatar Studio no enseña «Volver a tu sello»', async () => {
    const malas = ['', 'https://ejemplo.invalid/', '//ejemplo.invalid/studio/sellos/nuevo', 'javascript:alert(1)',
      '/studio/sellos/nuevo/../../mi-kme', '/studio/sellos/abc', '/studio/sellos/', '/studio/avatares/nuevo',
      '/studio/sellos/nuevo?x=1', ' /studio/sellos/nuevo', '/studio/sellos/1234567890123'];
    for (const valor of malas) {
      const r = await nav.pedir(`/studio/avatares/nuevo?volver=${encodeURIComponent(valor)}`);
      assert.equal(r.estado, 200, valor);
      assert.doesNotMatch(r.html, /Volver a tu sello/, JSON.stringify(valor));
    }
    const dos = await nav.pedir('/studio/avatares/nuevo?volver=/studio/sellos/nuevo&volver=/studio/sellos/1');
    assert.doesNotMatch(dos.html, /Volver a tu sello/, 'dos vueltas a la vez');
    assert.doesNotMatch((await nav.pedir('/studio/avatares/nuevo')).html, /Volver a tu sello/, 'sin vuelta');
  });

  await t.test('5. al guardar el avatar se conserva la vuelta, y en el sello el avatar nuevo ya sale en la lista', async () => {
    const creado = await nav.api('/studio/avatares', { nombre: 'Avatar para el sello', receta: recetaPorDefecto() });
    assert.equal(creado.estado, 201);
    const id = creado.cuerpo.id;
    const editor = await nav.pedir(`/studio/avatares/${id}?volver=${encodeURIComponent('/studio/sellos/nuevo')}`);
    assert.equal(editor.estado, 200);
    assert.match(editor.html, VOLVER('/studio/sellos/nuevo'));
    // avatar-studio.js conserva «?volver=…» al cambiar la dirección después de guardar uno nuevo.
    const script = await readFile(new URL('../public/js/avatar-studio.js', import.meta.url), 'utf8');
    assert.match(script, /history\.replaceState\(null, '', r\.direccion \+ location\.search\)/);
    const sello = await nav.pedir('/studio/sellos/nuevo');
    assert.match(sello.html, new RegExp(`<option value="${id}"[^>]*>Avatar para el sello</option>`));
    assert.doesNotMatch(sello.html, /Crea uno en Avatar Studio/);
  });

  await t.test('6. la página del sello carga el borrador antes que sello.js y tiene preparado el aviso de recuperado', async () => {
    const r = await nav.pedir('/studio/sellos/nuevo');
    assert.match(r.html, /<script src="\/js\/sello-borrador\.js" defer><\/script>[\s\S]*<script src="\/js\/sello\.js" defer><\/script>/);
    assert.match(r.html, /<p class="aviso aviso--ok" data-sello-recuperado role="status" hidden><\/p>/);
  });

  await t.test('7. el borrador guarda solo los campos del sello y la hora', async () => {
    const B = await borrador();
    const entradas = [['_csrf', 'abc'], ['version', '3'], ['palabra', 'amor'], ['avatar', ''], ['motivo1', 'corazon'],
      ['color_motivo1', 'fucsia'], ['mostrar_alias', 'si'], ['nombre', 'Mi sello'], ['inventado', 'x'], ['accion', 'guardar']];
    const b = B.crear(entradas, 1000);
    assert.equal(b.fecha, 1000);
    // Las listas vienen del script, cargado aparte (otro contexto): se comparan como JSON.
    assert.deepEqual(JSON.parse(JSON.stringify(b.campos)), [['palabra', 'amor'], ['avatar', ''], ['motivo1', 'corazon'], ['color_motivo1', 'fucsia'],
      ['mostrar_alias', 'si'], ['nombre', 'Mi sello']]);
    assert.ok(B.vigente(JSON.parse(JSON.stringify(b)), 1000 + 60_000), 'recién guardado, se recupera (también tras pasar por JSON)');
  });

  await t.test('8. cada cuenta y cada sello tienen su propio borrador', async () => {
    const B = await borrador();
    const claves = new Set([
      B.clave('fan_a', '/studio/sellos/nuevo'), B.clave('fan_b', '/studio/sellos/nuevo'),
      B.clave('fan_a', '/studio/sellos/7'), B.clave('fan_a', '/studio/sellos/8'),
    ]);
    assert.equal(claves.size, 4);
    assert.match(B.clave('fan_a', '/studio/sellos/nuevo'), /^kme-sello-borrador:/);
  });

  await t.test('9. un borrador de más de un día, del futuro o mal formado no se recupera', async () => {
    const B = await borrador();
    const ahora = 10 * 24 * 60 * 60 * 1000;
    const bueno = B.crear([['palabra', 'amor']], ahora);
    assert.ok(B.vigente(bueno, ahora + 23 * 60 * 60 * 1000));
    assert.equal(B.vigente(bueno, ahora + 24 * 60 * 60 * 1000 + 1), false, 'más de un día');
    assert.equal(B.vigente(bueno, ahora - 60_000), false, 'del futuro');
    for (const malo of [null, 'texto', 7, {}, { fecha: ahora }, { fecha: 'ayer', campos: [] }, { fecha: ahora, campos: 'x' },
      { fecha: ahora, campos: [['palabra']] }, { fecha: ahora, campos: [['palabra', 3]] }, { fecha: ahora, campos: [['_csrf', 'x']] }]) {
      assert.equal(B.vigente(malo, ahora), false, JSON.stringify(malo));
    }
  });
});
