// El editor de avatares en la app, con el ambiente inicial «Rosa humo» (E0156). La autora: «el fondo de la
// zona de título y los márgenes de esta pantalla debe seguir el fondo elegido en «Mi ambiente», para evitar
// un editor rosa dentro de una página de otro color». Solo en esta pantalla; sin destello al cargar.
// No necesitan base de datos.  Desde app/:  npm test

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const leer = (ruta) => readFile(new URL(ruta, import.meta.url), 'utf8');
const sinComentarios = (css) => css.replace(/\/\*[\s\S]*?\*\//g, '');

test('La página del editor (título y márgenes) sigue el fondo de «Mi ambiente», con Rosa humo mientras carga', async () => {
  const css = sinComentarios(await leer('../public/css/avatar-studio.css'));
  const reglas = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map((m) => ({ selector: m[1].trim(), cuerpo: m[2] }));
  assert.ok(reglas.some((r) => r.selector === '.contenido:has(> .avatar-studio-pagina)' && /background: var\(--ui-background, #d2b8bf\);/.test(r.cuerpo)), 'el fondo de la página, el de «Mi ambiente»');
  for (const r of reglas.filter((x) => /--ui-background/.test(x.cuerpo))) {
    assert.match(r.selector, /avatar-studio/, `${r.selector}: solo en esta pantalla (ni la cabecera ni el pie)`);
  }
});

test('La copia del editor para la app empieza en Rosa humo con paneles blancos (generada, sin destello)', async () => {
  const copia = await leer('../../editor-avatar/editor-avatar/css/kme-muestras-app.css');
  const raiz = /:root\{([^}]*)\}/.exec(copia)?.[1] ?? '';
  assert.match(raiz, /--ui-background:#d2b8bf/);
  assert.match(raiz, /--ui-panel:#ffffff/);
  assert.match(raiz, /--ui-accent:#e83475/);
});
