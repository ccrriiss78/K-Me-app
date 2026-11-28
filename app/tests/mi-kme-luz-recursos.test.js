// Propuesta D «Tu luz, tu historia» con los recursos de ChatGPT (T056, E0105): las fotos y materiales de
// entrega-chatgpt-tu-luz-v1/recursos/ (fuera de Git), copiados a public/img/mi-kme-luz/. La autora:
// «Completa tu implementación actual de Mi K-ME con las fotografías y materiales de recursos/.
// Conserva el logo original, los avatares, sellos, tesoros, datos y controles reales. No uses la maqueta
// entera como fondo». Y del LEEME de la entrega:
// - copiar solo lo necesario de recursos/, nunca los originales, las referencias ni las herramientas;
// - la franja del público y el fondo completo son alternativas: el público no se duplica;
// - la tira y el papel ya traen su borde rasgado (sin el polígono de antes);
// - en el móvil, la variante ligera del ambiente y sin collage;
// - los botones: materiales en los controles reales, con hover, foco y pulsado, y quietos con
//   «prefers-reduced-motion».
// No necesitan base de datos: leen la hoja, la carpeta de imágenes y la vista.  Desde app/:  npm test

import { test } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { readFile, readdir, access } from 'node:fs/promises';

const HOJA = new URL('../public/css/mi-kme-luz.css', import.meta.url);
const PUBLICO = new URL('../public/', import.meta.url);
const CARPETA = new URL('../public/img/mi-kme-luz/', import.meta.url);
const VISTA = new URL('../src/views/mi-kme.ejs', import.meta.url);

// Los recursos de la entrega que usa la prueba, con su huella (comprobaciones.json de la entrega) y su
// peso máximo: los de T056 (tira 40 KB, público 60 KB, papel 25 KB, lámina 12 KB) y, para los demás, el
// de las texturas del editor (20 KB) o el del público (el fondo completo).
const RECURSOS = {
  'fondo-concierto.webp': { sha256: '798edecddd913fd5cba39359c52a3e0514fe3f2aab17130341a4214f5f6f48a3', max: 60_000 },
  'fondo-concierto-movil.webp': { sha256: 'a41727299eb263eb1dc68e2f102a8f5d7efcee446601bec4d8f8c59b12521295', max: 20_000 },
  'fondo-publico.webp': { sha256: '76abf00b5856ecedaa5a17231891678c722425aa70f34b101db0df8adddd381b', max: 60_000 },
  'collage-publico-bn.webp': { sha256: '5309c8f1ab09728c60c060759a9b09ea69d53ce2b9b65f6988c3a47a4f34ff6c', max: 40_000 },
  'papel-rasgado.webp': { sha256: '68161c3d9caf03b322e6fe22f5e5a0aaade9eaae2b1769c89ee3ba74bdb28b39', max: 25_000 },
  'papel-fibras.webp': { sha256: '8674733c2f9f0a6f1c7c4a3120b3b51ec544aa3c854f37490fb8a3a4d157e116', max: 20_000 },
  'lamina-irisada.webp': { sha256: '2a0e56f17966f52ef1072fdd6e504e47a40aad2c9c072dcc6a0b20b410e75a31', max: 12_000 },
  'tela-algodon.webp': { sha256: '944131af415cdc44fb0a4748ae2c685bf168115fb79ba1100ad65698823388d7', max: 20_000 },
};
// Con todo, la página no debería pesar más de unos 140 KB más (T056).
const PESO_TOTAL_MAXIMO = 140_000;

