// «K-ME · TÚ DECIDES» (D120, encargo de la autora del 29/11): K-ME PRINT · Compra integrada entra y FAN
// EVENTS sale de la votación (los encuentros ya existen en Mi escenario: Primer Encore y «Luces que nos
// unen»). Sus votos se conservan con su significado (migración 016: votos_tu_decides_retirados) y nunca se
// convierten en votos por la impresión; no cuentan en los resultados; quien votó FAN EVENTS lo lee y puede
// elegir una propuesta activa. Un voto activo por cuenta, que se cambia, con y sin JavaScript.
// Las primeras pruebas no necesitan base de datos. Desde app/:  npm test

import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { readFileSync } from 'node:fs';
import { PROPUESTAS, RETIRADAS, porcentajes, esPropuesta } from '../src/catalogos/tu-decides.js';

const leer = (ruta) => readFileSync(new URL(ruta, import.meta.url), 'utf8');

test('FAN EVENTS, retirada con su significado original; K-ME PRINT explica el encargo sin una nota repetida', () => {
  assert.deepEqual(RETIRADAS.map((p) => [p.id, p.titulo, p.texto]), [['fan-events', 'FAN EVENTS', 'Participa en eventos colectivos, aporta energía al escenario y consigue recuerdos exclusivos.']]);
  assert.match(RETIRADAS[0].motivo, /Mi escenario/);
  assert.equal(esPropuesta('fan-events'), false, 'no se puede votar');
  assert.ok(!PROPUESTAS.some((p) => p.id === 'fan-events'), 'su id no se reutiliza');
  const print = PROPUESTAS.find((p) => p.id === 'kme-print');
  assert.equal(print.texto, 'Encarga productos con tu avatar y tu sello desde K-ME y recíbelos en casa.');
  assert.equal(print.nota, undefined, 'sin la aclaración adicional que la autora ha retirado');
  assert.notEqual(leer(`../public${print.icono}`), leer('../public/img/tu-decides/tu-decides-fan-events.svg'), 'un icono propio, no el de los eventos');
});

test('los votos retirados no cuentan en los porcentajes', () => {
  assert.deepEqual(porcentajes({ exchange: 1, 'fan-events': 3 }), { exchange: 100, 'my-stage': 0, 'kme-print': 0 });
  assert.deepEqual(porcentajes({ 'fan-events': 3 }), { exchange: 0, 'my-stage': 0, 'kme-print': 0 }, 'sin votos activos, todo a 0');
});

test('la migración 016 guarda los votos de FAN EVENTS aparte, sin convertirlos, y deja votar K-ME PRINT', () => {
  const sql = leer('../db/migrations/016_tu_decides_print.sql');
  assert.match(sql, /CREATE TABLE IF NOT EXISTS votos_tu_decides_retirados/);
  assert.match(sql, /INSERT INTO votos_tu_decides_retirados \(id_usuario, propuesta, votado_en\)\s+SELECT id_usuario, propuesta, votado_en FROM votos_tu_decides WHERE propuesta = 'fan-events'/);
  assert.match(sql, /DELETE FROM votos_tu_decides WHERE propuesta = 'fan-events'/);
  assert.match(sql, /CHECK \(propuesta IN \('exchange', 'my-stage', 'kme-print'\)\)/);
  assert.doesNotMatch(sql, /UPDATE\s+votos_tu_decides/i, 'nunca cambia el significado de un voto');
});

// Con base de datos.
let servidor, base, cerrarPool, consulta;
const sufijo = crypto.randomBytes(4).toString('hex');
const password = 'Prueba-' + crypto.randomBytes(6).toString('hex');
const D = { usuario: `test_${sufijo}_tdr`, alias: `fan_${sufijo}_tdr` };
const hayConfiguracion = () => ['PGHOST', 'PGDATABASE', 'PGUSER', 'PGPASSWORD', 'SESSION_SECRET'].every((k) => process.env[k] && !process.env[k].startsWith('CAMBIAR_POR'));

function navegador() {
  let cookie = '';
  async function pedir(ruta, { metodo = 'GET', datos, json } = {}) {
    const res = await fetch(base + ruta, { method: metodo, redirect: 'manual', headers: { cookie, ...(datos ? { 'content-type': 'application/x-www-form-urlencoded' } : {}), ...(json ? { accept: 'application/json' } : {}) }, body: datos ? new URLSearchParams(datos).toString() : undefined });
    const c = res.headers.get('set-cookie'); if (c) cookie = c.split(';')[0];
    return { estado: res.status, destino: res.headers.get('location'), html: await res.text() };
  }
  const token = async () => /name="_csrf" value="([a-f0-9]+)"/.exec((await pedir(cookie ? '/mi-kme' : '/entrar')).html)[1];
  return { pedir, enviar: async (ruta, datos = {}, op = {}) => pedir(ruta, { metodo: 'POST', datos: { _csrf: await token(), ...datos }, ...op }) };
}
const texto = (html) => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
const bloque = (html) => /<section class="tu-decides"[\s\S]*?<!-- fin tu-decides -->/.exec(html)?.[0] ?? '';

