// AVISOS CON SONIDO (D158, E0169; encargo de la autora del 2/12/2026). Dos sonidos CC0 de Freesound, servidos
// desde la app, y dos preferencias independientes, desactivadas al empezar, guardadas en el dispositivo y
// separadas por cuenta («Gestionar mi cuenta»):
// A. Meta colectiva conseguida (Luces que nos unen y Primer Encore): un halo rosa, una sola vez por meta y
//    cuenta, solo al VER el paso de «no conseguida» a «conseguida» (nunca al cargar una meta ya conseguida).
// B. Reacciones nuevas de OTRAS personas en contenido propio (Connect: publicaciones y retos; Luces: mensajes):
//    se distinguen por el número creciente de cada reacción (no por los contadores), con una marca de partida
//    al cargar; las propias, las retiradas, lo antiguo y lo repetido no avisan. Ráfagas agrupadas.
// Sin sonido con la pestaña oculta ni tras tocar el vídeo de «Luces» (D111: sin la API de YouTube); nunca se
// acumulan ni se superponen; siempre hay un aviso visual. Las primeras pruebas no necesitan base de datos.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { readFile } from 'node:fs/promises';
import * as A from '../public/js/avisos-calculos.js';

const APP = new URL('../', import.meta.url);
const leer = (p) => readFile(new URL(p, APP), 'utf8');
const huella = async (p) => crypto.createHash('sha256').update(await readFile(new URL(p, APP))).digest('hex');
const sinComentarios = (css) => css.replace(/\/\*[\s\S]*?\*\//g, '');

const SONIDOS = {
  'logro-meta.mp3': { sha256: '02fb4b9ad56e78d6d0ce494be12df0eee02e6d51bc144212306afe08e6b4a6c0', bytes: 12582 },
  'reaccion-recibida.mp3': { sha256: '952d7acfb4eac16874454daa0f63f9f0910a4bc2edb90daeec3b061260b07583', bytes: 5686 },
};
const ORIGINALES = {
  '878249__qvantor__ui-modal-open-chime.wav': '47e17d521f25efde86ba7cb986a8c162627db42414f393435e0d321a61cbcb5b',
  '750609__deadrobotmusic__notification-sound-3.wav': '3d74c7750a1340ad80dd7fe0f76e98754516f41d098bc2dc10d694b3a96879d0',
};

test('1. Los dos sonidos, ligeros y servidos por la app; los WAV originales, tal cual, fuera de public/', async () => {
  for (const [nombre, s] of Object.entries(SONIDOS)) {
    const b = await readFile(new URL(`public/sonidos/${nombre}`, APP));
    assert.equal(crypto.createHash('sha256').update(b).digest('hex'), s.sha256, nombre);
    assert.equal(b.length, s.bytes, nombre);
    assert.ok(b.length < 16_000, `${nombre}: ligero`);
  }
  for (const [nombre, sha] of Object.entries(ORIGINALES)) assert.equal(await huella(`assets/sonidos/${nombre}`), sha, nombre);
  assert.match(await leer('src/app.js'), /app\.use\('\/sonidos', express\.static\([^)]*'sonidos'\), \{ index: false, maxAge: '7d' \}\)\)/);
});

test('2. Las dos preferencias empiezan desactivadas, son independientes y se guardan por cuenta', () => {
  assert.deepEqual(A.PREFERENCIAS_INICIALES, { logros: false, reacciones: false });
  for (const malo of [null, '', 'basura', '[]', '{"logros":"si","reacciones":1}']) assert.deepEqual(A.leerPreferencias(malo), { logros: false, reacciones: false }, String(malo));
  const logros = A.conPreferencia(A.PREFERENCIAS_INICIALES, 'logros', true);
  assert.deepEqual(logros, { logros: true, reacciones: false }, 'activar una no activa la otra');
  assert.deepEqual(A.conPreferencia(logros, 'reacciones', true), { logros: true, reacciones: true });
  assert.deepEqual(A.conPreferencia(logros, 'logros', false), { logros: false, reacciones: false }, 'se vuelve a silenciar');
  assert.deepEqual(A.conPreferencia(logros, 'otra', true), logros, 'solo las dos categorías');
  assert.deepEqual(A.leerPreferencias(JSON.stringify({ logros: true, reacciones: false })), { logros: true, reacciones: false }, 'se conserva al recargar');
  assert.notEqual(A.clavePreferencias('fan_uno'), A.clavePreferencias('fan_dos'), 'sin mezclar cuentas');
  assert.notEqual(A.claveCelebradas('fan_uno'), A.claveCelebradas('fan_dos'));
});

