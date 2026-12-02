// «Mi K-ME» como «Mi espacio» (opción C de ChatGPT, elegida por la autora: D085, E0100). «Quiero dar
// prioridad a lo propio: mi avatar, mi sello, mis tesoros y mis Kpopis. TÚ DECIDES… debe quedar después».
// - Primero lo propio, en el orden en que se lee (también con teclado y lector de pantalla): la imagen
//   de perfil (con el alias y la fecha de alta), Mis tesoros, Mis Kpopis y, si hay avatar y sello, el
//   sello en su propio apartado. Después, «TÚ DECIDES».
// - Los cuatro casos, sin recuadros vacíos: sin imagen (la invitación), solo avatar, los dos (el avatar
//   en la imagen de perfil y el sello aparte) y solo sello (el sello ocupa la imagen de perfil).
// - La cabecera: el logo más visible, 80 px de alto en el ordenador y 64 en el móvil, y la imagen de
//   perfil con su misma altura.
// Desde D090 (E0106), la variante A «Accesos en fila» de la autora: «Avatar y sello juntos arriba… Después,
// Mis tesoros y Mis Kpopis. Los cuatro accesos en una fila horizontal centrada… TÚ DECIDES al final». Y:
// «Coloca el alias bajo el título «Mi K-ME», integrado en el fondo, sin tarjeta ni cápsula. Conserva la
// fecha de creación como dato secundario discreto dentro del bloque de identidad».
// - Arriba, la identidad: el título, el alias (una sola vez) y la fecha de alta, sin la franja de datos.
// - Después, la imagen de perfil: el avatar y el sello, cada uno en su tarjeta, uno al lado del otro.
// - Después, Mis tesoros y Mis Kpopis; los cuatro accesos, y al final «TÚ DECIDES».
// Desde D091 (E0107), sin los cuatro accesos: «elimina los cuatro accesos duplicados, conservando la
// navegación superior». «TÚ DECIDES» va justo después de Mis tesoros y Mis Kpopis.
// Necesitan una base de datos real configurada en app/.env.local. Desde app/:  npm test

import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { recetaPorDefecto } from '../src/services/avatarCatalogo.js';

let servidor, base, cerrarPool, consulta;
const sufijo = crypto.randomBytes(4).toString('hex');
const password = 'Prueba-' + crypto.randomBytes(6).toString('hex');
const A = { usuario: `test_${sufijo}_esp`, alias: `fan_${sufijo}_esp` };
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
    await consulta('DELETE FROM usuarios WHERE usuario = $1', [A.usuario]); // borra también sus avatares y sellos
  } finally {
    await new Promise((ok) => servidor.close(ok));
    await cerrarPool();
  }
});

