// «IMPRIMIR Y LLEVAR CONTIGO», MÁS SENCILLA (encargo de la autora del 2/12, E0162):
// - Tres accesos con icono y nombre en una fila (Photocards, A tu medida, Para productos) en vez del índice
//   A/B/C: se ve solo el apartado elegido (de entrada, Photocards, salvo ?apartado=), y los otros siguen en la
//   fila. Sin JavaScript, cada acceso es un enlace que conserva lo elegido; «Ver» conserva el apartado.
// - Una sola introducción; las medidas y explicaciones largas, en «Detalles del archivo» y «Cómo imprimir»;
//   a la vista, las medidas finales, los errores, los estados y «al 100 %».
// - Solo los selectores de creación que necesita la opción elegida; disposición y orden, solo con los dos.
// - En los editores, el botón «Imprimir y llevar contigo →» (sin abrir «Imprimir y descargar»), con la
//   creación guardada; sin guardar, se explica que hay que guardarla.
// - Sin las piezas retiradas (índice, rótulos A/B/C, sombras de colores) en la hoja de estilos.
// Necesitan app/.env.local (las de la página). Ejecutar desde app/:  npm test

import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { readFileSync } from 'node:fs';
import { recetaPorDefecto } from '../src/services/avatarCatalogo.js';

