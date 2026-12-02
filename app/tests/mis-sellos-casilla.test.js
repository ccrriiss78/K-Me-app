// «MIS SELLOS»: CADA CASILLA, AL LADO DE SU TEXTO (la autora, 2/12, E0162): «acerca los cuadrados pequeños al
// texto de seleccionar para borrar… han de estar cada uno al lado de su texto». La casilla va en la misma
// fila que «Elegir para borrar», justo delante y con un hueco pequeño; los dos, centrados en la tarjeta.
// Sin base de datos. Ejecutar desde app/:  npm test

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const css = readFileSync(new URL('../public/css/mis-sellos.css', import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
const regla = (selector) => new RegExp(`(?:^|\\})\\s*${selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*\\{([^}]*)\\}`).exec(css)?.[1] ?? '';

test('la casilla va pegada a su texto: en la misma fila, con un hueco pequeño, y los dos centrados', () => {
  const fila = regla('.sellos-studio .borrar-varios__casilla');
  assert.match(fila, /display: flex;/);
  assert.match(fila, /justify-content: center;/);
  assert.match(fila, /align-items: center;/);
  assert.match(fila, /gap: \.5rem;/);
  const casilla = regla('.sellos-studio .borrar-varios__casilla input');
  assert.doesNotMatch(casilla, /position: absolute/, 'ya no va suelta en el borde de la tarjeta');
  assert.doesNotMatch(casilla, /left:/);
});
