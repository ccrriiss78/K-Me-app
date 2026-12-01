// La franja de fans en «Mi K-ME» (D095, E0110). La autora: «opción A1 para pantalla una franja grande
// horizontal pero lo que quiero que se vea es muchos fans, como dándole protagonismo a ellos, como la
// imagen de referencia que te he pasado. A2 para móvil».
// - Una franja de público entre la identidad y las tarjetas, que la pisan un poco por abajo (como en la
//   muestra). Decorativa: oculta a los lectores de pantalla y sin recibir pulsaciones.
// - Sustituye a la tira pequeña del margen (y su cinta), que se ocultan.
// - La foto, de momento: un recorte de la foto en blanco y negro que ya teníamos (collage-publico-bn-
//   original.png, de la entrega de ChatGPT de T056), el público de A2. Para «muchos fans» en el
//   ordenador hace falta una foto apaisada nueva (T059): se cambiará solo el archivo.
// Desde D129 (E0129), «Mi K-ME» definitiva (H) ya no pinta la franja (la autora: retirar la franja vieja,
// sin borrar sus recursos). Sus estilos y sus fotos se guardan sin usar; la prueba 1 cambió con su permiso.
// No necesitan base de datos: leen la vista, la hoja y la imagen.  Desde app/:  npm test

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile, stat } from 'node:fs/promises';

const VISTA = new URL('../src/views/mi-kme.ejs', import.meta.url);
const HOJA = new URL('../public/css/identidad.css', import.meta.url);
const FOTO = new URL('../public/img/fans/franja-publico.webp', import.meta.url);

// Ancho y alto de un WebP (con pérdida VP8, sin pérdida VP8L o extendido VP8X).
function medidasWebp(b) {
  assert.equal(b.toString('ascii', 0, 4), 'RIFF');
  assert.equal(b.toString('ascii', 8, 12), 'WEBP');
  const tipo = b.toString('ascii', 12, 16);
  if (tipo === 'VP8 ') return { ancho: b.readUInt16LE(26) & 0x3fff, alto: b.readUInt16LE(28) & 0x3fff };
  if (tipo === 'VP8L') { const n = b.readUInt32LE(21); return { ancho: (n & 0x3fff) + 1, alto: ((n >> 14) & 0x3fff) + 1 }; }
  if (tipo === 'VP8X') return { ancho: b.readUIntLE(24, 3) + 1, alto: b.readUIntLE(27, 3) + 1 };
  throw new Error('WebP desconocido: ' + tipo);
}

test('Desde D129, «Mi K-ME» ya no pinta la franja: el título da paso directamente a lo propio', async () => {
  const vista = await readFile(VISTA, 'utf8');
  assert.doesNotMatch(vista, /mi-kme__fans/, 'sin la franja');
  assert.match(vista, /<div class="mi-kme__espacio" data-perfil-principal="<%= principal %>">\s*(<%#[\s\S]*?%>\s*)?<section class="perfil"/, 'la imagen de perfil, lo primero de «Mi espacio»');
});

test('Estilos de la franja: grande en el ordenador, más baja en el móvil, las tarjetas la pisan, sin la tira pequeña y sin movimiento', async () => {
  const css = await readFile(HOJA, 'utf8');
  const bloque = /\/\* La franja de fans[\s\S]*?\/\* fin franja \*\//.exec(css)?.[0] ?? '';
  assert.ok(bloque, 'el bloque en identidad.css');
  assert.match(bloque, /\.mi-kme__fans > span \{[^}]*background: url\('\/img\/fans\/mi-kme-fans-color\.png'\)/, 'la foto elegida, en el mismo soporte');
  assert.match(bloque, /\.mi-kme__fans \{[^}]*pointer-events: none;/, 'sin pulsaciones');
  assert.match(bloque, /\.mi-kme__fans \{[^}]*margin-bottom: -4\.5rem;/, 'las tarjetas la pisan por abajo');
  assert.match(bloque, /\.mi-kme__fans > span \{[^}]*height: clamp\(220px, 24vw, 300px\);/, 'grande en el ordenador');
  assert.match(bloque, /@media \(max-width: 600px\) \{[^@]*\.mi-kme__fans > span \{[^}]*height: 190px;/, 'más baja en el móvil');
  assert.match(bloque, /\.mi-kme--luz \.luz-adornos > :is\(\.luz-adornos__tira, \.luz-adornos__cinta:not\(\.luz-adornos__cinta--derecha\)\) \{ display: none; \}/, 'sin la tira pequeña ni su cinta');
  assert.doesNotMatch(bloque, /animation|transition|@keyframes/, 'quieta');
});

test('La foto: un WebP local de 793 × 700 px, de 60 KB como mucho', async () => {
  const b = await readFile(FOTO);
  assert.deepEqual(medidasWebp(b), { ancho: 793, alto: 700 });
  assert.ok((await stat(FOTO)).size <= 60_000, `pesa ${(await stat(FOTO)).size} bytes`);
});
