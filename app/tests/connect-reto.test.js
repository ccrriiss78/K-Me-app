// Pruebas del reto de Connect «Tu concierto en tres iconos» (encargo de ChatGPT
// `entrega-chatgpt-actividades-lightsticks-v1/`, E0115; la autora: «Sí, empieza»).
// - Un reto fijo piloto, con id estable, en una tarjeta sobre el muro: título, texto, «+5 Kpopis por
//   participar» y «Participar», que abre su propio compositor.
// - Participar: exactamente 3 iconos del catálogo (se pueden repetir), la emoción (sigue obligatoria) y el
//   diseño de siempre; «Publicar mi participación».
// - La participación queda unida al reto (tabla propia) y da 5 Kpopis una sola vez por cuenta y reto, en
//   la misma transacción que la publicación: ni el doble clic ni dos peticiones a la vez cobran dos veces.
// - Después, la tarjeta dice «Completado» y lleva a la participación; si se borra, no queda un enlace
//   roto ni vuelve a dar Kpopis.
// - El compositor normal ya no pide «¿Qué es?» (sin Pregunta, Ánimo ni Recomendación) y no da Kpopis;
//   el filtro es «Todo» y «Retos del fan» (solo las participaciones unidas al reto). Lo de antes sigue en
//   «Todo».
// Necesitan app/.env.local y la migración 013. Ejecutar desde app/:  npm test

import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { RETO_CONNECT } from '../src/catalogos/connect.js';

let servidor, base, cerrarPool, consulta;
const sufijo = crypto.randomBytes(4).toString('hex');
const password = 'Prueba-' + crypto.randomBytes(6).toString('hex');
const A = { usuario: `test_${sufijo}_rta`, alias: `fan_${sufijo}_rta` }; // participa
const B = { usuario: `test_${sufijo}_rtb`, alias: `fan_${sufijo}_rtb` }; // dos participaciones a la vez
const C = { usuario: `test_${sufijo}_rtc`, alias: `fan_${sufijo}_rtc` }; // publica normal; tiene un «reto» de antes
const RUTA = '/connect/retos/concierto-tres-iconos/participar';
const TRES = ['kpop-nota', 'kpop-nota', 'reaccion-corazon'];

