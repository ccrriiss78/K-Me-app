// Continuidad de los encuentros Encore (encargo de la autora del 29/11, para cerrar el 1/12):
// - Primer Encore se conserva tal cual (id, aportaciones, tesoros, reglas, quien llega tarde).
// - Un segundo encuentro, «Luces que nos unen» (luces-que-nos-unen-001): los mismos tres apoyos y la misma
//   meta, aportaciones aparte, para cualquier cuenta y SIN premio (ni Kpopis ni tesoro).
// - En cada encuentro, «Tu participación» distingue tus apoyos (n de 3), la meta colectiva y, si hay premio,
//   el tesoro; con los tres apoyos, un reconocimiento; desde cada uno se llega al otro.
// - Mi escenario: después del setlist, «Encuentros de fans» con las dos entradas.
// - Volver o repetir un apoyo nunca suma; nada se borra ni se reinicia.
// Necesitan app/.env.local. Ejecutar desde app/:  npm test

import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { ENCUENTROS, buscarEncuentro } from '../src/catalogos/encuentros.js';

let servidor, base, cerrarPool, consulta, servicio;
const sufijo = crypto.randomBytes(4).toString('hex');
const password = 'Prueba-' + crypto.randomBytes(6).toString('hex');
const cuenta = (l) => ({ usuario: `test_${sufijo}_ct${l}`, alias: `fan_${sufijo}_ct${l}` });
const A = cuenta('a'), B = cuenta('b'), C = cuenta('c'), D = cuenta('d');
const PRIMER = 'primer-encore-001', LUCES = 'luces-que-nos-unen-001';
const pagina = (id) => `/escenario/encuentros/${id}`;
const TESORO = 'lightstick-primer-encore';
const RECONOCIMIENTO_ENCORE = 'Tu luz ya forma parte de este Encore. Puedes volver para ver cómo crece nuestra energía';
const RECONOCIMIENTO_LUCES = 'Tu luz ya forma parte de este encuentro. Puedes volver para ver cómo crece nuestra energía';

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
    return { estado: res.status, html, cuerpo };
  }
  const token = async () => /name="_csrf" value="([a-f0-9]+)"/.exec((await pedir(cookie ? '/mi-kme' : '/entrar')).html)[1];
  return { pedir, enviar: async (ruta, datos = {}, op = {}) => pedir(ruta, { metodo: 'POST', datos: { _csrf: await token(), ...datos }, ...op }) };
}
async function entrar(c) { const n = navegador(); assert.equal((await n.enviar('/entrar', { usuario: c.usuario, password })).estado, 302); return n; }
const texto = (html) => html.replace(/<(script|style)[\s\S]*?<\/\1>/g, '').replace(/<[^>]+>/g, ' ').replace(/&#34;|&quot;/g, '"').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ');
// Solo el encuentro (sin la cabecera de la app, que enseña el saldo de Kpopis).
// La página del encuentro: desde E0128 (D128), su título va encima de la tarjeta, en su bloque
// (<header class="titulo-pantalla">); se lee con ella.
const delEncuentro = (html) => /<header class="titulo-pantalla">[\s\S]*?<\/header>\s*<section class="tarjeta escenario encuentro[\s\S]*<\/section>/.exec(html)?.[0] ?? '';
const aportar = (nav, id, accion) => nav.enviar(`${pagina(id)}/aportar`, { accion });
const cuantas = async (idEncuentro, ids) => (await consulta('SELECT count(*)::int AS n FROM encuentro_aportaciones WHERE id_encuentro = $1 AND id_usuario = ANY($2)', [idEncuentro, ids])).rows[0].n;
const saldo = async (id) => (await consulta('SELECT COALESCE(SUM(cantidad),0)::int AS n FROM kpopis_movimientos WHERE id_usuario = $1', [id])).rows[0].n;

before(async () => {
  if (!hayConfiguracion()) return;
  const { crearApp } = await import('../src/app.js');
  ({ cerrarPool, consulta } = await import('../src/config/db.js'));
  servicio = await import('../src/services/encuentroService.js');
  const { crearCuenta } = await import('../src/services/authService.js');
  for (const c of [A, B, C, D]) c.id = (await crearCuenta({ ...c, password })).id;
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

test('Dos encuentros: Primer Encore, igual que antes, y «Luces que nos unen», con sus textos, los mismos apoyos y la misma meta, sin premio', () => {
  assert.deepEqual(ENCUENTROS.map((e) => e.id), [PRIMER, LUCES], 'Primer Encore, el primero; ids distintos');
  const p = buscarEncuentro(PRIMER), l = buscarEncuentro(LUCES);
  assert.equal(p.premio, TESORO, 'el premio de Primer Encore no cambia');
  assert.equal(l.nombre, 'Luces que nos unen');
  assert.equal(l.lema, 'Cada fan aporta su luz');
  assert.equal(l.texto, 'Un aplauso, un corazón y una luz en alto. Cada apoyo cuenta para encender juntos este encuentro');
  assert.deepEqual(l.acciones, p.acciones, 'los mismos tres apoyos, con sus símbolos');
  assert.equal(l.meta, 6);
  assert.equal(l.abierto, true);
  assert.equal(l.premio ?? null, null, 'sin tesoro');
  assert.equal(l.kpopis ?? 0, 0, 'sin Kpopis');
  assert.equal(p.reconocimiento, RECONOCIMIENTO_ENCORE);
  assert.equal(l.reconocimiento, RECONOCIMIENTO_LUCES);
});

test('El script renueva «Tu participación» (en la zona de tus apoyos) cuando cambian la meta o el tesoro, y lee el reconocimiento al completar', async () => {
  const { zonasQueCambian } = await import('../public/js/encuentro-estado.js');
  const base = { aportaciones: 5, meta: 6, energia: 83, alcanzada: false, abierto: true, mias: ['aplauso'], completo: false, recogido: false, puedeRecoger: false, fans: [] };
  assert.ok(zonasQueCambian(base, { ...base, aportaciones: 6, energia: 100, alcanzada: true, puedeRecoger: true }).includes('acciones'), 'la meta, alcanzada');
  assert.ok(zonasQueCambian(base, { ...base, recogido: true }).includes('acciones'), 'el tesoro, recogido');
  const script = (await import('node:fs')).readFileSync(new URL('../public/js/encuentro.js', import.meta.url), 'utf8');
  assert.match(script, /participacion__reconocimiento/, 'al completar, el aviso dice el reconocimiento');
});

test('Continuidad de los encuentros', { skip: !hayConfiguracion() && 'falta app/.env.local' }, async (t) => {
  const navA = await entrar(A), navB = await entrar(B);

  await t.test('Mi escenario presenta dos accesos: música primero y Primer Encore después; sin duplicar la energía', async () => {
    const html = (await navA.pedir('/escenario')).html;
    assert.doesNotMatch(html, /class="setlist"|Nuestra energía fandom/);
    const entradas = [...html.matchAll(/<section class="acceso-escenario acceso-escenario--[^"]+"[\s\S]*?<\/section>/g)].map((m) => m[0]);
    assert.equal(entradas.length, 2);
    for (const [n, id, nombre] of [[0, LUCES, 'Luces que nos unen'], [1, PRIMER, 'Primer Encore']]) {
      assert.ok(texto(entradas[n]).includes(nombre), nombre);
      assert.match(entradas[n], new RegExp(`href="${pagina(id)}"`));
    }
    assert.doesNotMatch(texto(entradas[0]), /premio|tesoro|Kpopi/i, 'la música no anuncia premio');
  });

  await t.test('«Luces que nos unen»: objetivo colectivo sin premio; Primer Encore se descubre desde la portada, sin repetir su acceso aquí', async () => {
    const r = await navA.pedir(pagina(LUCES));
    assert.equal(r.estado, 200);
    const zona = delEncuentro(r.html), leido = texto(zona);
    // Desde E0158 (con permiso de la autora): sin el bloque de frases sobre el fondo; la regla breve, dentro
    // de «Tu apoyo», y la meta, en su energía («meta: 6»).
    for (const frase of ['Luces que nos unen', 'Cada fan aporta su luz', 'Puedes dar cada apoyo una vez.', 'meta: 6', 'Nuestra energía fandom', 'Fans que han aportado']) assert.ok(leido.includes(frase), frase);
    for (const frase of ['Un aplauso, un corazón y una luz en alto', 'Con 6 aportaciones entre todos, la luz se enciende.']) assert.ok(!leido.includes(frase), `sin «${frase}»`);
    for (const accion of ['aplauso', 'corazon', 'luz']) assert.match(zona, new RegExp(`<button type="submit" name="accion" value="${accion}" class="[^"]*accion-encuentro[^"]*">`));
    assert.doesNotMatch(zona, /data-zona="premio"|Recoger mi lightstick/);
    // Desde D118 (29/11, con permiso de la autora): la paleta y las reacciones de Connect tienen un icono
    // llamado «Lightstick». Que no se anuncia ningún premio se comprueba donde se anunciaría (la energía,
    // los apoyos y la participación); en toda la página, ni «premio» ni «tesoro».
    const apoyos = ['energia', 'acciones'].map((z) => texto(new RegExp(`data-zona="${z}"[\\s\\S]*?</section>`).exec(zona)?.[0] ?? '')).join(' ');
    assert.ok(apoyos.includes('Tu apoyo'), 'las zonas de los apoyos, encontradas');
    assert.doesNotMatch(apoyos, /lightstick|premio|tesoro/i, 'sin anunciar premio');
    assert.doesNotMatch(leido, /premio|tesoro/i);
    // D136: la autora autoriza retirar solo esta expectativa de acceso repetido.
    assert.doesNotMatch(zona, new RegExp(`href="${pagina(PRIMER)}"`), 'Primer Encore permanece en la portada');
    // Desde E0158 (con permiso de la autora): «← Volver a Mi escenario», y Primer Encore ya no enlaza a Luces
    // (sin «Otros encuentros»): a los dos se llega desde la portada.
    assert.match(r.html, /href="\/escenario"><span aria-hidden="true">←<\/span> Volver a Mi escenario<\/a>/, 'la vuelta a la portada sigue arriba');
    assert.doesNotMatch(delEncuentro((await navA.pedir(pagina(PRIMER))).html), new RegExp(`href="${pagina(LUCES)}"`), 'y desde Primer Encore, tampoco');
    assert.ok(texto(zona).includes('Quienes han dado algún apoyo'), 'la lista es de quienes aportaron, no de quien está conectado');
  });

  await t.test('las aportaciones de un encuentro no cuentan en el otro', async () => {
    assert.equal((await aportar(navA, LUCES, 'aplauso')).estado, 302);
    assert.equal(await cuantas(LUCES, [A.id]), 1);
    assert.equal(await cuantas(PRIMER, [A.id]), 0, 'en Primer Encore, nada');
    assert.equal((await aportar(navA, PRIMER, 'corazon')).estado, 302);
    assert.equal(await cuantas(PRIMER, [A.id]), 1);
    assert.equal(await cuantas(LUCES, [A.id]), 1, 'en Luces, igual que antes');
    assert.deepEqual((await navA.pedir(`${pagina(LUCES)}/estado`, { json: true })).cuerpo.mias, ['aplauso']);
    assert.deepEqual((await navA.pedir(`${pagina(PRIMER)}/estado`, { json: true })).cuerpo.mias, ['corazon']);
  });

  await t.test('en «Luces que nos unen», repetir un apoyo o pulsarlo tres veces a la vez cuenta una sola vez', async () => {
    await Promise.all([aportar(navB, LUCES, 'luz'), aportar(navB, LUCES, 'luz'), aportar(navB, LUCES, 'luz')]);
    assert.equal(await cuantas(LUCES, [B.id]), 1);
    assert.equal((await aportar(navB, LUCES, 'luz')).estado, 302);
    assert.equal(await cuantas(LUCES, [B.id]), 1);
  });

  await t.test('«Tu participación»: tus apoyos (en Primer Encore, sin repetir la meta ni el lightstick); con los tres apoyos, el reconocimiento, sin otra navegación', async () => {
    let leido = texto(delEncuentro((await navA.pedir(pagina(PRIMER))).html));
    assert.ok(leido.includes('Tu participación'));
    assert.ok(leido.includes('Tus apoyos: 1 de 3'), 'A lleva uno');
    // Desde E0158 (con permiso de la autora): en Primer Encore, cada dato en su zona; «Tu participación» ya no
    // repite la meta colectiva ni el estado del lightstick.
    assert.doesNotMatch(leido, /Meta colectiva:|Lightstick Primer Encore: /);
    assert.ok(!leido.includes(RECONOCIMIENTO_ENCORE), 'todavía no');
    await aportar(navA, PRIMER, 'aplauso');
    await aportar(navA, PRIMER, 'luz');
    leido = texto(delEncuentro((await navA.pedir(pagina(PRIMER))).html));
    assert.ok(leido.includes('Tus apoyos: 3 de 3'));
    assert.ok(leido.includes(RECONOCIMIENTO_ENCORE), 'el reconocimiento de Encore');
    assert.doesNotMatch(delEncuentro((await navA.pedir(pagina(PRIMER))).html), /Otra ocasión de participar/, 'sin volver a poner la navegación al completar (E0158)');
    const luces = texto(delEncuentro((await navA.pedir(pagina(LUCES))).html));
    assert.ok(luces.includes('Tus apoyos: 1 de 3'), 'en Luces, A sigue con uno');
    assert.ok(!luces.includes('Tu luz ya forma parte'));
    // Desde D118 (29/11, con permiso de la autora), dentro de «Tu participación»: la paleta de iconos de
    // Connect tiene uno llamado «Lightstick».
    const participacionLuces = texto(/<div class="participacion">[\s\S]*?<\/ul>/.exec(delEncuentro((await navA.pedir(pagina(LUCES))).html))?.[0] ?? '');
    assert.ok(participacionLuces.includes('Tus apoyos'), '«Tu participación», encontrada');
    assert.doesNotMatch(participacionLuces, /Lightstick/i, 'en Luces no hay línea de tesoro');
    await aportar(navA, LUCES, 'corazon');
    await aportar(navA, LUCES, 'luz');
    assert.ok(texto(delEncuentro((await navA.pedir(pagina(LUCES))).html)).includes(RECONOCIMIENTO_LUCES));
  });

  await t.test('volver después de completar no cambia nada: los apoyos ya dados siguen ahí y no suman', async () => {
    const antes = [await cuantas(PRIMER, [A.id]), await cuantas(LUCES, [A.id])];
    for (let n = 0; n < 3; n++) { await navA.pedir(pagina(PRIMER)); await navA.pedir(`${pagina(LUCES)}/estado`, { json: true }); }
    await aportar(navA, PRIMER, 'aplauso');
    await aportar(navA, LUCES, 'aplauso');
    assert.deepEqual([await cuantas(PRIMER, [A.id]), await cuantas(LUCES, [A.id])], antes);
    assert.deepEqual(antes, [3, 3]);
  });

  await t.test('en «Luces que nos unen» no hay nada que recoger: 400 y ningún tesoro; ninguno de los dos da Kpopis', async () => {
    const r = await navA.enviar(`${pagina(LUCES)}/recoger`, {});
    assert.equal(r.estado, 400);
    assert.ok(texto(r.html).includes('Este encuentro no tiene nada que recoger.'));
    const j = await navA.enviar(`${pagina(LUCES)}/recoger`, {}, { json: true });
    assert.equal(j.estado, 400);
    assert.equal(j.cuerpo.error, 'Este encuentro no tiene nada que recoger.');
    assert.equal((await consulta('SELECT count(*)::int AS n FROM tesoros_usuario WHERE origen = $1', [LUCES])).rows[0].n, 0);
    assert.equal(await saldo(A.id), 0);
    assert.equal(await saldo(B.id), 0);
  });

  // Los estados, con encuentros de prueba propios (otros ids), para no depender de aportaciones reales.
  const conPremio = { ...buscarEncuentro(PRIMER), id: `prueba-premio-${sufijo}` };
  const sinPremio = { ...buscarEncuentro(LUCES), id: `prueba-sin-${sufijo}` };
  const cat = [conPremio, sinPremio];
  const dar = async (id, enc) => { for (const a of ['aplauso', 'corazon', 'luz']) await servicio.aportar({ idUsuario: id, id: enc.id, accion: a, catalogo: cat }); };
  const ver = (id, enc) => servicio.verEstado({ idUsuario: id, id: enc.id, catalogo: cat });

  await t.test('con premio: tres apoyos, meta y tesoro son tres estados distintos', async () => {
    await dar(C.id, conPremio);
    let e = await ver(C.id, conPremio);
    assert.deepEqual([e.completo, e.alcanzada, e.puedeRecoger, e.recogido], [true, false, false, false], 'sus tres apoyos, sin meta todavía');
    await dar(D.id, conPremio);
    e = await ver(C.id, conPremio);
    assert.deepEqual([e.completo, e.alcanzada, e.puedeRecoger, e.recogido], [true, true, true, false], 'meta alcanzada, por recoger');
    await servicio.recoger({ idUsuario: C.id, id: conPremio.id, catalogo: cat });
    e = await ver(C.id, conPremio);
    assert.deepEqual([e.completo, e.alcanzada, e.puedeRecoger, e.recogido], [true, true, false, true], 'recogido');
  });

  await t.test('sin premio: llega a la meta, nadie recoge nada y el premio de Primer Encore sigue siendo uno por cuenta', async () => {
    await dar(C.id, sinPremio);
    await dar(D.id, sinPremio);
    const e = await ver(C.id, sinPremio);
    assert.deepEqual([e.completo, e.alcanzada, e.puedeRecoger, e.recogido, e.premio ?? null], [true, true, false, false, null]);
    await assert.rejects(servicio.recoger({ idUsuario: D.id, id: sinPremio.id, catalogo: cat }), (x) => x.codigo === 'SIN_PREMIO');
    assert.equal((await consulta('SELECT count(*)::int AS n FROM tesoros_usuario WHERE id_usuario = $1 AND id_tesoro = $2', [C.id, TESORO])).rows[0].n, 1, 'C: un lightstick, el de antes');
    assert.equal((await consulta('SELECT count(*)::int AS n FROM tesoros_usuario WHERE id_usuario = $1', [D.id])).rows[0].n, 0, 'D no recogió el de prueba: nada');
    assert.equal(await saldo(C.id) + await saldo(D.id), 0, 'sin Kpopis');
  });
});
