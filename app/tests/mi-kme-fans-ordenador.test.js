// La foto de muchos fans para la franja del ordenador (D095, T059, E0112). ChatGPT la preparó con el
// encargo de T059 (entrega-chatgpt-franja-fans/, fuera de Git): 2240 × 600 px, 45.674 bytes, en blanco
// y negro, generada con IA, sin caras reconocibles, texto ni logos. Se copia tal cual.
// - Desde 601 px, la franja usa esta foto (cover: sin estirarla); en el móvil sigue el recorte A2
//   (franja-publico.webp, tests/mi-kme-fans.test.js).
// No necesitan base de datos.  Desde app/:  npm test

import { test } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { readFile } from 'node:fs/promises';

const FOTO = new URL('../public/img/fans/franja-fans.webp', import.meta.url);
const HOJA = new URL('../public/css/identidad.css', import.meta.url);

test('La foto del ordenador: byte a byte la de la entrega (huella), WebP de 2240 × 600 px y 80 KB como mucho', async () => {
  const b = await readFile(FOTO);
  assert.equal(crypto.createHash('sha256').update(b).digest('hex'), '7e5f49f0e1245de1680479683be2ab19c2b6043a4e4b35e53eae3fcc6cecd100', 'la de la entrega, sin cambiar');
  assert.equal(b.toString('ascii', 0, 4), 'RIFF');
  assert.equal(b.toString('ascii', 8, 16), 'WEBPVP8 ');
  assert.deepEqual({ ancho: b.readUInt16LE(26) & 0x3fff, alto: b.readUInt16LE(28) & 0x3fff }, { ancho: 2240, alto: 600 });
  assert.ok(b.length <= 80_000, `pesa ${b.length} bytes`);
});

test('Desde 601 px, la franja lleva la foto en color sin estirarla; el móvil conserva su encuadre', async () => {
  const css = await readFile(HOJA, 'utf8');
  const bloque = /\/\* La franja de fans[\s\S]*?\/\* fin franja \*\//.exec(css)?.[0] ?? '';
  const ordenador = /@media \(min-width: 601px\) \{([^@]*?)\n\}/.exec(bloque)?.[1] ?? '';
  assert.match(ordenador, /\.mi-kme__fans > span \{[^}]*background-image: url\('\/img\/fans\/mi-kme-fans-color\.png'\);[^}]*background-size: cover;/, 'la foto nueva, con cover');
  assert.doesNotMatch(bloque, /mi-kme-fans-color\.png'\)[^;]*100% 100%/, 'nunca estirada');
  assert.match(bloque, /@media \(max-width: 600px\) \{[^@]*\.mi-kme__fans > span \{[^}]*background-position: center 40%;/, 'en el móvil, el recorte de siempre');
});
