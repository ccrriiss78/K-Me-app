// SELLO STUDIO · los adornos con su dibujo y su nombre (D117).
// La autora: «cuando se despliega, ¿no deberíamos ver primero el icono y al lado lo que significa? Al fin
// y al cabo es para ver cómo es y valorar si lo quieren en su sello». Una lista del navegador (<select>)
// solo enseña texto. Sin tocar el test que ya existía (sellos.test.js, prueba 6: los adornos son
// opciones de esa lista):
// - sin JavaScript, la lista de siempre;
// - con JavaScript (public/js/sello-adornos.js), cada lista se cambia por un desplegable como el de los
//   colores, con una casilla por adorno: primero su dibujo y al lado su nombre. Se envía lo mismo
//   (motivo1, motivo2, motivo3), y el servidor lo comprueba todo como siempre.
// Por eso cada opción lleva su dibujo (data-icono, del catálogo) y la página carga el script.
// Necesitan una base de datos real configurada en app/.env.local.
// Ejecutar desde app/:  npm test

import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { MOTIVOS, MAX_MOTIVOS } from '../src/catalogos/sello.js';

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
  async function pedir(ruta, { metodo = 'GET', datos } = {}) {
    const res = await fetch(base + ruta, {
      method: metodo,
      redirect: 'manual',
      headers: { cookie, ...(datos ? { 'content-type': 'application/x-www-form-urlencoded' } : {}) },
      body: datos ? new URLSearchParams(datos).toString() : undefined,
    });
    const setCookie = res.headers.get('set-cookie');
    if (setCookie) cookie = setCookie.split(';')[0];
    return { estado: res.status, tipo: res.headers.get('content-type') ?? '', html: await res.text() };
  }
  async function tokenCsrf() {
    let r = await pedir('/entrar');
    if (r.estado === 302) r = await pedir('/mi-kme');
    return /name="_csrf" value="([a-f0-9]+)"/.exec(r.html)[1];
  }
  return { pedir, enviar: async (ruta, datos = {}) => pedir(ruta, { metodo: 'POST', datos: { _csrf: await tokenCsrf(), ...datos } }) };
}

const escapar = (texto) => texto.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&');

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

test('Sello Studio: los adornos con su dibujo y su nombre (D117)', { skip: !hayConfiguracion() && 'Sin app/.env.local: prueba bloqueada, no fallida.' }, async (t) => {
  let nav, html;

  await t.test('1. cada opción de las listas de adornos lleva su dibujo del catálogo, para enseñarlo junto a su nombre', async () => {
    nav = navegador();
    assert.equal((await nav.enviar('/entrar', { usuario: A.usuario, password })).estado, 302);
    const r = await nav.pedir('/studio/sellos/nuevo');
    assert.equal(r.estado, 200);
    html = r.html;
    for (const m of MOTIVOS) {
      const opcion = new RegExp(`<option value="${m.id}" data-icono="${escapar(m.icono)}"(?: selected)?>${escapar(m.texto)}</option>`, 'g');
      assert.equal(html.match(opcion)?.length ?? 0, MAX_MOTIVOS, `«${m.texto}» con su dibujo en las ${MAX_MOTIVOS} listas`);
    }
    // El adorno elegido sigue marcado (el sello nuevo empieza con un corazón).
    assert.match(html, /<option value="corazon" data-icono="[^"]+" selected>Corazón<\/option>/);
  });

  await t.test('2. la página carga sello-adornos.js antes que sello.js (las casillas existen ya cuando sello.js empieza)', async () => {
    assert.match(html, /<script src="\/js\/sello-adornos\.js" defer><\/script>[\s\S]*<script src="\/js\/sello\.js" defer><\/script>/);
  });

  await t.test('3. los dibujos de los adornos se sirven como imágenes SVG', async () => {
    for (const m of MOTIVOS) {
      const r = await nav.pedir(m.icono);
      assert.equal(r.estado, 200, m.icono);
      assert.match(r.tipo, /image\/svg\+xml/, m.icono);
    }
  });

  await t.test('4. el script cambia cada lista por casillas con el mismo nombre de campo, y sin lista no hace nada', async () => {
    const script = await readFile(new URL('../public/js/sello-adornos.js', import.meta.url), 'utf8');
    assert.match(script, /select\[name\^="motivo"\]/, 'busca las listas de adornos');
    assert.match(script, /type = 'radio'/, 'casillas (como los colores)');
    assert.match(script, /\.name = lista\.name/, 'el mismo campo: se envía lo mismo que con la lista');
    assert.match(script, /kme:restaurado/, 'se vuelve a pintar al recuperar el sello a medias');
    assert.doesNotMatch(script, /innerHTML/, 'los nombres se ponen como texto');
  });
});
