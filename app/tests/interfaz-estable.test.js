// Regresiones observadas por la autora: pestañas que desplazan a sus vecinas y perfil que salta al cargar.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
const leer = p => readFile(new URL(p, import.meta.url), 'utf8');

test('Cambiar la pestaña activa modifica su decoración sin modificar su espacio en la cabecera', async () => {
  const css = (await leer('../public/css/identidad.css')).replace(/\/\*[\s\S]*?\*\//g, '');
  for (const [, selector, reglas] of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    if (!selector.includes('.menu__pestana:has(') || selector.includes('::') || selector.includes('focus')) continue;
    assert.doesNotMatch(reglas, /(?:padding|margin|width|height|gap|font-size|font-weight|transform)\s*[-:]/, selector.trim());
  }
});

test('Pasar el ratón o pulsar las pestañas no cambia su posición', async () => {
  const css = (await leer('../public/css/identidad.css')).replace(/\/\*[\s\S]*?\*\//g, '');
  for (const [, selector, reglas] of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    if (!/\.menu a:(?:hover|active)/.test(selector)) continue;
    assert.doesNotMatch(reglas, /transform:\s*(?!none)[^;]+;/, selector.trim());
  }
});

test('Mi K-ME reserva el espacio de la lupa antes de que JavaScript prepare el avatar', async () => {
  const css = await leer('../public/css/mi-kme-personal.css');
  const imagen = /\.mi-kme--personal \.perfil__imagen\[data-perfil="avatar"\] > span \{([^}]*)\}/.exec(css)?.[1] ?? '';
  assert.match(imagen, /padding-top:\s*3\.6rem/, 'el hueco existe ya antes de data-lupa');
  assert.match(await leer('../public/css/identidad.css'), /\.mi-kme--personal \.perfil__imagen \.lupa__ayuda\[hidden\] \{[^}]*visibility:\s*hidden/, 'la ayuda oculta reserva sitio sin verse');
});
