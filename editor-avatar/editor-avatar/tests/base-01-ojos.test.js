// La Base 01 con los ojos que eligió la autora (E0123, 30/11; D125): «Dulces» de iris realista, el guiño
// derecho, en Azul eléctrico (#2457d6, de la paleta única). Es con la que empieza un avatar nuevo en la app
// (app/src/catalogos/presentacion.js) y a la que lleva «Restaurar base». El resto de la Base 01 (moño,
// auriculares de estrella, camiseta y falda negra) y las otras dos bases no cambian.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { Catalogo } from '../js/catalogo.js';
import { EditorVisual } from '../js/kme-editor-visual.js';

const url = new URL('../datos/kme.json', import.meta.url);
const datos = JSON.parse(await readFile(url, 'utf8'));
const OJOS = { estilo: 'kme-dulces-guino-derecho-estrella', color: '#2457d6' };

async function catalogo() {
  const d = structuredClone(datos), archivos = new Map();
  for (const lista of Object.values(d.piezas)) for (const p of lista) for (const capa in p.capas) {
    p.capas[capa] = [p.capas[capa]].flat();
    for (const a of p.capas[capa]) { const s = await readFile(new URL(a, url), 'utf8'); archivos.set(a, s.slice(s.indexOf('>') + 1, s.lastIndexOf('</svg>'))); }
  }
  return new Catalogo(d, archivos);
}

test('la Base 01 lleva los ojos «Dulces», guiño derecho, en Azul eléctrico; lo demás, como siempre', () => {
  const [b1, b2, b3] = datos.bases;
  assert.deepEqual(b1.avatar.ojos, OJOS);
  assert.ok(datos.piezas['ojos.estilo'].some((p) => p.id === OJOS.estilo), 'el estilo existe');
  assert.ok(datos.gruposPaleta.ojos.kme.includes(OJOS.color), 'el color es de la paleta única');
  assert.equal(b1.avatar.accesorio, 'auriculares');
  assert.equal(b1.avatar.pelo.estilo, 'mono');
  assert.deepEqual([b1.avatar.ropa.arriba, b1.avatar.ropa.abajo, b1.avatar.ropa.colorAbajo], ['camiseta-integrada-delgado', 'falda-integrada-delgado', '#282126']);
  assert.deepEqual(b2.avatar.ojos, { estilo: 'alargados-abiertos', color: '#775d43' }, 'la Base 02 no cambia');
  assert.deepEqual(b3.avatar.ojos, { estilo: 'almendrados-cerrados', color: '#775d43' }, 'la Base 03 no cambia');
});

test('el editor empieza con esos ojos y «Restaurar base» vuelve a ellos', async () => {
  const e = new EditorVisual(await catalogo());
  assert.deepEqual(e.avatar.ojos, OJOS);
  e.elegirForma('almendrados');
  e.elegirColor('ojos.color', '#ff27c0');
  assert.notDeepEqual(e.avatar.ojos, OJOS);
  e.restaurar();
  assert.deepEqual(e.avatar.ojos, OJOS);
});
