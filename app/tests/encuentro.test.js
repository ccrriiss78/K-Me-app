// Pruebas del encuentro colectivo «PRIMER ENCORE · Sin fan no hay idol» en Mi escenario (encargo de
// ChatGPT `entrega-chatgpt-actividades-lightsticks-v1/`, E0115; retoma P019 sin vídeo, audio, chat,
// ranking ni cámara).
// - Un único encuentro piloto, «primer-encore-001», con una entrada en Mi escenario y su página.
// - Tres acciones («Un aplauso», «Un corazón», «Arriba esa luz»): cada una, una vez por cuenta y
//   encuentro (como mucho tres aportaciones por persona); repetir no suma.
// - La meta (6 aportaciones) es del catálogo; la energía = mínimo(100, aportaciones ÷ 6 × 100). Se puede
//   seguir aportando, pero la barra no pasa de 100 %.
// - Las aportaciones se guardan y se comparten: dos cuentas ven lo mismo.
// - Al llegar a la meta, quien haya aportado al menos una vez recoge UN lightstick Primer Encore (un
//   tesoro, nunca canjeable), con un POST protegido. Quien llega tarde puede aportar y recogerlo; mirar
//   sin aportar no da premio. Cerrado: no se aporta, pero lo ganado se recoge.
// - Sin Kpopis. El servidor decide todo.
// Necesitan app/.env.local y la migración 014. Ejecutar desde app/:  npm test

import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { readFileSync, existsSync } from 'node:fs';
import { ENCUENTROS, buscarEncuentro } from '../src/catalogos/encuentros.js';
import { buscarTesoro } from '../src/catalogos/recompensas.js';
import { CANJE } from '../src/catalogos/canje.js';

let servidor, base, cerrarPool, consulta, servicio;
const sufijo = crypto.randomBytes(4).toString('hex');
const password = 'Prueba-' + crypto.randomBytes(6).toString('hex');
const cuenta = (l) => ({ usuario: `test_${sufijo}_en${l}`, alias: `fan_${sufijo}_en${l}` });
const A = cuenta('a'), B = cuenta('b'), C = cuenta('c'), D = cuenta('d');
const ID = 'primer-encore-001';
const PAGINA = `/escenario/encuentros/${ID}`;
const TESORO = 'lightstick-primer-encore';