test('3. La meta se celebra una sola vez: solo al ver el paso a conseguida, nunca al cargar ni al repetirse', () => {
  const no = { alcanzada: false }, si = { alcanzada: true };
  const id = '/escenario/encuentros/primer-encore-001';
  assert.equal(A.debeCelebrar({ antes: no, ahora: si, celebradas: [], idMeta: id }), true, 'el paso de no a sí');
  assert.equal(A.debeCelebrar({ antes: null, ahora: si, celebradas: [], idMeta: id }), false, 'la carga de una meta antigua');
  assert.equal(A.debeCelebrar({ antes: si, ahora: si, celebradas: [], idMeta: id }), false, 'la misma actualización otra vez');
  assert.equal(A.debeCelebrar({ antes: no, ahora: no, celebradas: [], idMeta: id }), false);
  assert.equal(A.debeCelebrar({ antes: no, ahora: si, celebradas: [id], idMeta: id }), false, 'ya celebrada (otra pestaña, volver a entrar)');
  assert.equal(A.debeCelebrar({ antes: no, ahora: si, celebradas: ['/escenario/encuentros/otra'], idMeta: id }), true, 'cada meta, la suya');
  assert.deepEqual(A.leerCelebradas('basura'), []);
  assert.deepEqual(A.conCelebrada(['a'], 'b'), ['a', 'b']);
  assert.deepEqual(A.conCelebrada(['a'], 'a'), ['a'], 'sin repetir');
});

test('4. Reacciones nuevas: la marca de partida, lo propio, lo retirado y lo repetido no avisan', () => {
  // Al cargar (sin marca): nunca avisa, solo fija la marca.
  assert.deepEqual(A.reaccionesNuevas(null, { ultima: 40, por: { 7: 40, 9: 12 } }), { ids: [], visto: 40 });
  // Una reacción nueva de otra persona (el servidor ya excluye las propias): avisa de ese contenido.
  assert.deepEqual(A.reaccionesNuevas(40, { ultima: 45, por: { 7: 45, 9: 12 } }), { ids: ['7'], visto: 45 });
  // La misma actualización otra vez: nada.
  assert.deepEqual(A.reaccionesNuevas(45, { ultima: 45, por: { 7: 45, 9: 12 } }), { ids: [], visto: 45 });
  // Una retirada (la última baja): nada, y la marca no retrocede.
  assert.deepEqual(A.reaccionesNuevas(45, { ultima: 44, por: { 7: 44, 9: 12 } }), { ids: [], visto: 45 });
  // Después de una retirada, solo lo que supera la marca.
  assert.deepEqual(A.reaccionesNuevas(45, { ultima: 50, por: { 7: 44, 9: 50 } }), { ids: ['9'], visto: 50 });
  // Datos raros: nada.
  assert.deepEqual(A.reaccionesNuevas(45, null), { ids: [], visto: 45 });
  assert.deepEqual(A.reaccionesNuevas(45, { ultima: 'x' }), { ids: [], visto: 45 });
});

test('5. Las ráfagas se agrupan: un sonido por ventana, sin cola para después', () => {
  const g = A.crearAgrupador(8000);
  assert.equal(g.debeSonar(1000), true);
  assert.equal(g.debeSonar(3000), false, 'dentro de la ventana');
  assert.equal(g.debeSonar(8999), false);
  assert.equal(g.debeSonar(9000), true, 'pasada la ventana');
  assert.deepEqual(Object.keys(g), ['debeSonar'], 'no guarda sonidos para más tarde');
});

test('6. Solo suena con la preferencia activa, la pestaña visible, sin vídeo y sin otro sonido a la vez', () => {
  const base = { activa: true, visible: true, video: false, sonando: false };
  assert.equal(A.puedeSonar(base), true);
  assert.equal(A.puedeSonar({ ...base, activa: false }), false, 'preferencia desactivada');
  assert.equal(A.puedeSonar({ ...base, visible: false }), false, 'pestaña oculta');
  assert.equal(A.puedeSonar({ ...base, video: true }), false, 'vídeo');
  assert.equal(A.puedeSonar({ ...base, sonando: true }), false, 'sin superponerse');
});

