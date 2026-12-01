import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

test('La lista de aportaciones se abre desde Fans en la energía y conserva su zona de actualización', async () => {
  const vista = await readFile(new URL('../src/views/encuentro.ejs', import.meta.url), 'utf8');
  assert.ok(/class="energia__fans-panel"/.test(vista), 'panel de fans junto a la energía');
  assert.ok(/aria-hidden="true"><\/span>Fans<\/summary>/.test(vista), 'icono decorativo y etiqueta visible');
  assert.ok(/pintarFans\(true\)/.test(vista), 'se reutiliza la lista del encuentro');
  assert.ok(/if \(!conv\) pintarFans\(false\)/.test(vista), 'no repite el bloque inferior en la sala');
  assert.equal((vista.match(/data-zona="fans"/g) ?? []).length, 1, 'una única plantilla de la zona');
  assert.ok(vista.includes('Quienes han dado algún apoyo, aunque no estén aquí ahora.'), 'contribuyentes, sin presentarlos como conectados');
});
