// Ajustes del editor de avatar pedidos por la autora (por ChatGPT, E0115): sin el texto «Vista al
// instante» junto a «DALE TU TOQUE», en la app y en la muestra. El título del panel se queda.
// Sin base de datos. Ejecutar desde app/:  npm test

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const VISTAS = {
  'la app (avatar-editor.ejs)': readFileSync(new URL('../src/views/avatar-editor.ejs', import.meta.url), 'utf8'),
  'la muestra (kme-muestras.html)': readFileSync(new URL('../../editor-avatar/editor-avatar/kme-muestras.html', import.meta.url), 'utf8'),
};

// Desde E0128 (D128), el título del editor va encima del editor, con su bloque común («titulo-pantalla»):
// «← Mis avatares» sigue en su propia línea, encima de «K-ME / AVATAR STUDIO» y del título.
test('«← Mis avatares» va en su propia línea, encima del título, sin montarse sobre «K-ME / AVATAR STUDIO» (captura de la autora, E0115)', () => {
  const css = readFileSync(new URL('../public/css/identidad.css', import.meta.url), 'utf8');
  const regla = /\.titulo-pantalla \{([^}]*)\}/.exec(css)?.[1] ?? '';
  assert.match(regla, /display:\s*grid/, 'cada parte del bloque del título, en su propia fila, en el flujo de la página');
  assert.doesNotMatch(regla, /position:\s*(absolute|fixed)|float/, 'nada flotando ni colocado encima');
  const app = VISTAS['la app (avatar-editor.ejs)'];
  const bloque = /<header class="titulo-pantalla">([\s\S]*?)<\/header>/.exec(app)?.[1] ?? '';
  const orden = ['<p class="volver-avatares"><a href="/studio/avatares">← Mis avatares</a></p>', 'K-ME / AVATAR STUDIO', '<h1>Hazlo <span>muy tú.</span></h1>'].map((t) => bloque.indexOf(t));
  assert.ok(orden.every((i) => i >= 0), 'los tres, en el bloque del título');
  assert.deepEqual([...orden].sort((a, b) => a - b), orden, 'en este orden: la vuelta, el antetítulo y el título');
});

test('El editor ya no dice «Vista al instante»; «DALE TU TOQUE» sigue', () => {
  for (const [donde, html] of Object.entries(VISTAS)) {
    assert.doesNotMatch(html, /Vista al instante/, donde);
    assert.doesNotMatch(html, /class="directo"/, `${donde}: sin el indicador`);
    assert.match(html, /<p class="microtitulo">DALE TU TOQUE<\/p>/, donde);
  }
});
