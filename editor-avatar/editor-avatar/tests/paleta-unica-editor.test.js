// La paleta única de K-ME en el editor (la autora, E0115): los colores nuevos (Carmín y Rojo coral)
// y los vivos del sello se pueden elegir de verdad en la ropa, el gorro, el pelo, los mechones, el
// iris (en su gama «Paleta K-ME») y el maquillaje; la piel no los acepta. Lo que no es de la paleta
// sigue sin valer.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { Catalogo } from '../js/catalogo.js';
import { EditorVisual } from '../js/kme-editor-visual.js';

async function editor() {
  const url = new URL('../datos/kme.json', import.meta.url), d = JSON.parse(await readFile(url, 'utf8')), archivos = new Map();
  for (const lista of Object.values(d.piezas)) for (const p of lista) for (const capa in p.capas) {
    p.capas[capa] = [p.capas[capa]].flat();
    for (const a of p.capas[capa]) { const s = await readFile(new URL(a, url), 'utf8'); archivos.set(a, s.slice(s.indexOf('>') + 1, s.lastIndexOf('</svg>'))); }
  }
  return new EditorVisual(new Catalogo(d, archivos));
}
const CARMIN = '#b5122e', CORAL = '#ff6f61', AZUL_ELECTRICO = '#2457d6';

test('Los colores de la paleta única se eligen en la ropa, el gorro, el pelo, los mechones, el iris y el maquillaje', async () => {
  const e = await editor();
  for (const [ruta, color] of [
    ['ropa.colorArriba', CARMIN], ['ropa.colorAbajo', CORAL], ['colorGorro', AZUL_ELECTRICO],
    ['pelo.color', CARMIN], ['pelo.mechon1', CORAL], ['ojos.color', CARMIN], ['maquillaje.colorLabios', CORAL],
  ]) {
    assert.doesNotThrow(() => e.elegirColor(ruta, color), ruta);
    const valor = ruta.split('.').reduce((o, p) => o?.[p], e.avatar);
    assert.equal(valor, color, `${ruta} queda con ${color}`);
  }
});

test('La piel conserva sus tonos y nada fuera de la paleta vale', async () => {
  const e = await editor();
  assert.throws(() => e.elegirColor('piel', CARMIN), /Color no válido/);
  assert.throws(() => e.elegirColor('ojos.color', '#123456'), /Color no válido/);
  assert.throws(() => e.elegirColor('ropa.colorArriba', '#123456'), /Color no válido/);
});
