// Con la letra al 200 % en el móvil (encargo de la autora del 29/11, bloque 2; causas medidas en V145):
// - 2.1 el número del setlist: su tamaño vive en la hoja del setlist (escenario.css), con su versión móvil
//   (2,1 rem) y, con la letra grande, encima del título; ambiente-kme.css ya no lo pisa;
// - 2.2 «Mi escenario»: la cabecera no recorta (sin overflow oculto), el título puede partirse y, con la
//   letra grande, la cabecera deja más sitio;
// - 2.3 HANGUL LIVE (títulos, lecturas largas como «annyeonghaseyo») y el editor (la estrella del título,
//   que quedaba fuera de la pantalla);
// - 2.4 sin !important para taparlo.
// Son comprobaciones de las reglas; la medida de verdad, en Chrome (bitácora).

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const leer = (ruta) => readFileSync(new URL(ruta, import.meta.url), 'utf8');
const AMBIENTE = leer('../public/css/ambiente-kme.css');
const ESCENARIO = leer('../public/css/escenario.css');
const EDITOR = leer('../../editor-avatar/editor-avatar/css/kme-muestras.css');
// El cuerpo de la primera regla con ese selector exacto (fuera o dentro de un @media, según el texto dado).
const regla = (css, selector) => new RegExp(`(?:^|[}\\s])${selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*\\{([^}]*)\\}`).exec(css)?.[1] ?? null;
const bloqueMedia = (css, condicion) => { const i = css.indexOf(`@media (${condicion})`); if (i < 0) return ''; let n = 0, j = css.indexOf('{', i); for (let k = j; k < css.length; k++) { if (css[k] === '{') n++; if (css[k] === '}' && --n === 0) return css.slice(j, k); } return ''; };
const SETLIST = ESCENARIO.slice(ESCENARIO.indexOf('/* SETLIST DEL FAN'), ESCENARIO.indexOf('/* fin setlist */'));

test('2.1 El número del setlist: su tamaño, en la hoja del setlist (2,7 rem; en el móvil, 2,1 rem); ambiente-kme.css solo le da el color', () => {
  const deAmbiente = regla(AMBIENTE, '.escenario .setlist__numero');
  assert.ok(deAmbiente, 'la regla de color sigue');
  assert.doesNotMatch(deAmbiente, /font-size/, 'ambiente-kme.css ya no pisa el tamaño');
  assert.match(regla(SETLIST, '.setlist__numero') ?? '', /font-size:\s*2\.7rem/, 'el tamaño del ordenador, el de siempre');
  assert.match(regla(bloqueMedia(SETLIST, 'max-width: 600px'), '.setlist__numero') ?? '', /font-size:\s*2\.1rem/, 'el del móvil');
});

test('2.1 Con la letra grande, el número va encima del título y el título tiene todo el ancho', () => {
  const grande = bloqueMedia(SETLIST, 'max-width: 22em');
  assert.match(regla(grande, '.setlist__tema .reto-tarjeta__cartel') ?? '', /grid-template-columns:\s*minmax\(0, 1fr\)/);
  assert.match(grande, /\.setlist__tema \.reto-tarjeta__titulo,\s*\.setlist__tema \.reto-tarjeta__lema\s*\{[^}]*grid-column:\s*1/);
});

// Desde E0128 (D128) los títulos ya no van dentro de la foto de Mi escenario ni del cartel de las clases:
// su regla es la común de identidad.css («TÍTULOS DE PANTALLA»), que con la letra grande los parte.
const IDENTIDAD = leer('../public/css/identidad.css');
const TITULOS = IDENTIDAD.slice(IDENTIDAD.indexOf('/* TÍTULOS DE PANTALLA'), IDENTIDAD.indexOf('/* fin títulos */'));
const tituloSeParte = () => /\.contenido:not\(\.contenido--entrada\) h1[^{}]*\{[^}]*overflow-wrap:\s*anywhere/.test(bloqueMedia(TITULOS, 'max-width: 22em'));

test('2.2 La cabecera de Mi escenario no recorta: crece con su contenido; el título (fuera de la foto) puede partirse; con la letra grande, más sitio', () => {
  assert.doesNotMatch(regla(AMBIENTE, '.escenario__cabecera') ?? '', /overflow\s*:/, 'sin overflow oculto');
  assert.ok(tituloSeParte(), 'el título, con la regla común, se parte con la letra grande');
  assert.match(regla(AMBIENTE, '.escenario__cabecera::after') ?? '', /border-radius/, 'el canto irisado sigue la esquina redonda sin recortar');
  assert.match(regla(bloqueMedia(AMBIENTE, 'max-width: 22em'), '.escenario__cabecera') ?? '', /padding/);
});

test('2.3 HANGUL LIVE: los títulos y las palabras largas (lecturas, traducciones, opciones) se parten antes que salirse; con la letra grande, menos relleno', () => {
  assert.ok(tituloSeParte(), 'el título de la clase, con la regla común, se parte con la letra grande');
  assert.match(ESCENARIO, /\.reto-cartel__lema[^{}]*\{[^}]*overflow-wrap:\s*anywhere/, 'el lema, que se queda en el cartel, también');
  for (const selector of ['.expresion__lectura', '.expresion__traduccion', '.expresion__explicacion', '.opcion__lectura', '.escenario__subtitulo']) {
    assert.ok(new RegExp(`${selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}[^{}]*\\{[^}]*overflow-wrap:\\s*anywhere`).test(ESCENARIO), selector);
  }
  const grande = bloqueMedia(ESCENARIO.slice(0, ESCENARIO.indexOf('/* SETLIST DEL FAN')), 'max-width: 22em');
  assert.match(grande, /\.tarjeta\.escenario\s*\{[^}]*padding-inline/);
  assert.match(grande, /\.reto-cartel\s*\{[^}]*padding-inline/);
});

test('2.3 El editor: con la letra grande, la estrella del título queda dentro de la pantalla', () => {
  const grande = /@media\(max-width:22em\)\{([\s\S]*?)\n\}/.exec(EDITOR)?.[1] ?? '';
  assert.match(grande, /\.presentacion h1:after\{[^}]*left:auto;right:0/);
});

test('2.3 El editor: con la letra grande, «Ver detalles» va en su sitio, debajo del dibujo, sin tapar el avatar', () => {
  const css = leer('../public/css/avatar-studio.css');
  const grandes = [...css.matchAll(/@media \(max-width: 22em\) \{([\s\S]*?)\n\}/g)].map((m) => m[1]).join('\n');
  assert.match(grandes, /\.avatar-studio \.photocard > \.lupa__abrir \{[^}]*position: static/);
  assert.ok(css.lastIndexOf('position: static') > css.indexOf('.avatar-studio .photocard > .lupa__abrir { top: 36px'), 'después de la regla que la pone encima (hasta 960 px)');
});

test('2.4 Sin !important para tapar los conflictos', () => {
  for (const [nombre, css] of [['ambiente-kme.css', AMBIENTE], ['escenario.css', ESCENARIO]]) assert.doesNotMatch(css, /!important/, nombre);
});