test('7. «Gestionar mi cuenta»: los dos controles, desactivados, con su estado y sin enviar nada', async () => {
  const vista = await leer('src/views/mi-cuenta.ejs');
  const bloque = /<section class="mi-cuenta__bloque mi-cuenta__sonidos" aria-labelledby="titulo-sonidos" data-sonidos="<%= aliasSesion %>" hidden>([\s\S]*?)<\/section>/.exec(vista)?.[1] ?? '';
  assert.ok(bloque, 'el bloque, oculto hasta que llega su script (sin JavaScript no hay sonidos)');
  assert.match(bloque, /<h2 id="titulo-sonidos">Sonidos<\/h2>/);
  for (const [categoria, texto] of [['logros', 'Sonidos de logros y luces'], ['reacciones', 'Sonidos de reacciones recibidas']]) {
    const control = new RegExp(`<input type="checkbox" role="switch" id="sonido-${categoria}" data-sonido="${categoria}"([^>]*)>\\s*<label for="sonido-${categoria}">${texto}</label>\\s*<span class="mi-cuenta__sonido-estado" data-estado-sonido="${categoria}">Desactivado</span>`).exec(bloque);
    assert.ok(control, categoria);
    assert.doesNotMatch(control[1], /checked/, `${categoria}: desactivado al empezar`);
  }
  assert.doesNotMatch(bloque, /<form|name=/, 'se guarda en el dispositivo, no se envía');
  assert.match(vista, /<script type="module" src="\/js\/preferencias-sonido\.js"><\/script>/);
  const script = await leer('public/js/preferencias-sonido.js');
  assert.doesNotMatch(script, /\.play\(|new Audio/, 'activar una preferencia no hace sonar nada');
});

test('8. Las páginas: Connect con su marca de partida; los encuentros, con el estado de siempre; un solo módulo de avisos', async () => {
  const connect = await leer('src/views/connect.ejs');
  assert.match(connect, /<div class="connect connect--ac" data-cuenta="<%= aliasSesion %>" data-recibidas="<%= locals\.recibidas \?\? 0 %>">/);
  assert.match(connect, /<script type="module" src="\/js\/connect-recibidas\.js"><\/script>/);
  assert.match(await leer('public/js/connect-recibidas.js'), /from '\.\/avisos-kme\.js'/);
  assert.match(await leer('public/js/encuentro.js'), /from '\.\/avisos-kme\.js'/);
  assert.match(await leer('src/views/encuentro.ejs'), /data-cuenta="<%= aliasSesion %>"/);
  const avisos = await leer('public/js/avisos-kme.js');
  assert.match(avisos, /from '\.\/avisos-calculos\.js'/);
  assert.match(avisos, /visibilityState/, 'mira si la pestaña está a la vista');
  assert.match(avisos, /\.video-encuentro iframe/, 'el vídeo de los encuentros');
  assert.match(avisos, /\.catch\(/, 'si el navegador bloquea el sonido, sigue funcionando');
  assert.doesNotMatch(avisos, /autoplay|setInterval|Notification/, 'sin reproducción automática ni notificaciones push');
  assert.match(await leer('public/js/connect.js'), /kme:aplicar-reacciones/, 'los números, con la misma función que al reaccionar');
});

test('9. Los efectos: un halo suave y sin parpadeos, y uno quieto si se pide menos movimiento; sin mover nada', async () => {
  // El realce de las reacciones va en estilos.css (con el «latido» de siempre; la cargan Connect y «Luces»):
  // connect-ac.css no admite animaciones (connect-ac.test.js).
  const escenario = sinComentarios(await leer('public/css/escenario.css'));
  const estilos = sinComentarios(await leer('public/css/estilos.css'));
  for (const [hoja, css, clase, animacion] of [['escenario.css', escenario, '.encuentro--celebrando .energia', 'meta-celebrada'], ['estilos.css', estilos, '.reacciones--recibidas', 'reaccion-recibida']]) {
    assert.match(css, new RegExp(`${clase.replace(/[.-]/g, (c) => `\\${c}`)} \\{[^}]*box-shadow:`), `${hoja}: el cambio estático (también con menos movimiento)`);
    const conMovimiento = /@media \(prefers-reduced-motion: no-preference\) \{([\s\S]*?)\n\}/g;
    const bloques = [...css.matchAll(conMovimiento)].map((m) => m[1]).join('\n');
    assert.match(bloques, new RegExp(`animation: ${animacion} `), `${hoja}: la animación, solo sin «menos movimiento»`);
    const fotogramas = new RegExp(`@keyframes ${animacion} \\{([\\s\\S]*?)\\n  \\}`).exec(bloques)?.[1] ?? '';
    assert.ok(fotogramas, `${hoja}: sus fotogramas`);
    assert.doesNotMatch(fotogramas, /transform|width|height|margin|padding|top|left/, `${hoja}: no desplaza nada`);
    assert.doesNotMatch(css.replace(conMovimiento, ''), new RegExp(`animation: ${animacion}`), `${hoja}: ninguna animación fuera`);
  }
  assert.match(sinComentarios(await leer('public/css/identidad.css')), /\.aviso-kme \{[^}]*position: fixed;/, 'el aviso visible, sin empujar la página');
});

const hayConfiguracion = () => ['PGHOST', 'PGDATABASE', 'PGUSER', 'PGPASSWORD', 'SESSION_SECRET']
  .every((k) => process.env[k] && !process.env[k].startsWith('CAMBIAR_POR'));
let servidor, base, cerrarPool, consulta;
const sufijo = crypto.randomBytes(4).toString('hex');
const password = 'Prueba-' + crypto.randomBytes(6).toString('hex');
const UNO = { usuario: `test_${sufijo}_avu`, alias: `fan_${sufijo}_avu` }; // recibe
const DOS = { usuario: `test_${sufijo}_avd`, alias: `fan_${sufijo}_avd` }; // reacciona
const LUCES = '/escenario/encuentros/luces-que-nos-unen-001';

function navegador() {
  let cookie = '';
  async function pedir(ruta, { metodo = 'GET', datos, json = false } = {}) {
    const res = await fetch(base + ruta, {
      method: metodo, redirect: 'manual',
      headers: { cookie, ...(json ? { accept: 'application/json' } : {}), ...(datos ? { 'content-type': 'application/x-www-form-urlencoded' } : {}) },
      body: datos ? formulario(datos) : undefined,
    });
    const c = res.headers.get('set-cookie'); if (c) cookie = c.split(';')[0];
    const texto = await res.text();
    let cuerpo = null; try { cuerpo = JSON.parse(texto); } catch { /* HTML */ }
    return { estado: res.status, html: texto, cuerpo, cache: res.headers.get('cache-control') };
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

before(async () => {
  if (!hayConfiguracion()) return;
  const { crearApp } = await import('../src/app.js');
  ({ cerrarPool, consulta } = await import('../src/config/db.js'));
  const { crearCuenta } = await import('../src/services/authService.js');
  for (const c of [UNO, DOS]) c.id = (await crearCuenta({ ...c, password })).id;
  const { app } = crearApp();
  await new Promise((ok) => { servidor = app.listen(0, '127.0.0.1', ok); });
  base = `http://127.0.0.1:${servidor.address().port}`;
});
after(async () => {
  if (!servidor) return;
  try {
    const usuarios = [UNO.usuario, DOS.usuario];
    await consulta(`DELETE FROM sesiones WHERE sess->>'usuarioId' IN (SELECT id::text FROM usuarios WHERE usuario = ANY($1))`, [usuarios]);
    await consulta('DELETE FROM usuarios WHERE usuario = ANY($1)', [usuarios]);
  } finally { await new Promise((ok) => servidor.close(ok)); await cerrarPool(); }
});

test('10. Reacciones recibidas, en el servidor', { skip: !hayConfiguracion() && 'falta app/.env.local' }, async (t) => {
  const uno = await entrar(UNO), dos = await entrar(DOS);
  const recibidas = (nav, desde) => nav.pedir(`/connect/recibidas${desde === undefined ? '' : `?desde=${desde}`}`, { json: true });

  await t.test('los sonidos se sirven con 7 días de caché; los originales, no', async () => {
    for (const nombre of Object.keys(SONIDOS)) {
      const r = await fetch(`${base}/sonidos/${nombre}`);
      assert.equal(r.status, 200, nombre);
      assert.match(r.headers.get('content-type'), /^audio\/mpeg/);
      assert.match(r.headers.get('cache-control') ?? '', /max-age=604800/);
    }
    for (const nombre of Object.keys(ORIGINALES)) assert.equal((await fetch(`${base}/assets/sonidos/${nombre}`)).status, 404);
  });

  await t.test('sin sesión, 401 en JSON', async () => {
    const r = await navegador().pedir('/connect/recibidas', { json: true });
    assert.equal(r.estado, 401);
    assert.ok(r.cuerpo?.error);
  });

  let idPub, marca;
  await t.test('Connect: la marca de partida en la página; una reacción propia no cuenta', async () => {
    await uno.enviar('/connect/publicaciones', { emocion: 'feliz' });
    idPub = (await consulta('SELECT id FROM publicaciones WHERE id_usuario = $1 ORDER BY id DESC LIMIT 1', [UNO.id])).rows[0].id;
    const r = await recibidas(uno);
    assert.equal(r.estado, 200);
    assert.match(r.cache ?? '', /no-store/);
    marca = r.cuerpo.ultima;
    assert.equal(typeof marca, 'number');
    assert.match((await uno.pedir('/connect')).html, new RegExp(`data-recibidas="${marca}"`));
    await uno.enviar(`/connect/publicaciones/${idPub}/reacciones`, { tipo: 'corazon' });
    const despues = await recibidas(uno, marca);
    assert.equal(despues.cuerpo.ultima, marca, 'la propia no sube la marca');
    assert.deepEqual(despues.cuerpo.publicaciones, []);
  });

  await t.test('Connect: dos reacciones de otra persona llegan juntas, con los números exactos', async () => {
    await dos.enviar(`/connect/publicaciones/${idPub}/reacciones`, { tipo: 'corazon' });
    await dos.enviar(`/connect/publicaciones/${idPub}/reacciones`, { tipo: 'corazon' });
    const r = (await recibidas(uno, marca)).cuerpo;
    assert.ok(r.ultima > marca);
    assert.deepEqual(Object.keys(r.por), [String(idPub)]);
    assert.equal(r.publicaciones.length, 1);
    assert.equal(r.publicaciones[0].id, Number(idPub));
    assert.equal(r.publicaciones[0].reacciones.find((x) => x.id === 'corazon').total, 3, '1 propia y 2 de otra persona');
    assert.equal(r.publicaciones[0].totalMias, 1, 'las tuyas, de quien mira');
    const otraVez = (await recibidas(uno, r.ultima)).cuerpo;
    assert.deepEqual(otraVez.publicaciones, [], 'lo ya visto no vuelve a llegar');
    marca = r.ultima;
  });

  await t.test('Connect: una reacción retirada no avisa; otra cuenta no ve lo que recibe la primera', async () => {
    await dos.enviar(`/connect/publicaciones/${idPub}/reacciones/quitar`, { que: 'ultima' });
    const r = (await recibidas(uno, marca)).cuerpo;
    assert.ok(r.ultima <= marca, 'retirar no sube la marca');
    assert.deepEqual(r.publicaciones, []);
    const deDos = (await recibidas(dos, 0)).cuerpo;
    assert.equal(String(idPub) in deDos.por, false, 'solo el contenido propio');
    assert.equal(deDos.publicaciones.some((p) => String(p.id) === String(idPub)), false);
    assert.equal((await recibidas(uno, 'x')).estado, 200, 'una marca rara cuenta como 0');
  });

  await t.test('Luces: el estado lleva lo recibido en tus mensajes, sin las reacciones propias', async () => {
    const pub = await uno.enviar(`${LUCES}/mensajes`, { actuacion: 'twice-tt', iconos: ['cara-feliz'] });
    assert.ok([200, 302].includes(pub.estado));
    const idMsg = (await consulta('SELECT id FROM encuentro_mensajes WHERE id_usuario = $1 ORDER BY id DESC LIMIT 1', [UNO.id])).rows[0].id;
    const antes = (await uno.pedir(`${LUCES}/estado`, { json: true })).cuerpo.recibidas;
    assert.equal(typeof antes.ultima, 'number');
    await uno.enviar(`${LUCES}/mensajes/${idMsg}/reacciones`, { tipo: 'corazon' });
    assert.equal((await uno.pedir(`${LUCES}/estado`, { json: true })).cuerpo.recibidas.ultima, antes.ultima, 'la propia no cuenta');
    await dos.enviar(`${LUCES}/mensajes/${idMsg}/reacciones`, { tipo: 'aplauso' });
    const ahora = (await uno.pedir(`${LUCES}/estado`, { json: true })).cuerpo.recibidas;
    assert.ok(ahora.ultima > antes.ultima);
    assert.ok(ahora.por[idMsg] > antes.ultima, 'en ese mensaje');
    const deDos = (await dos.pedir(`${LUCES}/estado`, { json: true })).cuerpo.recibidas;
    assert.equal(String(idMsg) in deDos.por, false, 'otra cuenta no lo recibe');
    assert.equal((await uno.pedir('/escenario/encuentros/primer-encore-001/estado', { json: true })).cuerpo.recibidas, null, 'Primer Encore no tiene conversación');
  });
});
