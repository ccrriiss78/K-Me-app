// Sala A aprobada: búsqueda progresiva y organización sin el hueco bajo la conversación.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import ejs from 'ejs';
import { buscarEncuentro } from '../src/catalogos/encuentros.js';
import { ACTUACIONES } from '../src/catalogos/actuaciones.js';
import { ICONOS_MENSAJE, GRUPOS_ICONOS } from '../src/catalogos/connect.js';
import * as busqueda from '../public/js/encuentro-buscar.js';
import crypto from 'node:crypto';

const leer = p => readFile(new URL(p, import.meta.url), 'utf8');

test('La sala conserva la búsqueda GET y los doce enlaces y ofrece un panel de sugerencias mejorado con JavaScript', async () => {
  const encuentro = buscarEncuentro('luces-que-nos-unen-001');
  const actuaciones = ACTUACIONES.map(a => ({ ...a, nombre: `${a.grupo} · ${a.titulo}`, video: { ...a.video, titulo: a.titulo, embed: 'about:blank', enlace: 'https://www.youtube.com/watch?v=' + a.video.id } }));
  const html = await ejs.renderFile(fileURLToPath(new URL('../src/views/encuentro.ejs', import.meta.url)), {
    titulo: encuentro.nombre, aliasSesion: 'Fan_Muestra', csrfToken: 'ficticio', perfilSesion: null,
    seccionActual: 'escenario', estadoPublico: {}, error: null, aviso: '',
    encuentro: { ...encuentro, acciones: encuentro.acciones.map(a => ({ ...a, usada: false })), aportaciones: 0, energia: 0,
      fansLuz: 0, fans: [], otros: [], mias: [], premio: null, alcanzada: false,
      conv: { actuaciones, elegida: actuaciones[0], busqueda: '', encontradas: new Set(actuaciones.map(a => a.id)),
        maxIconos: 5, iconos: ICONOS_MENSAJE, gruposIconos: GRUPOS_ICONOS, mensajes: [], vista: 'actuacion', hayMas: false } },
  });
  assert.match(html, /method="get"[^>]*data-buscar-grupo/);
  assert.match(html, /name="buscar"/);
  assert.equal((html.match(/data-actuacion="/g) ?? []).length, 12);
  assert.match(html, /data-panel-grupos/, 'el panel tiene un contenedor para el desplegable');
  assert.match(html, /data-ver-grupos[^>]*hidden|hidden[^>]*data-ver-grupos/, 'explorar todos se activa al preparar el componente');
  assert.match(html, /data-sin-grupos/, 'un resultado vacío se explica en el desplegable');
  assert.match(html, /name="_csrf"/);
  assert.equal((html.match(/Sin <strong>fan<\/strong> no hay <strong>idol<\/strong>/g) ?? []).length, 1);
});

test('Sin escribir, las sugerencias iniciales equilibran tres grupos masculinos y tres femeninos; Ver todos mantiene los doce', () => {
  assert.equal(typeof busqueda.sugerenciasDeGrupos, 'function', 'la búsqueda ofrece sugerencias además del filtro');
  const sugeridas = busqueda.sugerenciasDeGrupos(ACTUACIONES, '');
  assert.equal(sugeridas.length, 6);
  assert.equal(sugeridas.filter(a => a.tipo === 'masculino').length, 3);
  assert.equal(sugeridas.filter(a => a.tipo === 'femenino').length, 3);
  assert.equal(busqueda.sugerenciasDeGrupos(ACTUACIONES, '', { todos: true }).length, 12);
  assert.deepEqual(busqueda.sugerenciasDeGrupos(ACTUACIONES, 'STR').map(a => a.grupo), ['Stray Kids']);
  assert.deepEqual(busqueda.sugerenciasDeGrupos(ACTUACIONES, 'txt').map(a => a.id), ['txt-0x1-lovesong']);
  assert.deepEqual(busqueda.sugerenciasDeGrupos(ACTUACIONES, 'inexistente'), []);
});

test('Las flechas recorren las sugerencias sin salir de la lista, también al empezar con Flecha arriba o sin resultados', () => {
  assert.equal(typeof busqueda.moverSugerencia, 'function');
  assert.equal(busqueda.moverSugerencia(-1, 1, 3), 0);
  assert.equal(busqueda.moverSugerencia(-1, -1, 3), 2);
  assert.equal(busqueda.moverSugerencia(2, 1, 3), 0);
  assert.equal(busqueda.moverSugerencia(0, -1, 3), 2);
  assert.equal(busqueda.moverSugerencia(-1, 1, 0), -1);
});

test('La decoración de la sala se carga solo en el encuentro con conversación', async () => {
  const controlador = await leer('../src/controllers/encuentroController.js');
  assert.match(controlador, /estilosExtra:[^\n]*encuentro\.conv[^\n]*encuentro-sala\.css/);
});

test('El fondo aprobado se conserva como original y se sirve en dos WebP ligeros, con caché y sin descargar el PNG', async () => {
  const png = await readFile(new URL('../assets/encuentro-sala/fondo-concierto.png', import.meta.url));
  assert.equal(crypto.createHash('sha256').update(png).digest('hex'), 'd8037705a477b7c7d0f9d9da6d6ad5f4d31e8c7c04cd7eb6d2714d81b158f959');
  for (const [nombre, ancho, limite] of [['desktop', 1440, 100000], ['mobile', 768, 50000]]) {
    const bytes = await readFile(new URL(`../public/img/encuentro-sala/fondo-concierto-${nombre}.webp`, import.meta.url));
    assert.equal(bytes.toString('ascii', 0, 4), 'RIFF');
    assert.equal(bytes.toString('ascii', 8, 12), 'WEBP');
    assert.ok(bytes.length < limite, nombre + ': ligero');
    const inicio = bytes.indexOf(Buffer.from([0x9d, 0x01, 0x2a]));
    assert.ok(inicio >= 0, 'fotografía WebP VP8');
    assert.equal(bytes.readUInt16LE(inicio + 3) & 0x3fff, ancho);
  }
  const css = await leer('../public/css/encuentro-sala.css');
  assert.doesNotMatch(css, /\.png|data:image/);
  assert.match(css, /@media \(min-width: 601px\)[\s\S]*fondo-concierto-desktop\.webp/);
  assert.match(css, /@media \(max-width: 600px\)[\s\S]*fondo-concierto-mobile\.webp/);
  assert.match(await leer('../src/app.js'), /app\.use\('\/img\/encuentro-sala',[^\n]*maxAge: '7d'/);
});
