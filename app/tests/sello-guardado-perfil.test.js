// SELLO STUDIO · después de guardar: «Sello guardado» y «Usar en mi perfil» junto al botón (D116).
// La autora: «le he dado ya a guardar sello y sigue en esta página, ¿no tendría sentido que tuviese un
// botón también aquí para indicarle que lo use para mi perfil?». Ahora:
// - al guardar, el editor vuelve justo a «Sello guardado» (#sello-guardado), al lado de «Guardar sello»;
// - ahí, «Usar en mi perfil» (el mismo POST /perfil/sello de «Mis sellos», que lleva a Mi K-ME) o, si ya
//   es tu imagen de perfil, «En tu perfil»; y «Ver Mis sellos»;
// - al abrir un sello (sin acabar de guardarlo), no sale;
// - otra cuenta no ve el sello ni puede ponerlo en su perfil.
// Necesitan una base de datos real configurada en app/.env.local.
// Ejecutar desde app/:  npm test

import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';

let servidor, base, cerrarPool, consulta;
const sufijo = crypto.randomBytes(4).toString('hex');
const password = 'Prueba-' + crypto.randomBytes(6).toString('hex');
const A = { usuario: `test_${sufijo}_a`, alias: `fan_${sufijo}_a` };
const B = { usuario: `test_${sufijo}_b`, alias: `fan_${sufijo}_b` };

function hayConfiguracion() {
  return ['PGHOST', 'PGDATABASE', 'PGUSER', 'PGPASSWORD', 'SESSION_SECRET']
    .every((k) => process.env[k] && !process.env[k].startsWith('CAMBIAR_POR'));
}

function navegador() {
  let cookie = '';
  async function pedir(ruta, { metodo = 'GET', datos } = {}) {
    const res = await fetch(base + ruta, {
      method: metodo,
      redirect: 'manual',
      headers: { cookie, ...(datos ? { 'content-type': 'application/x-www-form-urlencoded' } : {}) },
      body: datos ? new URLSearchParams(datos).toString() : undefined,
    });
    const setCookie = res.headers.get('set-cookie');
    if (setCookie) cookie = setCookie.split(';')[0];
    return { estado: res.status, destino: res.headers.get('location'), html: await res.text() };
  }
  async function tokenCsrf() {
    let r = await pedir('/entrar');
    if (r.estado === 302) r = await pedir('/mi-kme');
    return /name="_csrf" value="([a-f0-9]+)"/.exec(r.html)[1];
  }
  return { pedir, enviar: async (ruta, datos = {}) => pedir(ruta, { metodo: 'POST', datos: { _csrf: await tokenCsrf(), ...datos } }) };
}

async function entrarComo(cuenta) {
  const nav = navegador();
  assert.equal((await nav.enviar('/entrar', { usuario: cuenta.usuario, password })).estado, 302);
  return nav;
}

const formulario = (cambios = {}) => ({
  nombre: 'Sello para el perfil', borde: 'negro', fondo: 'blanco', palabra: 'amor', color_palabra: 'fucsia', avatar: '',
  encuadre: 'rostro', mostrar_alias: 'si', color_alias: 'negro', motivo1: 'corazon', color_motivo1: 'fucsia',
  motivo2: '', color_motivo2: 'negro', motivo3: '', color_motivo3: 'negro', ...cambios,
});
const bloque = (html) => /<div class="sello-guardado" id="sello-guardado"[^>]*>[\s\S]*?<!-- fin sello guardado -->/.exec(html)?.[0] ?? '';
// La columna es bigint: PostgreSQL la devuelve como texto (o null).
const selloDelPerfil = async (id) => {
  const valor = (await consulta('SELECT id_sello_perfil FROM usuarios WHERE id = $1', [id])).rows[0].id_sello_perfil;
  return valor === null ? null : Number(valor);
};

before(async () => {
  if (!hayConfiguracion()) return;
  const { crearApp } = await import('../src/app.js');
  ({ cerrarPool, consulta } = await import('../src/config/db.js'));
  const { crearCuenta } = await import('../src/services/authService.js');
  for (const cuenta of [A, B]) cuenta.id = (await crearCuenta({ ...cuenta, password })).id;
  const { app } = crearApp();
  await new Promise((ok) => { servidor = app.listen(0, '127.0.0.1', ok); });
  base = `http://127.0.0.1:${servidor.address().port}`;
});

