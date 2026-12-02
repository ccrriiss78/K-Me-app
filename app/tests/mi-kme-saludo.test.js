// «Mi K-ME»: el saludo 안녕! ¡Hola! (D153, E0161; encargo de la autora y su ajuste). Una línea discreta justo
// debajo del título, alineada a la izquierda y antes de lo propio, sin tarjeta ni franja:
// - 안녕!, con su exclamación, en el fucsia exacto de las comillas del logo (#e83475);
// - ¡Hola!, en negro, entre las comillas originales del logo (sus archivos, los de la pestaña actual del menú,
//   sin redibujarlas), pequeñas y proporcionadas al texto; solo alrededor de ¡Hola!;
// - sin punto entre los dos, en la misma línea;
// - un contorno claro fino y nítido (el justo para el contraste), sin el resplandor ancho;
// - la letra común.
// Sin «Tu espacio empieza contigo»: la bienvenida conserva su frase y su botón, y su título queda para los
// lectores de pantalla, como cuando ya hay imagen. Ni el alias ni la cabecera cambian.
// Pruebas sin servidor (la vista y la hoja); el recorrido con cuentas va en mi-kme-espacio y mi-kme-personal.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const leer = (ruta) => readFile(new URL(ruta, import.meta.url), 'utf8');
const sinComentarios = (css) => css.replace(/\/\*[\s\S]*?\*\//g, '');
const SALUDO = '<p class="mi-kme__saludo"><span class="mi-kme__saludo-ko" lang="ko">안녕!</span> <span class="mi-kme__saludo-es">¡Hola!</span></p>';

test('1. La vista: el saludo, justo debajo del título y antes de «Mi espacio», una sola vez, sin punto, con el hangul en coreano y sin el alias', async () => {
  const vista = await leer('../src/views/mi-kme.ejs');
  assert.ok(vista.includes(SALUDO), 'los dos textos juntos: «¡Hola!» es la traducción de 안녕!');
  assert.match(vista, /<h1 id="titulo-mi-kme">Mi K-ME<\/h1>\s*<p class="mi-kme__saludo">[\s\S]*?<\/p>\s*<div class="mi-kme__espacio"/, 'entre el título y lo propio');
  assert.equal(vista.split('class="mi-kme__saludo"').length - 1, 1, 'una sola vez');
  assert.doesNotMatch(SALUDO, /·|<%|alias/, 'sin punto, sin el alias ni nada de la cuenta');
});

test('2. Sin «Tu espacio empieza contigo»: la bienvenida conserva su frase y su botón; su título, para los lectores de pantalla', async () => {
  const vista = await leer('../src/views/mi-kme.ejs');
  assert.doesNotMatch(vista, /Tu espacio empieza contigo/);
  assert.equal(vista.split('<h2 id="titulo-perfil"').length - 1, 1, 'el mismo título de la sección, con o sin imagen');
  assert.match(vista, /<h2 id="titulo-perfil" class="solo-lectores">Tu imagen de perfil<\/h2>/, 'sigue siendo el destino del enlace de la cabecera');
  for (const texto of ['Crea tu primer avatar y dale tu estilo.', 'Crear mi primer avatar', 'Elige uno de tus avatares para tu perfil.', 'Elegir mi avatar']) {
    assert.ok(vista.includes(texto), `la bienvenida conserva «${texto}»`);
  }
});

test('3. Los estilos: 안녕! en el fucsia de las comillas del logo; ¡Hola! en negro y entre las comillas originales, pequeñas; en una línea, con un halo fino', async () => {
  const css = sinComentarios(await leer('../public/css/mi-kme-personal.css'));
  // Las comillas: los trazos del logo (los mismos archivos que la pestaña actual), en su fucsia.
  for (const lado of ['izquierda', 'derecha']) assert.match(await leer(`../public/img/menu/comilla-${lado}.svg`), /fill="#E83475"/);
  // Solo alrededor de ¡Hola!.
  assert.match(css, /\.mi-kme--personal \.mi-kme__saludo-es::before \{[^}]*url\('\/img\/menu\/comilla-izquierda\.svg'\)/);
  assert.match(css, /\.mi-kme--personal \.mi-kme__saludo-es::after \{[^}]*url\('\/img\/menu\/comilla-derecha\.svg'\)/);
  assert.doesNotMatch(css, /\.mi-kme__saludo(-ko)?::(before|after)/, 'ni alrededor del saludo entero ni del coreano');
  const comillas = /\.mi-kme--personal \.mi-kme__saludo-es::before,\s*\.mi-kme--personal \.mi-kme__saludo-es::after \{([^}]*)\}/.exec(css)?.[1] ?? '';
  const ancho = /width: ([\d.]+)em;/.exec(comillas);
  assert.ok(ancho && Number(ancho[1]) <= 1, 'pequeñas: como mucho el ancho de una letra');
  assert.match(comillas, /aspect-ratio: 15\.6 \/ 11;/, 'con su proporción');
  // Los colores: el fucsia de las comillas del logo y el negro de la app.
  assert.match(css, /\.mi-kme--personal \.mi-kme__saludo-ko \{[^}]*color: #e83475;/i);
  assert.match(css, /\.mi-kme--personal \.mi-kme__saludo-es \{[^}]*color: #1a1a1a;/i);
  // En una línea; letra grande y en negrita (el fucsia llega a AA de letra grande, 3:1, sobre su halo).
  const saludo = /\.mi-kme--personal \.mi-kme__saludo \{([^}]*)\}/.exec(css)?.[1] ?? '';
  assert.match(saludo, /flex-wrap: nowrap;/, 'los dos textos en la misma línea');
  assert.match(saludo, /font-size: 1\.25rem;/);
  assert.match(saludo, /font-weight: 800;/);
  // El halo, reducido: un contorno claro fino y nítido, pegado a la letra (el trazo detrás del relleno, en
  // proporción a la letra), sin el resplandor ancho de antes (sombras de 6 y 14 px).
  assert.match(saludo, /-webkit-text-stroke: \.2em #fdeef3;/, 'el contorno claro, fino');
  assert.match(saludo, /paint-order: stroke fill;/, 'detrás de la letra: no la adelgaza');
  assert.doesNotMatch(saludo, /text-shadow/, 'sin resplandor');
  // La letra común, en el flujo, sin tarjeta ni franja.
  const todo = (css.match(/\.mi-kme__saludo[^{]*\{[^}]*\}/g) ?? []).join('\n');
  assert.doesNotMatch(todo, /font-family|position: (absolute|fixed)|border|border-radius|background-color|box-shadow/);
});
