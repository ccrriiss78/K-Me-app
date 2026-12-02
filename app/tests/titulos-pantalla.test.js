// Los títulos de las pantallas interiores (encargo de la autora del 30/11; E0128, D128): «debajo de la
// navegación; antes del contenido principal o de la fotografía de cabecera; alineados a la izquierda con el
// contenido de su pantalla; centrados verticalmente en su zona de cabecera, con aire equilibrado… No centrar
// horizontalmente los títulos ni colocarlos sobre las fotografías». La autora eligió «Todos encima»: el título
// (con su antetítulo y sus enlaces de vuelta) sale de fotos, carteles y tarjetas y va sobre el fondo de la
// página; fotos, carteles y tarjetas se quedan con el resto de sus textos (el lema del cartel, en el cartel).
// - Una sola regla para todos los h1 interiores (letra, tamaño, color, la raya fucsia de Mi K-ME y el aire),
//   sin coordenadas ni alturas fijas. «Entrar» y «Crear cuenta» conservan su composición.
// - La medida de verdad (alineación y aire), en Chrome (bitácora).
// No necesitan base de datos.  Desde app/:  npm test

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const leer = (ruta) => readFileSync(new URL(ruta, import.meta.url), 'utf8');
const vista = (nombre) => leer(`../src/views/${nombre}.ejs`).replace(/<%#[\s\S]*?%>/g, '');
const TITULO = /<header class="titulo-pantalla">([\s\S]*?)<\/header>/;

test('Cada pantalla interior tiene un solo título (h1)', () => {
  for (const nombre of ['mi-kme', 'avatares', 'avatar-editor', 'sellos', 'sello-editor', 'coleccion-k', 'imprimir', 'connect', 'escenario', 'hangul', 'reto', 'reto-pregunta', 'encuentro', 'error', 'borrar-varios']) {
    assert.equal((vista(nombre).match(/<h1[\s>]/g) ?? []).length, 1, nombre);
  }
});

test('Fuera de las fotos: en Mis avatares y Mi escenario, el título va antes de la foto de cabecera', () => {
  for (const [nombre, foto, h1] of [
    ['avatares', '<header class="mis-avatares__cabecera">', '<h1 id="titulo-avatares">Mis avatares</h1>'],
    ['escenario', '<picture>', '<h1 id="titulo-escenario">Mi escenario</h1>'],
  ]) {
    const html = vista(nombre);
    const titulo = TITULO.exec(html);
    assert.ok(titulo, `${nombre}: el bloque del título`);
    assert.ok(titulo[1].includes(h1), `${nombre}: el título, en su bloque`);
    assert.ok(html.indexOf(titulo[0]) < html.indexOf(foto), `${nombre}: antes de la foto`);
    const cabeceraFoto = html.slice(html.indexOf(foto), html.indexOf('</header>', html.indexOf(foto)));
    assert.doesNotMatch(cabeceraFoto, /<h1|antetitulo/, `${nombre}: la foto ya no lleva el título ni el antetítulo`);
  }
  // Los textos que se quedan en la foto.
  assert.match(vista('avatares'), /<header class="mis-avatares__cabecera">[\s\S]*?Tu estilo\. Tus versiones\. Muy tú\.[\s\S]*?<\/header>/);
  assert.match(vista('escenario'), /<picture>[\s\S]*?acceso-escenario__foto[\s\S]*?<\/picture>/);
});

test('Fuera de las tarjetas, los carteles y el editor: el título va antes, con sus enlaces de vuelta encima', () => {
  for (const [nombre, despues, dentro] of [
    ['imprimir', '<section class="tarjeta imprimir"', ['<a class="enlace" href="/studio/avatares">← Mis avatares</a>', '<h1 id="titulo-imprimir">Imprimir y llevar contigo</h1>']],
    ['sello-editor', '<section class="tarjeta sello-studio"', ['<a class="studio-volver" href="/studio/sellos">← Mis sellos</a>', '<h1 id="titulo-sello">Sello Studio</h1>']],
    ['reto', '<section class="tarjeta escenario"', ['<a class="enlace" href="/connect/hangul">Hangul Live</a>', '<h1 id="titulo-reto"><%= reto.titulo %></h1>']],
    ['reto-pregunta', '<section class="tarjeta escenario"', ['<h1 id="titulo-pregunta">']],
    // Desde E0158 (con permiso de la autora): la vuelta, «← Volver a Mi escenario».
    ['encuentro', '<section class="tarjeta escenario encuentro', ['<a class="enlace" href="/escenario"><span aria-hidden="true">←</span> Volver a Mi escenario</a>', 'ENCUENTRO DE FANS', '<h1 id="titulo-encuentro"><%= e.nombre %></h1>']],
    ['error', '<section class="tarjeta"', ['<h1 id="titulo-error"><%= titulo %></h1>']],
    ['borrar-varios', '<section class="tarjeta borrar-confirmar"', ['<h1 id="titulo-borrar"><%= titulo %></h1>']],
    ['avatar-editor', '<div class="avatar-studio" id="avatar-studio"', ['<p class="volver-avatares"><a href="/studio/avatares">← Mis avatares</a></p>', 'K-ME / AVATAR STUDIO', '<h1>Hazlo <span>muy tú.</span></h1>']],
    ['sellos', '<header class="studio-cabecera">', ['Mi rincón fan · Sello Studio', '<h1 id="titulo-sellos">Mis sellos</h1>']],
    ['coleccion-k', '<header class="kme-cabecera coleccion-k__cabecera">', ['← K-ME Studio', 'ELIGE TU PRÓXIMO LOOK', '<h1 id="titulo-coleccion">']],
  ]) {
    const html = vista(nombre);
    const titulo = TITULO.exec(html);
    assert.ok(titulo, `${nombre}: el bloque del título`);
    assert.ok(html.includes(despues), `${nombre}: lo que va debajo`);
    assert.ok(html.indexOf(titulo[0]) < html.indexOf(despues), `${nombre}: el título, antes`);
    let anterior = -1;
    for (const trozo of dentro) {
      const i = titulo[1].indexOf(trozo);
      assert.ok(i > anterior, `${nombre}: «${trozo}», en el bloque del título y en su orden`);
      anterior = i;
    }
  }
  // Los carteles se quedan con su lema; el título ya no va dentro.
  for (const nombre of ['reto', 'encuentro']) {
    const cartel = /<div class="reto-cartel[^"]*">([\s\S]*?)<\/div>/.exec(vista(nombre))?.[1] ?? '';
    assert.doesNotMatch(cartel, /<h1|ENCUENTRO DE FANS/, `${nombre}: el cartel sin el título`);
    assert.match(cartel, /<p class="reto-cartel__lema">/, `${nombre}: el lema, en el cartel`);
  }
  // Las tarjetas se quedan con el resto de sus textos.
  assert.match(vista('sellos'), /<header class="studio-cabecera">[\s\S]*?Pequeñas creaciones que hablan de ti\.[\s\S]*?Crear un sello[\s\S]*?<\/header>/);
  assert.match(vista('coleccion-k'), /<header class="kme-cabecera coleccion-k__cabecera">\s*<p>Piezas especiales que se canjean con Kpopis\./);
  assert.doesNotMatch(vista('avatar-editor'), /<div class="titulo-estudio">/, 'el editor ya no lleva el título dentro');
});

