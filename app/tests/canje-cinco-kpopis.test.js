// Pruebas de los dos canjes de 5 Kpopis (entrega de ChatGPT `entrega-chatgpt-canje-5-kpopis-v1`, E0115):
// - Pin Mi Luz y Pulsera Primera Fila, al principio del catálogo, a 5 Kpopis exactos (el precio lo
//   pone el servidor: lo que mande el formulario no cuenta);
// - canjear uno deja el saldo en 0 y la pieza es de la cuenta: ya se puede guardar un avatar con
//   ella, con cualquier cuerpo; antes, no (403);
// - «Ya es tuyo», «Ya es tuya» o «Ya son tuyos», según la pieza, y un enlace para usarla en Avatar Studio;
// - si falta saldo, una ayuda con enlace a Mi escenario que solo promete lo que la cuenta puede ganar hoy
//   (una clase nueva, 20 Kpopis; un repaso, 5 Kpopis, una vez al día por clase);
// - dos canjes a la vez no cobran dos veces; otra cuenta no tiene lo que tú canjeas.
// Necesitan app/.env.local. Ejecutar desde app/:  npm test

import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { CANJE, textoTuyo } from '../src/catalogos/canje.js';
import { recetaPorDefecto, obtenerCatalogo } from '../src/services/avatarCatalogo.js';

let servidor, base, cerrarPool, consulta;
const sufijo = crypto.randomBytes(4).toString('hex');
const password = 'Prueba-' + crypto.randomBytes(6).toString('hex');
const A = { usuario: `test_${sufijo}_c5a`, alias: `fan_${sufijo}_c5a` }; // canjea el pin
const B = { usuario: `test_${sufijo}_c5b`, alias: `fan_${sufijo}_c5b` }; // otra cuenta; dos canjes a la vez
const C = { usuario: `test_${sufijo}_c5c`, alias: `fan_${sufijo}_c5c` }; // la ayuda según lo que puede ganar hoy
const PIN = 'collage-k-pin-mi-luz', PULSERA = 'collage-k-pulsera-primera-fila';
const AYUDA_REPASO = 'Un repaso completado puede darte 5 Kpopis, una vez al día por clase.';
const AYUDA_CLASE = 'Completa una clase nueva de Hangul Live: la primera vez te da 20 Kpopis.';

