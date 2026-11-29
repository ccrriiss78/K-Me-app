// Connect con la dirección visual A+C (D097, E0113), sin tocar la base de datos. La autora eligió la
// recomendación del asistente: «todo sin base de datos y la emoción por el camino A».
// - Cabecera: «Connect» y el lema «Aquí el fan tiene voz».
// - Un iniciador: el mini diseño propio, «¿Qué quieres compartir hoy?» y «Crear publicación», que abre
//   el compositor (un <dialog>; sin JavaScript se ve en la página y el enlace lleva hasta él). Ya no hay
//   una columna lateral fija.
// - El compositor: qué es, el mensaje con iconos, la emoción (obligatoria: camino A), el diseño y la
//   ayuda; Cancelar y Cerrar (solo con JavaScript) y Publicar al pie.
// - El muro, en una columna, con 30 publicaciones y «Ver más»; un filtro por tipo de mensaje; la lupa
//   en el avatar de cuerpo entero de cada publicación.
// - Sin migración: el filtro usa la columna tipo_mensaje (012) y «Ver más», el orden de siempre.
// Las comprobaciones de la página necesitan app/.env.local; las de la hoja y los scripts, no.
// Desde app/:  npm test

import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { recetaPorDefecto } from '../src/services/avatarCatalogo.js';
import { EMOCIONES } from '../src/catalogos/connect.js';

let servidor, base, cerrarPool, consulta;
const sufijo = crypto.randomBytes(4).toString('hex');
const password = 'Prueba-' + crypto.randomBytes(6).toString('hex');
const A = { usuario: `test_${sufijo}_cac`, alias: `fan_${sufijo}_cac` };
const hayConfiguracion = () => ['PGHOST', 'PGDATABASE', 'PGUSER', 'PGPASSWORD', 'SESSION_SECRET']
  .every((k) => process.env[k] && !process.env[k].startsWith('CAMBIAR_POR'));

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
    await consulta('DELETE FROM usuarios WHERE usuario = $1', [A.usuario]); // borra también sus publicaciones
  } finally {
    await new Promise((ok) => servidor.close(ok));
    await cerrarPool();
  }
});

function formulario(datos) {
  const f = new URLSearchParams();
  for (const [k, v] of Object.entries(datos)) for (const x of [].concat(v)) f.append(k, x);
  return f.toString();
}
const leer = (ruta) => readFile(new URL(ruta, import.meta.url), 'utf8');

