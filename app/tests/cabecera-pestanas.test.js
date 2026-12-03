// Las pestañas de la cabecera con material e icono, y el alias antes de la imagen de perfil (D096,
// E0110). La autora, con la cabecera de la muestra de la lupa: «las pestañas que hay arriba quisiera
// que tengan la apariencia y tratamiento gráfico de la imagen que te paso»; y «en pantalla de ordenador
// … inviertas el orden entre el alias y la imagen del perfil: primero estará el nombre/alias del usuario
// y luego la imagen del perfil».
// - El marcado del menú no cambia (otros tests lo exigen exacto): el icono y el material de cada pestaña
//   salen de la hoja, por su href. Los iconos, archivos propios de una tinta en public/img/menu/.
// - Materiales (los guardados de D091): Mi K-ME blanco, Avatar Studio tela con costura, Sello Studio
//   papel, Connect pastilla blanca y Mi escenario negro con canto irisado. En pantallas estrechas, en
//   varias filas. La página en la que estás: desde E0128 (D128), con las comillas del logo y un halo por
//   fuera (tests/pestana-actual.test.js), sin la esquina doblada en fucsia de antes; el botón, con su material.
// - Con el ratón cambia solo la sombra: las pestañas permanecen quietas. El foco, el de siempre; en la
//   pestaña actual, el anillo es oscuro, para distinguirlo del halo rosa (E0128).
// No necesitan base de datos.  Desde app/:  npm test

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile, stat } from 'node:fs/promises';

const HOJA = new URL('../public/css/identidad.css', import.meta.url);
const PESTANAS = [
  ['/mi-kme', 'mi-kme'],
  ['/studio/avatares', 'avatar-studio'],
  ['/studio/sellos', 'sello-studio'],
  ['/connect', 'connect'],
  ['/escenario', 'mi-escenario'],
];
const bloque = async () => /\/\* Pestañas con material[\s\S]*?\/\* fin pestañas \*\//.exec(await readFile(HOJA, 'utf8'))?.[0] ?? '';

test('Cada pestaña lleva su icono, un archivo local de una tinta, seguro y ligero', async () => {
  const b = await bloque();
  assert.ok(b, 'el bloque en identidad.css');
  for (const [href, nombre] of PESTANAS) {
    assert.match(b, new RegExp(`\\.menu a\\[href="${href.replace(/\//g, '\\/')}"\\] \\{[^}]*--icono: url\\('\\/img\\/menu\\/${nombre}\\.svg'\\)`), `${href}: su icono`);
    const ruta = new URL(`../public/img/menu/${nombre}.svg`, import.meta.url);
    const svg = await readFile(ruta, 'utf8');
    assert.match(svg, /^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg" viewBox="0 0 24 24"/, `${nombre}: 24 × 24`);
    assert.doesNotMatch(svg, /<script|<image|<foreignObject|href=|<style|\son[a-z]+=/i, `${nombre}: sin nada externo ni ejecutable`);
    assert.ok((await stat(ruta)).size <= 1500, `${nombre}: ligero`);
    const colores = new Set([...svg.matchAll(/(?:stroke|fill)="(#[0-9a-f]{3,6})"/gi)].map((m) => m[1].toLowerCase()));
    assert.deepEqual([...colores], ['#000'], `${nombre}: de una tinta`);
  }
  // El icono es una máscara (toma el color del texto: negro, o blanco en Mi escenario).
  assert.match(b, /\.menu a::before \{[^}]*-webkit-mask: var\(--icono\) center \/ contain no-repeat;[^}]*mask: var\(--icono\) center \/ contain no-repeat;/);
});

test('Los materiales de cada pestaña; la de la página actual conserva el suyo, sin la esquina fucsia de antes', async () => {
  const b = await bloque();
  assert.match(b, /\.menu a\[href="\/studio\/avatares"\] \{[^}]*--material: url\('\/img\/mi-kme-luz\/tela-algodon\.webp'\)/, 'Avatar Studio: tela');
  assert.match(b, /\.menu a\[href="\/studio\/avatares"\]::after \{[^}]*border: 1\.5px dashed var\(--kme-acento\);/, 'con costura fucsia');
  assert.match(b, /\.menu a\[href="\/studio\/sellos"\] \{[^}]*--material: url\('\/img\/mi-kme-luz\/papel-fibras\.webp'\)/, 'Sello Studio: papel');
  assert.match(b, /\.menu a\[href="\/connect"\] \{[^}]*border-radius: 999px;/, 'Connect: pastilla');
  assert.match(b, /\.menu a\[href="\/escenario"\] \{[^}]*--material: #181818; color: #fff;/, 'Mi escenario: negro, texto blanco');
  assert.match(b, /\.menu a\[href="\/escenario"\]::after \{[^}]*url\('\/img\/mi-kme-luz\/lamina-irisada\.webp'\)/, 'con el canto irisado');
  assert.match(b, /\.menu a\[aria-current="page"\] \{ background: var\(--material\); color: var\(--kme-tinta\); \}/, 'la página actual: su material de siempre (no el rosa de estilos.css)');
  assert.doesNotMatch(b, /linear-gradient\(135deg, transparent calc\(100% - 14px\)/, 'sin la esquina fucsia (E0128: ahora, comillas y halo)');
  assert.match(b, /\.menu a\[href="\/escenario"\]\[aria-current="page"\] \{ color: #fff; \}/, 'en Mi escenario, el texto sigue blanco');
  assert.match(b, /\.menu \{[^}]*flex-wrap: wrap;/, 'en pantallas estrechas, varias filas');
});

test('Las pestañas permanecen quietas también con el ratón; el foco, el de siempre', async () => {
  const b = await bloque();
  const fuera = b.replace(/@media \(hover: hover\) and \(prefers-reduced-motion: no-preference\) \{[\s\S]*?\n\}/g, '');
  assert.doesNotMatch(fuera, /transform:\s*(?!none)/, 'quietas fuera de la consulta');
  assert.doesNotMatch(b, /transform:/, 'el ratón no cambia la posición de las pestañas');
  assert.match(b, /\.menu a:hover \{[^}]*box-shadow:/, 'el ratón conserva una señal visual sin movimiento');
  // El foco, el de toda la app; solo en la pestaña actual cambia el color del anillo (E0128).
  const FOCO_ACTUAL = '.menu__pestana:has(> a[aria-current="page"]) > a:focus-visible { outline-color: var(--kme-tinta); }';
  assert.ok(b.includes(FOCO_ACTUAL), 'en la pestaña actual, el anillo oscuro');
  assert.doesNotMatch(b.replace(FOCO_ACTUAL, ''), /outline|animation|@keyframes/, 'nada más del foco y sin animaciones');
});

test('En el ordenador, el alias va antes de la imagen de perfil', async () => {
  const css = await readFile(HOJA, 'utf8');
  // Desde E0169 (D159, con permiso de la autora): el alias va en una columna con «Mi cuenta» debajo
  // (.nav__persona), que es la que va primero.
  assert.match(css, /@media \(min-width: 601px\) \{\s*\.nav__persona \{ order: -1; \}\s*\}/, 'desde 601 px, el alias primero');
});