const hoja = () => readFile(HOJA, 'utf8');
const sinComentarios = (css) => css.replace(/\/\*[\s\S]*?\*\//g, '');
// Las reglas de la hoja (selector → declaraciones), con la @media en la que están, si están en una.
function reglas(css) {
  const lista = [];
  const limpio = sinComentarios(css);
  const bloque = /(@media[^{]*)\{((?:[^{}]*\{[^{}]*\})*[^{}]*)\}|([^{}@]+)\{([^{}]*)\}/g;
  for (const m of limpio.matchAll(bloque)) {
    if (m[1]) for (const r of m[2].matchAll(/([^{}]+)\{([^{}]*)\}/g)) lista.push({ media: m[1].trim(), selector: r[1].trim(), cuerpo: r[2] });
    else lista.push({ media: null, selector: m[3].trim(), cuerpo: m[4] });
  }
  return lista;
}
const urls = (css) => [...sinComentarios(css).matchAll(/url\('([^']+)'\)/g)].map((m) => m[1]);

test('Cada imagen de la hoja es un archivo local que existe (ninguna da 404)', async () => {
  const lista = urls(await hoja());
  assert.ok(lista.some((u) => u.startsWith('/img/mi-kme-luz/')), 'usa los recursos de la entrega');
  for (const u of lista) await access(new URL('.' + u, PUBLICO)).catch(() => assert.fail(`no existe: ${u}`));
});

test('En /img/mi-kme-luz/ solo están los recursos que usa la hoja, byte a byte los de la entrega y dentro de su peso', async () => {
  const archivos = (await readdir(CARPETA)).sort();
  assert.deepEqual(archivos, Object.keys(RECURSOS).sort(), 'ni originales, ni referencias, ni herramientas, ni la maqueta');
  const usadas = urls(await hoja());
  let total = 0;
  for (const [nombre, { sha256, max }] of Object.entries(RECURSOS)) {
    const datos = await readFile(new URL(nombre, CARPETA));
    assert.ok(usadas.includes(`/img/mi-kme-luz/${nombre}`), `la hoja usa ${nombre}`);
    assert.equal(crypto.createHash('sha256').update(datos).digest('hex'), sha256, `${nombre}, sin cambiar`);
    assert.ok(datos.length <= max, `${nombre}: ${datos.length} bytes (máximo ${max})`);
    total += datos.length;
  }
  assert.ok(total <= PESO_TOTAL_MAXIMO, `en total, ${total} bytes`);
});

test('La tira y el papel usan las fotos con su propio borde rasgado: sin el polígono de antes', async () => {
  const lista = reglas(await hoja());
  for (const [pieza, recurso] of [['luz-adornos__tira', '--luz-foto-publico'], ['luz-adornos__papel', '--luz-papel-rasgado']]) {
    const propias = lista.filter((r) => r.media === null && new RegExp(`\\.${pieza}$`).test(r.selector));
    assert.ok(propias.length, pieza);
    const cuerpo = propias.map((r) => r.cuerpo).join(';');
    assert.match(cuerpo, new RegExp(`background:[^;]*var\\(${recurso}\\)`), `${pieza} con su foto`);
    assert.doesNotMatch(cuerpo, /clip-path/, `${pieza} sin recorte: el WebP ya trae el borde`);
  }
});

test('El público sale una sola vez: la franja en el pie y la foto del concierto, desvanecida antes de su público', async () => {
  const css = sinComentarios(await hoja());
  assert.equal(css.match(/fondo-publico\.webp/g)?.length, 1, 'la franja, una vez');
  const ambiente = reglas(css).filter((r) => /var\(--luz-ambiente(-movil)?\)/.test(r.cuerpo));
  assert.ok(ambiente.length, 'la foto del concierto');
  for (const r of ambiente) assert.match(r.cuerpo, /mask-image: linear-gradient\([^;]*transparent/, `${r.selector}: se desvanece antes del pie`);
});

test('En el móvil, la variante ligera del ambiente y ningún adorno', async () => {
  const movil = reglas(await hoja()).filter((r) => r.media === '@media (max-width: 759px)');
  const cuerpo = movil.map((r) => r.cuerpo).join(';');
  assert.match(cuerpo, /var\(--luz-ambiente-movil\)/, 'fondo-concierto-movil.webp');
  assert.doesNotMatch(cuerpo, /var\(--luz-ambiente\)/, 'no la grande');
  assert.ok(movil.some((r) => r.selector === '.luz-adornos' && /display: none/.test(r.cuerpo)), 'sin adornos');
});

test('Los controles con material solo se mueven con el ratón y sin «prefers-reduced-motion», y nunca tapan el foco', async () => {
  const lista = reglas(await hoja());
  const conMovimiento = lista.filter((r) => /:hover|:active/.test(r.selector) && /transform:\s*(?!none)/.test(r.cuerpo));
  assert.ok(conMovimiento.some((r) => /:hover/.test(r.selector)), 'se elevan al pasar el ratón');
  for (const r of conMovimiento) {
    assert.match(r.media ?? '', /prefers-reduced-motion: no-preference/, `${r.selector}: quieto con movimiento reducido`);
    if (/:hover/.test(r.selector)) assert.match(r.media, /hover: hover/, `${r.selector}: solo con ratón`);
  }
  // El contorno del foco (identidad.css) no se toca: la hoja no declara outline en ninguna regla.
  for (const r of lista) assert.doesNotMatch(r.cuerpo, /outline/, `${r.selector}: el foco se ve como en toda la app`);
  // Deshabilitado (mientras se envía el voto): sin moverse.
  assert.ok(lista.some((r) => /:disabled/.test(r.selector) && /transform: none/.test(r.cuerpo)), 'deshabilitado, quieto');
});

// Desde D091 (E0107), «Mi K-ME» ya no lleva los cuatro enlaces (sus destinos están en la navegación de
// arriba). Sus materiales se guardan sin usar, por decisión de la autora, para otro botón.
test('Sin los cuatro enlaces en «Mi K-ME» (D091), y sus materiales guardados en la hoja, sin usar', async () => {
  const vista = await readFile(VISTA, 'utf8');
  for (const texto of ['Ir a Mi escenario', 'Crear tus avatares en Avatar Studio', 'Crear tus sellos en Sello Studio', 'Ir al muro de Connect']) {
    assert.ok(!vista.includes(texto), `sin «${texto}»`);
  }
  assert.doesNotMatch(vista, /kme-material--(escenario|tela|papel|nota)/, 'ningún enlace con esos materiales');
  const css = await hoja();
  for (const material of ['escenario', 'tela', 'papel', 'nota']) assert.match(css, new RegExp(`\\.mi-kme--luz \\.kme-material--${material} \\{`), `el material «${material}», guardado`);
});
