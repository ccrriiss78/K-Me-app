import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

test('La cabecera puede repartir sus grupos en filas también en escritorio con texto ampliado', async () => {
  const css = (await readFile(new URL('../public/css/identidad.css', import.meta.url), 'utf8'))
    .replace(/\/\*[\s\S]*?\*\//g, '');
  const comunes = css.split('@media')[0];
  const reglas = [...comunes.matchAll(/\.cabecera\s*\{([^}]*)\}/g)].map(m => m[1]).join('\n');
  assert.match(reglas, /flex-wrap:\s*wrap\s*[;}]/,
    'el ajuste no depende solo del límite de 1240 px: el texto ampliado tampoco debe ensanchar la página');
  assert.doesNotMatch(reglas, /overflow(?:-x)?:\s*(?:hidden|clip)/,
    'los controles deben caber, en lugar de quedar ocultos');
});