const leer = (ruta) => readFileSync(new URL(ruta, import.meta.url), 'utf8');
const sinComentarios = (css) => css.replace(/\/\*[\s\S]*?\*\//g, '');

// --- Sin base de datos: la hoja de estilos ---

test('la hoja ya no lleva el índice A/B/C, los rótulos de destino, las listas de formatos ni sombras de colores', () => {
  const css = sinComentarios(leer('../public/css/imprimir.css'));
  for (const retirado of ['imprimir-indice', 'imprimir-apartado__destino', 'imprimir-formatos', 'imprimir__sin-compra', '#otros-productos', '#impresion-libre']) {
    assert.ok(!css.includes(retirado), retirado);
  }
  assert.doesNotMatch(css, /box-shadow:[^;]*(var\(--kme-acento\)|#ffd000|#7e6bd6)/, 'sin sombras de colores en los bloques');
  assert.doesNotMatch(css, /!important/);
});

test('el fondo, el mismo que «Mis sellos» (la autora, 2/12): color, foto por ancho y el título en blanco', () => {
  const css = sinComentarios(leer('../public/css/imprimir.css'));
  assert.match(css, /\.contenido:has\(> \.imprimir\)\s*\{[^}]*background-color: #503440/);
  assert.match(css, /@media \(min-width: 601px\)\s*\{\s*\.contenido:has\(> \.imprimir\)::before \{ background-image: url\('\/img\/mis-sellos\/ambiente\/sellos-ambiente-desktop\.webp'\)/);
  assert.match(css, /@media \(max-width: 600px\)\s*\{[^}]*\}\s*\.contenido:has\(> \.imprimir\)::before \{[^}]*sellos-ambiente-mobile\.webp/);
  assert.match(css, /\.titulo-pantalla:has\(\+ \.imprimir\)[^{]*\{[^}]*color: #fff/);
  assert.match(css, /\.contenido:has\(> \.imprimir\) \+ \.pie \{ background: #272226/);
});

test('el acceso elegido se destaca en fucsia; los accesos miden al menos 44 px y tienen foco visible', () => {
  const css = sinComentarios(leer('../public/css/imprimir.css'));
  const activa = /\.imprimir-acceso\[aria-current="true"\]\s*\{([^}]*)\}/.exec(css)?.[1] ?? '';
  assert.match(activa, /var\(--kme-acento\)/, 'la opción activa, en fucsia');
  const acceso = /\.imprimir-acceso\s*\{([^}]*)\}/.exec(css)?.[1] ?? '';
  assert.match(acceso, /min-height:\s*44px/);
  assert.match(css, /\.imprimir-acceso:focus-visible\s*\{[^}]*outline:/);
});

test('el acceso de los editores: una sola regla común, con aspecto de botón principal de 44 px', () => {
  const css = sinComentarios(leer('../public/css/estilos.css'));
  const boton = /\.acceso-imprimir__boton\s*\{([^}]*)\}/.exec(css)?.[1] ?? '';
  assert.match(boton, /min-height:\s*44px/);
  assert.match(boton, /background:\s*var\(--color-marca-oscuro\)/, 'principal, con letra blanca en AA');
  assert.match(css, /\.acceso-imprimir__boton:focus-visible\s*\{[^}]*outline:/);
});

test('los ejemplos de los productos, sin las líneas grises de adorno (la autora, 2/12)', async () => {
  const { vistaPrevia, componerDiseno, PRODUCTOS } = await import('../public/js/kme-productos.js');
  const avatar = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 350 450" width="350"><circle cx="175" cy="225" r="100"/></svg>';
  for (const { id } of PRODUCTOS) {
    const diseno = componerDiseno({ avatar, sello: null, composicion: 'avatar', producto: id, orden: 'avatar', disposicion: 'fila' });
    assert.doesNotMatch(vistaPrevia({ diseno, producto: id }), /stroke-opacity/, id);
  }
  assert.ok(!leer('../public/js/kme-productos.js').includes('DETALLE'), 'sin la constante que ya no se usa');
});

// --- Con la base de datos: la página y los editores ---

let servidor, base, cerrarPool, consulta;
const sufijo = crypto.randomBytes(4).toString('hex');
const password = 'Prueba-' + crypto.randomBytes(6).toString('hex');
const cuenta = (l) => ({ usuario: `test_${sufijo}_ia${l}`, alias: `fan_${sufijo}_ia${l}` });
const A = cuenta('a');
const hayConfiguracion = () => ['PGHOST', 'PGDATABASE', 'PGUSER', 'PGPASSWORD', 'SESSION_SECRET'].every((k) => process.env[k] && !process.env[k].startsWith('CAMBIAR_POR'));

function navegador() {
  let cookie = '';
  async function pedir(ruta, { metodo = 'GET', datos, cuerpoJson, json } = {}) {
    const tipo = cuerpoJson !== undefined ? { 'content-type': 'application/json' } : datos ? { 'content-type': 'application/x-www-form-urlencoded' } : {};
    const res = await fetch(base + ruta, { method: metodo, redirect: 'manual', headers: { cookie, ...tipo, ...(json ? { accept: 'application/json' } : {}) }, body: cuerpoJson !== undefined ? JSON.stringify(cuerpoJson) : datos ? new URLSearchParams(datos).toString() : undefined });
    const c = res.headers.get('set-cookie'); if (c) cookie = c.split(';')[0];
    const html = await res.text();
    let cuerpo = null; try { cuerpo = JSON.parse(html); } catch { /* HTML */ }
    return { estado: res.status, destino: res.headers.get('location'), html, cuerpo };
  }
  const token = async () => /name="_csrf" value="([a-f0-9]+)"/.exec((await pedir(cookie ? '/mi-kme' : '/entrar')).html)[1];
  return {
    pedir,
    enviar: async (ruta, datos = {}) => pedir(ruta, { metodo: 'POST', datos: { _csrf: await token(), ...datos } }),
    api: async (ruta, json) => pedir(ruta, { metodo: 'POST', cuerpoJson: { _csrf: await token(), ...json }, json: true }),
  };
}
const texto = (html) => html.replace(/<(script|style|svg)[\s\S]*?<\/\1>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ');
const sello = (nombre) => ({ nombre, borde: 'negro', fondo: 'blanco', palabra: 'amor', color_palabra: 'fucsia', avatar: '', encuadre: 'rostro', mostrar_alias: 'si', color_alias: 'negro', motivo1: 'corazon', color_motivo1: 'fucsia', motivo2: '', color_motivo2: 'negro', motivo3: '', color_motivo3: 'negro' });
// Un apartado (su <section> entera) y si está escondido.
const apartado = (html, id) => new RegExp(`<section class="imprimir-apartado"[^>]*id="${id}"[\\s\\S]*?<!-- fin ${id} -->`).exec(html)?.[0] ?? '';
const escondido = (html, id) => new RegExp(`<section class="imprimir-apartado"[^>]*id="${id}"[^>]*\\shidden`).test(html);
const accesos = (html) => /<nav class="imprimir-accesos"[\s\S]*?<\/nav>/.exec(html)?.[0] ?? '';
// Lo que se ve: el texto sin lo que va dentro de un <details> cerrado.
const aLaVista = (html) => texto(html.replace(/<details[\s\S]*?<\/details>/g, ' '));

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
    await consulta(`DELETE FROM sesiones WHERE sess->>'usuarioId' IN (SELECT id::text FROM usuarios WHERE usuario = $1)`, [A.usuario]);
    await consulta('DELETE FROM usuarios WHERE usuario = $1', [A.usuario]);
  } finally { await new Promise((ok) => servidor.close(ok)); await cerrarPool(); }
});

test('Imprimir y llevar contigo, más sencilla', { skip: !hayConfiguracion() && 'falta app/.env.local' }, async (t) => {
  const nav = navegador();
  assert.equal((await nav.enviar('/entrar', { usuario: A.usuario, password })).estado, 302);
  const av = (await nav.api('/studio/avatares', { nombre: 'Avatar de prueba', receta: recetaPorDefecto() })).cuerpo.id;
  const se = Number(/\/studio\/sellos\/(\d+)/.exec((await nav.enviar('/studio/sellos', sello('Sello de prueba'))).destino)[1]);

  await t.test('tres accesos con icono y nombre, en una fila; sin índice A/B/C', async () => {
    const r = await nav.pedir(`/studio/imprimir?avatar=${av}&sello=${se}`);
    const fila = accesos(r.html);
    assert.ok(fila, 'la fila de accesos');
    const nombres = [...fila.matchAll(/<a class="imprimir-acceso"[^>]*data-apartado="([\w-]+)"[^>]*>\s*<svg aria-hidden="true"[\s\S]*?<\/svg>\s*<span>([^<]+)<\/span>\s*<\/a>/g)].map((m) => [m[1], m[2]]);
    assert.deepEqual(nombres, [['photocards', 'Photocards'], ['impresion-libre', 'A tu medida'], ['otros-productos', 'Para productos']]);
    assert.doesNotMatch(r.html, /imprimir-indice|A · Para tu portaphotocard|B · En tu impresora|C · Para una imprenta/);
  });

  await t.test('de entrada, solo Photocards (marcado en la fila); los otros, escondidos', async () => {
    const r = await nav.pedir(`/studio/imprimir?avatar=${av}`);
    assert.match(accesos(r.html), /data-apartado="photocards" aria-current="true"/);
    assert.equal((accesos(r.html).match(/aria-current/g) ?? []).length, 1, 'uno solo elegido');
    assert.ok(!escondido(r.html, 'photocards'));
    assert.ok(escondido(r.html, 'impresion-libre'));
    assert.ok(escondido(r.html, 'otros-productos'));
  });

  await t.test('un enlace directo abre su apartado; los accesos conservan la creación elegida', async () => {
    const r = await nav.pedir(`/studio/imprimir?sello=${se}&apartado=otros-productos`);
    assert.match(accesos(r.html), /data-apartado="otros-productos" aria-current="true"/);
    assert.ok(escondido(r.html, 'photocards'));
    assert.ok(!escondido(r.html, 'otros-productos'));
    const hrefs = [...accesos(r.html).matchAll(/href="([^"]+)"/g)].map((m) => m[1].replace(/&amp;/g, '&'));
    for (const h of hrefs) {
      assert.match(h, /^\/studio\/imprimir\?/);
      assert.ok(new URLSearchParams(h.split('?')[1]).get('sello') === String(se), h);
    }
    assert.deepEqual(hrefs.map((h) => new URLSearchParams(h.split('?')[1]).get('apartado')), ['photocards', 'impresion-libre', 'otros-productos']);
    // Lo que no vale se cambia por Photocards.
    const malo = await nav.pedir(`/studio/imprimir?avatar=${av}&apartado=otra-cosa`);
    assert.match(accesos(malo.html), /data-apartado="photocards" aria-current="true"/);
  });

  await t.test('«Ver» (sin JavaScript) conserva el apartado elegido', async () => {
    const r = await nav.pedir(`/studio/imprimir?avatar=${av}&apartado=impresion-libre`);
    assert.match(r.html, /<input type="hidden" name="apartado" value="impresion-libre" data-apartado-elegido>/);
  });

  await t.test('una sola introducción breve, sin el aviso de compras ni las de cada apartado', async () => {
    const r = await nav.pedir(`/studio/imprimir?avatar=${av}&sello=${se}`);
    assert.match(r.html, /<p class="imprimir__intro">Prepara tus creaciones para imprimirlas donde quieras\.<\/p>/);
    assert.doesNotMatch(r.html, /studio-intro|imprimir__sin-compra|class="imprimir-ayuda"/);
    assert.ok(!aLaVista(r.html).includes('Aquí no se compra nada'), 'ya no es otra introducción a la vista');
  });

  await t.test('photocards: las medidas de los botones no se repiten a la vista (van en «Detalles del archivo»); «al 100 %» sí', async () => {
    const r = await nav.pedir(`/studio/imprimir?avatar=${av}&sello=${se}`);
    const foto = apartado(r.html, 'photocards');
    assert.match(foto, /<details class="imprimir-detalles"><summary>Detalles del archivo<\/summary>/);
    const visto = aLaVista(foto);
    assert.ok(!visto.includes('650 × 1004 px'), 'los píxeles, en los detalles');
    assert.ok(!visto.includes('Photocard de 55 × 85 mm con tu sello'), 'sin repetir la medida del botón');
    assert.ok(visto.includes('al 100 %'));
    assert.doesNotMatch(foto, /<ul class="imprimir-formatos">/);
  });

  await t.test('a tu medida: a la vista, las medidas finales, el error y «al 100 %»; lo largo, en «Cómo imprimir»', async () => {
    const r = await nav.pedir(`/studio/imprimir?avatar=${av}&apartado=impresion-libre&ancho_libre=50`);
    const libre = apartado(r.html, 'impresion-libre');
    const visto = aLaVista(libre);
    assert.ok(visto.includes('10 × 12,9 cm · 1181 × 1519 px a 300 ppp'), 'las medidas finales');
    assert.ok(visto.includes('El ancho tiene que estar entre 2 y 18 cm'), 'el error');
    assert.ok(visto.includes('al 100 %'));
    assert.match(libre, /<details class="imprimir-detalles"><summary>Cómo imprimir<\/summary>/);
    assert.ok(!visto.includes('Guardar como PDF'), 'la explicación larga, dentro');
  });

  await t.test('para productos: disposición y orden solo con los dos juntos; lo largo, en «Cómo imprimir»', async () => {
    const uno = apartado((await nav.pedir(`/studio/imprimir?avatar=${av}&sello=${se}&apartado=otros-productos&composicion=avatar`)).html, 'otros-productos');
    assert.match(uno, /<fieldset class="imprimir-opciones" data-disposicion hidden>/);
    assert.match(uno, /<fieldset class="imprimir-opciones" data-orden hidden>/);
    const dos = apartado((await nav.pedir(`/studio/imprimir?avatar=${av}&sello=${se}&apartado=otros-productos&composicion=ambos`)).html, 'otros-productos');
    assert.match(dos, /<fieldset class="imprimir-opciones" data-disposicion>/);
    assert.match(dos, /<fieldset class="imprimir-opciones" data-orden>/);
    assert.match(dos, /<details class="imprimir-detalles"><summary>Cómo imprimir<\/summary>/);
    const visto = aLaVista(dos);
    assert.ok(/\d+ × \d+ px · [\d,]+ × [\d,]+ cm a 300 ppp/.test(visto), 'las medidas finales, a la vista');
    assert.ok(!visto.includes('Más ppp no mejoran'), 'la explicación, dentro');
  });

  await t.test('solo los selectores de creación que necesita la opción elegida, sin otro recuadro', async () => {
    const necesita = (html) => ['avatar', 'sello'].filter((tipo) => new RegExp(`<div class="imprimir-creacion" data-creacion="${tipo}">`).test(html));
    assert.doesNotMatch((await nav.pedir(`/studio/imprimir?avatar=${av}&sello=${se}`)).html, /<fieldset class="imprimir-creaciones"/);
    assert.deepEqual(necesita((await nav.pedir(`/studio/imprimir?avatar=${av}&sello=${se}`)).html), ['avatar'], 'photocard del avatar');
    assert.deepEqual(necesita((await nav.pedir(`/studio/imprimir?sello=${se}`)).html), ['sello'], 'photocard del sello');
    assert.deepEqual(necesita((await nav.pedir(`/studio/imprimir?avatar=${av}&sello=${se}&apartado=impresion-libre&libre=sello`)).html), ['sello']);
    assert.deepEqual(necesita((await nav.pedir(`/studio/imprimir?avatar=${av}&sello=${se}&apartado=otros-productos&composicion=ambos`)).html), ['avatar', 'sello']);
    // Los dos selectores siguen en el formulario (escondidos), para conservar lo elegido.
    const r = await nav.pedir(`/studio/imprimir?avatar=${av}&sello=${se}`);
    assert.match(r.html, new RegExp(`<div class="imprimir-creacion" data-creacion="sello" hidden>[\\s\\S]*?<option value="${se}" selected>`));
  });

  await t.test('Avatar Studio: el botón «Imprimir y llevar contigo →», fuera de «Imprimir y descargar», con el avatar guardado', async () => {
    const r = await nav.pedir(`/studio/avatares/${av}`);
    const detalles = /<details class="editor-impresion">[\s\S]*?<\/details>/.exec(r.html)?.[0] ?? '';
    assert.ok(detalles && !detalles.includes('acceso-imprimir'), 'se ve sin abrir «Imprimir y descargar»');
    const acceso = /<div class="acceso-imprimir"[\s\S]*?<\/div>/.exec(r.html)?.[0] ?? '';
    assert.match(acceso, new RegExp(`<a class="acceso-imprimir__boton" href="/studio/imprimir\\?avatar=${av}"[^>]*>\\s*<span class="acceso-imprimir__icono" aria-hidden="true"></span>\\s*Imprimir y llevar contigo <span aria-hidden="true">→</span>\\s*</a>`));
    const leido = texto(acceso);
    assert.ok(leido.includes('Photocards, a tu medida y productos'));
    assert.ok(leido.includes('Usa la última versión guardada'));
    assert.ok(r.html.indexOf('<div class="acceso-imprimir"') > r.html.indexOf('<details class="editor-impresion">'), 'junto a esa zona, después');
    assert.ok(!/Más formas de imprimir/.test(r.html), 'sustituye al enlace de antes');
    // Las opciones rápidas siguen dentro.
    for (const id of ['imprimir-avatar', 'imprimir-55x85', 'imprimir-54x86']) assert.ok(detalles.includes(`id="${id}"`), id);
  });

  await t.test('Avatar Studio sin guardar: explica que hay que guardarlo, sin enlace', async () => {
    const r = await nav.pedir('/studio/avatares/nuevo');
    const acceso = /<div class="acceso-imprimir"[\s\S]*?<\/div>/.exec(r.html)?.[0] ?? '';
    assert.ok(acceso, 'el acceso, también aquí');
    assert.doesNotMatch(acceso, /href=/);
    assert.ok(texto(acceso).includes('Guarda tu avatar para llevarlo a «Imprimir y llevar contigo»'));
  });

  await t.test('Sello Studio: el mismo botón, junto a sus acciones de impresión; sin guardar, la explicación', async () => {
    const r = await nav.pedir(`/studio/sellos/${se}`);
    const acceso = /<div class="acceso-imprimir"[\s\S]*?<\/div>/.exec(r.html)?.[0] ?? '';
    assert.match(acceso, new RegExp(`<a class="acceso-imprimir__boton" href="/studio/imprimir\\?sello=${se}"[^>]*>\\s*<span class="acceso-imprimir__icono" aria-hidden="true"></span>\\s*Imprimir y llevar contigo <span aria-hidden="true">→</span>\\s*</a>`));
    assert.ok(texto(acceso).includes('Photocards, a tu medida y productos'));
    assert.ok(texto(acceso).includes('Usa la última versión guardada'));
    assert.ok(r.html.indexOf('<div class="acceso-imprimir"') > r.html.indexOf('data-sello-impresion'), 'después de sus acciones de impresión');
    assert.ok(!/Más formas de imprimir/.test(r.html));
    const nuevo = await nav.pedir('/studio/sellos/nuevo');
    const sinGuardar = /<div class="acceso-imprimir"[\s\S]*?<\/div>/.exec(nuevo.html)?.[0] ?? '';
    assert.doesNotMatch(sinGuardar, /href=/);
    assert.ok(texto(sinGuardar).includes('Guarda tu sello para llevarlo a «Imprimir y llevar contigo»'));
  });
});
