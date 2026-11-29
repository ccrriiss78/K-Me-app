// El color propio de cada accesorio de Colección «K» en el servidor (E0115):
// - un avatar se guarda con «coloresAccesorio» y, al volver a abrirlo, sigue igual;
// - solo valen piezas recoloreables y colores de la paleta única: lo demás, 400 «Esa opción no existe.»;
// - un avatar guardado antes del campo se abre igual, con el mapa vacío;
// - el dibujo del servidor (sellos, Connect, Mi K-ME) lleva el color elegido;
// - otra cuenta no ve ni cambia tus colores (los avatares ya son de cada cuenta).
// Necesitan app/.env.local. Ejecutar desde app/:  npm test

import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { recetaPorDefecto, dibujarAvatar } from '../src/services/avatarCatalogo.js';
import { leerReceta } from '../src/services/avatarService.js';

let servidor, base, cerrarPool, consulta;
const sufijo = crypto.randomBytes(4).toString('hex');
const password = 'Prueba-' + crypto.randomBytes(6).toString('hex');
const A = { usuario: `test_${sufijo}_cla`, alias: `fan_${sufijo}_cla` };
const B = { usuario: `test_${sufijo}_clb`, alias: `fan_${sufijo}_clb` };
const LAZO = 'collage-k06-lazo-saten', BOLSO = 'collage-k06-bolso-encore'; // Spotlight: gratis, sin canje
const AZUL = '#2457d6', CARMIN = '#b5122e';

function hayConfiguracion() {
  return ['PGHOST', 'PGDATABASE', 'PGUSER', 'PGPASSWORD', 'SESSION_SECRET']
    .every((k) => process.env[k] && !process.env[k].startsWith('CAMBIAR_POR'));
}
function navegador() {
  let cookie = '';
  async function pedir(ruta, { metodo = 'GET', json, aceptar, datos } = {}) {
    const tipo = json ? { 'content-type': 'application/json', accept: 'application/json' } : datos ? { 'content-type': 'application/x-www-form-urlencoded' } : aceptar ? { accept: aceptar } : {};
    const res = await fetch(base + ruta, { method: metodo, redirect: 'manual', headers: { cookie, ...tipo }, body: json ? JSON.stringify(json) : datos ? new URLSearchParams(datos).toString() : undefined });
    const c = res.headers.get('set-cookie'); if (c) cookie = c.split(';')[0];
    const html = await res.text();
    let cuerpo = null; try { cuerpo = JSON.parse(html); } catch { /* HTML */ }
    return { estado: res.status, html, cuerpo };
  }
  const token = async () => /name="_csrf" value="([a-f0-9]+)"/.exec((await pedir(cookie ? '/mi-kme' : '/entrar')).html)[1];
  return {
    pedir,
    enviar: async (ruta, d = {}) => pedir(ruta, { metodo: 'POST', datos: { _csrf: await token(), ...d } }),
    api: async (ruta, json) => pedir(ruta, { metodo: 'POST', json: { _csrf: await token(), ...json } }),
  };
}
async function entrar(c) { const n = navegador(); assert.equal((await n.enviar('/entrar', { usuario: c.usuario, password })).estado, 302); return n; }
const conColores = (colores) => ({ ...recetaPorDefecto(), accesorio: LAZO, accesoriosExtra: [BOLSO], coloresAccesorio: colores });

before(async () => {
  if (!hayConfiguracion()) return;
  const { crearApp } = await import('../src/app.js');
  ({ cerrarPool, consulta } = await import('../src/config/db.js'));
  const { crearCuenta } = await import('../src/services/authService.js');
  for (const c of [A, B]) c.id = (await crearCuenta({ ...c, password })).id;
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
  } finally { await new Promise((ok) => servidor.close(ok)); await cerrarPool(); }
});

test('La receta del servidor acepta un color por pieza recoloreable, de la paleta única, y rechaza lo demás', () => {
  assert.deepEqual(leerReceta(conColores({ [LAZO]: AZUL, [BOLSO]: CARMIN })).coloresAccesorio, { [LAZO]: AZUL, [BOLSO]: CARMIN });
  assert.deepEqual(leerReceta(conColores({})).coloresAccesorio, {});
  const sinCampo = recetaPorDefecto(); delete sinCampo.coloresAccesorio;
  assert.deepEqual(leerReceta(sinCampo).coloresAccesorio, {}, 'un avatar de antes queda con el mapa vacío');
  for (const malo of [{ [LAZO]: '#123456' }, { gafas: AZUL }, [AZUL], 'azul', { [LAZO]: 7 }]) {
    assert.throws(() => leerReceta(conColores(malo)), /OPCION_NO_VALIDA/, JSON.stringify(malo));
  }
});

test('El dibujo del servidor lleva el color elegido (sellos, Connect y Mi K-ME dibujan así)', () => {
  const sin = dibujarAvatar(conColores({}), { encuadre: 'cuerpo', alto: 200 });
  const con = dibujarAvatar(conColores({ [LAZO]: AZUL }), { encuadre: 'cuerpo', alto: 200 });
  assert.ok(!sin.includes(`"${AZUL}"`) || sin.split(AZUL).length < con.split(AZUL).length);
  assert.ok(con.split(`"${AZUL}"`).length > sin.split(`"${AZUL}"`).length, 'el lazo, azul');
});

test('Colores de los accesorios guardados en la cuenta', { skip: !hayConfiguracion() && 'falta app/.env.local' }, async (t) => {
  const navA = await entrar(A), navB = await entrar(B);
  let id;

  await t.test('se guarda un avatar con el lazo azul y el bolso carmín y, al volver, sigue igual', async () => {
    const r = await navA.api('/studio/avatares', { nombre: 'Colores', receta: conColores({ [LAZO]: AZUL, [BOLSO]: CARMIN }) });
    assert.equal(r.estado, 201);
    id = r.cuerpo.id;
    const vuelta = await navA.pedir(`/studio/avatares/${id}`, { aceptar: 'application/json' });
    assert.equal(vuelta.estado, 200);
    assert.deepEqual(vuelta.cuerpo.receta.coloresAccesorio, { [LAZO]: AZUL, [BOLSO]: CARMIN });
  });

  await t.test('un color que no es de la paleta o una pieza que no se recolorea: 400 «Esa opción no existe.» y no se guarda', async () => {
    for (const malo of [{ [LAZO]: '#123456' }, { gafas: AZUL }]) {
      const r = await navA.api('/studio/avatares', { nombre: 'Malo', receta: conColores(malo) });
      assert.equal(r.estado, 400, JSON.stringify(malo));
      assert.equal(r.cuerpo.error, 'Esa opción no existe.');
    }
    assert.equal((await consulta('SELECT count(*)::int AS n FROM avatares WHERE id_usuario = $1', [A.id])).rows[0].n, 1);
  });

  await t.test('otra cuenta no puede abrir ni cambiar ese avatar (404)', async () => {
    assert.equal((await navB.pedir(`/studio/avatares/${id}`, { aceptar: 'application/json' })).estado, 404);
    const r = await navB.api(`/studio/avatares/${id}`, { nombre: 'Ajeno', version: 1, receta: conColores({ [LAZO]: CARMIN }) });
    assert.equal(r.estado, 404);
    const guardada = (await consulta('SELECT composicion FROM avatares WHERE id = $1', [id])).rows[0].composicion;
    assert.deepEqual(guardada.coloresAccesorio, { [LAZO]: AZUL, [BOLSO]: CARMIN });
  });
});
