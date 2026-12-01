// «K-ME · TÚ DECIDES»: un único voto por cuenta, también al repetirlo, y una votación que se entiende
// (D129, E0129). La autora: «Selecciona una propuesta y pulsa el botón. Al volver a guardar esa misma
// propuesta ya seleccionada, ve que su porcentaje baja al 50 % y ese porcentaje pasa a otra. El
// funcionamiento resulta confuso».
// Reproducido en Chrome con cuentas ficticias (E0129): el servidor guarda bien un voto por cuenta y
// repetirlo no cambia nada; el 50 % salía de los votos de otras cuentas (los porcentajes son de todos los
// fans), que la página solo enseña al guardar. Lo que sí fallaba: tras marcar otra tarjeta sin guardar,
// al volver con «Atrás» el navegador recuperaba esa tarjeta marcada, distinta del voto guardado. Y los
// textos no decían que los resultados son de todos los fans.
// - Los escenarios del encargo, con cuentas ficticias. La base de datos local tiene votos reales, que no
//   se borran: el recuento «aislado» se calcula solo con las cuentas de esta prueba, con la misma función
//   de porcentajes que usa el servidor, y la página se compara con el recuento de todos en ese momento.
// - La ayuda, «Guardar mi voto», «¡Voto guardado!» y «Resultados de todos los fans», sin repetir
//   explicaciones; el formulario sin autocompletar y con el voto guardado, para que el script distinga
//   elegir de guardar.
// Las primeras pruebas no necesitan base de datos; las demás, sí (app/.env.local). Desde app/:  npm test

import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { readFile } from 'node:fs/promises';
import ejs from 'ejs';
import { PROPUESTAS, porcentajes } from '../src/catalogos/tu-decides.js';

const VISTA = new URL('../src/views/_tu-decides.ejs', import.meta.url);
const SCRIPT = new URL('../public/js/tu-decides.js', import.meta.url);
let servidor, base, cerrarPool, consulta;
const sufijo = crypto.randomBytes(4).toString('hex');
const password = 'Prueba-' + crypto.randomBytes(6).toString('hex');
const A = { usuario: `test_${sufijo}_uva`, alias: `fan_${sufijo}_uva` };
const B = { usuario: `test_${sufijo}_uvb`, alias: `fan_${sufijo}_uvb` };
const hayConfiguracion = () => ['PGHOST', 'PGDATABASE', 'PGUSER', 'PGPASSWORD', 'SESSION_SECRET']
  .every((k) => process.env[k] && !process.env[k].startsWith('CAMBIAR_POR'));

