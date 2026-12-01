import { test } from 'node:test';
import assert from 'node:assert/strict';
import ejs from 'ejs';
import { fileURLToPath } from 'node:url';
import { readFile } from 'node:fs/promises';
import { buscarEncuentro } from '../src/catalogos/encuentros.js';
import { ACTUACIONES } from '../src/catalogos/actuaciones.js';
import { ICONOS_MENSAJE, GRUPOS_ICONOS } from '../src/catalogos/connect.js';

async function pintar(conSala = true) {
  const catalogo = buscarEncuentro(conSala ? 'luces-que-nos-unen-001' : 'primer-encore-001');
  const actuaciones = ACTUACIONES.map(a => ({ ...a, nombre: `${a.grupo} · ${a.titulo}`,
    video: { ...a.video, titulo: a.titulo, embed: 'about:blank', enlace: 'https://www.youtube.com/watch?v=' + a.video.id } }));
  return ejs.renderFile(fileURLToPath(new URL('../src/views/encuentro.ejs', import.meta.url)), {
    titulo: catalogo.nombre, aliasSesion: 'Fan_Muestra', csrfToken: 'ficticio', perfilSesion: null,
    seccionActual: 'escenario', estadoPublico: {}, error: null, aviso: '',
    encuentro: { ...catalogo, acciones: catalogo.acciones.map(a => ({ ...a, usada: false })), aportaciones: 2, energia: 33,
      fansLuz: 1, fans: [], otros: [], mias: [], premio: null, alcanzada: false,
      conv: conSala ? { actuaciones, elegida: actuaciones[0], busqueda: '', encontradas: new Set(actuaciones.map(a => a.id)),
        maxIconos: 5, iconos: ICONOS_MENSAJE, gruposIconos: GRUPOS_ICONOS, mensajes: [], vista: 'actuacion', hayMas: false } : null },
  });
}

test('La sala muestra una sola energía junto al buscador, antes del vídeo, con un acceso a los apoyos', async () => {
  const html = await pintar();
  assert.equal((html.match(/data-zona="energia"/g) ?? []).length, 1);
  assert.ok(html.indexOf('data-zona="energia"') < html.indexOf('<iframe'), 'se ve antes de empezar a bajar al vídeo');
  assert.match(html, /href="#tu-apoyo"[^>]*>Dar apoyo/);
  assert.match(html, /aria-valuenow="33"/);
});

test('Publicar forma parte del mismo panel que leer; la paleta se despliega y conserva sus campos y CSRF', async () => {
  const html = await pintar();
  const conversacion = html.indexOf('<section class="sala__conversacion');
  const compositor = html.indexOf('<section class="sala__compositor');
  assert.ok(conversacion >= 0 && compositor > conversacion, 'la publicación está dentro de la conversación');
  const bloque = html.slice(compositor, html.indexOf('</section>', compositor));
  assert.match(bloque, /<details[^>]*data-selector-iconos[^>]*open>/, 'sin JS sigue abierto y se puede publicar con los desplegables');
  assert.match(bloque, /<summary>Elegir iconos<\/summary>/);
  assert.match(bloque, /data-resumen-iconos/);
  assert.equal((bloque.match(/<select name="iconos"/g) ?? []).length, 5);
  assert.match(bloque, /name="_csrf" value="ficticio"/);
  assert.match(bloque, /data-destino/);
});

test('Primer Encore conserva su energía y no incorpora la conversación integrada', async () => {
  const html = await pintar(false);
  assert.equal((html.match(/data-zona="energia"/g) ?? []).length, 1);
  assert.doesNotMatch(html, /data-selector-iconos|href="#tu-apoyo"[^>]*>Dar apoyo/);
});

test('En escritorio, energía y buscador comparten la fila superior; el vídeo y la conversación, la siguiente', async () => {
  const css = await readFile(new URL('../public/css/encuentro-sala.css', import.meta.url), 'utf8');
  assert.match(css, /grid-template-areas:\s*'elegir energia'\s*'ver conversacion'/);
});
