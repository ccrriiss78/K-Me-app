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

test('«← Mis avatares» va en su propia línea, encima del título, sin montarse sobre «K-ME / AVATAR STUDIO» (captura de la autora, E0115)', () => {
  const css = readFileSync(new URL('../public/css/avatar-studio.css', import.meta.url), 'utf8');
  const regla = /\.avatar-studio \.volver-avatares \{([^}]*)\}/.exec(css)?.[1] ?? '';
  assert.match(regla, /position:\s*static/, 'en el flujo de la página, no flotando ni colocado encima');
  assert.match(regla, /float:\s*none/);
  assert.match(regla, /clear:\s*both/);
  assert.match(regla, /display:\s*block/);
  assert.match(VISTAS['la app (avatar-editor.ejs)'], /<p class="volver-avatares"><a href="\/studio\/avatares">← Mis avatares<\/a><\/p>/);
});

test('El editor ya no dice «Vista al instante»; «DALE TU TOQUE» sigue', () => {
  for (const [donde, html] of Object.entries(VISTAS)) {
    assert.doesNotMatch(html, /Vista al instante/, donde);
    assert.doesNotMatch(html, /class="directo"/, `${donde}: sin el indicador`);
    assert.match(html, /<p class="microtitulo">DALE TU TOQUE<\/p>/, donde);
  }
});
