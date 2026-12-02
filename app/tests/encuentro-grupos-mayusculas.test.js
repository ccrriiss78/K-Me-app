// «Luces que nos unen»: la lista de los 12 grupos (y sus sugerencias en el buscador), toda en mayúsculas
// (E0155). La autora: «al desplegar los 12 grupos algunos están escritos en mayúscula y otros en
// minúscula; ponlos todos en mayúscula» («aespa» y «Stray Kids» iban distintos).
// - Solo por estilo (text-transform), en la lista: el catálogo conserva el nombre de cada grupo (lo usan
//   el buscador, los mensajes y sus tests), y los lectores de pantalla leen ese nombre.
// No necesitan base de datos.  Desde app/:  npm test

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { ACTUACIONES } from '../src/catalogos/actuaciones.js';

const leer = (ruta) => readFile(new URL(ruta, import.meta.url), 'utf8');

test('La lista de grupos de la sala, en mayúsculas por estilo', async () => {
  const css = (await leer('../public/css/escenario.css')).replace(/\/\*[\s\S]*?\*\//g, '');
  const regla = /(?:^|\})\s*\.actuacion__grupo \{([^}]*)\}/.exec(css)?.[1] ?? '';
  assert.match(regla, /text-transform: uppercase;/, 'todos los nombres, en mayúsculas');
});

test('El nombre de cada grupo sigue igual en el catálogo y en la página (solo cambia cómo se ve)', async () => {
  assert.ok(ACTUACIONES.some((a) => a.grupo === 'aespa') && ACTUACIONES.some((a) => a.grupo === 'Stray Kids'), 'los nombres de siempre');
  const vista = await leer('../src/views/encuentro.ejs');
  assert.match(vista, /<span class="actuacion__grupo"><%= a\.grupo %><\/span>/, 'la página escribe el nombre tal cual');
});
