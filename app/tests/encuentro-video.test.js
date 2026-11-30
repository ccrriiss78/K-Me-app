// El vídeo de «Luces que nos unen» (encargo de la autora del 29/11, bloque 3). Condiciones de YouTube
// (player_parameters, required-minimum-functionality, developer-policies-guide), leídas el 29/11:
// - el reproductor oficial (un iframe sencillo, sin la API), con sus controles, su marca y sus anuncios, de
//   al menos 200 × 200 px y sin nada encima; sin reproducción automática: la inicia cada persona;
// - el reproductor necesita el Referer: el iframe lo pide con strict-origin-when-cross-origin (la app manda
//   «sin Referer» en todas sus páginas);
// - la CSP se abre SOLO a YouTube y SOLO en la página con vídeo;
// - verlo no da apoyos, Kpopis ni tesoros, y no se mide nada de la reproducción;
// - el enlace «Ver en YouTube» siempre; el encuentro funciona aunque YouTube no cargue.
// El vídeo lo elige la autora: hasta entonces, el catálogo no lleva ninguno. Aquí se prueba con un
// identificador inventado, solo en los tests.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import ejs from 'ejs';
import { ENCUENTROS, buscarEncuentro } from '../src/catalogos/encuentros.js';
import { datosVideo, permitirMarcoYouTube } from '../src/services/videoEncuentro.js';

const INVENTADO = 'AbCdEfGhIjK'; // 11 caracteres: el formato de YouTube; no es un vídeo elegido
const VISTA = new URL('../src/views/encuentro.ejs', import.meta.url);

// La página del encuentro con datos mínimos (sin base de datos), con o sin vídeo.
async function pintar(video) {
  const e = {
    id: 'luces-que-nos-unen-001', nombre: 'Luces que nos unen', lema: 'Cada fan aporta su luz', texto: 'Texto', meta: 6, abierto: true,
    aportaciones: 0, energia: 0, alcanzada: false, acciones: buscarEncuentro('luces-que-nos-unen-001').acciones.map((a) => ({ ...a, usada: false })),
    fans: [], mias: [], completo: false, reconocimiento: 'R', recogido: false, puedeRecoger: false, premio: null, otros: [], video,
  };
  return ejs.renderFile(fileURLToPath(VISTA), { encuentro: e, estadoPublico: {}, aviso: '', error: null, csrfToken: 'ficticio', titulo: 'Luces que nos unen', aliasSesion: 'fan_demo', rutaActual: '/escenario' });
}

test('Primer Encore no tiene vídeo; el de «Luces que nos unen», si lo hay, es un identificador de YouTube válido', () => {
  assert.equal(buscarEncuentro('primer-encore-001').video ?? null, null);
  const v = buscarEncuentro('luces-que-nos-unen-001').video;
  if (v) assert.match(v.id, /^[A-Za-z0-9_-]{11}$/);
  assert.equal(ENCUENTROS.filter((e) => e.video).length <= 1, true, 'como mucho un vídeo');
});

test('Los datos del vídeo salen del catálogo y solo si el identificador es válido: el reproductor sin la API y sin reproducción automática', () => {
  assert.equal(datosVideo(null), null);
  assert.equal(datosVideo({ id: 'no vale' }), null);
  assert.equal(datosVideo({ id: '<script>x</script>' }), null);
  const d = datosVideo({ id: INVENTADO, titulo: 'Actuación' });
  assert.equal(d.embed, `https://www.youtube-nocookie.com/embed/${INVENTADO}?rel=0&playsinline=1`);
  assert.equal(d.enlace, `https://www.youtube.com/watch?v=${INVENTADO}`);
  assert.equal(d.titulo, 'Actuación');
  assert.doesNotMatch(d.embed, /autoplay|enablejsapi|controls=0|mute/);
});

test('La CSP se abre solo a YouTube y solo en la respuesta con vídeo', () => {
  const cabeceras = { 'Content-Security-Policy': "default-src 'self';script-src 'self'" };
  const res = { getHeader: (k) => cabeceras[k], setHeader: (k, v) => { cabeceras[k] = v; } };
  permitirMarcoYouTube(res);
  assert.equal(cabeceras['Content-Security-Policy'], "default-src 'self';script-src 'self';frame-src https://www.youtube-nocookie.com");
  permitirMarcoYouTube(res);
  assert.equal(cabeceras['Content-Security-Policy'].match(/frame-src/g).length, 1, 'una sola vez');
});

test('La página con vídeo: el reproductor oficial, con título, Referer y tamaño mínimo; «Ver en YouTube»; fuera de lo que se actualiza solo', async () => {
  const html = await pintar(datosVideo({ id: INVENTADO, titulo: 'Actuación de prueba' }));
  const marco = /<iframe[^>]*>/.exec(html)?.[0] ?? '';
  assert.ok(marco, 'el reproductor');
  assert.match(marco, new RegExp(`src="https://www\\.youtube-nocookie\\.com/embed/${INVENTADO}\\?rel=0&amp;playsinline=1"`));
  assert.match(marco, /title="Vídeo de YouTube: Actuación de prueba"/);
  assert.match(marco, /referrerpolicy="strict-origin-when-cross-origin"/);
  assert.match(marco, /allowfullscreen/);
  assert.doesNotMatch(marco, /autoplay/);
  assert.match(html, new RegExp(`<a class="enlace" href="https://www\\.youtube\\.com/watch\\?v=${INVENTADO}">Ver en YouTube</a>`));
  // Desde D118 (29/11, con permiso de la autora) ya no se exigen los textos «Verlo no cuenta como apoyo» y
  // «no es un directo»: la autora no los quiere si no son obligatorios, y las condiciones de YouTube no los
  // piden (que no se premie verlo lo comprueban las pruebas de recompensas).
  // Fuera de las zonas que el script renueva cada 5 segundos: nunca se reconstruye.
  const zonas = [...html.matchAll(/<section[^>]*data-zona="[^"]+"[\s\S]*?<\/section>/g)].map((m) => m[0]).join('');
  assert.doesNotMatch(zonas, /<iframe/);
  const css = readFileSync(new URL('../public/css/escenario.css', import.meta.url), 'utf8');
  assert.match(css, /\.video-encuentro\s*\{[^}]*min-height:\s*200px/, 'al menos 200 px de alto');
  assert.match(css, /\.video-encuentro\s*\{[^}]*min-width:\s*200px/, 'y de ancho');
});

test('Sin vídeo, la página no lleva reproductor; el script no escucha al reproductor ni mide nada', async () => {
  assert.doesNotMatch(await pintar(null), /<iframe|youtube/i);
  const script = readFileSync(new URL('../public/js/encuentro.js', import.meta.url), 'utf8');
  assert.doesNotMatch(script, /youtube|postMessage|onYouTube|enablejsapi|addEventListener\(['"]message/i);
});
