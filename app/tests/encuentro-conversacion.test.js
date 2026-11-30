// «Luces que nos unen» ampliado (D118, encargo de la autora del 29/11): elegir entre 12 actuaciones,
// expresarse con mensajes de iconos y reaccionar a los de otros fans.
// - Página: «Buscar grupo» (solo los 12 grupos; sin JavaScript, en el servidor), la lista de actuaciones
//   (enlaces ?actuacion=) y UN reproductor, el de la elección de cada uno (nada se guarda: otra cuenta
//   sigue con el suyo). Debajo, el título, «Ver en YouTube» y «Condiciones de YouTube» (las Políticas
//   para desarrolladores de YouTube piden enlazarlas); sin el texto de antes ni anunciar un directo.
// - Compositor: «¿Qué te hace sentir esta actuación?», «Tu mensaje será sobre: grupo · actuación»,
//   de 1 a 5 iconos del catálogo de Connect, sin texto libre. El mensaje guarda su encuentro y su
//   actuación para siempre.
// - Muro: «Esta actuación» y «Todo el encuentro»; cada mensaje con su perfil, alias, actuación, iconos,
//   «Ver esta actuación» y las reacciones de Connect (mismas reglas). Borrar, solo lo propio.
// - Límites: un mensaje cada 10 s y 20 por hora, por cuenta y encuentro.
// - Nada de esto da Kpopis, tesoros, apoyos ni energía. Primer Encore no cambia.
// Necesitan app/.env.local. Ejecutar desde app/:  npm test

import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import ejs from 'ejs';
import { ACTUACIONES } from '../src/catalogos/actuaciones.js';
import { ICONOS_MENSAJE, MAX_REACCIONES_POR_TIPO } from '../src/catalogos/connect.js';
import { buscarEncuentro } from '../src/catalogos/encuentros.js';
import { decidirDestino } from '../public/js/encuentro-destino.js';
import { zonasQueCambian, ZONAS } from '../public/js/encuentro-estado.js';

let servidor, base, cerrarPool, consulta;
const sufijo = crypto.randomBytes(4).toString('hex');
const password = 'Prueba-' + crypto.randomBytes(6).toString('hex');
const cuenta = (l) => ({ usuario: `test_${sufijo}_cv${l}`, alias: `fan_${sufijo}_cv${l}` });
const A = cuenta('a'), B = cuenta('b'), C = cuenta('c'), D = cuenta('d'), E = cuenta('e');
const LUCES = 'luces-que-nos-unen-001', PRIMER = 'primer-encore-001';
const pagina = (id = LUCES) => `/escenario/encuentros/${id}`;
const leer = (ruta) => readFileSync(new URL(ruta, import.meta.url), 'utf8');