function hayConfiguracion() {
  return ['PGHOST', 'PGDATABASE', 'PGUSER', 'PGPASSWORD', 'SESSION_SECRET']
    .every((k) => process.env[k] && !process.env[k].startsWith('CAMBIAR_POR'));
}
function navegador() {
  let cookie = '';
  async function pedir(ruta, { metodo = 'GET', datos } = {}) {
    const res = await fetch(base + ruta, { method: metodo, redirect: 'manual', headers: { cookie, ...(datos ? { 'content-type': 'application/x-www-form-urlencoded' } : {}) }, body: datos ? formulario(datos) : undefined });
    const c = res.headers.get('set-cookie'); if (c) cookie = c.split(';')[0];
    return { estado: res.status, destino: res.headers.get('location'), html: await res.text() };
  }
  const token = async () => /name="_csrf" value="([a-f0-9]+)"/.exec((await pedir(cookie ? '/mi-kme' : '/entrar')).html)[1];
  return { pedir, enviar: async (ruta, datos = {}) => pedir(ruta, { metodo: 'POST', datos: { _csrf: await token(), ...datos } }) };
}
function formulario(datos) {
  const f = new URLSearchParams();
  for (const [k, v] of Object.entries(datos)) for (const x of [].concat(v)) f.append(k, x);
  return f.toString();
}
async function entrar(c) { const n = navegador(); assert.equal((await n.enviar('/entrar', { usuario: c.usuario, password })).estado, 302); return n; }
const texto = (html) => html.replace(/<(script|style)[\s\S]*?<\/\1>/g, '').replace(/<[^>]+>/g, '').replace(/&#34;|&quot;/g, '"').replace(/\s+/g, ' ');
const tarjetaReto = (html) => /<section class="reto-connect"[\s\S]*?<\/section>/.exec(html)?.[0] ?? '';
const compositorReto = (html) => /<dialog class="compositor compositor--reto" id="compositor-reto"[\s\S]*?<\/dialog>/.exec(html)?.[0] ?? '';
const saldo = async (id) => (await consulta('SELECT COALESCE(SUM(cantidad),0)::int AS n FROM kpopis_movimientos WHERE id_usuario = $1', [id])).rows[0].n;
const publicaciones = async (id) => (await consulta('SELECT id, tipo_mensaje, iconos FROM publicaciones WHERE id_usuario = $1 ORDER BY id', [id])).rows;
const participacion = async (id) => (await consulta('SELECT id_publicacion FROM connect_retos_participaciones WHERE id_usuario = $1 AND id_reto = $2', [id, RETO_CONNECT.id])).rows;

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

test('El reto piloto, con id estable: «Tu concierto en tres iconos», 3 iconos y 5 Kpopis', () => {
  assert.equal(RETO_CONNECT.id, 'concierto-tres-iconos');
  assert.equal(RETO_CONNECT.titulo, 'Tu concierto en tres iconos');
  assert.equal(RETO_CONNECT.texto, '¿Cómo vivirías ese momento? Combina tres iconos y compártelo con tu avatar o sello');
  assert.equal(RETO_CONNECT.iconos, 3);
  assert.equal(RETO_CONNECT.kpopis, 5);
});

test('Reto de Connect «Tu concierto en tres iconos»', { skip: !hayConfiguracion() && 'falta app/.env.local' }, async (t) => {
  const navA = await entrar(A), navB = await entrar(B), navC = await entrar(C);

  await t.test('sin sesión, participar lleva a «Entrar»; sin el token CSRF, 403', async () => {
    const anonimo = navegador();
    const r = await anonimo.pedir(RUTA, { metodo: 'POST', datos: { emocion: 'calma', iconos: TRES } });
    assert.equal(r.estado, 302); assert.equal(r.destino, '/entrar');
    assert.equal((await navA.pedir(RUTA, { metodo: 'POST', datos: { emocion: 'calma', iconos: TRES } })).estado, 403);
  });

  await t.test('la tarjeta del reto, sobre el muro: título, texto, «+5 Kpopis por participar» y «Participar»', async () => {
    const r = await navA.pedir('/connect');
    assert.equal(r.estado, 200);
    const tarjeta = tarjetaReto(r.html);
    assert.ok(tarjeta, 'falta la tarjeta del reto');
    for (const frase of ['Tu concierto en tres iconos', '¿Cómo vivirías ese momento? Combina tres iconos y compártelo con tu avatar o sello', '+5 Kpopis por participar']) assert.ok(texto(tarjeta).includes(frase), frase);
    assert.match(tarjeta, /<a class="boton reto-connect__participar" href="\/connect\?participar=1#compositor-reto" data-abrir-reto>Participar<\/a>/);
    assert.ok(r.html.indexOf('class="reto-connect"') < r.html.indexOf('class="muro"'), 'antes del muro');
  });

  await t.test('su compositor: 3 iconos (con instrucciones), la emoción obligatoria, el diseño y «Publicar mi participación»', async () => {
    const r = await navA.pedir('/connect?participar=1');
    const d = compositorReto(r.html);
    assert.ok(d, 'falta el compositor del reto');
    assert.match(d, /<dialog class="compositor compositor--reto" id="compositor-reto" aria-labelledby="titulo-reto" open>/, 'con «participar=1», abierto (sin JavaScript se ve en la página)');
    assert.match(d, new RegExp(`<form method="post" action="${RUTA}"`));
    assert.equal((d.match(/<select name="iconos"/g) ?? []).length, 3, 'tres iconos');
    assert.ok(texto(d).includes('Elige exactamente 3 iconos: se pueden repetir.'));
    assert.match(d, /name="emocion"[^>]*required/);
    assert.match(d, /name="diseno"/);
    assert.match(d, /<button type="submit" class="boton publicar__boton">Publicar mi participación<\/button>/);
    assert.doesNotMatch(compositorReto((await navA.pedir('/connect')).html), /<dialog[^>]*open>/, 'sin «participar=1», cerrado');
  });

  await t.test('el compositor normal ya no pide «¿Qué es?» y el filtro es «Todo» y «Retos del fan»', async () => {
    const r = await navA.pedir('/connect');
    const normal = /<dialog class="compositor" id="compositor"[\s\S]*?<\/dialog>/.exec(r.html)[0];
    assert.doesNotMatch(normal, /name="tipo_mensaje"|¿Qué es\?|Pregunta|Recomendación/);
    assert.equal((normal.match(/<select name="iconos"/g) ?? []).length, 5, 'sigue con su límite de 5');
    const filtro = /<nav class="muro__filtros"[\s\S]*?<\/nav>/.exec(r.html)[0];
    assert.deepEqual([...filtro.matchAll(/<a [^>]*>([^<]+)<\/a>/g)].map((m) => m[1]), ['Todo', 'Retos del fan']);
    assert.match(filtro, /href="\/connect\?tipo=reto"/);
  });

  await t.test('con 2 iconos, con 4 o con uno que no existe: 400 «Elige exactamente 3 iconos de la lista.», y nada cambia', async () => {
    for (const iconos of [['kpop-nota', 'kpop-nota'], [...TRES, 'kpop-nota'], ['kpop-nota', 'kpop-nota', 'no-existe']]) {
      const r = await navA.enviar(RUTA, { emocion: 'calma', diseno: '', iconos });
      assert.equal(r.estado, 400, JSON.stringify(iconos));
      assert.ok(texto(r.html).includes('Elige exactamente 3 iconos de la lista.'));
      assert.match(compositorReto(r.html), /<dialog[^>]*open>/, 'el compositor del reto, abierto con el error');
    }
    const r = await navA.enviar(RUTA, { diseno: '', iconos: TRES });
    assert.equal(r.estado, 400);
    assert.ok(texto(r.html).includes('Elige una emoción de la lista.'));
    assert.deepEqual(await publicaciones(A.id), []);
    assert.equal(await saldo(A.id), 0);
  });

  let idParticipacion;
  await t.test('con 3 iconos (uno repetido) y la emoción: publica, une la participación al reto y da 5 Kpopis', async () => {
    const r = await navA.enviar(RUTA, { emocion: 'emocion', diseno: '', iconos: TRES });
    assert.equal(r.estado, 302);
    const lista = await publicaciones(A.id);
    assert.equal(lista.length, 1);
    idParticipacion = lista[0].id;
    assert.equal(r.destino, `/connect?participacion=1#publicacion-${idParticipacion}`);
    assert.equal(lista[0].tipo_mensaje, 'reto');
    assert.deepEqual(lista[0].iconos, TRES);
    assert.deepEqual(await participacion(A.id), [{ id_publicacion: idParticipacion }]);
    assert.equal(await saldo(A.id), 5);
    const muro = await navA.pedir('/connect?participacion=1');
    assert.ok(texto(muro.html).includes('¡Participación publicada! Has ganado 5 Kpopis.'));
    const mi = texto((await navA.pedir('/mi-kme')).html);
    assert.ok(mi.includes('+5 Kpopis · Reto de Connect: Tu concierto en tres iconos'), 'en «Mis Kpopis», con un concepto claro');
  });

  await t.test('después, la tarjeta dice «Completado» y lleva a tu participación; participar otra vez no cobra', async () => {
    const tarjeta = tarjetaReto((await navA.pedir('/connect')).html);
    assert.ok(texto(tarjeta).includes('Completado'));
    assert.match(tarjeta, new RegExp(`<a class="enlace" href="/connect\\?tipo=reto#publicacion-${idParticipacion}">Ver mi participación</a>`));
    assert.doesNotMatch(tarjeta, /data-abrir-reto/, 'sin «Participar»');
    const r = await navA.enviar(RUTA, { emocion: 'calma', diseno: '', iconos: TRES });
    assert.equal(r.estado, 400);
    assert.ok(texto(r.html).includes('Ya has participado en este reto.'));
    assert.equal((await publicaciones(A.id)).length, 1);
    assert.equal(await saldo(A.id), 5);
  });

  await t.test('dos participaciones a la vez: una sola publicación y 5 Kpopis', async () => {
    await Promise.all([navB.enviar(RUTA, { emocion: 'calma', diseno: '', iconos: TRES }), navB.enviar(RUTA, { emocion: 'calma', diseno: '', iconos: TRES })]);
    assert.equal((await publicaciones(B.id)).length, 1);
    assert.equal((await participacion(B.id)).length, 1);
    assert.equal(await saldo(B.id), 5);
  });

  await t.test('publicar normal no da Kpopis y ya no puede marcarse como «Reto»', async () => {
    const r = await navC.enviar('/connect/publicaciones', { emocion: 'calma', diseno: '', iconos: ['kpop-nota', '', '', '', ''], tipo_mensaje: 'reto' });
    assert.equal(r.estado, 302);
    assert.deepEqual((await publicaciones(C.id)).map((p) => p.tipo_mensaje), ['mensaje']);
    assert.equal(await saldo(C.id), 0);
  });

  await t.test('«Retos del fan» enseña solo las participaciones unidas al reto; un «Reto» de antes sigue en «Todo»', async () => {
    const [{ id: viejo }] = (await consulta("INSERT INTO publicaciones (id_usuario, emocion, iconos, tipo_mensaje) VALUES ($1, 'calma', ARRAY['kpop-nota'], 'reto') RETURNING id", [C.id])).rows;
    const retos = (await navC.pedir('/connect?tipo=reto')).html;
    assert.match(retos, new RegExp(`id="publicacion-${idParticipacion}"`));
    assert.doesNotMatch(retos, new RegExp(`id="publicacion-${viejo}"`), 'el de antes, no');
    assert.match((await navC.pedir('/connect')).html, new RegExp(`id="publicacion-${viejo}"`), 'en «Todo», sí');
  });

  await t.test('si borras tu participación: la tarjeta sigue «Completado», sin enlace roto, y no vuelve a dar Kpopis', async () => {
    assert.equal((await navA.enviar(`/connect/publicaciones/${idParticipacion}/eliminar`)).estado, 302);
    assert.deepEqual(await participacion(A.id), [{ id_publicacion: null }], 'la constancia sigue');
    const tarjeta = tarjetaReto((await navA.pedir('/connect')).html);
    assert.ok(texto(tarjeta).includes('Completado'));
    assert.doesNotMatch(tarjeta, /Ver mi participación|publicacion-/, 'sin enlace a algo que ya no existe');
    assert.equal((await navA.enviar(RUTA, { emocion: 'calma', diseno: '', iconos: TRES })).estado, 400);
    assert.equal(await saldo(A.id), 5);
  });

  await t.test('cada cuenta ve su propio estado del reto: C, que no ha participado, ve «Participar»', async () => {
    assert.match(tarjetaReto((await navC.pedir('/connect')).html), /data-abrir-reto>Participar</);
  });
});
