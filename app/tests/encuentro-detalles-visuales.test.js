import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
const leer = p => readFile(new URL(p, import.meta.url), 'utf8');

test('Actualizar conserva su texto y añade un icono decorativo de flechas circulares', async () => {
  const vista = await leer('../src/views/encuentro.ejs');
  assert.ok(/>Actualizar<\/a>/.test(vista), 'conserva el texto del enlace');
  const css = await leer('../public/css/encuentro-sala.css');
  assert.ok(/\.encuentro--sala \.encuentro__actualizar > \.boton::before/.test(css), 'el icono se añade por CSS sin cambiar el nombre accesible');
  assert.ok(/actualizar\.svg/.test(css), 'flechas circulares');
});

test('Los detalles de música y lightstick se acotan a la sala, no interceptan clics y dejan espacio a los títulos', async () => {
  const css = await leer('../public/css/encuentro-sala.css');
  assert.match(css, /\.encuentro--sala \.sala \.encuentro__video::after/);
  assert.match(css, /\.encuentro--sala \.sala__conversacion::after/);
  assert.match(css, /auriculares\.svg/);
  assert.match(css, /reacciones\/lightstick\.svg/);
  const reglas = css.match(/\/\* Detalles de concierto[\s\S]*?\/\* fin detalles de concierto \*\//)?.[0] ?? '';
  assert.match(reglas, /pointer-events:\s*none/);
  assert.match(reglas, /padding-right:/);
  assert.doesNotMatch(reglas, /animation|transition/);
});