test('Connect A+C en la página: cabecera, iniciador, compositor, muro en una columna, filtro, «Ver más» y lupa', { skip: !hayConfiguracion() && 'falta app/.env.local' }, async (t) => {
  let cookie = '';
  async function pedir(ruta, { datos, json } = {}) {
    const tipo = json ? { 'content-type': 'application/json', accept: 'application/json' } : datos ? { 'content-type': 'application/x-www-form-urlencoded' } : {};
    const res = await fetch(base + ruta, { method: datos || json ? 'POST' : 'GET', redirect: 'manual', headers: { cookie, ...tipo }, body: json ? JSON.stringify(json) : datos ? formulario(datos) : undefined });
    const c = res.headers.get('set-cookie'); if (c) cookie = c.split(';')[0];
    return { estado: res.status, destino: res.headers.get('location'), html: await res.text() };
  }
  const token = async () => /name="_csrf" value="([a-f0-9]+)"/.exec((await pedir(cookie ? '/connect' : '/entrar')).html)[1];
  const enviar = async (ruta, datos) => pedir(ruta, { datos: { _csrf: await token(), ...datos } });
  assert.equal((await enviar('/entrar', { usuario: A.usuario, password })).estado, 302);
  const articulo = (html, id) => new RegExp(`<article id="publicacion-${id}"[\\s\\S]*?</article>`).exec(html)?.[0] ?? '';
  const ultima = async () => (await consulta('SELECT id::text AS id FROM publicaciones WHERE id_usuario = $1 ORDER BY id DESC LIMIT 1', [A.id])).rows[0].id;

  await t.test('1. la cabecera con el lema, el iniciador y ninguna columna lateral fija', async () => {
    const html = (await pedir('/connect')).html;
    assert.match(html, /<h1 class="connect__titulo">Connect<\/h1>\s*<p class="connect__subtitulo">Aquí el fan tiene voz<\/p>/);
    const iniciador = /<section class="iniciador"[\s\S]*?<\/section>/.exec(html)?.[0] ?? '';
    assert.match(iniciador, /aria-labelledby="iniciador-pregunta"/);
    assert.match(iniciador, /<span class="iniciador__diseno" aria-hidden="true">[\s\S]*?<\/span>/, 'el mini diseño, decorativo');
    assert.match(iniciador, /<p class="iniciador__pregunta" id="iniciador-pregunta">¿Qué quieres compartir hoy\?<\/p>/);
    assert.match(iniciador, /<a class="boton iniciador__boton" href="#compositor" data-abrir-compositor>Crear publicación<\/a>/, 'sin JavaScript, lleva al compositor');
    assert.doesNotMatch(html, /connect__lateral|connect__columnas/, 'sin la columna lateral fija');
    // Sin imagen de perfil, el mini diseño es la inicial.
    assert.match(iniciador, new RegExp(`<span class="iniciador__inicial">${A.alias.charAt(0).toUpperCase()}</span>`));
  });

  await t.test('2. el compositor: diálogo con su título, las cinco partes en orden, la emoción obligatoria (camino A) y los botones', async () => {
    const html = (await pedir('/connect')).html;
    const dialogo = /<dialog class="compositor" id="compositor" aria-labelledby="titulo-compositor" open>([\s\S]*?)<\/dialog>/.exec(html)?.[1] ?? '';
    assert.ok(dialogo, 'el compositor, abierto en la página (sin JavaScript se ve ahí)');
    assert.match(dialogo, /<form method="post" action="\/connect\/publicaciones" class="publicar compositor__formulario" data-borrador="[^"]+">/);
    assert.match(dialogo, /<h2 class="compositor__titulo" id="titulo-compositor">Crear publicación<\/h2>/);
    assert.match(dialogo, /<button type="button" class="compositor__cerrar" data-cerrar-compositor hidden>Cerrar <span aria-hidden="true">×<\/span><\/button>/, 'Cerrar, solo con JavaScript');
    // Desde E0115 (con permiso de la autora), sin «¿Qué es?»: el tipo ya no se elige al publicar normal.
    assert.doesNotMatch(dialogo, /compositor__tipos|name="tipo_mensaje"/);
    const marcas = ['data-mensaje', 'class="publicar__grupo compositor__emocion"', 'class="publicar__grupo publicar__diseno"', 'class="compositor__ayuda"', 'class="compositor__pie"'];
    const posiciones = marcas.map((m) => dialogo.indexOf(m));
    assert.ok(posiciones.every((p) => p >= 0), `falta: ${marcas.filter((m, i) => posiciones[i] < 0).join(', ')}`);
    assert.deepEqual([...posiciones].sort((a, b) => a - b), posiciones, `en orden: ${marcas.join(', ')}`);
    for (const e of EMOCIONES) assert.match(dialogo, new RegExp(`<input class="emocion__radio" type="radio" name="emocion" id="emocion-${e.id}" value="${e.id}" required>`), `emoción ${e.id}, obligatoria`);
    assert.match(dialogo, /<p class="compositor__ayuda">Elige cómo te sientes y, si quieres, añade un mensaje con iconos\.<\/p>/, 'la ayuda, sin prometer la emoción opcional');
    const pie = /<div class="compositor__pie">([\s\S]*?)<\/div>/.exec(dialogo)?.[1] ?? '';
    assert.match(pie, /<button type="button" class="boton boton--secundario compositor__cancelar" data-cancelar-compositor hidden>Cancelar<\/button>\s*<button type="submit" class="boton publicar__boton">Publicar<\/button>/);
    assert.match(html, /<script src="\/js\/connect-compositor\.js" defer><\/script>/);
    assert.match(html, /<link rel="stylesheet" href="\/css\/connect-ac\.css">/);
  });

  await t.test('3. el muro, en una columna; con avatar, la lupa en su photocard de cuerpo entero; con la inicial, sin lupa', async () => {
    assert.equal((await enviar('/connect/publicaciones', { emocion: 'feliz', diseno: '' })).estado, 302);
    const sinDiseno = await ultima();
    const r = await pedir('/studio/avatares', { json: { _csrf: await token(), nombre: 'Avatar del muro', receta: recetaPorDefecto() } });
    assert.equal(r.estado, 201);
    assert.equal((await enviar('/connect/publicaciones', { emocion: 'emocion', diseno: `avatar:${JSON.parse(r.html).id}` })).estado, 302);
    const conAvatar = await ultima();
    const html = (await pedir('/connect')).html;
    assert.match(html, /<ol class="muro__lista">/);
    const a = articulo(html, conAvatar);
    assert.match(a, /<div class="publicacion__diseno">\s*<div class="photocard photocard--avatar" data-diseno="avatar" role="img" aria-label="Avatar de [^"]+"><svg[\s\S]*?data-capa="piernas"[\s\S]*?<\/svg><span class="lupa__marco" aria-hidden="true" hidden><\/span><\/div>/, 'el avatar de cuerpo entero, con el marco de la lupa');
    assert.match(a, new RegExp(`<button type="button" class="lupa__abrir" aria-expanded="false" aria-controls="lupa-panel-pub-${conAvatar}" aria-describedby="lupa-ayuda" hidden>`), 'su «Ver detalles»');
    assert.match(a, new RegExp(`<div class="lupa__panel" id="lupa-panel-pub-${conAvatar}" role="group"`));
    assert.doesNotMatch(articulo(html, sinDiseno), /lupa__/, 'con la inicial, sin lupa');
    assert.equal((html.match(/<p class="lupa__ayuda" id="lupa-ayuda" hidden>/g) ?? []).length, 1, 'una ayuda para todo el muro');
    assert.equal((html.match(/<script type="module" src="\/js\/lupa-avatar\.js"><\/script>/g) ?? []).length, 1);
    const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
    assert.deepEqual(ids.filter((id, i) => ids.indexOf(id) !== i), [], 'ids únicos');
  });

  // Desde E0115 (con permiso de la autora): «Todo» y «Retos del fan», que solo enseña las participaciones
  // unidas al reto de Connect (tests/connect-reto.test.js).
  await t.test('4. el filtro: «Todo» y «Retos del fan», la actual marcada, y en «Retos del fan» solo las participaciones del reto', async () => {
    assert.equal((await enviar('/connect/retos/concierto-tres-iconos/participar', { emocion: 'energia', diseno: '', iconos: ['kpop-microfono', 'plan-baile', 'plan-baile'] })).estado, 302);
    const reto = await ultima();
    assert.equal((await enviar('/connect/publicaciones', { emocion: 'calma', diseno: '' })).estado, 302);
    const soloEmocion = await ultima();
    const filtros = (html) => /<nav class="muro__filtros" aria-label="Filtrar el muro por tipo de mensaje">([\s\S]*?)<\/nav>/.exec(html)?.[1] ?? '';
    const todo = (await pedir('/connect')).html;
    assert.deepEqual([...filtros(todo).matchAll(/<a href="([^"]+)"( aria-current="page")?>([^<]+)<\/a>/g)].map((m) => [m[1], Boolean(m[2]), m[3]]), [
      ['/connect', true, 'Todo'], ['/connect?tipo=reto', false, 'Retos del fan'],
    ]);
    const retos = (await pedir('/connect?tipo=reto')).html;
    assert.match(filtros(retos), /<a href="\/connect\?tipo=reto" aria-current="page">Retos del fan<\/a>/);
    assert.ok(articulo(retos, reto), 'la participación, en «Retos del fan»');
    assert.equal(articulo(retos, soloEmocion), '', 'una publicación normal, no');
    assert.doesNotMatch(retos, /class="mensaje-publicado__tipo"[^>]*>(?!Reto<)/, 'solo retos');
    // Un tipo que no existe: el muro entero, como «Todo».
    const raro = await pedir('/connect?tipo=concurso');
    assert.equal(raro.estado, 200);
    assert.match(filtros(raro.html), /<a href="\/connect" aria-current="page">Todo<\/a>/);
  });

  await t.test('5. «Ver más»: 30 por página, sin repetir ni saltarse ninguna, y la vuelta a lo último', async () => {
    // 31 publicaciones antiguas de esta cuenta (de 2001, más viejas que cualquier otra), y una de referencia.
    await consulta(
      `INSERT INTO publicaciones (id_usuario, emocion, creado_en)
       SELECT $1, 'feliz', timestamptz '2001-01-01 10:00+00' + (n || ' minutes')::interval FROM generate_series(0, 31) n`,
      [A.id],
    );
    const viejas = (await consulta(`SELECT id::text AS id FROM publicaciones WHERE id_usuario = $1 AND creado_en < '2002-01-01' ORDER BY creado_en DESC, id DESC`, [A.id])).rows.map((x) => x.id);
    assert.equal(viejas.length, 32);
    const enLaPagina = (html) => [...html.matchAll(/<article id="publicacion-(\d+)"/g)].map((m) => m[1]);
    const p1 = await pedir(`/connect?antes=${viejas[0]}`);
    assert.equal(p1.estado, 200);
    assert.deepEqual(enLaPagina(p1.html), viejas.slice(1, 31), 'las 30 siguientes, en orden');
    const mas = /<a class="boton boton--secundario muro__mas" href="([^"]+)">Ver más publicaciones<\/a>/.exec(p1.html)?.[1];
    assert.equal(mas, `/connect?antes=${viejas[30]}`);
    assert.match(p1.html, /<a class="enlace muro__volver" href="\/connect">Volver a lo último<\/a>/);
    const p2 = await pedir(mas);
    assert.deepEqual(enLaPagina(p2.html), viejas.slice(31), 'la que faltaba');
    assert.doesNotMatch(p2.html, /muro__mas/, 'sin más que ver');
    // La primera página, como mucho 30.
    assert.ok(enLaPagina((await pedir('/connect')).html).length <= 30);
    // Un «antes» que no es un número: la primera página.
    assert.equal((await pedir('/connect?antes=abc')).estado, 200);
  });
});

