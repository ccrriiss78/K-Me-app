import { test } from 'node:test';
import assert from 'node:assert/strict';
import ejs from 'ejs';
import { fileURLToPath } from 'node:url';
import { readFile } from 'node:fs/promises';
import { buscarEncuentro } from '../src/catalogos/encuentros.js';
import { ACTUACIONES } from '../src/catalogos/actuaciones.js';
import { ICONOS_MENSAJE, GRUPOS_ICONOS } from '../src/catalogos/connect.js';

async function pintar() {
  const catalogo = buscarEncuentro('luces-que-nos-unen-001');
  const actuaciones = ACTUACIONES.map(a => ({ ...a, nombre: `${a.grupo} · ${a.titulo}`,
    video: { ...a.video, titulo: a.titulo, embed: 'about:blank', enlace: 'https://www.youtube.com/watch?v=' + a.video.id } }));
  const elegida = actuaciones[0];
  const mensajes = [1, 2].map(id => ({ id, alias: `Fan_${id}`, inicial: 'F', esMio: false, diseno: null,
    creadoEn: new Date('2026-12-01T10:00:00Z'), hace: 'hace un momento', actuacion: elegida,
    iconos: ICONOS_MENSAJE.slice(0, 1), reacciones: [], totalMias: 0 }));
  return ejs.renderFile(fileURLToPath(new URL('../src/views/encuentro.ejs', import.meta.url)), {
    titulo: catalogo.nombre, aliasSesion: 'Fan_Muestra', csrfToken: 'ficticio', perfilSesion: null,
    seccionActual: 'escenario', estadoPublico: {}, error: null, aviso: '',
    encuentro: { ...catalogo, acciones: catalogo.acciones.map(a => ({ ...a, usada: false })), aportaciones: 0,
      energia: 0, fansLuz: 0, fans: [], otros: [], mias: [], premio: null, alcanzada: false,
      conv: { actuaciones, elegida, busqueda: '', encontradas: new Set(actuaciones.map(a => a.id)),
        maxIconos: 5, iconos: ICONOS_MENSAJE, gruposIconos: GRUPOS_ICONOS, mensajes, vista: 'actuacion', hayMas: false } },
  });
}

test('Tu mensaje tiene una etiqueta visible propia, una sola vez, conservando el contexto de la actuación', async () => {
  const html = await pintar();
  const inicio = html.indexOf('<section class="sala__compositor');
  const compositor = html.slice(inicio, html.indexOf('</section>', inicio));
  assert.match(compositor, /<span class="sala__titulo-accion">Tu mensaje<\/span>/);
  assert.equal((compositor.match(/class="sala__titulo-accion"/g) ?? []).length, 1);
  const texto = compositor.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ');
  assert.ok(texto.includes('Tu mensaje será sobre: BTS · Dynamite'));
});

test('Cada mensaje identifica visualmente sus Reacciones antes de los botones, sin convertir la etiqueta en una acción', async () => {
  const html = await pintar();
  for (const id of [1, 2]) {
    const inicio = html.indexOf(`<article id="mensaje-${id}"`);
    const mensaje = html.slice(inicio, html.indexOf('</article>', inicio));
    assert.match(mensaje, /<p class="sala__titulo-accion sala__titulo-accion--reacciones">Reacciones<\/p>\s*<form[^>]*class="reacciones"/);
    assert.match(mensaje, /name="_csrf" value="ficticio"/);
    assert.equal((mensaje.match(/>Reacciones<\/p>/g) ?? []).length, 1);
  }
});

test('Elegir iconos conserva su nombre y su apertura nativa con tres dibujos existentes en el fucsia de marca', async () => {
  const html = await pintar();
  assert.match(html, /<summary>Elegir iconos<\/summary>/);
  const css = await readFile(new URL('../public/css/encuentro-sala.css', import.meta.url), 'utf8');
  const decoracion = /\.compositor-iconos > summary::before\s*\{([^}]+)\}/s.exec(css)?.[1];
  assert.ok(decoracion, 'los iconos decorativos identifican visualmente el selector');
  for (const dibujo of ['corazon.svg', 'auriculares.svg', 'lightstick.svg']) assert.ok(decoracion.includes(dibujo));
  assert.match(decoracion, /background:\s*#E83475/i);
});
