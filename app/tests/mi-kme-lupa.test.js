// Lupa del avatar en «Mi K-ME» (D091, E0107): la página, la hoja de estilos y el script. La autora:
// «Sigue la muestra de la lupa para el botón «Ver detalles», la ayuda y la salida visible «Salir de
// lupa». Integra esa función en la distribución actual… Importante: elimina los cuatro accesos
// duplicados, conservando la navegación superior». De la entrega de ChatGPT (LEEME_PARA_CLAUDE.md):
// - reposo: botón con icono y texto «Ver detalles» (no solo icono) y la ayuda «Activa la lupa para
//   explorar tu avatar»; ningún aumento al pasar el ratón sin activarla;
// - salida: el botón «Salir de lupa», Escape y el foco de vuelta al botón que la abrió;
// - sin avatar o sin JavaScript, ningún control que no pueda funcionar;
// - en el móvil, el arrastre solo dentro del visor; fuera, la página se desplaza como siempre;
// - movimiento reducido: sin animaciones;
// - un visor cada vez, sin duplicar la página; JavaScript y CSS en archivos aparte (CSP).
// Empieza solo por el avatar de «Mi K-ME»: ni el sello ni otras pantallas llevan lupa.
// Las comprobaciones de la página necesitan app/.env.local; las de la hoja y el script, no.
// Desde app/:  npm test

import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { recetaPorDefecto } from '../src/services/avatarCatalogo.js';

let servidor, base, cerrarPool, consulta;
const sufijo = crypto.randomBytes(4).toString('hex');
const password = 'Prueba-' + crypto.randomBytes(6).toString('hex');
const A = { usuario: `test_${sufijo}_lup`, alias: `fan_${sufijo}_lup` };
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

const leer = (ruta) => readFile(new URL(ruta, import.meta.url), 'utf8');

