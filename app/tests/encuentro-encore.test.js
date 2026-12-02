// PRIMER ENCORE DEFINITIVO (D147, E0158). Encargo de la autora preparado con ChatGPT (entrega
// primer-encore-entrega-claude-02dic, fuera del proyecto; referencias META-ALCANZADA, META-PENDIENTE y
// ESTRECHA-500). Los datos de las referencias son de muestra: aquí se comprueban los estados reales.
// - Arriba, «← Volver a Mi escenario» (también en «Luces que nos unen»), el antetítulo y el título.
// - La energía en su panel, con «Actualizar» (icono de flechas) junto a su título, fuera de la zona que
//   renueva el script; «n de m aportaciones» y los fans que han aportado.
// - UN panel compartido: «Tu apoyo» (con «Puedes dar cada apoyo una vez.», los tres botones y «Tu
//   participación»), el lightstick con su estado y, abajo, «Fans que han aportado». Cada parte, su zona.
// - Retirados: la regla larga, «Sin coste…», «Quienes han dado algún apoyo…» (en Primer Encore),
//   «Otros encuentros», «Otra ocasión de participar» y la meta y el tesoro repetidos en «Tu participación».
// - El fondo, el público con sus focos que ya existe (una imagen por ancho), y el lightstick sin el soporte
//   negro ni la cinta. Solo en Primer Encore (encuentro-encore.css).
// Luces: la vuelta y la regla breve en «Tu apoyo», sin el bloque de frases; conserva sus demás avisos.
// No necesitan base de datos.  Desde app/:  npm test

import { test } from 'node:test';
import assert from 'node:assert/strict';
import ejs from 'ejs';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { buscarEncuentro } from '../src/catalogos/encuentros.js';
import { buscarTesoro } from '../src/catalogos/recompensas.js';
import { ACTUACIONES } from '../src/catalogos/actuaciones.js';
import { ICONOS_MENSAJE, GRUPOS_ICONOS } from '../src/catalogos/connect.js';

