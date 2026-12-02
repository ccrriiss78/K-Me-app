// Portada V8 aprobada: dos accesos, sin duplicar la sala ni el listado de clases.
// Hangul cambia de entrada, pero conserva las rutas y las reglas de aprendizaje.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import ejs from 'ejs';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { seccionDeRuta } from '../src/services/navegacion.js';

const leer = (p) => readFile(new URL(p, import.meta.url), 'utf8');
const pintar = async () => ejs.render(await leer('../src/views/escenario.ejs'), {
  titulo: 'Mi escenario', aliasSesion: 'fan_prueba', csrfToken: 'ficticio',
  seccionActual: 'escenario', tarjetas: [], encuentros: [],
}, { filename: fileURLToPath(new URL('../src/views/escenario.ejs', import.meta.url)) });

test('Mi escenario ofrece música primero y Primer Encore después, sin clases ni reproductor duplicado', async () => {
  const html = await pintar();
  assert.match(html, /Ver grupos y vídeos/);
  assert.match(html, /Entrar al encuentro/);
  assert.ok(html.indexOf('Luces que nos unen') < html.indexOf('Primer Encore'));
  assert.match(html, /href="\/escenario\/encuentros\/luces-que-nos-unen-001"/);
  assert.match(html, /href="\/escenario\/encuentros\/primer-encore-001"/);
  assert.doesNotMatch(html, /<iframe|class="setlist"|Nuestra energía fandom/);
  assert.equal((html.match(/<h1\b/g) ?? []).length, 1);
});

test('La portada conserva las cinco pestañas con solo Mi escenario activa y el lema con sus comillas', async () => {
  const html = await pintar();
  const menu = /<nav class="menu"[^>]*>([\s\S]*?)<\/nav>/.exec(html)[1];
  assert.equal((menu.match(/<a\b/g) ?? []).length, 5);
  assert.deepEqual([...menu.matchAll(/<a href="([^"]+)" aria-current="page"/g)].map(m => m[1]), ['/escenario']);
  assert.match(html, /class="lema-marca lema-marca--pie"/);
  assert.doesNotMatch(html, /cuentas ficticias de prueba/);
});

// Desde E0157 (D146, con permiso de la autora): la entrada es la franja de Hangul Live bajo el título,
// un único enlace con «Hangul Live» y «Entrar» (antes, «Aprende coreano · Hangul Live»).
test('Connect ofrece una entrada secundaria a la lista de Hangul sin añadir otra pestaña global', async () => {
  const vista = await leer('../src/views/connect.ejs');
  assert.match(vista, /<a class="hangul-franja" href="\/connect\/hangul">[\s\S]*?Hangul Live[\s\S]*?Entrar[\s\S]*?<\/a>/);
  assert.equal((vista.match(/\/connect\/hangul/g) ?? []).length, 1, 'una sola entrada');
});

test('La lista y las rutas antiguas de las clases orientan a Connect, y los encuentros siguen en Mi escenario', () => {
  for (const ruta of ['/connect/hangul', '/escenario/hangul-live-001', '/escenario/hangul-live-003/preguntas/3']) {
    assert.equal(seccionDeRuta(ruta), 'connect', ruta);
  }
  assert.equal(seccionDeRuta('/escenario'), 'escenario');
  assert.equal(seccionDeRuta('/escenario/encuentros/primer-encore-001'), 'escenario');
  assert.equal(seccionDeRuta('/escenario/hangul-live-001x'), 'escenario', 'no capturar prefijos parecidos');
});

test('Los WebP son los recursos aprobados para escritorio y móvil, sin regeneración', async () => {
  const recursos = {
    'fondo-focos-desktop.webp': 'f86b063c3d8c50b5e6e8d08da449d106140385dc6cfb33e5e48ac2ba77fcd2f0',
    'fondo-focos-mobile.webp': '38d7ca4d3dcbfb726e871be4f29d66906880de197fd658eeda92736f6811c578',
    'publico-desktop.webp': '2ce4ced8d33a6efdac51025eaa5b518f6249753d0d11d7af6e95c9b38fa7921e',
    'publico-mobile.webp': 'cf06cbce01745072d1294c6c795f2c5e81f72c2e71c17b895a4fc0166326db3c',
    'musica-desktop.webp': 'd1cb111aaa8e4b02aa76fe2a6b41ee8c7b7fd8dd9f6cd8e78ada5352890f6da9',
    'musica-mobile.webp': '2bd8c7d5464827dbf27e1484787dac42190505ece167a4244a48098fc917be34',
  };
  for (const [nombre, sha] of Object.entries(recursos)) {
    const b = await readFile(new URL(`../public/img/mi-escenario/${nombre}`, import.meta.url));
    assert.equal(crypto.createHash('sha256').update(b).digest('hex'), sha, nombre);
    assert.ok(b.length < 65_000, nombre);
  }
});

test('La ayuda para conseguir Kpopis conduce a las clases, desde Mi K-ME y el canje', async () => {
  for (const vista of ['mi-kme', 'coleccion-k']) {
    assert.match(await leer(`../src/views/${vista}.ejs`), /href="\/connect\/hangul">(?:Ir a )?Hangul Live<\/a>/, vista);
  }
});
