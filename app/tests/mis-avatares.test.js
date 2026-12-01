// «MIS AVATARES» CON EL DISEÑO APROBADO (encargo de la autora del 30/11; E0123):
// - Cabecera con la fotografía «material-unificado» (copiada tal cual) y los textos de Avatar Studio. Desde
//   D144 (E0152), la pantalla va en su funda de photocard (tests/mis-avatares-funda.test.js) y la foto se
//   guarda sin usar: la prueba 1 cambió con permiso de la autora.
// - UN solo avatar grande cada vez, elegido con el selector (por su nombre) o con «anterior» y «siguiente»
//   (?avatar=<id>, solo los de la cuenta), con su posición («2 de 3»). Con uno solo, sin selector ni flechas;
//   sin ninguno, el estado vacío. Cada acción lleva el id del que se ve, y ninguno más.
// - El nombre se cambia aquí, con sugerencias que solo rellenan el campo: una ruta propia que cambia SOLO el
//   nombre, con su versión (nunca la receta ni el alias). Un cambio hecho en otro sitio no se pisa (409).
// - «Gestionar colección»: un diálogo con los nombres y sus casillas (ninguna marcada), que lleva a la
//   confirmación de siempre: elegir no borra nada.
// Necesitan app/.env.local. Ejecutar desde app/:  npm test

import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { readFileSync } from 'node:fs';
import { recetaPorDefecto } from '../src/services/avatarCatalogo.js';

let servidor, base, cerrarPool, consulta;
const sufijo = crypto.randomBytes(4).toString('hex');
const password = 'Prueba-' + crypto.randomBytes(6).toString('hex');
const cuenta = (l) => ({ usuario: `test_${sufijo}_ma${l}`, alias: `fan_${sufijo}_mv${l}` });
const A = cuenta('a'), B = cuenta('b'), C = cuenta('c');
const hayConfiguracion = () => ['PGHOST', 'PGDATABASE', 'PGUSER', 'PGPASSWORD', 'SESSION_SECRET'].every((k) => process.env[k] && !process.env[k].startsWith('CAMBIAR_POR'));
const leer = (ruta) => readFileSync(new URL(ruta, import.meta.url));

function navegador() {
  let cookie = '';
  async function pedir(ruta, { metodo = 'GET', datos, json, cabeceras = {} } = {}) {
    const tipo = json !== undefined ? { 'content-type': 'application/json' } : datos ? { 'content-type': 'application/x-www-form-urlencoded' } : {};
    const res = await fetch(base + ruta, { method: metodo, redirect: 'manual', headers: { cookie, ...tipo, ...cabeceras }, body: json !== undefined ? JSON.stringify(json) : datos ? new URLSearchParams(datos).toString() : undefined });
    const c = res.headers.get('set-cookie'); if (c) cookie = c.split(';')[0];
    const html = await res.text();
    let cuerpo = null; try { cuerpo = JSON.parse(html); } catch { /* HTML */ }
    return { estado: res.status, destino: res.headers.get('location'), html, cuerpo };
  }
  const token = async () => /name="_csrf" value="([a-f0-9]+)"/.exec((await pedir(cookie ? '/mi-kme' : '/entrar')).html)[1];
  return {
    pedir,
    enviar: async (ruta, datos = {}) => pedir(ruta, { metodo: 'POST', datos: { _csrf: await token(), ...datos } }),
    api: async (ruta, json) => pedir(ruta, { metodo: 'POST', json: { _csrf: await token(), ...json }, cabeceras: { accept: 'application/json' } }),
  };
}
async function entrar(c) { const n = navegador(); assert.equal((await n.enviar('/entrar', { usuario: c.usuario, password })).estado, 302); return n; }
const texto = (html) => html.replace(/<(script|style|svg)[\s\S]*?<\/\1>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ');
const espacio = (html) => /<div class="mis-avatares__espacio" data-zona="espacio">[\s\S]*?<!-- fin espacio -->/.exec(html)?.[0] ?? '';
const dialogo = (html) => /<dialog\b[^>]*data-gestion[\s\S]*?<\/dialog>/.exec(html)?.[0] ?? '';
const enBd = async (id) => (await consulta('SELECT nombre, composicion, version FROM avatares WHERE id = $1', [id])).rows[0];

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
    const usuarios = [A, B, C].map((c) => c.usuario);
    await consulta(`DELETE FROM sesiones WHERE sess->>'usuarioId' IN (SELECT id::text FROM usuarios WHERE usuario = ANY($1))`, [usuarios]);
    await consulta('DELETE FROM usuarios WHERE usuario = ANY($1)', [usuarios]);
  } finally { await new Promise((ok) => servidor.close(ok)); await cerrarPool(); }
});