const VISTA = fileURLToPath(new URL('../src/views/encuentro.ejs', import.meta.url));
const leer = (ruta) => readFile(new URL(ruta, import.meta.url), 'utf8');
const sinComentarios = (css) => css.replace(/\/\*[\s\S]*?\*\//g, '');
const texto = (html) => html.replace(/<script[\s\S]*?<\/script>/g, '').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ');
const RUTA = '/escenario/encuentros/primer-encore-001';
const VUELTA = '<a class="enlace" href="/escenario"><span aria-hidden="true">←</span> Volver a Mi escenario</a>';

const comunes = { titulo: 'PRIMER ENCORE', aliasSesion: 'Fan_Muestra', csrfToken: 'ficticio', perfilSesion: null,
  seccionActual: 'escenario', estadoPublico: {}, error: null, aviso: '' };
const encore = buscarEncuentro('primer-encore-001');
function pintar({ aportaciones = 3, mias = [], recogido = false, abierto = true, fans = 2 } = {}) {
  const alcanzada = aportaciones >= encore.meta;
  const completo = encore.acciones.every((a) => mias.includes(a.id));
  return ejs.renderFile(VISTA, { ...comunes, encuentro: {
    ...encore, texto: null, abierto, aportaciones, energia: Math.min(100, Math.round((aportaciones / encore.meta) * 100)), alcanzada,
    fansLuz: fans, conversacion: false, acciones: encore.acciones.map((a) => ({ ...a, usada: mias.includes(a.id) })),
    fans: Array.from({ length: fans }, (_, i) => ({ alias: `Fan_${i}`, acciones: i === 0 ? mias : ['aplauso'], esMio: i === 0 && mias.length > 0, diseno: null })),
    mias, completo, recogido, puedeRecoger: alcanzada && mias.length > 0 && !recogido,
    premio: buscarTesoro(encore.premio), otros: [{ id: 'luces-que-nos-unen-001', nombre: 'Luces que nos unen' }], video: null,
  } });
}
const zona = (html, nombre) => new RegExp(`<section [^>]*data-zona="${nombre}"[\\s\\S]*?</section>`).exec(html)?.[0] ?? '';

test('1. Arriba: «← Volver a Mi escenario», el antetítulo y el título; el cartel con el lema se conserva en el marcado', async () => {
  const html = await pintar();
  const cabecera = /<header class="titulo-pantalla">([\s\S]*?)<\/header>/.exec(html)?.[1] ?? '';
  assert.ok(cabecera.includes(VUELTA), 'la vuelta, con la flecha decorativa');
  assert.ok(cabecera.indexOf(VUELTA) < cabecera.indexOf('ENCUENTRO DE FANS') && cabecera.indexOf('ENCUENTRO DE FANS') < cabecera.indexOf('<h1 id="titulo-encuentro">PRIMER ENCORE</h1>'));
  assert.match(html, /<section class="tarjeta escenario encuentro[^"]* encuentro--encore"/, 'la clase propia de Primer Encore');
});

test('2. La energía: su panel con «Actualizar» fuera de la zona que se renueva; «n de m aportaciones» y los fans que han aportado', async () => {
  const html = await pintar({ aportaciones: 3, fans: 2 });
  const panel = /<div class="encore-energia">([\s\S]*?)<\/div>\s*<div class="encuentro__avisos" role="status" data-aviso-red><\/div>/.exec(html)?.[1] ?? '';
  const energia = zona(panel, 'energia');
  assert.ok(energia.includes('Nuestra energía fandom'), 'la zona de la energía, dentro del panel');
  assert.match(texto(energia), /50 % · 3 de 6 aportaciones/);
  assert.match(texto(energia), /2 fans han aportado su luz/);
  const fuera = panel.replace(energia, '');
  assert.ok(fuera.includes(`<a class="boton boton--secundario" href="${RUTA}">Actualizar</a>`), '«Actualizar» (sin JavaScript, recarga), en el panel y fuera de la zona');
  assert.match(fuera, /<span class="encuentro__ayuda solo-lectores" data-ayuda-actualizar>Para ver los apoyos nuevos, pulsa «Actualizar»\.<\/span>/, 'la ayuda, para los lectores de pantalla (el script la cambia)');
  assert.match(texto(await pintar({ aportaciones: 8 })), /100 % · 8 de 6 aportaciones/, 'el recuento real aunque pase de la meta');
});

test('3. Un solo panel compartido con «Tu apoyo», el lightstick y «Fans que han aportado», cada uno con su zona', async () => {
  const html = await pintar({ mias: ['corazon'] });
  const panel = /<div class="encore-comunidad">([\s\S]*)<\/div>\s*<\/section>\s*<script type="module" src="\/js\/encuentro\.js">/.exec(html)?.[1] ?? '';
  const zonas = [...panel.matchAll(/data-zona="([a-z]+)"/g)].map((m) => m[1]);
  assert.deepEqual(zonas, ['acciones', 'premio', 'fans'], 'apoyos, premio y fans, en ese orden y dentro del panel');
  const apoyo = zona(panel, 'acciones');
  assert.match(apoyo, /<h2 class="escenario__subtitulo" id="titulo-apoyo">Tu apoyo<\/h2>\s*<p class="apoyo-pista">Puedes dar cada apoyo una vez\.<\/p>/);
  assert.equal((apoyo.match(/<button type="submit" name="accion"/g) ?? []).length, 3, 'los tres botones originales');
  assert.ok(texto(apoyo).includes('Tus apoyos: 1 de 3'));
  assert.ok(texto(zona(panel, 'fans')).includes('Fans que han aportado'));
});

test('4. Retirados en Primer Encore: la regla larga, «Sin coste», la nota de los fans, «Otros encuentros» y lo repetido en «Tu participación»', async () => {
  for (const html of [await pintar(), await pintar({ aportaciones: 6, mias: ['aplauso', 'corazon', 'luz'] })]) {
    const t = texto(html);
    for (const frase of ['Cada fan puede dar cada apoyo una vez', 'Sin coste', 'Quienes han dado algún apoyo', 'Otros encuentros', 'Otra ocasión de participar', 'Meta colectiva', 'Lightstick Primer Encore:']) {
      assert.ok(!t.includes(frase), `sin «${frase}»`);
    }
    assert.ok(!html.includes('href="/escenario/encuentros/luces-que-nos-unen-001"'), 'sin el acceso a Luces: se vuelve por la portada');
  }
  const completo = texto(await pintar({ aportaciones: 6, mias: ['aplauso', 'corazon', 'luz'] }));
  assert.ok(completo.includes(encore.reconocimiento), 'con los tres apoyos, el reconocimiento sigue');
  assert.ok(completo.includes('Tus apoyos: 3 de 3'));
});

test('5. Los estados del lightstick: pendiente, listo para recoger, recogido, sin apoyo y cerrado; «Recoger» solo cuando toca', async () => {
  const premio = async (o) => zona(await pintar(o), 'premio');
  const recoger = /<button class="boton encuentro__recoger" type="submit">Recoger mi lightstick<\/button>/;
  const pendiente = await premio({ aportaciones: 3, mias: ['corazon'] });
  assert.doesNotMatch(pendiente, recoger);
  assert.match(texto(pendiente), /Cuando lleguemos a 6 aportaciones/);
  const listo = await premio({ aportaciones: 6, mias: ['corazon'] });
  assert.equal((listo.match(recoger) ?? []).length, 1, 'listo: un solo botón');
  assert.match(listo, /<form method="post" action="\/escenario\/encuentros\/primer-encore-001\/recoger" data-recoger/);
  const recogido = await premio({ aportaciones: 6, mias: ['corazon'], recogido: true });
  assert.doesNotMatch(recogido, recoger);
  assert.match(texto(recogido), /Guardado en Mis tesoros/);
  assert.match(texto(await premio({ aportaciones: 6, mias: [] })), /Da al menos un apoyo/);
  assert.match(texto(await premio({ aportaciones: 6, mias: [], abierto: false })), /era para quienes dieron su apoyo/);
  for (const html of [pendiente, listo, recogido]) assert.match(html, /<img class="encuentro__lightstick" src="\/img\/lightsticks\/primer-encore\.webp"/, 'el tesoro original');
});

test('6. Cerrado, sin fans y con muchos fans', async () => {
  const cerrado = await pintar({ abierto: false });
  assert.doesNotMatch(zona(cerrado, 'acciones'), /data-aportar/);
  assert.match(texto(zona(cerrado, 'acciones')), /Este encuentro está cerrado/);
  assert.match(texto(zona(await pintar({ fans: 0, aportaciones: 0 }), 'fans')), /Todavía nadie/);
  const muchos = zona(await pintar({ fans: 30, aportaciones: 30 }), 'fans');
  assert.equal((muchos.match(/<li class="fan-encuentro/g) ?? []).length, 30);
});

test('7. «Luces que nos unen»: la misma vuelta y la regla breve en «Tu apoyo», sin el bloque de frases; conserva sus avisos', async () => {
  const luces = buscarEncuentro('luces-que-nos-unen-001');
  const actuaciones = ACTUACIONES.map((a) => ({ ...a, nombre: `${a.grupo} · ${a.titulo}`, video: { ...a.video, titulo: a.titulo, embed: 'about:blank', enlace: 'https://www.youtube.com/watch?v=' + a.video.id } }));
  const html = await ejs.renderFile(VISTA, { ...comunes, encuentro: {
    ...luces, acciones: luces.acciones.map((a) => ({ ...a, usada: false })), aportaciones: 2, energia: 33, alcanzada: false, completo: false,
    fansLuz: 1, fans: [], otros: [], mias: [], premio: null, conversacion: true,
    conv: { actuaciones, elegida: actuaciones[0], busqueda: '', encontradas: new Set(actuaciones.map((a) => a.id)), maxIconos: 5,
      iconos: ICONOS_MENSAJE, gruposIconos: GRUPOS_ICONOS, mensajes: [], vista: 'actuacion', hayMas: false } } });
  assert.ok(html.includes(VUELTA));
  assert.doesNotMatch(html, /class="(?:[^"]*\s)?(encuentro__regla|encuentro__texto|encore-comunidad|encore-energia)["\s]/, 'sin el bloque de frases ni la composición de Primer Encore');
  assert.ok(!texto(html).includes('Un aplauso, un corazón y una luz en alto'));
  assert.match(zona(html, 'acciones'), /<p class="apoyo-pista">Puedes dar cada apoyo una vez\.<\/p>/);
  assert.match(texto(zona(html, 'energia')), /meta: 6/, 'la meta, en su energía');
  assert.ok(texto(html).includes('Sin coste: aquí no se gastan Kpopis.'), 'sus avisos siguen');
  assert.ok(texto(html).includes('Quienes han dado algún apoyo'), 'la nota de su ventana Fans sigue');
  assert.match(html, /class="encuentro__ayuda" data-ayuda-actualizar>/, 'su ayuda de «Actualizar», visible como antes');
});

test('8. Estilos: Primer Encore en su hoja, con el fondo de público por ancho; la vuelta común de 18 px y 44 px', async () => {
  const css = sinComentarios(await leer('../public/css/encuentro-encore.css'));
  const capa = '.contenido:has(> .encuentro--encore)::before';
  const reglas = [...css.matchAll(/(@media[^{]*)\{((?:[^{}]*\{[^{}]*\})*[^{}]*)\}|([^{}@]+)\{([^{}]*)\}/g)].flatMap((m) => m[1]
    ? [...m[2].matchAll(/([^{}]+)\{([^{}]*)\}/g)].map((r) => ({ media: m[1].trim(), selector: r[1].trim(), cuerpo: r[2] }))
    : [{ media: null, selector: m[3].trim(), cuerpo: m[4] }]);
  const conFoto = (n) => reglas.filter((r) => r.cuerpo.includes(n)).map((r) => [r.media, r.selector]);
  assert.deepEqual(conFoto('publico-desktop.webp'), [['@media (min-width: 761px)', capa]], 'la del ordenador, solo desde 761 px');
  assert.deepEqual(conFoto('publico-mobile.webp'), [['@media (max-width: 760px)', capa]], 'la del móvil, solo hasta 760 px');
  const base = reglas.find((r) => r.media === null && r.selector === capa)?.cuerpo ?? '';
  assert.match(base, /pointer-events: none;/);
  assert.match(base, /z-index: -1;/);
  assert.doesNotMatch(base, /url\(/);
  // Con más peso que el fondo de Mi escenario de ambiente-kme.css (que se carga después).
  assert.match(reglas.find((r) => r.selector === '.contenido:has(> .escenario.encuentro--encore)')?.cuerpo ?? '', /#272226/);
  assert.match(reglas.find((r) => r.selector === '.contenido:has(> .encuentro--encore) + .pie')?.cuerpo ?? '', /background: #272226;/);
  assert.doesNotMatch(css, /data:|base64|\.png'|!important/);
  assert.match(css, /\.encuentro--encore \.encuentro__premio::before \{ content: none; \}/, 'sin la cinta');
  assert.match(css, /\.encuentro--encore \.encuentro__lightstick \{[^}]*background: none;[^}]*transform: none;/, 'sin el soporte negro');
  assert.match(css, /\.encuentro--encore \.encuentro__recoger \{[^}]*border-bottom: 3px solid var\(--kme-acento\);/, '«Recoger», negro con el filo fucsia');
  assert.match(css, /mask: url\('\/img\/connect\/mensaje\/bucle\.svg'\)/, 'el icono original de Actualizar');
  const comun = sinComentarios(await leer('../public/css/escenario.css'));
  assert.match(comun, /\.titulo-pantalla:has\(\+ \.encuentro\) \.escenario__miga \.enlace \{[^}]*min-height: 44px;[^}]*font-size: 1\.125rem;[^}]*font-weight: 700;[^}]*text-decoration: underline;/, 'la vuelta de los dos encuentros');
  const controlador = await leer('../src/controllers/encuentroController.js');
  assert.match(controlador, /'\/css\/encuentro-encore\.css'/, 'la hoja de Primer Encore, en su controlador');
});