// Cambiada con permiso de la autora (E0163, «sí al logo y cambio también del tamaño de los perfiles»): 88 y 72 px.
test('Cabecera: el logo, a 88 px de alto en el ordenador y a 72 en el móvil, y la imagen de perfil con su misma altura', async () => {
  if (!hayConfiguracion()) return;
  const css = await (await fetch(base + '/css/identidad.css')).text();
  const movil = /@media \(max-width: 600px\) \{([\s\S]*?)\n\}/.exec(css)?.[1] ?? '';
  const fuera = css.replace(movil, '');
  assert.match(fuera, /\.marca img \{ height: 88px; \}/, 'ordenador: 88 px');
  assert.match(movil, /\.marca img \{ height: 72px; \}/, 'móvil: 72 px');
  assert.match(fuera, /\.perfil-cabecera\[data-perfil-cabecera="avatar"\], \.perfil-cabecera--vacia \{\s*width: 62px; height: 88px;/, 'la imagen de perfil, tan alta como el logo');
  assert.match(movil, /\.perfil-cabecera\[data-perfil-cabecera="avatar"\], \.perfil-cabecera--vacia \{ width: 50px; height: 72px;/);
  assert.match(fuera, /\.perfil-cabecera\[data-perfil-cabecera="sello"\] svg \{ width: 62px; height: 88px; \}/, 'el sello, entero y a la misma altura');
  assert.match(movil, /\.perfil-cabecera\[data-perfil-cabecera="sello"\] svg \{ width: 50px; height: 72px; \}/);
});

test('Distribución (D090, D091): avatar y sello juntos, tesoros y Kpopis en fila, y sin los estilos de los cuatro accesos', async () => {
  const css = await readFile(new URL('../public/css/identidad.css', import.meta.url), 'utf8');
  const regla = (consulta, selector) => {
    const bloque = consulta ? new RegExp(`@media \\(min-width: ${consulta}px\\) \\{([^@]*?)\\n\\}`).exec(css)?.[1] ?? '' : css;
    return new RegExp(`(?:^|\\n)\\s*${selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')} \\{([^}]*)\\}`).exec(bloque)?.[1] ?? '';
  };
  assert.doesNotMatch(css, /minmax\(0, 2fr\) minmax\(0, 3fr\)/, 'sin las dos columnas de D085');
  assert.match(regla(600, '.mi-kme .perfil[data-perfil-tarjetas="2"]'), /grid-template-columns: repeat\(2, minmax\(0, 1fr\)\)/, 'desde 600 px, el avatar y el sello, uno al lado del otro');
  assert.match(regla(880, '.mi-kme__mio'), /grid-template-columns: repeat\(2, minmax\(0, 1fr\)\)/, 'desde 880 px, Mis tesoros y Mis Kpopis en fila');
  // Sin los cuatro accesos (D091), sin sus estilos de colocación.
  assert.doesNotMatch(css, /mi-kme__accesos/, 'sin los estilos de los accesos');
});

test('«Mi K-ME» como «Mi espacio»: primero lo propio y después «TÚ DECIDES», en los cuatro casos del perfil', { skip: !hayConfiguracion() && 'falta app/.env.local' }, async (t) => {
  let cookie = '';
  async function pedir(ruta, { datos, json } = {}) {
    const tipo = json ? { 'content-type': 'application/json', accept: 'application/json' } : datos ? { 'content-type': 'application/x-www-form-urlencoded' } : {};
    const res = await fetch(base + ruta, { method: datos || json ? 'POST' : 'GET', redirect: 'manual', headers: { cookie, ...tipo }, body: json ? JSON.stringify(json) : datos ? new URLSearchParams(datos).toString() : undefined });
    const c = res.headers.get('set-cookie'); if (c) cookie = c.split(';')[0];
    return { estado: res.status, destino: res.headers.get('location'), html: await res.text() };
  }
  const token = async () => /name="_csrf" value="([a-f0-9]+)"/.exec((await pedir(cookie ? '/mi-kme' : '/entrar')).html)[1];
  const enviar = async (ruta, datos) => pedir(ruta, { datos: { _csrf: await token(), ...datos } });
  assert.equal((await enviar('/entrar', { usuario: A.usuario, password })).estado, 302);
  const avatar = await pedir('/studio/avatares', { json: { _csrf: await token(), nombre: 'Avatar del espacio', receta: recetaPorDefecto() } });
  assert.equal(avatar.estado, 201);
  const idAvatar = JSON.parse(avatar.html).id;
  const sello = await enviar('/studio/sellos', {
    nombre: 'Sello del espacio', borde: 'negro', fondo: 'blanco', palabra: 'amor', color_palabra: 'fucsia',
    avatar: '', encuadre: 'rostro', mostrar_alias: 'si', color_alias: 'negro',
    motivo1: '', color_motivo1: 'negro', motivo2: '', color_motivo2: 'negro', motivo3: '', color_motivo3: 'negro',
  });
  const idSello = /^\/studio\/sellos\/(\d+)/.exec(sello.destino ?? '')?.[1];
  assert.ok(idSello, 'se guarda el sello');

  // Lo propio: la parte de la página entre el principio de «Mi espacio» y su final.
  const espacio = (html) => /<div class="mi-kme__espacio"[^>]*>([\s\S]*?)<!-- fin mi espacio -->/.exec(html)?.[1] ?? '';
  // La imagen de perfil: desde su sección hasta Mis tesoros y Mis Kpopis.
  const perfil = (html) => /<section class="perfil"[\s\S]*?(?=<div class="mi-kme__mio">)/.exec(espacio(html))?.[0] ?? '';
  // La identidad: del título al principio de «Mi espacio».
  const identidad = (html) => /<h1 id="titulo-mi-kme">[\s\S]*?(?=<div class="mi-kme__espacio")/.exec(html)?.[0] ?? '';
  const tarjeta = (html, tipo) => new RegExp(`<div class="perfil__tarjeta" data-tarjeta="${tipo}">[\\s\\S]*?</figure>\\s*</div>`).exec(perfil(html))?.[0] ?? '';
  const posicion = (html, marca) => html.indexOf(marca);
  async function comprobarOrden(html, { avatar, sello }) {
    const marcas = [
      'id="titulo-mi-kme"', 'id="titulo-perfil"',
      ...(avatar ? ['id="titulo-avatar-perfil"'] : []), ...(sello ? ['id="titulo-sello-perfil"'] : []),
      // Desde E0108, primero Mis Kpopis y después Mis tesoros (la autora: «primero ha de estar kpopis y
      // luego mis tesoros»).
      'id="mis-kpopis"', 'id="mis-tesoros"', '<!-- fin mi espacio -->', 'id="tu-decides"',
    ];
    const posiciones = marcas.map((m) => posicion(html, m));
    for (const [i, p] of posiciones.entries()) assert.ok(p >= 0, `falta ${marcas[i]}`);
    assert.deepEqual([...posiciones].sort((a, b) => a - b), posiciones, `en orden: ${marcas.join(', ')}`);
    // Solo el título en el cuerpo: el alias permanece en la cabecera y se retira la fecha. Desde D153 (E0161,
    // con permiso de la autora), debajo del título, el saludo 안녕! · ¡Hola!, y nada más.
    assert.match(identidad(html), /^<h1 id="titulo-mi-kme">Mi K-ME<\/h1>\s*<p class="mi-kme__saludo">(?:(?!<\/p>)[\s\S])*<\/p>\s*$/, 'el título y el saludo, sin alias ni fecha repetidos');
    assert.match(identidad(html), /안녕![\s\S]*¡Hola!/);
    // El sello puede llevar el alias dibujado; fuera de los SVG no se repite en el cuerpo.
    const cuerpo = (/<main[\s\S]*<\/main>/.exec(html)?.[0] ?? '').replace(/<svg[\s\S]*?<\/svg>/g, '');
    assert.equal(cuerpo.split(A.alias).length - 1, 0, 'el alias no se repite en el cuerpo');
    assert.doesNotMatch(html, /class="saludo"|<dl class="datos perfil__datos">|<dt>Alias<\/dt>/, 'sin la franja de datos ni el saludo con el alias repetido');
    assert.match(espacio(html), /<div class="mi-kme__mio">[\s\S]*id="mis-kpopis"[\s\S]*id="mis-tesoros"/, 'Kpopis y tesoros, juntos (primero Kpopis)');
    assert.equal((perfil(html).match(/class="perfil__tarjeta"/g) ?? []).length, [avatar, sello].filter(Boolean).length, 'una tarjeta por imagen, sin recuadros vacíos');
    assert.match(perfil(html), new RegExp(`^<section class="perfil" aria-labelledby="titulo-perfil" data-perfil-tarjetas="${[avatar, sello].filter(Boolean).length}">`));
    // Sin los cuatro accesos (D091): sus destinos ya están en la navegación de arriba. «TÚ DECIDES», justo
    // después de «Mi espacio».
    assert.doesNotMatch(html, /mi-kme__accesos|kme-material--(escenario|tela|papel|nota)/, 'sin los cuatro accesos');
    assert.match(html, /<!-- fin mi espacio -->\s*<section class="tu-decides" id="tu-decides"/, '«TÚ DECIDES», justo después');
  }

  await t.test('1. sin imagen de perfil: la invitación en su sitio, y después tesoros, Kpopis y «TÚ DECIDES»', async () => {
    const html = (await pedir('/mi-kme')).html;
    assert.match(html, /<div class="mi-kme__espacio" data-perfil-principal="ninguno">/);
    // Sin imagen, la bienvenida (D129); esta cuenta ya tiene un avatar guardado, así que invita a elegirlo
    // (los dos casos, en tests/mi-kme-personal.test.js). Desde D153 (E0161, cambiado con permiso de la autora),
    // sin «Tu espacio empieza contigo»: el saludo de arriba la sustituye y el título de la sección queda para
    // los lectores de pantalla, como cuando ya hay imagen.
    assert.match(perfil(html), /<h2 id="titulo-perfil" class="solo-lectores">Tu imagen de perfil<\/h2>\s*<p>Elige uno de tus avatares para tu perfil\.<\/p>/);
    assert.doesNotMatch(html, /Tu espacio empieza contigo/);
    assert.doesNotMatch(perfil(html), /data-perfil="/);
    // «Mis Kpopis» dice dónde se ganan y dónde se gastan (desde D074 se canjean; la autora, E0102).
    const kpopis = /<section class="kpopis"[\s\S]*?<\/section>/.exec(html)?.[0] ?? '';
    assert.match(kpopis, /Se ganan en <a class="enlace" href="\/connect\/hangul">Hangul Live<\/a> y se canjean en <a class="enlace" href="\/studio\/coleccion-k">Colección «K»<\/a>\./);
    assert.doesNotMatch(kpopis, /Todavía no se pueden gastar/);
    await comprobarOrden(html, { avatar: false, sello: false });
  });

  await t.test('2. solo avatar: el avatar en su tarjeta, «Mi avatar de perfil», con «Quitar»', async () => {
    assert.equal((await enviar('/perfil/avatar', { avatar: idAvatar })).estado, 302);
    const html = (await pedir('/mi-kme')).html;
    assert.match(html, /<div class="mi-kme__espacio" data-perfil-principal="avatar">/);
    // Con imagen, el título de la sección solo lo leen los lectores de pantalla: cada tarjeta lleva el suyo.
    assert.match(perfil(html), /<h2 id="titulo-perfil" class="solo-lectores">Tu imagen de perfil<\/h2>/);
    assert.match(tarjeta(html, 'avatar'), /<h3 id="titulo-avatar-perfil">Mi avatar de perfil<\/h3>\s*<figure class="perfil__imagen" data-perfil="avatar">[\s\S]*?<svg[\s\S]*Quitar el avatar del perfil/);
    assert.doesNotMatch(html, /data-perfil="sello"/);
    await comprobarOrden(html, { avatar: true, sello: false });
  });

  await t.test('3. avatar y sello: juntos arriba, primero el avatar y al lado el sello, antes de tesoros y Kpopis', async () => {
    assert.equal((await enviar('/perfil/sello', { sello: idSello })).estado, 302);
    const html = (await pedir('/mi-kme')).html;
    assert.match(html, /<div class="mi-kme__espacio" data-perfil-principal="avatar">/);
    assert.match(tarjeta(html, 'avatar'), /data-perfil="avatar"[\s\S]*Quitar el avatar del perfil/);
    assert.match(tarjeta(html, 'sello'), /<h3 id="titulo-sello-perfil">Mi sello de perfil<\/h3>\s*<figure class="perfil__imagen" data-perfil="sello">[\s\S]*?<svg[^>]*class="sello[\s\S]*Quitar el sello del perfil/);
    assert.doesNotMatch(html, /class="sello-perfil"/, 'sin el apartado aparte de D085');
    await comprobarOrden(html, { avatar: true, sello: true });
  });

  await t.test('4. solo sello: el sello en su tarjeta, «Mi sello de perfil», sin tarjeta vacía para el avatar', async () => {
    assert.equal((await enviar('/perfil/avatar', { avatar: '' })).estado, 302);
    const html = (await pedir('/mi-kme')).html;
    assert.match(html, /<div class="mi-kme__espacio" data-perfil-principal="sello">/);
    assert.match(tarjeta(html, 'sello'), /data-perfil="sello"[\s\S]*?<svg[^>]*class="sello[\s\S]*Quitar el sello del perfil/);
    assert.doesNotMatch(html, /data-perfil="avatar"|id="titulo-avatar-perfil"/);
    await comprobarOrden(html, { avatar: false, sello: true });
  });

  await t.test('5. la votación sigue funcionando sin recargar: la página carga su script', async () => {
    assert.match((await pedir('/mi-kme')).html, /<script src="\/js\/tu-decides\.js" defer><\/script>/);
  });
});