function hayConfiguracion() {
  return ['PGHOST', 'PGDATABASE', 'PGUSER', 'PGPASSWORD', 'SESSION_SECRET']
    .every((k) => process.env[k] && !process.env[k].startsWith('CAMBIAR_POR'));
}
function navegador() {
  let cookie = '';
  async function pedir(ruta, { metodo = 'GET', datos, json, aceptar } = {}) {
    const tipo = json ? { 'content-type': 'application/json', accept: 'application/json' } : datos ? { 'content-type': 'application/x-www-form-urlencoded' } : aceptar ? { accept: aceptar } : {};
    const res = await fetch(base + ruta, { method: metodo, redirect: 'manual', headers: { cookie, ...tipo }, body: json ? JSON.stringify(json) : datos ? new URLSearchParams(datos).toString() : undefined });
    const c = res.headers.get('set-cookie'); if (c) cookie = c.split(';')[0];
    const html = await res.text();
    let cuerpo = null; try { cuerpo = JSON.parse(html); } catch { /* HTML */ }
    return { estado: res.status, destino: res.headers.get('location'), html, cuerpo };
  }
  const token = async () => /name="_csrf" value="([a-f0-9]+)"/.exec((await pedir(cookie ? '/mi-kme' : '/entrar')).html)[1];
  return {
    pedir,
    enviar: async (ruta, datos = {}) => pedir(ruta, { metodo: 'POST', datos: { _csrf: await token(), ...datos } }),
    api: async (ruta, json) => pedir(ruta, { metodo: 'POST', json: { _csrf: await token(), ...json } }),
  };
}
async function entrar(cuenta) { const n = navegador(); assert.equal((await n.enviar('/entrar', { usuario: cuenta.usuario, password })).estado, 302); return n; }
const texto = (html) => html.replace(/<(script|style)[\s\S]*?<\/\1>/g, '').replace(/<[^>]+>/g, '').replace(/&#34;|&quot;/g, '"').replace(/\s+/g, ' ');
const saldo = async (id) => (await consulta('SELECT COALESCE(SUM(cantidad),0)::int AS n FROM kpopis_movimientos WHERE id_usuario = $1', [id])).rows[0].n;
const piezas = async (id) => (await consulta('SELECT id_familia FROM piezas_usuario WHERE id_usuario = $1 ORDER BY id_familia', [id])).rows.map((f) => f.id_familia);
// Kpopis para una cuenta ficticia de prueba (como en canje.test.js), sin pasar por las clases.
const dar = (id, cantidad, clave) => consulta('INSERT INTO kpopis_movimientos (id_usuario, cantidad, clave) VALUES ($1, $2, $3)', [id, cantidad, clave]);
const conAccesorio = (cuerpo, accesorio) => ({ ...recetaPorDefecto(), cuerpo, accesorio, accesoriosExtra: [] });
const tarjeta = (html, familia) => new RegExp(`<li class="pieza-k" data-pieza="${familia}"[\\s\\S]*?</li>`).exec(html)?.[0] ?? '';
const hoy = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Madrid', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());

before(async () => {
  if (!hayConfiguracion()) return;
  const { crearApp } = await import('../src/app.js');
  ({ cerrarPool, consulta } = await import('../src/config/db.js'));
  const { crearCuenta } = await import('../src/services/authService.js');
  for (const c of [A, B, C]) c.id = (await crearCuenta({ ...c, password })).id;
  const { app } = crearApp();
  await new Promise((ok) => { servidor = app.listen(0, '127.0.0.1', ok); });
  base = `http://127.0.0.1:${servidor.address().port}`;
});
after(async () => {
  if (!servidor) return;
  try {
    const usuarios = [A.usuario, B.usuario, C.usuario];
    await consulta(`DELETE FROM sesiones WHERE sess->>'usuarioId' IN (SELECT id::text FROM usuarios WHERE usuario = ANY($1))`, [usuarios]);
    await consulta('DELETE FROM usuarios WHERE usuario = ANY($1)', [usuarios]);
  } finally { await new Promise((ok) => servidor.close(ok)); await cerrarPool(); }
});

test('Pin Mi Luz y Pulsera Primera Fila, los primeros del catálogo de canje, a 5 Kpopis; las demás piezas siguen igual', () => {
  assert.deepEqual(CANJE.slice(0, 2).map((p) => [p.familia, p.nombre, p.ruta, p.precio]), [
    [PIN, 'Pin Mi Luz', 'accesorio', 5],
    [PULSERA, 'Pulsera Primera Fila', 'accesorio', 5],
  ]);
  assert.equal(CANJE.length, 10);
  const c = obtenerCatalogo();
  for (const familia of [PIN, PULSERA]) assert.equal(c.piezas('accesorio').filter((x) => x.id === familia).length, 1, `${familia} está en el editor`);
});

test('Cada pieza dice que ya es tuya con su género: «Ya es tuyo», «Ya es tuya» o «Ya son tuyos»', () => {
  const por = (f) => textoTuyo(CANJE.find((p) => p.familia === f));
  assert.equal(por(PIN), 'Ya es tuyo');
  assert.equal(por(PULSERA), 'Ya es tuya');
  assert.equal(por('collage-top-lentejuelas'), 'Ya es tuyo');
  assert.equal(por('collage-k-falda-saten'), 'Ya es tuya');
  assert.equal(por('collage-k-pendientes-cometa'), 'Ya son tuyos');
  for (const p of CANJE) assert.match(textoTuyo(p), /^Ya (es tuy[oa]|son tuy[oa]s)$/, p.familia);
});

test('Canjes de 5 Kpopis', { skip: !hayConfiguracion() && 'falta app/.env.local' }, async (t) => {
  const navA = await entrar(A), navB = await entrar(B), navC = await entrar(C);

  await t.test('el catálogo empieza por Pin Mi Luz y Pulsera Primera Fila, cada una con «5 Kpopis», su vista previa y «Canjear»', async () => {
    const r = await navA.pedir('/studio/coleccion-k');
    assert.equal(r.estado, 200);
    assert.deepEqual([...r.html.matchAll(/data-pieza="([\w-]+)"/g)].map((m) => m[1]).slice(0, 2), [PIN, PULSERA]);
    for (const familia of [PIN, PULSERA]) {
      const li = tarjeta(r.html, familia);
      assert.ok(texto(li).includes('5 Kpopis'), `${familia}: 5 Kpopis`);
      assert.match(li, /<svg/, `${familia}: vista previa`);
      assert.match(li, /<button type="submit" class="boton">Canjear<\/button>/);
    }
  });

  await t.test('sin Kpopis y sin clases hechas, la ayuda lleva a Mi escenario y solo promete la clase nueva (no un repaso)', async () => {
    const leido = texto((await navC.pedir('/studio/coleccion-k')).html);
    assert.ok(leido.includes(AYUDA_CLASE), 'la clase nueva');
    assert.ok(!leido.includes(AYUDA_REPASO), 'sin clases completadas, no hay repaso que prometer');
    assert.match((await navC.pedir('/studio/coleccion-k')).html, /<a class="enlace" href="\/connect\/hangul">Ir a Hangul Live<\/a>/);
  });

  await t.test('con una clase hecha y su repaso de hoy sin cobrar, promete el repaso; cobrado, ya no', async () => {
    for (const [n, r] of [[1, 'annyeonghaseyo'], [2, 'gomawoyo'], [3, 'paiting']]) await navC.enviar(`/escenario/hangul-live-001/preguntas/${n}`, { respuesta: r });
    // Gasta los 20 Kpopis de la clase: vuelve a faltarle saldo.
    await dar(C.id, -20, 'prueba:gasto');
    let leido = texto((await navC.pedir('/studio/coleccion-k')).html);
    assert.ok(leido.includes(AYUDA_REPASO), 'el repaso de la 001, hoy, está por cobrar');
    assert.ok(leido.includes(AYUDA_CLASE), 'y quedan la 002 y la 003');
    await dar(C.id, 5, `repaso:hangul-live-001:${hoy}`);
    await dar(C.id, -5, 'prueba:gasto-repaso');
    leido = texto((await navC.pedir('/studio/coleccion-k')).html);
    assert.ok(!leido.includes(AYUDA_REPASO), 'el único repaso posible hoy ya está cobrado: no se promete');
  });

  await t.test('sin el pin, el servidor no deja guardar un avatar con él (403)', async () => {
    const r = await navA.api('/studio/avatares', { nombre: 'Con pin', receta: conAccesorio('relajado', PIN) });
    assert.equal(r.estado, 403);
  });

  await t.test('con 3 Kpopis no se canjea aunque el formulario diga «precio 0»: 400 «te faltan 2» y nada cambia', async () => {
    await dar(A.id, 3, 'prueba:saldo-3');
    const r = await navA.enviar('/studio/coleccion-k/canjear', { familia: PIN, precio: '0' });
    assert.equal(r.estado, 400);
    assert.ok(texto(r.html).includes('No tienes Kpopis suficientes: te faltan 2.'));
    assert.equal(await saldo(A.id), 3);
    assert.deepEqual(await piezas(A.id), []);
  });

  await t.test('con 5 Kpopis, canjear el pin cobra 5 exactos (aunque el formulario diga otra cosa), el saldo queda en 0 y el pin es tuyo', async () => {
    await dar(A.id, 2, 'prueba:saldo-5');
    const r = await navA.enviar('/studio/coleccion-k/canjear', { familia: PIN, precio: '1' });
    assert.equal(r.estado, 200);
    assert.ok(texto(r.html).includes('¡Canjeado! Ya tienes Pin Mi Luz.'));
    assert.equal(await saldo(A.id), 0);
    assert.deepEqual(await piezas(A.id), [PIN]);
    const li = tarjeta(r.html, PIN);
    assert.ok(texto(li).includes('Ya es tuyo'), '«Ya es tuyo»');
    assert.match(li, /<a class="enlace pieza-k__usar" href="\/studio\/avatares\/nuevo">Usar en Avatar Studio<\/a>/);
    assert.doesNotMatch(li, /Canjear<\/button>/, 'sin botón de canjear');
  });

  await t.test('una compra vale para los tres cuerpos: se guardan avatares con el pin y cualquier cuerpo, y siguen ahí al volver', async () => {
    for (const cuerpo of ['relajado', 'recto', 'amplio']) {
      const r = await navA.api('/studio/avatares', { nombre: `Pin ${cuerpo}`, receta: conAccesorio(cuerpo, PIN) });
      assert.equal(r.estado, 201, cuerpo);
      // Al volver, el editor pide el avatar guardado (JSON): lleva el pin y el cuerpo elegido.
      const abierto = await navA.pedir(`/studio/avatares/${r.cuerpo.id}`, { aceptar: 'application/json' });
      assert.equal(abierto.estado, 200);
      const guardado = abierto.cuerpo;
      assert.equal(guardado.receta.accesorio, PIN, `${cuerpo}: el pin sigue puesto`);
      assert.equal(guardado.receta.cuerpo, cuerpo);
    }
    assert.equal(await saldo(A.id), 0, 'no cobra otra vez por cada avatar');
    const guardados = (await consulta('SELECT composicion FROM avatares WHERE id_usuario = $1', [A.id])).rows;
    assert.equal(guardados.filter((f) => f.composicion.accesorio === PIN).length, 3);
  });

  await t.test('dos canjes a la vez de la pulsera con 5 Kpopis: solo uno se cobra y el saldo no queda en negativo', async () => {
    await dar(B.id, 5, 'prueba:saldo-b');
    await Promise.all([navB.enviar('/studio/coleccion-k/canjear', { familia: PULSERA }), navB.enviar('/studio/coleccion-k/canjear', { familia: PULSERA })]);
    assert.equal(await saldo(B.id), 0);
    assert.deepEqual(await piezas(B.id), [PULSERA]);
    assert.ok(texto(tarjeta((await navB.pedir('/studio/coleccion-k')).html, PULSERA)).includes('Ya es tuya'));
  });

  await t.test('otra cuenta no tiene lo que tú canjeas: B no puede guardar el pin de A; A no tiene la pulsera de B', async () => {
    assert.equal((await navB.api('/studio/avatares', { nombre: 'Pin ajeno', receta: conAccesorio('recto', PIN) })).estado, 403);
    assert.equal((await navA.api('/studio/avatares', { nombre: 'Pulsera ajena', receta: conAccesorio('recto', PULSERA) })).estado, 403);
  });
});
