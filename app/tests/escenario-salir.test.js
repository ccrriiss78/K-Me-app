// Salir de una clase a medias (la autora, 29/11: «mientras hago las clases… podría surgir las ganas de
// abandonar a mitad; debería haber un botón de volver a Mi escenario»). En cada pregunta (al empezar, tras
// fallar y tras acertar) hay «Salir a Hangul Live», con la nota de que los aciertos se guardan; y es verdad:
// al volver, la clase sale «En curso» y sigue en la pregunta pendiente. Necesitan app/.env.local.

import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { buscarReto } from '../src/catalogos/hangul-live.js';

let servidor, base, cerrarPool, consulta;
const sufijo = crypto.randomBytes(4).toString('hex');
const password = 'Prueba-' + crypto.randomBytes(6).toString('hex');
const A = { usuario: `test_${sufijo}_sal`, alias: `fan_${sufijo}_sal` };
const RETO = buscarReto('hangul-live-001');
const PREGUNTA = (n) => `/escenario/hangul-live-001/preguntas/${n}`;
const SALIR = '<a class="boton boton--enlace boton--secundario reto-salir__boton" href="/connect/hangul">Salir a Hangul Live</a>';
const NOTA = 'Tus aciertos se guardan: al volver, sigues donde lo dejaste.';

function hayConfiguracion() {
  return ['PGHOST', 'PGDATABASE', 'PGUSER', 'PGPASSWORD', 'SESSION_SECRET']
    .every((k) => process.env[k] && !process.env[k].startsWith('CAMBIAR_POR'));
}
function navegador() {
  let cookie = '';
  async function pedir(ruta, { metodo = 'GET', datos } = {}) {
    const res = await fetch(base + ruta, { method: metodo, redirect: 'manual', headers: { cookie, ...(datos ? { 'content-type': 'application/x-www-form-urlencoded' } : {}) }, body: datos ? new URLSearchParams(datos).toString() : undefined });
    const c = res.headers.get('set-cookie'); if (c) cookie = c.split(';')[0];
    return { estado: res.status, html: await res.text() };
  }
  const token = async () => /name="_csrf" value="([a-f0-9]+)"/.exec((await pedir(cookie ? '/mi-kme' : '/entrar')).html)[1];
  return { pedir, enviar: async (ruta, datos = {}) => pedir(ruta, { metodo: 'POST', datos: { _csrf: await token(), ...datos } }) };
}
const texto = (html) => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');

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

test('Salir de una clase a medias', { skip: !hayConfiguracion() && 'falta app/.env.local' }, async (t) => {
  const nav = navegador();
  assert.equal((await nav.enviar('/entrar', { usuario: A.usuario, password })).estado, 302);
  const p1 = RETO.preguntas[0], p2 = RETO.preguntas[1];
  const mal = p1.opciones.find((o) => o !== p1.respuesta);

  await t.test('en una pregunta, al empezar: «Salir a Hangul Live» y que los aciertos se guardan', async () => {
    const r = await nav.pedir(PREGUNTA(1));
    assert.ok(r.html.includes(SALIR));
    assert.ok(texto(r.html).includes(NOTA));
  });

  await t.test('también tras fallar y tras acertar', async () => {
    const fallo = await nav.enviar(PREGUNTA(1), { respuesta: mal });
    assert.ok(fallo.html.includes(SALIR), 'tras fallar');
    const acierto = await nav.enviar(PREGUNTA(1), { respuesta: p1.respuesta });
    assert.ok(acierto.html.includes(SALIR), 'tras acertar');
  });

  await t.test('al salir y volver, la clase sigue «En curso» y continúa en la pregunta pendiente', async () => {
    const escenario = (await nav.pedir('/connect/hangul')).html;
    assert.match(escenario, /setlist__tema--en-curso" data-reto="hangul-live-001"/);
    assert.ok(texto(escenario).includes('1 de 3 preguntas acertadas'));
    assert.match((await nav.pedir('/escenario/hangul-live-001')).html, new RegExp(`href="${PREGUNTA(p2.numero)}">Seguir con las preguntas</a>`));
  });
});