before(async () => {
  if (!hayConfiguracion()) return;
  const { crearApp } = await import('../src/app.js');
  ({ cerrarPool, consulta } = await import('../src/config/db.js'));
  const { crearCuenta } = await import('../src/services/authService.js');
  D.id = (await crearCuenta({ ...D, password })).id;
  const { app } = crearApp();
  await new Promise((ok) => { servidor = app.listen(0, '127.0.0.1', ok); });
  base = `http://127.0.0.1:${servidor.address().port}`;
});
after(async () => {
  if (!servidor) return;
  try {
    await consulta(`DELETE FROM sesiones WHERE sess->>'usuarioId' = $1`, [String(D.id)]);
    await consulta('DELETE FROM usuarios WHERE usuario = $1', [D.usuario]); // con sus votos, también los retirados
  } finally { await new Promise((ok) => servidor.close(ok)); await cerrarPool(); }
});

test('TÚ DECIDES sin FAN EVENTS', { skip: !hayConfiguracion() && 'falta app/.env.local' }, async (t) => {
  const nav = navegador();
  assert.equal((await nav.enviar('/entrar', { usuario: D.usuario, password })).estado, 302);
  const activo = async () => (await consulta('SELECT propuesta FROM votos_tu_decides WHERE id_usuario = $1', [D.id])).rows.map((f) => f.propuesta);
  const retirados = async () => (await consulta('SELECT propuesta FROM votos_tu_decides_retirados WHERE id_usuario = $1', [D.id])).rows.map((f) => f.propuesta);

  await t.test('la base de datos ya no admite votos nuevos por FAN EVENTS', async () => {
    await assert.rejects(consulta(`INSERT INTO votos_tu_decides (id_usuario, propuesta) VALUES ($1, 'fan-events')`, [D.id]));
    assert.deepEqual(await activo(), []);
  });

  await t.test('quien votó FAN EVENTS lo lee, sin voto activo ni resultados, y elige otra; su voto antiguo sigue siendo de FAN EVENTS', async () => {
    await consulta(`INSERT INTO votos_tu_decides_retirados (id_usuario, propuesta, votado_en) VALUES ($1, 'fan-events', now() - interval '2 days')`, [D.id]);
    let b = bloque((await nav.pedir('/mi-kme')).html);
    assert.ok(texto(b).includes('Votaste por FAN EVENTS, que ya no está en la votación'), 'la explicación');
    assert.ok(texto(b).includes('Mi escenario'));
    assert.doesNotMatch(b, /checked/, 'sin voto activo');
    assert.doesNotMatch(b, /data-porcentaje/, 'sin resultados hasta que vote');
    assert.equal((b.match(/Propuesta futura/g) ?? []).length, 3, 'las tres activas');
    assert.ok(texto(b).includes('K-ME PRINT · Compra integrada'));
    assert.ok(texto(b).includes('Encarga productos con tu avatar y tu sello desde K-ME y recíbelos en casa.'));
    assert.equal((await nav.enviar('/tu-decides', { propuesta: 'kme-print' })).estado, 302);
    assert.deepEqual(await activo(), ['kme-print']);
    assert.deepEqual(await retirados(), ['fan-events'], 'nunca se convierte en un voto por la impresión');
    b = bloque((await nav.pedir('/mi-kme')).html);
    assert.doesNotMatch(texto(b), /Votaste por FAN EVENTS/, 'con un voto activo, ya no hace falta');
    assert.match(b, /value="kme-print" required checked/);
  });

  await t.test('los resultados cuentan solo los votos activos', async () => {
    const { rows: [f] } = await consulta(`SELECT count(*)::int AS n FROM votos_tu_decides WHERE propuesta IN ('exchange', 'my-stage', 'kme-print')`);
    // Desde D129 (con permiso de la autora): «Resultados de todos los fans: N votos.».
    const total = Number(/Resultados de todos los fans: (\d+) votos?/.exec(texto(bloque((await nav.pedir('/mi-kme')).html)))?.[1]);
    assert.equal(total, f.n, 'el total, sin los retirados');
  });

  await t.test('con JavaScript, cambiar el voto sigue sin recargar', async () => {
    const r = await nav.enviar('/tu-decides', { propuesta: 'my-stage' }, { json: true });
    assert.equal(r.estado, 200);
    assert.deepEqual(await activo(), ['my-stage']);
    assert.ok(texto(JSON.parse(r.html).html).includes('K-ME PRINT'));
  });
});