after(async () => {
  if (!servidor) return;
  try {
    const usuarios = [A.usuario, B.usuario];
    await consulta(`DELETE FROM sesiones WHERE sess->>'usuarioId' IN (SELECT id::text FROM usuarios WHERE usuario = ANY($1))`, [usuarios]);
    await consulta('DELETE FROM usuarios WHERE usuario = ANY($1)', [usuarios]);
  } finally {
    await new Promise((ok) => servidor.close(ok));
    await cerrarPool();
  }
});

test('Sello Studio: «Sello guardado» y «Usar en mi perfil» junto al botón (D116)', { skip: !hayConfiguracion() && 'Sin app/.env.local: prueba bloqueada, no fallida.' }, async (t) => {
  let navA, navB, idSello;

  await t.test('1. al guardar, el editor vuelve justo a «Sello guardado», con «Usar en mi perfil» para este sello', async () => {
    navA = await entrarComo(A);
    const creado = await navA.enviar('/studio/sellos', formulario());
    assert.equal(creado.estado, 302);
    idSello = Number(/^\/studio\/sellos\/(\d+)\?guardado=1#sello-guardado$/.exec(creado.destino ?? '')?.[1]);
    assert.ok(idSello > 0, `vuelve a «Sello guardado»: ${creado.destino}`);
    const r = await navA.pedir(`/studio/sellos/${idSello}?guardado=1`);
    const b = bloque(r.html);
    assert.match(b, /Sello guardado en «Mis sellos»\./);
    assert.match(b, /<button type="submit" form="usar-en-perfil" class="boton boton--secundario">Usar en mi perfil<\/button>/);
    assert.match(b, /<a class="enlace" href="\/studio\/sellos">Ver «Mis sellos»<\/a>/);
    // El bloque va junto a «Guardar sello» (dentro del formulario del sello); su formulario, fuera, con CSRF.
    assert.ok(r.html.indexOf('id="sello-guardado"') > r.html.indexOf('value="guardar" class="boton">Guardar sello</button>'), 'después del botón');
    const perfil = /<form id="usar-en-perfil" method="post" action="\/perfil\/sello">([\s\S]*?)<\/form>/.exec(r.html)?.[1] ?? '';
    assert.match(perfil, /name="_csrf" value="[a-f0-9]+"/);
    assert.match(perfil, new RegExp(`<input type="hidden" name="sello" value="${idSello}">`));
    // Volver a guardar también lleva a «Sello guardado».
    const versionActual = /name="version" value="(\d+)"/.exec(r.html)[1];
    const otra = await navA.enviar(`/studio/sellos/${idSello}`, formulario({ nombre: 'Sello renombrado', version: versionActual }));
    assert.equal(otra.destino, `/studio/sellos/${idSello}?guardado=1#sello-guardado`);
  });

  await t.test('2. «Usar en mi perfil» pone este sello en el perfil; después, el editor dice «En tu perfil»', async () => {
    const r = await navA.enviar('/perfil/sello', { sello: String(idSello) });
    assert.equal(r.estado, 302);
    assert.equal(r.destino, '/mi-kme');
    assert.equal(await selloDelPerfil(A.id), idSello);
    const b = bloque((await navA.pedir(`/studio/sellos/${idSello}?guardado=1`)).html);
    assert.match(b, /<p class="perfil-marca">En tu perfil<\/p>/);
    assert.doesNotMatch(b, /Usar en mi perfil/);
  });

  await t.test('3. al abrir un sello, sin acabar de guardarlo, no sale «Sello guardado»', async () => {
    const r = await navA.pedir(`/studio/sellos/${idSello}`);
    assert.equal(r.estado, 200);
    assert.doesNotMatch(r.html, /id="sello-guardado"/);
    assert.doesNotMatch(r.html, /id="usar-en-perfil"/);
  });

  await t.test('4. otra cuenta no ve el sello ni puede ponerlo en su perfil', async () => {
    navB = await entrarComo(B);
    const ver = await navB.pedir(`/studio/sellos/${idSello}?guardado=1`);
    assert.equal(ver.estado, 404);
    assert.doesNotMatch(ver.html, /Sello para el perfil|Sello renombrado/);
    const usar = await navB.enviar('/perfil/sello', { sello: String(idSello) });
    assert.equal(usar.estado, 404);
    assert.match(usar.html, /Ese sello no existe\./);
    assert.equal(await selloDelPerfil(B.id), null);
  });
});