test('la fotografía de la cabecera de E0123 se guarda tal cual, sin usar desde D144 (la funda la sustituye)', () => {
  const foto = leer('../public/img/mis-avatares/material-unificado.png');
  assert.equal(crypto.createHash('sha256').update(foto).digest('hex'), '032c819f23d8a9084c0e1f3f6f40dd29877c5c770de7bad3dde56a09b377c4a5');
  assert.deepEqual([foto.readUInt32BE(16), foto.readUInt32BE(20)], [1536, 1024]);
  const css = String(leer('../public/css/mis-avatares.css')).replace(/\/\*[\s\S]*?\*\//g, '');
  assert.doesNotMatch(css, /material-unificado/, 'la hoja ya no la usa');
  assert.doesNotMatch(css, /h-avatar-|propuestas|\.codex/, 'nunca las capturas de la maqueta');
});

test('el script de la página: diálogo nativo, sin HTML del navegador ni scripts en línea', () => {
  const js = String(leer('../public/js/mis-avatares.js'));
  assert.match(js, /showModal\(\)/);
  assert.doesNotMatch(js, /innerHTML|outerHTML|insertAdjacentHTML|document\.write|window\.open/);
});

test('Mis avatares (diseño aprobado)', { skip: !hayConfiguracion() && 'falta app/.env.local' }, async (t) => {
  const navA = await entrar(A), navB = await entrar(B), navC = await entrar(C);
  const crear = async (nav, nombre, cambios = {}) => {
    const r = await nav.api('/studio/avatares', { nombre, receta: { ...recetaPorDefecto(), ...cambios } });
    assert.equal(r.estado, 201, nombre);
    return r.cuerpo.id;
  };

  await t.test('sin avatares: el estado vacío invita a crear uno; sin selector ni gestión', async () => {
    const r = await navC.pedir('/studio/avatares');
    assert.equal(r.estado, 200);
    assert.ok(texto(r.html).includes('Todavía no tienes avatares'));
    assert.match(r.html, /<a class="boton" href="\/studio\/avatares\/nuevo"><span aria-hidden="true">＋<\/span> Crear un avatar<\/a>/);
    assert.doesNotMatch(r.html, /data-ver-avatar|data-gestion|data-zona="espacio"/);
  });

  let idUno;
  await t.test('con uno solo: ese avatar grande, sin selector ni flechas', async () => {
    idUno = await crear(navC, 'Mi primero');
    const r = await navC.pedir('/studio/avatares');
    const e = espacio(r.html);
    assert.ok(e, 'el espacio del avatar');
    assert.match(e, /<h2 class="mis-avatares__nombre" id="nombre-visible">Mi primero<\/h2>/);
    assert.doesNotMatch(r.html, /data-ver-avatar|data-paso=/, 'sin selector ni flechas');
    assert.match(dialogo(r.html), new RegExp(`name="ids" value="${idUno}"`), 'la gestión, con su casilla');
  });

  let ids;
  await t.test('con varios: un único avatar grande (el más reciente), el selector con todos y «1 de 3»', async () => {
    ids = [await crear(navA, 'Mi luz'), await crear(navA, 'Día de comeback', { boca: 'sonrisa' }), await crear(navA, 'Look de concierto')];
    await crear(navB, 'Avatar de B');
    const r = await navA.pedir('/studio/avatares');
    assert.equal(r.estado, 200);
    const leido = texto(r.html);
    for (const frase of ['AVATAR STUDIO · TU IDENTIDAD FAN', 'Mis avatares', 'Tu estilo. Tus versiones. Muy tú.']) assert.ok(leido.includes(frase), frase);
    assert.match(r.html, /<link rel="stylesheet" href="\/css\/mis-avatares\.css">/);
    assert.match(r.html, /<script type="module" src="\/js\/mis-avatares\.js"><\/script>/);
    assert.doesNotMatch(r.html, /<script>(?!<\/script>)/, 'sin scripts en línea');
    // El selector: todos los de la cuenta, por su nombre; el elegido, el más reciente.
    const opciones = [...r.html.matchAll(/<option value="(\d+)"( selected)?>([^<]+)<\/option>/g)].map((m) => [m[1], Boolean(m[2]), m[3]]);
    assert.deepEqual(opciones, [[ids[2], true, 'Look de concierto'], [ids[1], false, 'Día de comeback'], [ids[0], false, 'Mi luz']]);
    assert.match(r.html, /<label for="ver-avatar">Ver avatar<\/label>/);
    assert.ok(!r.html.includes('Avatar de B'), 'nada de otra cuenta');
    // Un solo dibujo de avatar en toda la zona principal (ni miniaturas ni otros avatares).
    const principal = /<main[\s\S]*<\/main>/.exec(r.html)[0];
    assert.equal((principal.match(/<svg\b[^>]*id="avatar-svg-/g) ?? []).length, 1, 'un único avatar dibujado');
    assert.match(espacio(r.html), /data-posicion>1 de 3</);
    assert.match(r.html, /<footer class="mis-avatares__pie">[\s\S]*3 de 20 avatares · Guardados en tu cuenta/);
  });

  await t.test('las flechas y la posición: sin «anterior» en el primero, sin «siguiente» en el último', async () => {
    const paso = (html, cual) => new RegExp(`<a class="mis-avatares__flecha" href="/studio/avatares\\?avatar=(\\d+)" data-paso="${cual}"`).exec(html)?.[1] ?? null;
    const primero = (await navA.pedir('/studio/avatares')).html;
    assert.equal(paso(primero, 'anterior'), null);
    assert.match(primero, /<span class="mis-avatares__flecha" aria-disabled="true" data-paso="anterior">/);
    assert.equal(paso(primero, 'siguiente'), ids[1]);
    const medio = (await navA.pedir(`/studio/avatares?avatar=${ids[1]}`)).html;
    assert.deepEqual([paso(medio, 'anterior'), paso(medio, 'siguiente')], [ids[2], ids[0]]);
    assert.match(medio, /data-posicion>2 de 3</);
    assert.match(medio, new RegExp(`<option value="${ids[1]}" selected>`));
    const ultimo = (await navA.pedir(`/studio/avatares?avatar=${ids[0]}`)).html;
    assert.equal(paso(ultimo, 'siguiente'), null);
    assert.match(ultimo, /data-posicion>3 de 3</);
    // Sin JavaScript, el selector es un formulario GET con «Ver».
    assert.match(medio, /<form method="get" action="\/studio\/avatares" class="mis-avatares__selector" data-selector-avatar>/);
    assert.match(medio, /<select id="ver-avatar" name="avatar" data-ver-avatar>/);
  });

  await t.test('cada acción lleva el id del avatar que se ve, y ninguno más', async () => {
    const e = espacio((await navA.pedir(`/studio/avatares?avatar=${ids[1]}`)).html);
    assert.match(e, new RegExp(`<a class="boton mis-avatares__accion mis-avatares__accion--principal" href="/studio/avatares/${ids[1]}" data-accion-avatar>Abrir avatar</a>`));
    assert.match(e, new RegExp(`<form method="post" action="/perfil/avatar"[^>]*>[\\s\\S]*?name="avatar" value="${ids[1]}"[\\s\\S]*?Usar en mi perfil`));
    assert.match(e, new RegExp(`href="/studio/imprimir\\?avatar=${ids[1]}" data-accion-avatar>Imprimir y llevar contigo</a>`));
    assert.match(e, new RegExp(`action="/studio/avatares/${ids[1]}/duplicar"`));
    assert.match(e, new RegExp(`action="/studio/avatares/${ids[1]}/eliminar"`));
    assert.match(e, new RegExp(`action="/studio/avatares/${ids[1]}/nombre"`));
    for (const otro of [ids[0], ids[2]]) assert.ok(!e.includes(otro), `nada con el id ${otro}`);
    assert.match(e, /<details class="mis-avatares__borrar">\s*<summary>Borrar<\/summary>/, 'borrar, aparte y plegado, con su confirmación');
  });

  await t.test('solo los propios: un id de otra cuenta no se elige (se ve el primero propio)', async () => {
    const idB = (await consulta('SELECT id FROM avatares WHERE id_usuario = $1', [B.id])).rows[0].id;
    const r = await navA.pedir(`/studio/avatares?avatar=${idB}`);
    assert.equal(r.estado, 200);
    assert.ok(!r.html.includes('Avatar de B') && !espacio(r.html).includes(String(idB)));
    assert.match(espacio(r.html), new RegExp(`href="/studio/avatares/${ids[2]}"`));
  });

  await t.test('el nombre: el actual en su campo (1 a 40), las cuatro ideas que solo rellenan y «Guardar nombre»', async () => {
    const e = espacio((await navA.pedir(`/studio/avatares?avatar=${ids[1]}`)).html);
    const v = (await enBd(ids[1])).version;
    assert.match(e, /<label for="nombre-avatar">Nombre del avatar<\/label>/);
    assert.match(e, /<input type="text" id="nombre-avatar" name="nombre" value="Día de comeback" maxlength="40" required autocomplete="off"/);
    assert.match(e, new RegExp(`<input type="hidden" name="version" value="${v}">`));
    const ideas = [...e.matchAll(/<button type="button" class="mis-avatares__sugerencia" data-sugerencia="([^"]+)" aria-pressed="(true|false)">([^<]+)<\/button>/g)].map((m) => [m[1], m[2], m[3]]);
    assert.deepEqual(ideas, [['Look de concierto', 'false', 'Look de concierto'], ['Día de comeback', 'true', 'Día de comeback'], ['Mi luz', 'false', 'Mi luz'], ['A mi manera', 'false', 'A mi manera']]);
    assert.match(e, /<div class="mis-avatares__sugerencias" role="group" aria-label="Ideas para el nombre" data-sugerencias hidden>/, 'sin JavaScript no rellenan: escondidas');
    assert.match(e, /<button type="submit" class="boton boton--pequeno boton--secundario">Guardar nombre<\/button>/);
    assert.ok(texto(e).includes('El nombre acompaña a esta creación. Tu alias de perfil se mantiene.'));
  });

  await t.test('guardar el nombre cambia SOLO el nombre (ni la receta ni el alias), con su versión', async () => {
    const antes = await enBd(ids[1]);
    const alias = (await consulta('SELECT alias FROM usuarios WHERE id = $1', [A.id])).rows[0].alias;
    const r = await navA.enviar(`/studio/avatares/${ids[1]}/nombre`, { nombre: '  A mi manera ', version: String(antes.version) });
    assert.equal(r.estado, 302);
    assert.equal(r.destino, `/studio/avatares?avatar=${ids[1]}&nombre=guardado`);
    const despues = await enBd(ids[1]);
    assert.equal(despues.nombre, 'A mi manera');
    assert.deepEqual(despues.composicion, antes.composicion, 'la receta, igual');
    assert.equal(despues.version, antes.version + 1, 'la versión sube: el editor abierto en otro sitio no lo pisa');
    assert.equal((await consulta('SELECT alias FROM usuarios WHERE id = $1', [A.id])).rows[0].alias, alias, 'el alias, igual');
    const pagina = await navA.pedir(r.destino);
    assert.ok(texto(pagina.html).includes('Nombre guardado.'));
    assert.match(espacio(pagina.html), /id="nombre-visible">A mi manera</);
    assert.match(pagina.html, new RegExp(`<option value="${ids[1]}" selected>A mi manera</option>`));
    assert.match(espacio(pagina.html), /data-posicion>2 de 3</, 'renombrar no lo cambia de sitio');
    // El editor que lo tenía abierto con la versión de antes ya no puede guardarlo encima (409).
    const editor = await navA.api(`/studio/avatares/${ids[1]}`, { nombre: 'Día de comeback', receta: antes.composicion, version: antes.version });
    assert.equal(editor.estado, 409);
    assert.equal((await enBd(ids[1])).nombre, 'A mi manera');
    // El mismo nombre otra vez: nada que guardar, la versión no sube.
    await navA.enviar(`/studio/avatares/${ids[1]}/nombre`, { nombre: 'A mi manera', version: String(despues.version) });
    assert.equal((await enBd(ids[1])).version, despues.version);
  });

  await t.test('con una versión antigua no pisa el cambio (409): avisa, enseña el nombre actual y conserva lo escrito', async () => {
    const actual = await enBd(ids[1]);
    const r = await navA.enviar(`/studio/avatares/${ids[1]}/nombre`, { nombre: 'Escrito a medias', version: String(actual.version - 1) });
    assert.equal(r.estado, 409);
    assert.ok(texto(r.html).includes('Este avatar ha cambiado desde que abriste la página'));
    const e = espacio(r.html);
    assert.match(e, /id="nombre-visible">A mi manera</, 'el nombre que tiene');
    assert.match(e, /name="nombre" value="Escrito a medias"/, 'lo escrito no se pierde');
    assert.match(e, new RegExp(`<input type="hidden" name="version" value="${actual.version}">`), 'para guardarlo a sabiendas');
    assert.equal((await enBd(ids[1])).nombre, 'A mi manera');
  });

  await t.test('un nombre vacío o de más de 40 caracteres no se guarda (400), con el mensaje; escapado', async () => {
    const { version } = await enBd(ids[1]);
    for (const malo of ['   ', 'x'.repeat(41)]) {
      const r = await navA.enviar(`/studio/avatares/${ids[1]}/nombre`, { nombre: malo, version: String(version) });
      assert.equal(r.estado, 400, `«${malo.slice(0, 5)}…»`);
      assert.ok(texto(r.html).includes('Ponle al avatar un nombre de 1 a 40 caracteres.'));
    }
    assert.equal((await enBd(ids[1])).nombre, 'A mi manera');
    const r = await navA.enviar(`/studio/avatares/${ids[1]}/nombre`, { nombre: '<b>Brillo</b>', version: String(version) });
    const pagina = await navA.pedir(r.destino);
    assert.ok(pagina.html.includes('&lt;b&gt;Brillo&lt;/b&gt;') && !pagina.html.includes('<b>Brillo</b>'));
  });

  await t.test('sin CSRF, 403; otra cuenta no puede cambiar el nombre (404) y nada cambia; en JSON también', async () => {
    const { version } = await enBd(ids[1]);
    const sin = await navA.pedir(`/studio/avatares/${ids[1]}/nombre`, { metodo: 'POST', datos: { nombre: 'Sin token', version: String(version) } });
    assert.equal(sin.estado, 403);
    const ajena = await navB.enviar(`/studio/avatares/${ids[1]}/nombre`, { nombre: 'De B', version: String(version) });
    assert.equal(ajena.estado, 404);
    assert.equal((await navB.api(`/studio/avatares/${ids[1]}/nombre`, { nombre: 'De B', version })).estado, 404);
    assert.equal((await enBd(ids[1])).nombre, '<b>Brillo</b>');
    const json = await navA.api(`/studio/avatares/${ids[1]}/nombre`, { nombre: 'Brillo final', version });
    assert.equal(json.estado, 200);
    assert.deepEqual(json.cuerpo, { id: ids[1], nombre: 'Brillo final', version: version + 1 });
  });

  await t.test('«Gestionar colección»: un diálogo con los nombres (sin dibujos), nada marcado y la confirmación de siempre', async () => {
    await navA.enviar('/perfil/avatar', { avatar: ids[0] });
    const r = await navA.pedir(`/studio/avatares?avatar=${ids[2]}`);
    const d = dialogo(r.html);
    assert.match(d, /^<dialog class="gestion-coleccion" id="gestionar" aria-labelledby="titulo-gestion" data-gestion open>/);
    assert.match(d, /<h2 id="titulo-gestion">Gestionar colección<\/h2>/);
    assert.match(d, /<form method="post" id="borrar-varios" action="\/studio\/avatares\/borrar"/);
    for (const id of ids) assert.match(d, new RegExp(`<input type="checkbox" name="ids" value="${id}" form="borrar-varios">`), `casilla de ${id}, sin marcar`);
    assert.doesNotMatch(d, /<svg\b|checked/, 'sin dibujos y sin nada elegido');
    assert.match(d, /Mi luz<\/span><span class="gestion-coleccion__marca">En tu perfil<\/span>/, 'el del perfil, indicado');
    assert.match(d, /<button type="submit" class="boton boton--pequeno boton--secundario" data-borrar-seleccionados>Borrar los seleccionados<\/button>/);
    assert.match(d, /<button type="submit" name="todos" value="si" class="boton boton--pequeno boton--peligro">Borrar todos<\/button>/);
    assert.match(d, /data-cerrar-gestion[^>]*>Cancelar<\/button>/);
    assert.match(r.html, /<button type="button" class="mis-avatares__gestionar" data-abrir-gestion aria-haspopup="dialog" aria-controls="gestionar" hidden>Gestionar colección<\/button>/);
    // Elegir y enviar NO borra: lleva a la confirmación con esos nombres.
    const previo = await navA.enviar('/studio/avatares/borrar', { ids: ids[1] });
    assert.equal(previo.estado, 200);
    assert.ok(texto(previo.html).includes('Brillo final'), 'la confirmación, con el nombre');
    assert.ok(await enBd(ids[1]), 'todavía no se ha borrado nada');
    // Ver otro avatar no cambia el del perfil.
    assert.equal(String((await consulta('SELECT id_avatar_perfil FROM usuarios WHERE id = $1', [A.id])).rows[0].id_avatar_perfil), ids[0]);
    const delPerfil = espacio((await navA.pedir(`/studio/avatares?avatar=${ids[0]}`)).html);
    assert.match(delPerfil, /<p class="perfil-marca mis-avatares__accion">En tu perfil<\/p>/);
  });

  await t.test('duplicar enseña la copia; borrar el que se ve enseña otro; con 20, «Crear un avatar» no se ofrece', async () => {
    const dup = await navA.enviar(`/studio/avatares/${ids[2]}/duplicar`);
    assert.equal(dup.estado, 302);
    const idCopia = /\?avatar=(\d+)/.exec(dup.destino)?.[1];
    assert.ok(idCopia && !ids.includes(idCopia), dup.destino);
    const pagina = await navA.pedir(dup.destino);
    assert.match(espacio(pagina.html), /id="nombre-visible">Copia de Look de concierto</);
    const borrado = await navA.enviar(`/studio/avatares/${idCopia}/eliminar`);
    assert.equal(borrado.destino, '/studio/avatares?eliminado=1');
    const despues = await navA.pedir(borrado.destino);
    assert.ok(texto(despues.html).includes('Avatar borrado.'));
    assert.ok(espacio(despues.html), 'se ve otro de los que quedan');
    const { composicion } = await enBd(ids[0]);
    for (let i = 0; i < 17; i++) await consulta('INSERT INTO avatares (id_usuario, nombre, composicion) VALUES ($1, $2, $3)', [A.id, `Relleno ${i}`, composicion]);
    const lleno = await navA.pedir('/studio/avatares');
    assert.doesNotMatch(lleno.html, /href="\/studio\/avatares\/nuevo"/);
    assert.ok(texto(lleno.html).includes('Tienes 20 avatares, el máximo: borra uno para crear otro.'));
  });
});