function hayConfiguracion() {
  return ['PGHOST', 'PGDATABASE', 'PGUSER', 'PGPASSWORD', 'SESSION_SECRET']
    .every((k) => process.env[k] && !process.env[k].startsWith('CAMBIAR_POR'));
}
function navegador() {
  let cookie = '';
  async function pedir(ruta, { metodo = 'GET', datos, json } = {}) {
    const tipo = datos ? { 'content-type': 'application/x-www-form-urlencoded' } : {};
    const res = await fetch(base + ruta, { method: metodo, redirect: 'manual', headers: { cookie, ...tipo, ...(json ? { accept: 'application/json' } : {}) }, body: datos ? new URLSearchParams(datos).toString() : undefined });
    const c = res.headers.get('set-cookie'); if (c) cookie = c.split(';')[0];
    const html = await res.text();
    let cuerpo = null; try { cuerpo = JSON.parse(html); } catch { /* HTML */ }
    return { estado: res.status, destino: res.headers.get('location'), html, cuerpo };
  }
  const token = async () => /name="_csrf" value="([a-f0-9]+)"/.exec((await pedir(cookie ? '/mi-kme' : '/entrar')).html)[1];
  return { pedir, enviar: async (ruta, datos = {}, op = {}) => pedir(ruta, { metodo: 'POST', datos: { _csrf: await token(), ...datos }, ...op }) };
}
async function entrar(c) { const n = navegador(); assert.equal((await n.enviar('/entrar', { usuario: c.usuario, password })).estado, 302); return n; }
const texto = (html) => html.replace(/<(script|style)[\s\S]*?<\/\1>/g, '').replace(/<[^>]+>/g, '').replace(/&#34;|&quot;/g, '"').replace(/\s+/g, ' ');
const aportaciones = async () => (await consulta('SELECT count(*)::int AS n FROM encuentro_aportaciones WHERE id_encuentro = $1 AND id_usuario = ANY($2)', [ID, [A.id, B.id, C.id, D.id]])).rows[0].n;
const tesoros = async (id) => (await consulta('SELECT id_tesoro, origen FROM tesoros_usuario WHERE id_usuario = $1 AND id_tesoro = $2', [id, TESORO])).rows;
const saldo = async (id) => (await consulta('SELECT COALESCE(SUM(cantidad),0)::int AS n FROM kpopis_movimientos WHERE id_usuario = $1', [id])).rows[0].n;
const estado = async (nav) => (await nav.pedir(`${PAGINA}/estado`, { json: true })).cuerpo;
const aportar = (nav, accion) => nav.enviar(`${PAGINA}/aportar`, { accion });

before(async () => {
  if (!hayConfiguracion()) return;
  const { crearApp } = await import('../src/app.js');
  ({ cerrarPool, consulta } = await import('../src/config/db.js'));
  servicio = await import('../src/services/encuentroService.js');
  const { crearCuenta } = await import('../src/services/authService.js');
  // El encuentro es compartido por todas las cuentas: los tests empiezan con él vacío de cuentas de prueba
  // anteriores (las de otros tests se borran al terminar; aquí solo se cuentan las de este archivo).
  for (const c of [A, B, C, D]) c.id = (await crearCuenta({ ...c, password })).id;
  // Si en la base hay aportaciones de cuentas reales (de la autora), los números de la meta cambian:
  // estos tests miden solo las de sus cuentas, y la meta con un encuentro de prueba propio (más abajo).
  const { app } = crearApp();
  await new Promise((ok) => { servidor = app.listen(0, '127.0.0.1', ok); });
  base = `http://127.0.0.1:${servidor.address().port}`;
});
after(async () => {
  if (!servidor) return;
  try {
    const usuarios = [A.usuario, B.usuario, C.usuario, D.usuario];
    await consulta(`DELETE FROM sesiones WHERE sess->>'usuarioId' IN (SELECT id::text FROM usuarios WHERE usuario = ANY($1))`, [usuarios]);
    await consulta('DELETE FROM usuarios WHERE usuario = ANY($1)', [usuarios]);
  } finally { await new Promise((ok) => servidor.close(ok)); await cerrarPool(); }
});

test('El encuentro piloto: «PRIMER ENCORE», meta de 6, tres acciones y el lightstick como premio (un tesoro, no un canje)', () => {
  // Cambiado con permiso de la autora (29/11): desde la continuidad de Encore hay un segundo encuentro,
  // «Luces que nos unen»; Primer Encore sigue siendo el primero y no cambia.
  assert.deepEqual(ENCUENTROS.map((e) => e.id), [ID, 'luces-que-nos-unen-001']);
  const e = buscarEncuentro(ID);
  assert.equal(e.nombre, 'PRIMER ENCORE');
  assert.equal(e.lema, 'Sin fan no hay idol');
  assert.equal(e.meta, 6);
  assert.equal(e.abierto, true);
  assert.deepEqual(e.acciones.map((a) => [a.id, a.texto]), [['aplauso', 'Un aplauso'], ['corazon', 'Un corazón'], ['luz', 'Arriba esa luz']]);
  assert.equal(e.premio, TESORO);
  const t = buscarTesoro(TESORO);
  assert.equal(t?.nombre, 'Primer Encore');
  assert.equal(t.imagen, '/img/lightsticks/primer-encore.webp');
  assert.ok(!CANJE.some((p) => p.familia === TESORO), 'nunca se canjea');
});

test('El dibujo del lightstick es el de la entrega, tal cual (su huella), y solo se copia ese', () => {
  const archivo = new URL('../public/img/lightsticks/primer-encore.webp', import.meta.url);
  assert.ok(existsSync(archivo));
  // La huella de web/primer-encore.webp en COMPROBACIONES.json de la entrega.
  assert.equal(crypto.createHash('sha256').update(readFileSync(archivo)).digest('hex'), 'f7f1a3dacdd73f360c34523822e76d52e0e79559385e491313f31420f7c659ec', 'el WebP de la entrega, sin cambios');
  assert.ok(!existsSync(new URL('../public/img/lightsticks/latido-fandom.webp', import.meta.url)), 'Latido del Fandom es una reserva: no se copia');
});

test('Encuentro «PRIMER ENCORE»', { skip: !hayConfiguracion() && 'falta app/.env.local' }, async (t) => {
  const navA = await entrar(A), navB = await entrar(B), navC = await entrar(C), navD = await entrar(D);

  await t.test('sin sesión, la página y aportar llevan a «Entrar»; sin el token CSRF, 403; un encuentro que no existe, 404', async () => {
    const anonimo = navegador();
    assert.equal((await anonimo.pedir(PAGINA)).destino, '/entrar');
    assert.equal((await anonimo.pedir(`${PAGINA}/aportar`, { metodo: 'POST', datos: { accion: 'aplauso' } })).destino, '/entrar');
    assert.equal((await navA.pedir(`${PAGINA}/aportar`, { metodo: 'POST', datos: { accion: 'aplauso' } })).estado, 403);
    assert.equal((await navA.pedir('/escenario/encuentros/no-existe')).estado, 404);
  });

  await t.test('Mi escenario abre Primer Encore y la energía compartida permanece en el encuentro', async () => {
    const html = (await navA.pedir('/escenario')).html;
    const entrada = /<section class="acceso-escenario acceso-escenario--encore"[\s\S]*?<\/section>/.exec(html)?.[0] ?? '';
    assert.ok(entrada, 'falta la entrada del encuentro');
    assert.ok(texto(entrada).includes('Primer Encore'));
    assert.match(entrada, new RegExp(`href="${PAGINA}"`));
    assert.ok(texto(entrada).includes('Entrar al encuentro'));
    assert.doesNotMatch(html, /class="setlist"|Nuestra energía fandom/);
    assert.ok(texto((await navA.pedir(PAGINA)).html).includes('Nuestra energía fandom'), 'la energía sigue en la sala');
  });

  await t.test('la página: la barra, la regla con la meta, las tres acciones, «Fans que han aportado» y «Actualizar»', async () => {
    const r = await navA.pedir(PAGINA);
    assert.equal(r.estado, 200);
    const leido = texto(r.html);
    // Desde E0158 (con permiso de la autora): la regla breve, en «Tu apoyo», y la meta, en la energía.
    for (const frase of ['PRIMER ENCORE', 'Nuestra energía fandom', 'Fans que han aportado', 'Puedes dar cada apoyo una vez.']) assert.ok(leido.includes(frase), frase);
    assert.match(leido, /\d+ de 6 aportaciones/, 'la meta, junto a la energía');
    assert.ok(!leido.includes('Cada fan puede dar cada apoyo una vez. Con 6 aportaciones'), 'sin la frase larga de antes');
    assert.match(r.html, /role="progressbar"[^>]*aria-valuemin="0"[^>]*aria-valuemax="100"/);
    for (const [id, nombre] of [['aplauso', 'Un aplauso'], ['corazon', 'Un corazón'], ['luz', 'Arriba esa luz']]) {
      assert.match(r.html, new RegExp(`<button type="submit" name="accion" value="${id}" class="[^"]*accion-encuentro[^"]*">[\\s\\S]*?${nombre}`), nombre);
    }
    assert.match(r.html, new RegExp(`<a class="boton boton--secundario" href="${PAGINA}">Actualizar</a>`));
    assert.match(r.html, /<script type="module" src="\/js\/encuentro\.js"><\/script>/);
    assert.doesNotMatch(leido, /conectad[oa]s/i, 'nunca un número de conectados que no se mide');
  });

  await t.test('una acción suma una aportación; repetirla no suma', async () => {
    assert.equal((await aportar(navA, 'aplauso')).estado, 302);
    assert.equal(await aportaciones(), 1);
    assert.equal((await aportar(navA, 'aplauso')).estado, 302);
    assert.equal(await aportaciones(), 1, 'la misma acción, otra vez: nada');
  });

  await t.test('como mucho tres aportaciones por persona, una de cada acción; una acción que no existe, 400', async () => {
    await aportar(navA, 'corazon');
    await aportar(navA, 'luz');
    assert.equal(await aportaciones(), 3);
    const r = await aportar(navA, 'no-existe');
    assert.equal(r.estado, 400);
    assert.ok(texto(r.html).includes('Esa acción no existe.'));
    assert.equal(await aportaciones(), 3);
  });

  await t.test('dos cuentas ven lo mismo (también en JSON, sin datos privados): las aportaciones y quién ha aportado', async () => {
    const e = await estado(navB);
    assert.ok(e.aportaciones >= 3);
    assert.ok(e.fans.some((f) => f.alias === A.alias && f.acciones.length === 3), 'A, con sus tres símbolos');
    assert.deepEqual(e.mias, [], 'B todavía no ha aportado');
    assert.equal(JSON.stringify(e).includes('test_'), false, 'sin el usuario privado de nadie');
    const deA = await estado(navA);
    assert.deepEqual(deA.mias.sort(), ['aplauso', 'corazon', 'luz']);
    assert.match((await navB.pedir(PAGINA)).html, new RegExp(A.alias));
  });

  await t.test('el aviso al volver sale del catálogo, nunca del texto de la URL', async () => {
    const avisos = (html) => /<div class="encuentro__avisos" id="encuentro-aviso" role="status">([\s\S]*?)<\/div>/.exec(html)?.[1] ?? null;
    assert.ok(texto(avisos((await navA.pedir(`${PAGINA}?aportado=aplauso`)).html)).includes('Aplauso dado. ¡Gracias por tu apoyo!'));
    assert.ok(texto(avisos((await navA.pedir(`${PAGINA}?repetido=luz`)).html)).includes('Ya diste este apoyo: cada uno cuenta una vez.'));
    const raro = await navA.pedir(`${PAGINA}?aportado=%3Cb%3Ehola%3C%2Fb%3E&recogido=1`);
    assert.equal(raro.estado, 200);
    assert.equal(avisos(raro.html), '', 'una acción que no existe (o «recogido» sin tenerlo): ningún aviso');
    assert.doesNotMatch(raro.html, /hola/);
  });

  await t.test('con JavaScript: aportar y «/estado» responden JSON; sin sesión, 401 en JSON', async () => {
    const r = await navA.enviar(`${PAGINA}/aportar`, { accion: 'corazon' }, { json: true });
    assert.equal(r.estado, 200);
    assert.equal(r.cuerpo.nueva, false, 'A ya dio su corazón');
    assert.deepEqual([...r.cuerpo.estado.mias].sort(), ['aplauso', 'corazon', 'luz']);
    const mal = await navA.enviar(`${PAGINA}/aportar`, { accion: 'no-existe' }, { json: true });
    assert.equal(mal.estado, 400);
    assert.equal(mal.cuerpo.error, 'Esa acción no existe.');
    const anonimo = await navegador().pedir(`${PAGINA}/estado`, { json: true });
    assert.equal(anonimo.estado, 401);
    assert.equal(anonimo.cuerpo.error, 'Tu sesión ha caducado. Vuelve a entrar.');
  });

  await t.test('la energía es aportaciones ÷ meta, sin pasar de 100, y la meta la pone el servidor', () => {
    const e = buscarEncuentro(ID);
    assert.equal(servicio.energia(0, e.meta), 0);
    assert.equal(servicio.energia(3, e.meta), 50);
    assert.equal(servicio.energia(6, e.meta), 100);
    assert.equal(servicio.energia(9, e.meta), 100);
  });

  // Desde aquí, con un encuentro de prueba propio (otro id, meta 6), para no depender de aportaciones de
  // cuentas reales que pueda haber en la base: el mismo código, con el catálogo de prueba.
  const PRUEBA = { ...buscarEncuentro(ID), id: `prueba-${sufijo}` };
  const cat = [PRUEBA];
  const aportarP = (id, accion) => servicio.aportar({ idUsuario: id, id: PRUEBA.id, accion, catalogo: cat });
  const recogerP = (id) => servicio.recoger({ idUsuario: id, id: PRUEBA.id, catalogo: cat });
  const verP = (id) => servicio.verEstado({ idUsuario: id, id: PRUEBA.id, catalogo: cat });

  await t.test('antes de la meta, nadie recoge: «Todavía no puedes recoger el lightstick.»', async () => {
    for (const a of ['aplauso', 'corazon', 'luz']) await aportarP(A.id, a);
    assert.equal((await verP(A.id)).alcanzada, false);
    await assert.rejects(recogerP(A.id), (e) => e.codigo === 'NO_PUEDE_RECOGER');
  });

  await t.test('la sexta aportación llega a la meta: «¡Lo hemos encendido juntos!» y pueden recoger quienes aportaron', async () => {
    for (const a of ['aplauso', 'corazon', 'luz']) await aportarP(B.id, a);
    const e = await verP(B.id);
    assert.equal(e.aportaciones, 6);
    assert.equal(e.energia, 100);
    assert.equal(e.alcanzada, true);
    assert.equal(e.puedeRecoger, true);
    assert.equal((await verP(C.id)).puedeRecoger, false, 'mirar sin aportar no da premio');
    await assert.rejects(recogerP(C.id), (x) => x.codigo === 'NO_PUEDE_RECOGER');
  });

  await t.test('recoger da UN lightstick, una sola vez, también con dos peticiones a la vez; sin Kpopis', async () => {
    await Promise.all([recogerP(A.id), recogerP(A.id)]).catch(() => {});
    const filas = (await consulta('SELECT origen FROM tesoros_usuario WHERE id_usuario = $1 AND id_tesoro = $2', [A.id, TESORO])).rows;
    assert.equal(filas.length, 1);
    assert.equal(filas[0].origen, PRUEBA.id);
    assert.equal((await verP(A.id)).recogido, true);
    assert.equal(await saldo(A.id), 0, 'el encuentro no da Kpopis');
  });

  await t.test('quien llega tarde aporta (la cuenta sigue, la barra se queda en 100 %) y también recoge', async () => {
    await aportarP(C.id, 'luz');
    const e = await verP(C.id);
    assert.equal(e.aportaciones, 7);
    assert.equal(e.energia, 100);
    assert.equal(e.puedeRecoger, true);
    await recogerP(C.id);
    assert.equal((await tesoros(C.id)).length, 1);
  });

  await t.test('dos aportaciones a la vez de la misma acción: una sola', async () => {
    await Promise.all([aportarP(D.id, 'aplauso'), aportarP(D.id, 'aplauso')]);
    assert.deepEqual((await verP(D.id)).mias, ['aplauso']);
  });

  await t.test('cerrado: ya no se aporta, pero quien lo ganó todavía puede recogerlo', async () => {
    const cerrado = [{ ...PRUEBA, abierto: false }];
    await assert.rejects(servicio.aportar({ idUsuario: D.id, id: PRUEBA.id, accion: 'luz', catalogo: cerrado }), (e) => e.codigo === 'CERRADO');
    assert.deepEqual((await servicio.verEstado({ idUsuario: D.id, id: PRUEBA.id, catalogo: cerrado })).mias, ['aplauso']);
    await servicio.recoger({ idUsuario: D.id, id: PRUEBA.id, catalogo: cerrado });
    assert.equal((await tesoros(D.id)).length, 1);
  });

  await t.test('en la página: tras recoger, «Guardado en Mis tesoros» con su enlace; y en Mi K-ME, el tesoro «Primer Encore»', async () => {
    // B (que llegó a la meta en el encuentro de prueba) recoge por la ruta real del piloto si allí ya hay meta;
    // aquí se comprueba con A, que tiene el tesoro: la página del piloto le enseña que ya lo tiene.
    const pagina = texto((await navA.pedir(PAGINA)).html);
    assert.ok(pagina.includes('Guardado en Mis tesoros'), 'A ya tiene su lightstick');
    assert.match((await navA.pedir(PAGINA)).html, /<a class="enlace" href="\/mi-kme#mis-tesoros">Ver en Mis tesoros<\/a>/);
    const mi = (await navA.pedir('/mi-kme')).html;
    assert.match(mi, new RegExp(`data-tesoro="${TESORO}"`));
    assert.ok(texto(mi).includes('Primer Encore'));
  });

  await t.test('recoger por la ruta real sin haber aportado ahí: 400 «Todavía no puedes recoger el lightstick.» y sin tesoro', async () => {
    // B aportó en el encuentro de prueba, pero no en el piloto, y no tiene el lightstick.
    const r = await navB.enviar(`${PAGINA}/recoger`, {});
    assert.equal(r.estado, 400);
    assert.ok(texto(r.html).includes('Todavía no puedes recoger el lightstick.'));
    assert.deepEqual(await tesoros(B.id), []);
  });
});
