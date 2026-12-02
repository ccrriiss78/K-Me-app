import { test } from 'node:test';
import assert from 'node:assert/strict';
import ejs from 'ejs';
import { fileURLToPath } from 'node:url';
import { buscarEncuentro } from '../src/catalogos/encuentros.js';
import { ACTUACIONES } from '../src/catalogos/actuaciones.js';
import { ICONOS_MENSAJE, GRUPOS_ICONOS } from '../src/catalogos/connect.js';

test('Primer Encore se descubre en la portada, sin repetir su acceso al pie de Luces que nos unen ni al completar los apoyos', async () => {
  const luces = buscarEncuentro('luces-que-nos-unen-001');
  const encore = buscarEncuentro('primer-encore-001');
  const actuaciones = ACTUACIONES.map(a => ({ ...a, nombre: `${a.grupo} · ${a.titulo}`,
    video: { ...a.video, titulo: a.titulo, embed: 'about:blank', enlace: 'https://www.youtube.com/watch?v=' + a.video.id } }));
  const comunes = { titulo: luces.nombre, aliasSesion: 'Fan_Muestra', csrfToken: 'ficticio', perfilSesion: null,
    seccionActual: 'escenario', estadoPublico: {}, error: null, aviso: '' };
  const portada = await ejs.renderFile(fileURLToPath(new URL('../src/views/escenario.ejs', import.meta.url)), comunes);
  assert.ok(portada.includes('href="/escenario/encuentros/primer-encore-001"'), 'se conserva la tarjeta de la portada');
  for (const completo of [false, true]) {
    const html = await ejs.renderFile(fileURLToPath(new URL('../src/views/encuentro.ejs', import.meta.url)), {
      ...comunes, encuentro: { ...luces, acciones: luces.acciones.map(a => ({ ...a, usada: completo })), aportaciones: completo ? 6 : 0,
        energia: completo ? 100 : 0, completo, alcanzada: completo, fansLuz: 0, fans: [], otros: [encore],
        mias: completo ? luces.acciones.map(a => a.id) : [], premio: null,
        conv: { actuaciones, elegida: actuaciones[0], busqueda: '', encontradas: new Set(actuaciones.map(a => a.id)),
          maxIconos: 5, iconos: ICONOS_MENSAJE, gruposIconos: GRUPOS_ICONOS, mensajes: [], vista: 'actuacion', hayMas: false } },
    });
    assert.ok(!html.includes('href="/escenario/encuentros/primer-encore-001"'), 'sin acceso repetido, completo=' + completo);
    assert.ok(!html.includes('id="titulo-otros"'), 'se retira el bloque inferior de otros encuentros');
    // Desde E0158 (con permiso de la autora): la vuelta se llama «← Volver a Mi escenario» (la flecha, decorativa).
    assert.ok(html.includes('href="/escenario"><span aria-hidden="true">←</span> Volver a Mi escenario</a>'), 'la vuelta a la portada sigue arriba');
    assert.ok(html.includes('id="tu-apoyo"'), 'conserva los apoyos');
  }
});
