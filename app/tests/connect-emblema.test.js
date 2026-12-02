// El emblema de K-ME Connect junto al título de Connect, como en Mi escenario (D156, E0165; la autora, con
// su captura): «Connect» con el emblema a su derecha y «Aquí el fan tiene voz» debajo. El acabado es una
// sola clase común, .emblema-connect (identidad.css): base circular blanca de 72 px con el SVG original a
// 50 px (52 y 36 en el móvil), sin contorno añadido al dibujo. Solo adorno: ni enlace ni texto.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const leer = (p) => readFile(new URL(p, import.meta.url), 'utf8');
const sinComentarios = (css) => css.replace(/\/\*[\s\S]*?\*\//g, '');
const EMBLEMA = '<span class="emblema-connect" aria-hidden="true"><img src="/img/logo-connect.svg" alt="" width="158" height="164"></span>';

test('Connect: el título y su lema, como siempre, y después el emblema, dentro de la cabecera y sin enlace', async () => {
  const vista = await leer('../src/views/connect.ejs');
  const cabecera = /<header class="connect__cabeza titulo-pantalla">([\s\S]*?)<\/header>/.exec(vista)?.[1] ?? '';
  assert.ok(cabecera.trim().startsWith('<h1 class="connect__titulo">Connect</h1>'), 'el título no cambia');
  assert.match(cabecera, /<h1 class="connect__titulo">Connect<\/h1>\s*<p class="connect__subtitulo">Aquí el fan tiene voz<\/p>\s*<span class="emblema-connect"/);
  assert.ok(cabecera.includes(EMBLEMA), 'el emblema, con el SVG original');
  assert.doesNotMatch(cabecera, /<a\b|<button\b|Mi escenario/);
  assert.equal((vista.match(/logo-connect\.svg/g) ?? []).length, 1, 'un solo emblema');
});

test('Mi escenario usa el mismo emblema', async () => {
  assert.ok((await leer('../src/views/escenario.ejs')).includes(EMBLEMA));
});

test('Un solo acabado común: base circular blanca e independiente, y el dibujo con su proporción y sin contorno', async () => {
  const css = sinComentarios(await leer('../public/css/identidad.css'));
  const base = /\n\.emblema-connect \{([^}]*)\}/.exec(css)?.[1] ?? '';
  for (const r of [/width: 72px;/, /height: 72px;/, /border-radius: 50%;/, /background: #fff;/, /flex: none;/]) assert.match(base, r);
  const dibujo = /\n\.emblema-connect img \{([^}]*)\}/.exec(css)?.[1] ?? '';
  assert.match(dibujo, /width: 50px;/);
  assert.match(dibujo, /height: auto;/, 'con su proporción');
  assert.doesNotMatch(dibujo, /filter|stroke|outline|border|box-shadow/, 'sin perfil blanco ni contorno en el dibujo');
  assert.match(css, /@media \(max-width: 480px\) \{\s*\.emblema-connect \{ width: 52px; height: 52px; \}\s*\.emblema-connect img \{ width: 36px; \}\s*\}/);
  for (const hoja of ['connect-ac.css', 'escenario-portada.css']) {
    assert.doesNotMatch(sinComentarios(await leer(`../public/css/${hoja}`)), /(^|\n)\.emblema-connect( img)? \{|__emblema|border-radius: 50%; background: #fff/, `${hoja}: sin copias del acabado`);
  }
});

test('En Connect, el emblema va en la fila del título, a 18 px (14 en el móvil), y el lema ocupa la fila de debajo', async () => {
  const css = sinComentarios(await leer('../public/css/connect-ac.css'));
  assert.match(css, /\.connect--ac \.connect__cabeza \{[^}]*display: flex;[^}]*flex-wrap: wrap;[^}]*align-items: center;[^}]*column-gap: 18px;/);
  assert.match(css, /\.connect--ac \.connect__cabeza \.emblema-connect \{ order: 1; \}/);
  assert.match(css, /\.connect--ac \.connect__titulo \{[^}]*flex: 0 0 auto;[^}]*max-width: 100%;/, 'el título no se parte para hacer sitio al emblema');
  assert.match(css, /\.connect--ac \.connect__subtitulo \{[^}]*order: 2;[^}]*flex-basis: 100%;/);
  assert.equal((css.match(/\.connect--ac \.connect__subtitulo \{/g) ?? []).length, 1, 'una sola regla del lema');
  assert.match(css, /@media \(max-width: 480px\) \{[^@]*\.connect--ac \.connect__cabeza \{ column-gap: 14px; \}/);
});