test('La lupa en la página: «Ver detalles» con icono y su ayuda, el panel con «Salir de lupa» y el visor; solo con avatar, y sin los cuatro accesos', { skip: !hayConfiguracion() && 'falta app/.env.local' }, async (t) => {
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
  const avatar = await pedir('/studio/avatares', { json: { _csrf: await token(), nombre: 'Avatar con lupa', receta: recetaPorDefecto() } });
  assert.equal(avatar.estado, 201);
  const idAvatar = JSON.parse(avatar.html).id;
  const sello = await enviar('/studio/sellos', {
    nombre: 'Sello del perfil', borde: 'negro', fondo: 'blanco', palabra: 'amor', color_palabra: 'fucsia',
    avatar: '', encuadre: 'rostro', mostrar_alias: 'si', color_alias: 'negro',
    motivo1: '', color_motivo1: 'negro', motivo2: '', color_motivo2: 'negro', motivo3: '', color_motivo3: 'negro',
  });
  const idSello = /^\/studio\/sellos\/(\d+)/.exec(sello.destino ?? '')?.[1];
  assert.ok(idSello, 'se guarda el sello');

  const figuraAvatar = (html) => /<figure class="perfil__imagen" data-perfil="avatar">[\s\S]*?<\/figure>/.exec(html)?.[0] ?? '';
  const main = (html) => /<main[\s\S]*<\/main>/.exec(html)?.[0] ?? '';
  const sinLupa = (html, caso) => {
    assert.doesNotMatch(html, /lupa__|id="lupa-|\/js\/lupa-avatar\.js/, `${caso}: ni botón, ni panel, ni script`);
  };
  // Los cuatro accesos ya no están; la navegación de arriba sí, con sus cinco destinos.
  const sinAccesosConNavegacion = (html) => {
    assert.doesNotMatch(main(html), /mi-kme__accesos|Ir a Mi escenario|Crear tus avatares en Avatar Studio|Crear tus sellos en Sello Studio|Ir al muro de Connect/, 'sin los cuatro accesos repetidos');
    const menu = /<nav class="menu" aria-label="Principal">([\s\S]*?)<\/nav>/.exec(html)?.[1] ?? '';
    assert.deepEqual([...menu.matchAll(/href="([^"]+)"/g)].map((m) => m[1]), ['/mi-kme', '/studio/avatares', '/studio/sellos', '/connect', '/escenario'], 'la navegación de arriba, entera');
  };

  await t.test('1. sin imagen de perfil: ninguna lupa', async () => {
    const html = (await pedir('/mi-kme')).html;
    sinLupa(html, 'sin imagen');
    sinAccesosConNavegacion(html);
  });

  await t.test('2. con avatar: la lupa, oculta hasta que el script la prepara, en la tarjeta del avatar', async () => {
    assert.equal((await enviar('/perfil/avatar', { avatar: idAvatar })).estado, 302);
    assert.equal((await enviar('/perfil/sello', { sello: idSello })).estado, 302);
    const html = (await pedir('/mi-kme')).html;
    const figura = figuraAvatar(html);
    assert.ok(figura, 'la tarjeta del avatar');
    // «Ver detalles»: un botón de verdad, con icono y texto, que dice qué abre y si está abierto.
    const boton = /<button type="button" class="lupa__abrir" aria-expanded="false" aria-controls="lupa-panel" aria-describedby="lupa-ayuda" hidden>([\s\S]*?)<\/button>/.exec(figura)?.[1] ?? '';
    assert.ok(boton, 'el botón «Ver detalles», oculto sin JavaScript');
    assert.match(boton, /^\s*<svg class="lupa__icono"[^>]*aria-hidden="true"[^>]*focusable="false"[\s\S]*?<\/svg>\s*Ver detalles\s*$/, 'icono decorativo y el texto «Ver detalles»');
    assert.match(figura, /<p class="lupa__ayuda" id="lupa-ayuda" hidden>Activa la lupa para explorar tu avatar<\/p>/, 'la ayuda');
    // El panel: el título con el aumento, «Salir de lupa» visible y el visor, vacío (la copia del avatar
    // la hace el script al abrir, y la quita al cerrar: un visor cada vez).
    const panel = /<div class="lupa__panel" id="lupa-panel" role="group" aria-labelledby="lupa-titulo" hidden>([\s\S]*?)<!-- fin lupa -->/.exec(figura)?.[1] ?? '';
    assert.ok(panel, 'el panel, oculto');
    assert.match(panel, /<p class="lupa__titulo" id="lupa-titulo">Lupa activa · 2,5×<\/p>/);
    assert.match(panel, /<button type="button" class="lupa__salir">Salir de lupa <span aria-hidden="true">×<\/span><\/button>/);
    assert.match(panel, /<div class="lupa__visor" tabindex="0" role="img" aria-label="Detalle ampliado de tu avatar" aria-describedby="lupa-instrucciones"><\/div>/, 'el visor, vacío y con foco para las flechas');
    assert.match(panel, /<p class="lupa__instrucciones" id="lupa-instrucciones">Mueve el ratón por tu avatar, arrastra la imagen con un dedo o usa las flechas\. Para salir, pulsa Escape\.<\/p>/);
    // El orden: el avatar, el botón, la ayuda y el panel (justo después de su botón); después, el nombre y «Quitar».
    const marcas = ['role="img" aria-label="Tu avatar de perfil', 'class="lupa__abrir"', 'class="lupa__ayuda"', 'class="lupa__panel"', '<figcaption>', 'Quitar el avatar del perfil'];
    const posiciones = marcas.map((m) => figura.indexOf(m));
    assert.ok(posiciones.every((p) => p >= 0), 'todo dentro de la tarjeta del avatar');
    assert.deepEqual([...posiciones].sort((a, b) => a - b), posiciones, `en orden: ${marcas.join(', ')}`);
    // El marco que señala la zona ampliada, decorativo, dentro del avatar.
    assert.match(figura, /<span class="lupa__marco" aria-hidden="true" hidden><\/span><\/span>/, 'el marco, al final de la imagen del avatar');
    // Un solo dibujo del avatar en la página de «Mi K-ME» (la cabecera lleva su cara aparte).
    assert.equal((main(html).match(/<svg[^>]*\bid="avatar-svg-/g) ?? []).length, 1, 'un dibujo, sin copias');
    // Solo el avatar: el sello no lleva lupa.
    const tarjetaSello = /<div class="perfil__tarjeta" data-tarjeta="sello">[\s\S]*?<\/figure>/.exec(html)?.[0] ?? '';
    assert.ok(tarjetaSello && !/lupa/.test(tarjetaSello), 'el sello, sin lupa');
    // El script, aparte (CSP), una vez; nada en línea.
    assert.equal((html.match(/<script type="module" src="\/js\/lupa-avatar\.js"><\/script>/g) ?? []).length, 1);
    const lupa = /<button type="button" class="lupa__abrir"[\s\S]*?<!-- fin lupa -->/.exec(figura)?.[0] ?? '';
    assert.doesNotMatch(lupa, /\son[a-z]+=|\sstyle=/, 'sin JavaScript ni estilos en línea');
    sinAccesosConNavegacion(html);
  });

  await t.test('3. solo sello: ninguna lupa', async () => {
    assert.equal((await enviar('/perfil/avatar', { avatar: '' })).estado, 302);
    const html = (await pedir('/mi-kme')).html;
    sinLupa(html, 'solo sello');
    sinAccesosConNavegacion(html);
  });
});

test('Estilos de la lupa: el arrastre solo en el visor, nada oculto se ve, sin animaciones y sin los estilos de los accesos', async () => {
  const css = await leer('../public/css/identidad.css');
  const bloque = /\/\* Lupa del avatar[\s\S]*?\/\* fin lupa \*\//.exec(css)?.[0] ?? '';
  assert.ok(bloque, 'el bloque de la lupa en identidad.css');
  const reglas = [...bloque.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map((m) => ({ selector: m[1].replace(/\/\*[\s\S]*?\*\//g, '').trim(), cuerpo: m[2] }));
  const conTouch = reglas.filter((r) => /touch-action/.test(r.cuerpo));
  assert.deepEqual(conTouch.map((r) => r.selector), ['.lupa__visor'], 'touch-action, solo en el visor');
  assert.match(conTouch[0].cuerpo, /touch-action: none;/);
  assert.match(bloque, /:is\(\.lupa__abrir, \.lupa__ayuda, \.lupa__panel, \.lupa__marco\)\[hidden\] \{ display: none !important; \}/, 'lo oculto no se ve aunque tenga display');
  assert.doesNotMatch(bloque, /transition|animation|@keyframes|scroll-behavior: smooth/, 'sin movimiento');
  assert.match(bloque, /\.lupa__visor svg \{[^}]*pointer-events: none;/, 'el puntero, al visor');
  // Los cuatro accesos ya no existen: sus estilos de colocación, tampoco.
  assert.doesNotMatch(css, /mi-kme__accesos/);
});

test('El script de la lupa: módulo aparte, con los cálculos probados, copia renombrada, Escape, foco de vuelta y escuchadores que se quitan al cerrar', async () => {
  const js = await leer('../public/js/lupa-avatar.js');
  assert.match(js, /from '\.\/lupa-calculos\.js'/, 'usa los cálculos de tests/lupa-calculos.test.js');
  assert.match(js, /renombrarIds\(/, 'la copia, sin ids repetidos');
  assert.match(js, /'Escape'/, 'Escape cierra');
  assert.match(js, /abrir\.focus\(/, 'el foco vuelve al botón');
  assert.match(js, /new AbortController\(\)/, 'los escuchadores de la lupa abierta se quitan juntos');
  assert.match(js, /setPointerCapture/, 'el arrastre, dentro del visor');
  assert.match(js, /setAttribute\('aria-expanded'/, 'el botón dice si está abierta');
  assert.doesNotMatch(js, /\beval\(|new Function|document\.write/, 'nada de código dinámico');
  assert.doesNotMatch(js, /localStorage|fetch\(|XMLHttpRequest/, 'solo mirar: no guarda ni envía nada');
});