test('Estilos de Connect A+C: una sola zona de desplazamiento en el compositor, sin columna lateral ni paleta con barra propia', async () => {
  const ac = await leer('../public/css/connect-ac.css');
  const estilos = await leer('../public/css/estilos.css');
  assert.doesNotMatch(estilos, /\.connect__lateral|\.connect__columnas/, 'sin la columna lateral fija');
  assert.doesNotMatch(estilos, /\.mensaje__paleta \{[^}]*max-height/, 'la paleta, sin barra propia');
  assert.match(ac, /\.compositor__cuerpo \{[^}]*overflow-y: auto;/, 'el cuerpo del compositor, la única zona que se desplaza');
  assert.doesNotMatch(ac, /\.mensaje__paleta \{[^}]*(max-height|overflow)/, 'la paleta no se desplaza por dentro');
  assert.doesNotMatch(ac, /animation|@keyframes|outline/, 'sin animaciones y con el foco de siempre');
  const fuera = ac.replace(/@media \(hover: hover\) and \(prefers-reduced-motion: no-preference\) \{[\s\S]*?\n\}/g, '');
  assert.doesNotMatch(fuera, /transform:(?!\s*(none|rotate))/, 'lo que se mueve, solo con ratón y sin movimiento reducido (girar un adorno, quieto, sí)');
  for (const s of [...ac.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/([^{}]+)\{/g)].map((m) => m[1].trim()).filter((s) => /photocard/.test(s))) {
    assert.match(s, /^\.publicacion \.photocard|^\.connect--ac \.publicacion \.photocard/, `«${s}» alcanzaría la tarjeta del editor`);
  }
});

test('Scripts de Connect A+C: el compositor como diálogo, el borrador en el navegador y la paleta por grupos', async () => {
  const comp = await leer('../public/js/connect-compositor.js');
  assert.match(comp, /showModal\(\)/, 'se abre como diálogo');
  assert.match(comp, /addEventListener\('close'/, 'al cerrar, el foco vuelve');
  assert.match(comp, /\.focus\(/);
  assert.match(comp, /kme-connect-borrador:/, 'el borrador, por cuenta');
  assert.match(comp, /localStorage\.removeItem/, 'se borra al publicar o al descartar');
  assert.match(comp, /confirm\(/, 'Cancelar pregunta antes de descartar');
  assert.doesNotMatch(comp, /fetch\(|XMLHttpRequest|eval\(/, 'no envía nada por su cuenta');
  const paleta = await leer('../public/js/connect-publicar.js');
  assert.match(paleta, /role: 'tablist'/, 'grupos en pestañas');
  assert.match(paleta, /'aria-selected'/);
  assert.match(paleta, /de \$\{maximo\}/, 'el contador, n de 5');
});