test('Mi K-ME y Connect: el título, como estaba, primero y sobre el fondo de la página', () => {
  // La clase de la pantalla, desde D129 (con permiso de la autora): mi-kme--personal.
  assert.match(vista('mi-kme'), /<section class="tarjeta mi-kme mi-kme--personal" aria-labelledby="titulo-mi-kme">\s*<h1 id="titulo-mi-kme">Mi K-ME<\/h1>/);
  assert.match(vista('connect'), /<header class="connect__cabeza titulo-pantalla">\s*<h1 class="connect__titulo">Connect<\/h1>\s*<p class="connect__subtitulo">Aquí el fan tiene voz<\/p>/);
});

test('Una sola raya fucsia: sin el subrayado de «avatares» ni las «//» de Sello Studio; las comillas de «K» son el nombre', () => {
  for (const nombre of ['avatares', 'sellos', 'sello-editor']) assert.doesNotMatch(vista(nombre), /mis-avatares__subrayado|studio-rayitas/, nombre);
  assert.match(vista('coleccion-k'), /<h1 id="titulo-coleccion">Colección <span class="marca-k">/);
});

// --- La hoja ---
const IDENTIDAD = leer('../public/css/identidad.css');
const BLOQUE = /\/\* TÍTULOS DE PANTALLA[\s\S]*?\/\* fin títulos \*\//.exec(IDENTIDAD)?.[0] ?? '';
const sinComentarios = (css) => css.replace(/\/\*[\s\S]*?\*\//g, '');
const regla = (css, selector) => new RegExp(`(?:^|[}\\s])${selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')} \\{([^}]*)\\}`).exec(css)?.[1] ?? '';
const H1 = '.contenido:not(.contenido--entrada) h1';

test('Una regla común para todos los títulos interiores: letra, tamaño, color, raya fucsia y aire', () => {
  assert.ok(BLOQUE, 'el bloque «TÍTULOS DE PANTALLA», al final de identidad.css');
  assert.match(IDENTIDAD, /--kme-aire-titulo: clamp\(/, 'el aire, una variable');
  const h1 = regla(BLOQUE, H1);
  for (const d of ['font-size: var(--kme-t-pagina)', 'font-weight: 900', 'letter-spacing: -.045em', 'color: var(--kme-tinta)', 'margin: 0 0 var(--kme-aire-titulo)', 'text-align: start']) {
    assert.ok(h1.includes(d), `h1: ${d}`);
  }
  const raya = regla(BLOQUE, `${H1}::after`);
  assert.match(raya, /width: 70px; height: 8px;/, 'la raya de Mi K-ME');
  assert.match(raya, /background: var\(--kme-acento\);/);
  assert.match(raya, /clip-path: polygon\(3% 36%, 93% 0, 100% 31%, 87% 46%, 91% 66%, 16% 100%, 0 79%\);/);
  // El aire de arriba (desde la navegación) es el mismo que el de abajo.
  assert.match(regla(BLOQUE, '.contenido:not(.contenido--entrada)'), /padding-top: var\(--kme-aire-titulo\);/);
  assert.match(regla(BLOQUE, '.contenido .titulo-pantalla'), /margin: 0 0 var\(--kme-aire-titulo\);/);
  // Sin coordenadas ni alturas fijas, sin centrar, y con la letra grande el título se parte.
  const cuerpo = sinComentarios(BLOQUE);
  assert.doesNotMatch(cuerpo, /position:\s*(absolute|fixed)|(?<![-\w])(top|left):|text-align:\s*center|!important/, 'sin coordenadas, centrado ni !important');
  const alturas = [...cuerpo.matchAll(/(?<![-\w])(?:min-|max-)?height:\s*[^;]+;/g)].map((m) => m[0]);
  assert.deepEqual([...new Set(alturas)], ['height: 8px;'], 'la única altura fija, la de la raya: nada que corte el texto');
  assert.match(cuerpo, /@media \(max-width: 22em\) \{[^@]*overflow-wrap: anywhere/, 'con la letra grande, se parte');
});

test('Los títulos se alinean con lo que tienen debajo: el mismo ancho que su tarjeta', () => {
  const cuerpo = sinComentarios(BLOQUE);
  for (const [siguiente, ancho] of [['.tarjeta.escenario', '760px'], ['.tarjeta.escenario.encuentro--sala', '1180px'], ['.tarjeta.imprimir', '1100px'], ['.sello-studio', '1280px']]) {
    assert.match(cuerpo, new RegExp(`\\.titulo-pantalla:has\\(\\+ ${siguiente.replace(/\./g, '\\.')}\\) \\{ max-width: ${ancho}; \\}`), `${siguiente}: ${ancho}`);
  }
  assert.match(cuerpo, /\.contenido:has\(> \.titulo-pantalla\) \{[^}]*flex-direction: column;/, 'el título encima de la tarjeta, no al lado');
});

test('Sin reglas viejas del título dentro de fotos, carteles y tarjetas', () => {
  const hojas = ['ambiente-kme.css', 'escenario.css', 'estilos.css', 'identidad.css', 'mis-avatares.css', 'avatar-studio.css'].map((h) => [h, sinComentarios(leer(`../public/css/${h}`))]);
  for (const [hoja, css] of hojas) {
    assert.doesNotMatch(css, /\.(escenario__cabecera|reto-cartel|studio-cabecera|kme-cabecera|mis-avatares__cabecera|titulo-estudio) h1/, `${hoja}: sin reglas del h1 donde ya no está`);
    assert.doesNotMatch(css, /studio-rayitas|mis-avatares__subrayado/, `${hoja}: sin los adornos viejos del título`);
  }
});