function hayConfiguracion() {
  return ['PGHOST', 'PGDATABASE', 'PGUSER', 'PGPASSWORD', 'SESSION_SECRET']
    .every((k) => process.env[k] && !process.env[k].startsWith('CAMBIAR_POR'));
}
function navegador() {
  let cookie = '';
  async function pedir(ruta, { metodo = 'GET', datos, json } = {}) {
    const tipo = datos ? { 'content-type': 'application/x-www-form-urlencoded' } : {};
    const cuerpo = datos ? new URLSearchParams(Object.entries(datos).flatMap(([k, v]) => [].concat(v).map((x) => [k, x]))).toString() : undefined;
    const res = await fetch(base + ruta, { method: metodo, redirect: 'manual', headers: { cookie, ...tipo, ...(json ? { accept: 'application/json' } : {}) }, body: cuerpo });
    const c = res.headers.get('set-cookie'); if (c) cookie = c.split(';')[0];
    const html = await res.text();
    let datosJson = null; try { datosJson = JSON.parse(html); } catch { /* HTML */ }
    return { estado: res.status, destino: res.headers.get('location'), csp: res.headers.get('content-security-policy') ?? '', html, cuerpo: datosJson };
  }
  const token = async () => /name="_csrf" value="([a-f0-9]+)"/.exec((await pedir(cookie ? '/mi-kme' : '/entrar')).html)[1];
  return { pedir, enviar: async (ruta, datos = {}, op = {}) => pedir(ruta, { metodo: 'POST', datos: { _csrf: await token(), ...datos }, ...op }) };
}
async function entrar(c) { const n = navegador(); assert.equal((await n.enviar('/entrar', { usuario: c.usuario, password })).estado, 302); return n; }
const texto = (html) => html.replace(/<(script|style|template)[\s\S]*?<\/\1>/g, '').replace(/<[^>]+>/g, ' ').replace(/&#34;|&quot;/g, '"').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ');
const escapar = (t) => t.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&');
const articulo = (html, id) => new RegExp(`<article id="mensaje-${id}"[\\s\\S]*?</article>`).exec(html)?.[0] ?? '';
const muro = (html) => /data-zona="muro"[\s\S]*?<!-- fin muro -->/.exec(html)?.[0] ?? '';
const publicar = (nav, actuacion, iconos, op) => nav.enviar(`${pagina()}/mensajes`, { actuacion, iconos }, op);
const mensajesDe = async (id) => (await consulta('SELECT id, id_encuentro, id_actuacion, iconos FROM encuentro_mensajes WHERE id_usuario = $1 ORDER BY id', [id])).rows;
const fila = async (id) => (await consulta('SELECT id_usuario, id_encuentro, id_actuacion, iconos FROM encuentro_mensajes WHERE id = $1', [id])).rows[0];
const reaccionesDe = async (idMensaje, idUsuario) => (await consulta('SELECT tipo FROM encuentro_mensaje_reacciones WHERE id_mensaje = $1 AND id_usuario = $2', [idMensaje, idUsuario])).rows.map((r) => r.tipo);
async function recompensas(id) {
  const n = async (sql) => (await consulta(sql, [id])).rows[0].n;
  return {
    kpopis: await n('SELECT COALESCE(SUM(cantidad),0)::int AS n FROM kpopis_movimientos WHERE id_usuario = $1'),
    tesoros: await n('SELECT count(*)::int AS n FROM tesoros_usuario WHERE id_usuario = $1'),
    apoyos: await n('SELECT count(*)::int AS n FROM encuentro_aportaciones WHERE id_usuario = $1'),
  };
}

before(async () => {
  if (!hayConfiguracion()) return;
  const { crearApp } = await import('../src/app.js');
  ({ cerrarPool, consulta } = await import('../src/config/db.js'));
  const { crearCuenta } = await import('../src/services/authService.js');
  for (const c of [A, B, C, D, E]) c.id = (await crearCuenta({ ...c, password })).id;
  const { app } = crearApp();
  await new Promise((ok) => { servidor = app.listen(0, '127.0.0.1', ok); });
  base = `http://127.0.0.1:${servidor.address().port}`;
});
after(async () => {
  if (!servidor) return;
  try {
    const usuarios = [A, B, C, D, E].map((c) => c.usuario);
    await consulta(`DELETE FROM sesiones WHERE sess->>'usuarioId' IN (SELECT id::text FROM usuarios WHERE usuario = ANY($1))`, [usuarios]);
    await consulta('DELETE FROM usuarios WHERE usuario = ANY($1)', [usuarios]); // con sus mensajes y reacciones
  } finally { await new Promise((ok) => servidor.close(ok)); await cerrarPool(); }
});

// --- Sin base de datos ---

test('cambiar de vídeo con un mensaje a medias no lo cambia de destino sin preguntar', () => {
  assert.deepEqual(decidirDestino({ destino: 'bts-dynamite', nueva: 'twice-tt', conIconos: false }), { destino: 'twice-tt', preguntar: false }, 'sin iconos, el mensaje sigue al vídeo');
  assert.deepEqual(decidirDestino({ destino: 'bts-dynamite', nueva: 'twice-tt', conIconos: true }), { destino: 'bts-dynamite', preguntar: true }, 'a medias: se queda y se ofrece cambiarlo');
  assert.deepEqual(decidirDestino({ destino: 'twice-tt', nueva: 'twice-tt', conIconos: true }), { destino: 'twice-tt', preguntar: false }, 'la misma actuación: nada');
});

test('lo que se renueva solo: el muro es una zona más; el script trae la página con la actuación y la vista elegidas', () => {
  assert.ok(ZONAS.includes('muro'));
  const antes = { aportaciones: 2, meta: 6, energia: 33, alcanzada: false, abierto: true, mias: [], completo: false, recogido: false, puedeRecoger: false, fans: [], muro: '1:5:0:0' };
  assert.deepEqual(zonasQueCambian(antes, { ...antes, muro: '2:6:0:0' }), ['muro'], 'un mensaje nuevo');
  assert.deepEqual(zonasQueCambian(antes, { ...antes, muro: '1:5:1:3' }), ['muro'], 'una reacción nueva');
  assert.deepEqual(zonasQueCambian(antes, structuredClone(antes)), [], 'nada nuevo: nada');
  const script = leer('../public/js/encuentro.js');
  assert.match(script, /location\.pathname \+ location\.search/, 'pide la página con ?actuacion= y ?muro=');
  assert.match(script, /closest\('\[id\]'\)/, 'el foco vuelve al mismo mensaje, no al primero que se parezca');
  assert.match(script, /\.open = true/, 'los desplegables abiertos siguen abiertos');
});

test('el script de la conversación no escucha al reproductor, no lo arranca solo y no pinta HTML del navegador', () => {
  const script = leer('../public/js/encuentro-conversacion.js');
  assert.doesNotMatch(script, /innerHTML|outerHTML|insertAdjacentHTML|document\.write/);
  assert.doesNotMatch(script, /postMessage|addEventListener\(['"]message|enablejsapi|autoplay|onYouTube/i);
  assert.match(script, /history\.replaceState/, 'la elección va en la dirección, solo para quien la hace');
  assert.match(script, /dataset\.embed/, 'el reproductor sale de lo que pinta el servidor');
  // Reutiliza las reacciones de Connect: su script reconoce también los mensajes del encuentro.
  assert.match(leer('../public/js/connect.js'), /escenario\\\/encuentros/);
});

test('con la meta o tus tres apoyos, una invitación a seguir en la conversación (nunca «ya no queda nada»)', async () => {
  const e = buscarEncuentro(LUCES);
  const html = await ejs.renderFile(fileURLToPath(new URL('../src/views/encuentro.ejs', import.meta.url)), {
    encuentro: {
      id: LUCES, nombre: e.nombre, lema: e.lema, texto: e.texto, meta: 6, abierto: true, aportaciones: 6, energia: 100, alcanzada: true, fansLuz: 2, conversacion: true,
      acciones: e.acciones.map((a) => ({ ...a, usada: true })), fans: [], mias: ['aplauso', 'corazon', 'luz'], completo: true,
      reconocimiento: e.reconocimiento, recogido: false, puedeRecoger: false, premio: null, otros: [], video: null,
    },
    estadoPublico: {}, aviso: '', error: null, csrfToken: 'ficticio', titulo: e.nombre, aliasSesion: 'fan_demo', rutaActual: '/escenario',
  });
  const energia = /data-zona="energia"[\s\S]*?<\/section>/.exec(html)?.[0] ?? '';
  const apoyo = /data-zona="acciones"[\s\S]*?<\/section>/.exec(html)?.[0] ?? '';
  assert.match(energia, /<a class="enlace" href="#conversacion">[^<]*conversación[^<]*<\/a>/, 'con la meta alcanzada');
  assert.match(apoyo, /<a class="enlace" href="#conversacion">[^<]*conversación[^<]*<\/a>/, 'con tus tres apoyos');
  assert.ok(texto(energia).includes('2 fans han aportado su luz'), 'fans distintos, por sus aportaciones');
});

// --- Con la base de datos ---

test('«Luces que nos unen»: actuaciones, mensajes y reacciones', { skip: !hayConfiguracion() && 'falta app/.env.local' }, async (t) => {
  const navA = await entrar(A), navB = await entrar(B), navC = await entrar(C), navD = await entrar(D);
  const navE = await entrar(E); // solo mira: lee el estado como cualquier cuenta
  const inicio = { A: await recompensas(A.id), B: await recompensas(B.id) };
  let idA, idB;

  await t.test('la página: «Buscar grupo», las 12 actuaciones, un solo reproductor (la primera) con «Ver en YouTube» y «Condiciones de YouTube»; sin el texto de antes ni anunciar un directo', async () => {
    const r = await navA.pedir(pagina());
    assert.equal(r.estado, 200);
    assert.match(r.html, /<label for="buscar-grupo">Buscar grupo<\/label>/);
    assert.match(r.html, /<input type="search" id="buscar-grupo" name="buscar"/);
    for (const a of ACTUACIONES) assert.match(r.html, new RegExp(`<a class="actuacion" href="${escapar(pagina())}\\?actuacion=${a.id}"`), a.id);
    assert.equal((r.html.match(/aria-current="true"/g) ?? []).length >= 1, true);
    assert.match(r.html, /<a class="actuacion" href="[^"]*\?actuacion=bts-dynamite" aria-current="true"/, 'la primera, elegida');
    assert.equal((r.html.match(/<iframe/g) ?? []).length, 1, 'un solo reproductor');
    assert.match(r.html, /<iframe src="https:\/\/www\.youtube-nocookie\.com\/embed\/gdZLi9oWNZg\?rel=0&amp;playsinline=1"/);
    assert.match(r.html, /<a class="enlace" href="https:\/\/www\.youtube\.com\/watch\?v=gdZLi9oWNZg">Ver en YouTube<\/a>/);
    assert.match(r.html, /<a class="enlace" href="https:\/\/www\.youtube\.com\/t\/terms">Condiciones de YouTube<\/a>/);
    const leido = texto(r.html);
    assert.ok(leido.includes('BTS · Dynamite'));
    assert.doesNotMatch(leido, /Verlo no cuenta como apoyo|no es un directo|del canal oficial/i, 'el texto que la autora quitó');
    assert.doesNotMatch(leido, /en directo|en vivo|sincroniz/i, 'sin anunciar un directo');
    assert.match(r.csp, /frame-src https:\/\/www\.youtube-nocookie\.com/);
  });

  await t.test('?actuacion= elige el vídeo solo para quien lo pide; otra cuenta sigue con el suyo; un id que no existe, la primera', async () => {
    const a = await navA.pedir(`${pagina()}?actuacion=twice-tt`);
    assert.match(a.html, /embed\/ePpPVE-GGJw/);
    assert.match(a.html, /<a class="actuacion" href="[^"]*\?actuacion=twice-tt" aria-current="true"/);
    assert.equal((a.html.match(/aria-current="true"/g) ?? []).filter(Boolean).length >= 1, true);
    assert.doesNotMatch(a.html, /\?actuacion=bts-dynamite" aria-current/);
    assert.match((await navB.pedir(pagina())).html, /embed\/gdZLi9oWNZg/, 'B, con el suyo');
    const raro = await navA.pedir(`${pagina()}?actuacion=%3Cscript%3E`);
    assert.equal(raro.estado, 200);
    assert.match(raro.html, /embed\/gdZLi9oWNZg/);
    assert.doesNotMatch(raro.html, /<script>/);
  });

  await t.test('sin JavaScript, «Buscar grupo» filtra en el servidor: TXT y TOMORROW X TOGETHER; sin resultados, lo dice', async () => {
    for (const busqueda of ['txt', 'TOMORROW X TOGETHER']) {
      const r = await navA.pedir(`${pagina()}?buscar=${encodeURIComponent(busqueda)}`);
      // Las que no coinciden se quedan en la lista, escondidas (hidden): así, con JavaScript, la misma
      // lista se filtra al escribir.
      const enlaces = [...r.html.matchAll(/<li class="actuaciones__item">\s*<a class="actuacion" href="[^"]*\?actuacion=([a-z0-9-]+)"/g)].map((m) => m[1]);
      assert.deepEqual(enlaces, ['txt-0x1-lovesong'], busqueda);
      assert.equal((r.html.match(/<li class="actuaciones__item" hidden>/g) ?? []).length, 11);
      assert.match(r.html, new RegExp(`name="buscar" value="${escapar(busqueda)}"`));
    }
    const nada = await navA.pedir(`${pagina()}?buscar=%3Cb%3Exyz`);
    assert.equal([...nada.html.matchAll(/<li class="actuaciones__item">/g)].length, 0, 'ninguna a la vista');
    assert.ok(texto(nada.html).includes('Ningún grupo coincide'));
    assert.match(nada.html, /value="&lt;b&gt;xyz"/, 'lo escrito, escapado');
    assert.equal((nada.html.match(/<iframe/g) ?? []).length, 1, 'el reproductor sigue');
  });

  await t.test('el compositor: la pregunta, «Tu mensaje será sobre: grupo · actuación», 5 desplegables con los iconos de Connect y CSRF; fuera de lo que se renueva', async () => {
    const r = await navA.pedir(`${pagina()}?actuacion=twice-tt`);
    const leido = texto(r.html);
    assert.ok(leido.includes('¿Qué te hace sentir esta actuación?'));
    assert.ok(leido.includes('Tu mensaje será sobre: TWICE · TT'));
    const form = new RegExp(`<form method="post" action="${escapar(pagina())}/mensajes"[^>]*>([\\s\\S]*?)</form>`).exec(r.html)?.[1] ?? '';
    assert.match(form, /name="_csrf" value="[a-f0-9]+"/);
    assert.match(form, /<input type="hidden" name="actuacion" value="twice-tt" data-destino>/);
    assert.equal((form.match(/<select name="iconos"/g) ?? []).length, 5);
    for (const i of ICONOS_MENSAJE) assert.match(form, new RegExp(`<option value="${i.id}"`), i.id);
    assert.doesNotMatch(form, /<textarea|type="text"/, 'sin texto libre');
    const zonaMuro = muro(r.html);
    assert.ok(zonaMuro, 'el muro, con su marca de fin');
    assert.doesNotMatch(zonaMuro, /<iframe|data-compositor-encuentro/, 'ni el reproductor ni el compositor se renuevan');
    for (const s of ['/js/connect.js', '/js/connect-publicar.js']) assert.match(r.html, new RegExp(`<script src="${escapar(s)}" defer></script>`));
    assert.match(r.html, /<script type="module" src="\/js\/encuentro-conversacion\.js"><\/script>/);
  });

  await t.test('publicar de 1 a 5 iconos: se guarda con su encuentro y su actuación y sale en el muro con perfil, alias, actuación, iconos, «Ver esta actuación» y reacciones', async () => {
    const r = await publicar(navA, 'twice-tt', ['cara-feliz', 'reaccion-corazon']);
    assert.equal(r.estado, 302);
    assert.equal(r.destino, `${pagina()}?actuacion=twice-tt&publicado=1#conversacion`);
    const [m] = await mensajesDe(A.id);
    idA = m.id;
    assert.deepEqual([m.id_encuentro, m.id_actuacion, m.iconos], [LUCES, 'twice-tt', ['cara-feliz', 'reaccion-corazon']]);
    const p = await navA.pedir(`${pagina()}?actuacion=twice-tt&publicado=1`);
    assert.ok(texto(/<div class="encuentro__avisos" id="encuentro-aviso" role="status">([\s\S]*?)<\/div>/.exec(p.html)?.[1] ?? '').includes('Tu mensaje ya está en la conversación.'));
    const art = articulo(p.html, idA);
    assert.ok(art, 'en el muro de esa actuación');
    assert.ok(texto(art).includes(A.alias));
    assert.ok(texto(art).includes('TWICE · TT'));
    assert.match(art, /class="mensaje-encuentro__perfil"/);
    assert.match(art, /<img src="[^"]+" alt="Feliz"/);
    assert.match(art, /<img src="[^"]+" alt="Corazón"/);
    assert.match(art, new RegExp(`<a class="enlace mensaje-encuentro__ver" href="${escapar(pagina())}\\?actuacion=twice-tt#reproductor" data-ver-actuacion="twice-tt">Ver esta actuación</a>`));
    assert.match(art, new RegExp(`<form method="post" action="${escapar(pagina())}/mensajes/${idA}/reacciones" class="reacciones"`));
    // Con JavaScript: 201 y el id; sin recargar la página (el reproductor sigue).
    const j = await publicar(navB, 'aespa-next-level', ['kpop-microfono'], { json: true });
    assert.equal(j.estado, 201);
    idB = j.cuerpo.id;
    assert.equal((await fila(idB)).id_actuacion, 'aespa-next-level');
  });

  await t.test('iconos y actuación los comprueba el servidor: ninguno, más de 5, uno que no existe o una actuación de fuera, 400 y nada guardado', async () => {
    const casos = [
      [{ actuacion: 'twice-tt', iconos: [] }, 'Elige entre 1 y 5 iconos de la lista.'],
      [{ actuacion: 'twice-tt', iconos: ['', '', ''] }, 'Elige entre 1 y 5 iconos de la lista.'],
      [{ actuacion: 'twice-tt', iconos: Array(6).fill('cara-feliz') }, 'Elige entre 1 y 5 iconos de la lista.'],
      [{ actuacion: 'twice-tt', iconos: ['no-existe'] }, 'Elige entre 1 y 5 iconos de la lista.'],
      [{ actuacion: 'otra', iconos: ['cara-feliz'] }, 'Esa actuación no está en el encuentro.'],
      [{ actuacion: '', iconos: ['cara-feliz'] }, 'Esa actuación no está en el encuentro.'],
      [{ iconos: ['cara-feliz'] }, 'Esa actuación no está en el encuentro.'],
    ];
    for (const [datos, mensaje] of casos) {
      const r = await navD.enviar(`${pagina()}/mensajes`, datos);
      assert.equal(r.estado, 400, JSON.stringify(datos));
      assert.ok(texto(r.html).includes(mensaje), mensaje);
      const j = await navD.enviar(`${pagina()}/mensajes`, datos, { json: true });
      assert.equal(j.estado, 400);
      assert.equal(j.cuerpo.error, mensaje);
    }
    assert.deepEqual(await mensajesDe(D.id), []);
  });

  await t.test('el mensaje se queda con su actuación: cambiar de vídeo no lo cambia; «Esta actuación» y «Todo el encuentro»', async () => {
    const bts = await navA.pedir(`${pagina()}?actuacion=bts-dynamite`);
    assert.equal(articulo(bts.html, idA), '', 'en «Esta actuación» (BTS), no');
    assert.match(muro(bts.html), new RegExp(`<a class="filtro-muro" href="${escapar(pagina())}\\?actuacion=bts-dynamite&amp;muro=actuacion" aria-current="true">Esta actuación</a>`));
    assert.match(muro(bts.html), new RegExp(`<a class="filtro-muro" href="${escapar(pagina())}\\?actuacion=bts-dynamite&amp;muro=todo">Todo el encuentro</a>`));
    const todo = await navA.pedir(`${pagina()}?actuacion=bts-dynamite&muro=todo`);
    assert.match(todo.html, /<a class="filtro-muro" href="[^"]*muro=todo" aria-current="true">Todo el encuentro<\/a>/);
    const deA = articulo(todo.html, idA), deB = articulo(todo.html, idB);
    assert.ok(texto(deA).includes('TWICE · TT'), 'con su actuación, aunque estés viendo BTS');
    assert.ok(texto(deB).includes('aespa · Next Level'));
    assert.match(deB, /data-ver-actuacion="aespa-next-level">Ver esta actuación<\/a>/, 'para descubrir otras');
    assert.equal((await fila(idA)).id_actuacion, 'twice-tt');
  });

  await t.test('reacciones como en Connect: suman, tope de 10 por tipo, quitar la última o todas las tuyas, nunca las de otra cuenta', async () => {
    const ruta = `${pagina()}/mensajes/${idA}/reacciones`;
    const r = await navB.enviar(ruta, { tipo: 'corazon' }, { json: true });
    assert.equal(r.estado, 200);
    assert.equal(r.cuerpo.reacciones.find((x) => x.id === 'corazon').total, 1);
    assert.equal(r.cuerpo.totalMias, 1);
    await navA.enviar(ruta, { tipo: 'aplauso' }, { json: true });
    for (let n = 0; n < MAX_REACCIONES_POR_TIPO + 1; n++) await navB.enviar(ruta, { tipo: 'fuego' }, { json: true });
    assert.equal((await reaccionesDe(idA, B.id)).filter((x) => x === 'fuego').length, MAX_REACCIONES_POR_TIPO, 'tope de 10');
    const tope = await navB.enviar(ruta, { tipo: 'fuego' }, { json: true });
    assert.equal(tope.cuerpo.reacciones.find((x) => x.id === 'fuego').completa, true);
    const ultima = await navB.enviar(`${ruta}/quitar`, { que: 'ultima' }, { json: true });
    assert.equal(ultima.cuerpo.totalMias, MAX_REACCIONES_POR_TIPO);
    await navB.enviar(`${ruta}/quitar`, { que: 'todas' }, { json: true });
    assert.deepEqual(await reaccionesDe(idA, B.id), [], 'las de B, fuera');
    assert.deepEqual(await reaccionesDe(idA, A.id), ['aplauso'], 'la de A sigue');
    const mal = await navB.enviar(ruta, { tipo: 'no-existe' }, { json: true });
    assert.equal(mal.estado, 400);
    assert.equal(mal.cuerpo.error, 'Esa reacción no existe.');
    assert.equal((await navB.enviar(`${pagina()}/mensajes/999999999/reacciones`, { tipo: 'corazon' }, { json: true })).estado, 404);
    const sinJs = await navB.enviar(ruta, { tipo: 'corazon' });
    assert.equal(sinJs.estado, 302);
    assert.equal(sinJs.destino, `${pagina()}?actuacion=twice-tt#mensaje-${idA}`);
  });

  await t.test('borrar: solo lo propio; otra cuenta no puede (404) y el mensaje sigue; al borrarlo, sus reacciones también', async () => {
    const ajeno = await navB.enviar(`${pagina()}/mensajes/${idA}/eliminar`, {});
    assert.equal(ajeno.estado, 404);
    assert.ok(texto(ajeno.html).includes('Ese mensaje no existe.'));
    assert.equal((await navB.enviar(`${pagina()}/mensajes/${idA}/eliminar`, {}, { json: true })).estado, 404);
    assert.ok(await fila(idA), 'sigue ahí');
    const mio = await navA.enviar(`${pagina()}/mensajes/${idA}/eliminar`, {}, { json: true });
    assert.equal(mio.estado, 200);
    assert.deepEqual(mio.cuerpo, { eliminado: true });
    assert.equal(await fila(idA), undefined);
    assert.equal((await consulta('SELECT count(*)::int AS n FROM encuentro_mensaje_reacciones WHERE id_mensaje = $1', [idA])).rows[0].n, 0);
    const sinJs = await navB.enviar(`${pagina()}/mensajes/${idB}/eliminar`, {});
    assert.equal(sinJs.destino, `${pagina()}?actuacion=aespa-next-level&borrado=1#conversacion`);
    assert.equal(await fila(idB), undefined);
  });

  await t.test('límites: un mensaje cada 10 segundos y 20 por hora, por cuenta (429 con su mensaje)', async () => {
    assert.equal((await publicar(navC, 'ive-love-dive', ['cara-feliz'])).estado, 302);
    const seguido = await publicar(navC, 'ive-love-dive', ['cara-feliz']);
    assert.equal(seguido.estado, 429);
    assert.ok(texto(seguido.html).includes('Espera unos segundos antes de publicar otro mensaje.'));
    const seguidoJson = await publicar(navC, 'ive-love-dive', ['cara-feliz'], { json: true });
    assert.equal(seguidoJson.estado, 429);
    assert.equal((await mensajesDe(C.id)).length, 1);
    await consulta(`UPDATE encuentro_mensajes SET creado_en = now() - interval '11 seconds' WHERE id_usuario = $1`, [C.id]);
    assert.equal((await publicar(navC, 'ive-love-dive', ['cara-feliz'])).estado, 302, 'pasados 10 s, sí');
    await consulta(`INSERT INTO encuentro_mensajes (id_usuario, id_encuentro, id_actuacion, iconos, creado_en)
                    SELECT $1, $2, 'ive-love-dive', ARRAY['cara-feliz'], now() - interval '30 minutes' FROM generate_series(1, 18)`, [C.id, LUCES]);
    await consulta(`UPDATE encuentro_mensajes SET creado_en = now() - interval '11 seconds' WHERE id_usuario = $1 AND creado_en > now() - interval '11 seconds'`, [C.id]);
    const muchos = await publicar(navC, 'ive-love-dive', ['cara-feliz']);
    assert.equal(muchos.estado, 429);
    assert.ok(texto(muchos.html).includes('Has publicado muchos mensajes en poco tiempo. Vuelve dentro de un rato.'));
    assert.equal((await mensajesDe(C.id)).length, 20);
  });

  await t.test('publicar y reaccionar no dan Kpopis, tesoros, apoyos ni energía', async () => {
    assert.deepEqual(await recompensas(A.id), inicio.A);
    assert.deepEqual(await recompensas(B.id), inicio.B);
    assert.deepEqual(await recompensas(C.id), { kpopis: 0, tesoros: 0, apoyos: 0 });
    const e = (await navC.pedir(`${pagina()}/estado`, { json: true })).cuerpo;
    assert.equal(e.fans.some((f) => f.alias === C.alias), false, 'publicar no te pone entre quienes aportaron');
  });

  await t.test('la luz fandom: «N fans han aportado su luz» cuenta fans distintos por sus aportaciones', async () => {
    const distintos = async () => (await consulta('SELECT count(DISTINCT id_usuario)::int AS n FROM encuentro_aportaciones WHERE id_encuentro = $1', [LUCES])).rows[0].n;
    const antes = await distintos();
    await navD.enviar(`${pagina()}/aportar`, { accion: 'aplauso' });
    await navD.enviar(`${pagina()}/aportar`, { accion: 'corazon' });
    const leido = texto((await navD.pedir(pagina())).html);
    const despues = await distintos();
    const n = Number(/(\d+) fans? ha(?:n)? aportado su luz/.exec(leido)?.[1]);
    assert.ok(n >= antes + 1 && n <= despues, `${n} entre ${antes + 1} y ${despues}`);
    assert.doesNotMatch(leido, /conectad[oa]s|viendo ahora|personas viendo/i, 'nunca como gente conectada');
  });

  await t.test('la firma del muro en «/estado» cambia con un mensaje nuevo (así el script renueva solo el muro)', async () => {
    const antes = (await navE.pedir(`${pagina()}/estado`, { json: true })).cuerpo.muro;
    assert.equal(typeof antes, 'string');
    await consulta(`UPDATE encuentro_mensajes SET creado_en = now() - interval '11 seconds' WHERE id_usuario = $1`, [D.id]);
    assert.equal((await publicar(navD, 'itzy-dalla-dalla', ['kpop-pancarta', 'cara-emocion'], { json: true })).estado, 201);
    const despues = (await navD.pedir(`${pagina()}/estado`, { json: true })).cuerpo.muro;
    assert.notEqual(despues, antes);
  });

  await t.test('Primer Encore no cambia: sin buscador, reproductor ni conversación; sus rutas de mensajes, 404', async () => {
    const r = await navA.pedir(pagina(PRIMER));
    assert.equal(r.estado, 200);
    assert.doesNotMatch(r.html, /Buscar grupo|<iframe|data-zona="muro"|data-compositor-encuentro/);
    const p = await navA.enviar(`${pagina(PRIMER)}/mensajes`, { actuacion: 'bts-dynamite', iconos: ['cara-feliz'] });
    assert.equal(p.estado, 404);
    assert.ok(texto(p.html).includes('Este encuentro no tiene conversación.'));
    assert.equal((await navA.enviar(`${pagina('no-existe')}/mensajes`, { actuacion: 'bts-dynamite', iconos: ['cara-feliz'] })).estado, 404);
  });

  await t.test('sin sesión, publicar lleva a «Entrar» (401 en JSON); sin CSRF, 403', async () => {
    const anon = navegador();
    const r = await anon.pedir(`${pagina()}/mensajes`, { metodo: 'POST', datos: { actuacion: 'bts-dynamite', iconos: 'cara-feliz' } });
    assert.equal(r.estado, 302);
    assert.equal(r.destino, '/entrar');
    assert.equal((await anon.pedir(`${pagina()}/mensajes`, { metodo: 'POST', datos: { actuacion: 'bts-dynamite' }, json: true })).estado, 401);
    const sinToken = await navA.pedir(`${pagina()}/mensajes`, { metodo: 'POST', datos: { actuacion: 'bts-dynamite', iconos: 'cara-feliz' } });
    assert.equal(sinToken.estado, 403);
  });
});