const bloque = (html) => /<section[^>]*id="tu-decides"[\s\S]*?<\/section>\s*<!-- fin tu-decides -->/.exec(html)?.[0] ?? '';
const texto = (html) => html.replace(/<[^>]+>/g, ' ').replace(/&#34;|&quot;/g, '"').replace(/&#39;/g, "'").replace(/\s+/g, ' ');
const elegida = (html) => /<input[^>]*name="propuesta"[^>]*value="([\w-]+)"[^>]*checked/.exec(bloque(html))?.[1] ?? null;
// Lo que enseña el bloque: el porcentaje de cada propuesta y el total.
const porcentajesEnPagina = (html) => Object.fromEntries([...bloque(html).matchAll(/data-porcentaje="([\w-]+)"[\s\S]*?(\d+) %/g)].map((m) => [m[1], Number(m[2])]));
const totalEnPagina = (html) => Number(/Resultados de todos los fans: (\d+) votos?\./.exec(texto(bloque(html)))?.[1]);

// Pinta la vista parcial con datos de mentira (sin base de datos).
async function pintar(tuDecides) {
  const plantilla = await readFile(VISTA, 'utf8');
  return ejs.render(plantilla, { tuDecides, csrfToken: 'ficticio' });
}
const datos = ({ miVoto = null, total = 0, guardado = false } = {}) => ({
  miVoto, conResultados: Boolean(miVoto), total, guardado, votoRetirado: null,
  propuestas: PROPUESTAS.map((p) => ({ ...p, elegida: p.id === miVoto, porcentaje: p.id === miVoto ? 100 : 0 })),
});

test('Los escenarios del encargo, con la función del servidor: una cuenta en A, 100 %; dos en A y B, 50 y 50; las dos en B, 100 %', () => {
  assert.deepEqual(porcentajes({ exchange: 1 }), { exchange: 100, 'my-stage': 0, 'kme-print': 0 });
  assert.deepEqual(porcentajes({ exchange: 1, 'my-stage': 1 }), { exchange: 50, 'my-stage': 50, 'kme-print': 0 });
  assert.deepEqual(porcentajes({ 'my-stage': 2 }), { exchange: 0, 'my-stage': 100, 'kme-print': 0 });
});

test('La vista: la ayuda junto a las propuestas, «Guardar mi voto», «¡Voto guardado!» y «Resultados de todos los fans» con el total, sin repetir explicaciones', async () => {
  const conVoto = await pintar(datos({ miVoto: 'exchange', total: 3, guardado: true }));
  const leido = texto(bloque(conVoto));
  assert.match(conVoto, /<legend class="tu-decides__ayuda">Elige qué funcionalidad quieres primero\. Puedes cambiar tu voto cuando quieras\.<\/legend>/, 'la ayuda, como nombre del grupo de tarjetas');
  assert.match(conVoto, /<button type="submit" class="boton">Guardar mi voto<\/button>/);
  assert.doesNotMatch(conVoto, /¡Esta es mi favorita!/);
  assert.match(conVoto, /<p class="tu-decides__aviso" role="status">¡Voto guardado!<\/p>/, 'la confirmación, sin repetir lo que ya dice la ayuda');
  assert.match(leido, /Resultados de todos los fans: 3 votos\. Nadie ve quién vota qué\./);
  assert.equal((leido.match(/cambiar tu voto|cambiarlo/g) ?? []).length, 1, 'que se puede cambiar, una sola vez');
  assert.match(texto(bloque(await pintar(datos({ miVoto: 'kme-print', total: 1 })))), /Resultados de todos los fans: 1 voto\./, 'en singular');
  // Antes de votar, sin resultados.
  const sinVoto = await pintar(datos());
  assert.doesNotMatch(sinVoto, /data-porcentaje|Resultados de todos los fans/);
  assert.doesNotMatch(sinVoto, /¡Voto guardado!/);
});

test('El formulario: sin autocompletar (el navegador no recupera una tarjeta sin guardar) y con el voto guardado, para distinguir elegir de guardar', async () => {
  const conVoto = await pintar(datos({ miVoto: 'my-stage', total: 2 }));
  assert.match(conVoto, /<form method="post" action="\/tu-decides" class="tu-decides__formulario" autocomplete="off" data-voto-guardado="my-stage">/);
  assert.equal(elegida(conVoto), 'my-stage', 'la tarjeta marcada es la del voto guardado');
  assert.match(await pintar(datos()), /data-voto-guardado=""/, 'sin voto, vacío');
});

test('El script: al volver a la página (también con «Atrás»), la tarjeta marcada es la del voto guardado; elegir otra lo dice; un envío cada vez', async () => {
  const js = await readFile(SCRIPT, 'utf8');
  assert.match(js, /addEventListener\('pageshow'/, 'al volver a la página');
  assert.match(js, /\.reset\(\)/, 'el formulario vuelve a lo que pintó el servidor: el voto guardado');
  assert.match(js, /dataset\.votoGuardado/, 'compara con el voto guardado');
  assert.match(js, /addEventListener\('change'/, 'al elegir otra tarjeta');
  assert.ok(js.includes('Sin guardar: pulsa «Guardar mi voto».'), 'elegir no es guardar: lo dice');
  assert.match(js, /if \(enviando\) return;/, 'un envío cada vez, también si llegan dos seguidos');
  assert.doesNotMatch(js, /porcentaje\s*=|style\.width\s*=/, 'nada de porcentajes calculados en el navegador: los da el servidor');
});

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

function navegador() {
  let cookie = '';
  async function pedir(ruta, { metodo = 'GET', datos: campos, json = false } = {}) {
    const res = await fetch(base + ruta, { method: metodo, redirect: 'manual', headers: { cookie, ...(campos ? { 'content-type': 'application/x-www-form-urlencoded' } : {}), ...(json ? { accept: 'application/json' } : {}) }, body: campos ? new URLSearchParams(campos).toString() : undefined });
    const c = res.headers.get('set-cookie'); if (c) cookie = c.split(';')[0];
    return { estado: res.status, destino: res.headers.get('location'), html: await res.text() };
  }
  const token = async () => /name="_csrf" value="([a-f0-9]+)"/.exec((await pedir(cookie ? '/mi-kme' : '/entrar')).html)[1];
  return {
    pedir, token,
    enviar: async (ruta, campos) => pedir(ruta, { metodo: 'POST', datos: { _csrf: await token(), ...campos } }),
    // Lo que hace el script de la página: el formulario de siempre, pidiendo JSON.
    votarJs: async (propuesta, _csrf) => {
      const r = await pedir('/tu-decides', { metodo: 'POST', datos: { _csrf: _csrf ?? await token(), propuesta }, json: true });
      return { estado: r.estado, html: r.estado === 200 ? JSON.parse(r.html).html : r.html };
    },
  };
}
async function entrar(cuenta) { const n = navegador(); assert.equal((await n.enviar('/entrar', { usuario: cuenta.usuario, password })).estado, 302); return n; }
const votosDe = async (id) => (await consulta('SELECT propuesta FROM votos_tu_decides WHERE id_usuario = $1', [id])).rows.map((f) => f.propuesta);
// El recuento de unas cuentas (las de la prueba) o el de todas.
async function recuento(ids) {
  const { rows } = ids
    ? await consulta('SELECT propuesta, COUNT(*)::int AS n FROM votos_tu_decides WHERE id_usuario = ANY($1) GROUP BY propuesta', [ids])
    : await consulta('SELECT propuesta, COUNT(*)::int AS n FROM votos_tu_decides GROUP BY propuesta');
  return Object.fromEntries(rows.map((f) => [f.propuesta, f.n]));
}
const totalDe = (r) => PROPUESTAS.reduce((s, p) => s + (r[p.id] ?? 0), 0);
// La página enseña los resultados de todos los fans en el momento de guardar. Otras pruebas pueden votar a
// la vez: vale el recuento de antes o el de después de la petición.
async function comprobarResultados(html, antes, despues) {
  const enPagina = { porcentajes: porcentajesEnPagina(html), total: totalEnPagina(html) };
  const posibles = [antes, despues].map((r) => ({ porcentajes: porcentajes(r), total: totalDe(r) }));
  assert.ok(posibles.some((p) => JSON.stringify(p) === JSON.stringify(enPagina)), `la página (${JSON.stringify(enPagina)}) enseña los resultados de todos los fans (${JSON.stringify(posibles)})`);
}

test('Un voto por cuenta, también al repetirlo: los escenarios del encargo', { skip: !hayConfiguracion() && 'falta app/.env.local' }, async (t) => {
  const navA = await entrar(A), navB = await entrar(B);
  const ids = () => [A.id, B.id];
  // Guarda con JavaScript y comprueba la página contra el recuento de todos.
  async function votarYComprobar(nav, propuesta) {
    const antes = await recuento();
    const r = await nav.votarJs(propuesta);
    const despues = await recuento();
    assert.equal(r.estado, 200);
    assert.equal(elegida(r.html), propuesta, 'la tarjeta marcada es la del voto guardado');
    assert.match(texto(bloque(r.html)), /¡Voto guardado!/);
    await comprobarResultados(r.html, antes, despues);
    return r.html;
  }

  await t.test('1. una cuenta elige A y guarda: un solo voto suyo; entre las cuentas de la prueba, A = 100 % y total 1', async () => {
    await votarYComprobar(navA, 'exchange');
    assert.deepEqual(await votosDe(A.id), ['exchange']);
    const aislado = await recuento(ids());
    assert.equal(totalDe(aislado), 1);
    assert.equal(porcentajes(aislado).exchange, 100);
  });

  await t.test('2. vuelve a guardar A varias veces, con y sin JavaScript: el mismo único voto; A = 100 % y total 1', async () => {
    for (let i = 0; i < 3; i++) await votarYComprobar(navA, 'exchange');
    for (let i = 0; i < 2; i++) assert.equal((await navA.enviar('/tu-decides', { propuesta: 'exchange' })).estado, 302);
    assert.deepEqual(await votosDe(A.id), ['exchange'], 'una sola fila, la misma');
    const aislado = await recuento(ids());
    assert.deepEqual({ total: totalDe(aislado), exchange: porcentajes(aislado).exchange }, { total: 1, exchange: 100 });
  });

  await t.test('3. cambia a B y guarda: B = 100 % y total 1; al recargar, B sigue marcada', async () => {
    await votarYComprobar(navA, 'my-stage');
    assert.deepEqual(await votosDe(A.id), ['my-stage']);
    const aislado = await recuento(ids());
    assert.deepEqual({ total: totalDe(aislado), 'my-stage': porcentajes(aislado)['my-stage'] }, { total: 1, 'my-stage': 100 });
    const recargada = (await navA.pedir('/mi-kme')).html;
    assert.equal(elegida(recargada), 'my-stage');
    assert.match(recargada, /data-voto-guardado="my-stage"/);
    assert.doesNotMatch(texto(bloque(recargada)), /¡Voto guardado!/, 'al recargar, sin la confirmación');
  });

  await t.test('4. dos cuentas en opciones distintas: 50 y 50, total 2; repetir el mismo voto de la primera lo mantiene', async () => {
    await votarYComprobar(navA, 'exchange');
    await votarYComprobar(navB, 'my-stage');
    let aislado = await recuento(ids());
    assert.deepEqual({ total: totalDe(aislado), ...porcentajes(aislado) }, { total: 2, exchange: 50, 'my-stage': 50, 'kme-print': 0 });
    for (let i = 0; i < 3; i++) await votarYComprobar(navA, 'exchange');
    aislado = await recuento(ids());
    assert.deepEqual({ total: totalDe(aislado), ...porcentajes(aislado) }, { total: 2, exchange: 50, 'my-stage': 50, 'kme-print': 0 });
  });

  await t.test('5. la primera pasa a la opción de la otra: 100 % en esa opción y total 2; el voto de la otra cuenta no cambia', async () => {
    await votarYComprobar(navA, 'my-stage');
    const aislado = await recuento(ids());
    assert.deepEqual({ total: totalDe(aislado), ...porcentajes(aislado) }, { total: 2, exchange: 0, 'my-stage': 100, 'kme-print': 0 });
    assert.deepEqual(await votosDe(B.id), ['my-stage'], 'el de B, el suyo');
    assert.equal(elegida((await navB.pedir('/mi-kme')).html), 'my-stage');
  });

  // Los diez envíos son iguales (envíos repetidos, como pide el encargo). Hasta E0150 alternaban dos
  // propuestas: el voto iba y venía en milisegundos y, como los archivos de tests se ejecutan a la vez, a
  // veces confundía la prueba 7 de tu-decides.test.js (cambiado con permiso de la autora).
  await t.test('6. diez envíos iguales a la vez de la misma cuenta: sigue habiendo un solo voto suyo', async () => {
    const _csrf = await navA.token();
    const respuestas = await Promise.all(Array.from({ length: 10 }, () => navA.votarJs('kme-print', _csrf)));
    assert.ok(respuestas.every((r) => r.estado === 200));
    const filas = await votosDe(A.id);
    assert.deepEqual(filas, ['kme-print'], 'una fila, la de la propuesta enviada');
    assert.equal(elegida((await navA.pedir('/mi-kme')).html), 'kme-print', 'la página marca el que quedó guardado');
    assert.equal(totalDe(await recuento(ids())), 2, 'entre las dos cuentas, dos votos');
  });

  await t.test('7. una propuesta que no existe: 400 y el voto no cambia; sin el token CSRF, 403', async () => {
    const guardado = await votosDe(A.id);
    const r = await navA.votarJs('fan-events');
    assert.equal(r.estado, 400);
    assert.deepEqual(JSON.parse(r.html), { error: 'Esa propuesta no existe.' });
    assert.equal((await navA.pedir('/tu-decides', { metodo: 'POST', datos: { propuesta: 'exchange' } })).estado, 403);
    assert.deepEqual(await votosDe(A.id), guardado);
  });

  await t.test('8. sin JavaScript: guardar vuelve a «Mi K-ME» con la confirmación, la tarjeta del voto y los resultados de todos los fans', async () => {
    const r = await navA.enviar('/tu-decides', { propuesta: 'kme-print' });
    assert.equal(r.destino, '/mi-kme?voto=guardado#tu-decides');
    const antes = await recuento();
    const pagina = (await navA.pedir('/mi-kme?voto=guardado')).html;
    const despues = await recuento();
    assert.equal(elegida(pagina), 'kme-print');
    assert.match(texto(bloque(pagina)), /¡Voto guardado!/);
    await comprobarResultados(pagina, antes, despues);
  });
});
