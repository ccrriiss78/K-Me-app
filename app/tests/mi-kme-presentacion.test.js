import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import ejs from 'ejs';

test('La portada mantiene sus zonas y deja el alias solo en la cabecera, sin fecha de creación en el cuerpo', async () => {
  const origen = await readFile(new URL('../src/views/mi-kme.ejs', import.meta.url), 'utf8');
  assert.doesNotMatch(origen, /<p class="mi-kme__alias"|<p class="mi-kme__alta"/);
  for (const marca of ['class="perfil"', 'id="mis-kpopis"', 'id="mis-tesoros"', "include('_tu-decides'"]) {
    assert.ok(origen.includes(marca), `se conserva ${marca}`);
  }
  const cabecera = await readFile(new URL('../src/views/_cabecera.ejs', import.meta.url), 'utf8');
  const html = ejs.render(cabecera, { titulo: 'Prueba', aliasSesion: 'fan_prueba', rutaActual: '/mi-kme', perfilSesion: null, kpopisSesion: null, csrfToken: 'ficticio' });
  assert.match(html, /Hola, <strong>fan_prueba<\/strong>/);
});

test('La fotografía nueva ocupa la franja existente sin cambiar su altura ni el tamaño del avatar', async () => {
  const css = await readFile(new URL('../public/css/identidad.css', import.meta.url), 'utf8');
  const franja = /\/\* La franja de fans[\s\S]*?\/\* fin franja \*\//.exec(css)?.[0] ?? '';
  assert.match(franja, /url\('\/img\/fans\/mi-kme-fans-color\.png'\)/);
  assert.match(franja, /height: clamp\(220px, 24vw, 300px\)/);
  assert.match(franja, /height: 190px/);
  assert.match(franja, /margin-bottom: -4\.5rem/);
  assert.doesNotMatch(franja, /\.perfil__imagen/);
});
