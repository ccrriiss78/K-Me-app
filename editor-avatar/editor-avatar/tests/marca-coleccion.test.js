import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';

test('La marca de Colección K conserva la K y las comillas fucsias originales del logo', () => {
  const origen = readFileSync(new URL('../../../app/public/img/logo-kme.svg', import.meta.url), 'utf8');
  const ruta = new URL('../assets/kme/marca-coleccion.svg', import.meta.url);
  const marca = existsSync(ruta) ? readFileSync(ruta, 'utf8') : '';
  const trazos = [...origen.matchAll(/<path\b[^>]*\/>/g)].map(m => m[0]);
  for (const i of [2, 8, 9, 10, 11]) assert.ok(marca.includes(trazos[i]), `conservar el trazo original ${i}`);
  assert.ok(!marca.includes('<text'), 'la K no se sustituye por una letra de otra tipografía');
});
