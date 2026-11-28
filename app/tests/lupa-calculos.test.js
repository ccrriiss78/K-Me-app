// Lupa del avatar en «Mi K-ME» (D091, E0107): los cálculos, sin navegador. La autora: «Sigue la muestra
// de la lupa para el botón «Ver detalles», la ayuda y la salida visible «Salir de lupa»». Y de la
// entrega de ChatGPT (entrega-chatgpt-lupa-connect-v1/LEEME_PARA_CLAUDE.md):
// - reutilizar el SVG y las texturas originales del avatar, nunca una captura ni una miniatura;
// - si se duplica el SVG, evitar colisiones de ids y de referencias (degradados, máscaras, recortes);
// - las coordenadas del puntero, al viewBox, con los márgenes reales (letterboxing) y los límites;
// - aumento inicial orientativo: 2,5×;
// - teclado: una alternativa para desplazar la zona ampliada (las flechas);
// - el panel, dentro de la pantalla y sin tapar lo que se examina.
// public/js/lupa-calculos.js no toca el navegador; lo usa public/js/lupa-avatar.js. No necesitan base
// de datos.  Desde app/:  npm test

import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  AUMENTO, leerCaja, renombrarIds, encaje, aCaja, tamanoVentana, ventana, moverConTecla, centroInicial, ladoDelPanel,
} from '../public/js/lupa-calculos.js';
import { dibujarAvatar, recetaPorDefecto } from '../src/services/avatarCatalogo.js';

const CAJA = { x: 25, y: -5, ancho: 350, alto: 450 }; // el encuadre «cuerpo» de Mi K-ME
const cerca = (a, b, msg) => assert.ok(Math.abs(a - b) < 1e-6, `${msg}: ${a} ≠ ${b}`);

test('Aumento inicial de 2,5×, como en la muestra', () => {
  assert.equal(AUMENTO, 2.5);
});

test('leerCaja lee el viewBox del avatar, y nada si no es un viewBox de cuatro números', () => {
  assert.deepEqual(leerCaja('25 -5 350 450'), CAJA);
  assert.deepEqual(leerCaja(' 0,0 400 480 '), { x: 0, y: 0, ancho: 400, alto: 480 });
  assert.equal(leerCaja('0 0 400'), null);
  assert.equal(leerCaja('a b c d'), null);
  assert.equal(leerCaja('0 0 0 480'), null, 'sin ancho no hay caja');
});

test('Copia sin colisiones: renombrarIds cambia cada id y cada referencia (url(#), href, xlink:href y los selectores del <style>), y nada más', () => {
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" id="avatar-svg-3" viewBox="25 -5 350 450">'
    + '<style>#avatar-svg-3 .f-piel{fill:#fff5ef}#avatar-svg-3 .t-pelo{stroke:#282126}</style>'
    + '<defs><clipPath id="abdomen-4"><rect width="400" height="350"/></clipPath>'
    + '<linearGradient id="pelo-5"/><linearGradient id="pelo-5-b"/>'
    + '<pattern id="avatar-svg-3-collage-tela"><image href="data:image/png;base64,iVBORw0KGgo=" width="12" height="12"/></pattern></defs>'
    + '<g clip-path="url(#abdomen-4)"><path fill="url(#pelo-5)"/><path fill="url( #pelo-5-b )" stroke="url(\'#pelo-5\')"/>'
    + '<rect fill="url(#avatar-svg-3-collage-tela)"/><use href="#pelo-5"/><use xlink:href="#pelo-5-b"/>'
    + '<path style="fill:url(#pelo-5);stroke:#abdomen"/><a href="#otro">x</a></g></svg>';
  const esperado = '<svg xmlns="http://www.w3.org/2000/svg" id="avatar-svg-3-lupa" viewBox="25 -5 350 450">'
    + '<style>#avatar-svg-3-lupa .f-piel{fill:#fff5ef}#avatar-svg-3-lupa .t-pelo{stroke:#282126}</style>'
    + '<defs><clipPath id="abdomen-4-lupa"><rect width="400" height="350"/></clipPath>'
    + '<linearGradient id="pelo-5-lupa"/><linearGradient id="pelo-5-b-lupa"/>'
    + '<pattern id="avatar-svg-3-collage-tela-lupa"><image href="data:image/png;base64,iVBORw0KGgo=" width="12" height="12"/></pattern></defs>'
    + '<g clip-path="url(#abdomen-4-lupa)"><path fill="url(#pelo-5-lupa)"/><path fill="url( #pelo-5-b-lupa )" stroke="url(\'#pelo-5-lupa\')"/>'
    + '<rect fill="url(#avatar-svg-3-collage-tela-lupa)"/><use href="#pelo-5-lupa"/><use xlink:href="#pelo-5-b-lupa"/>'
    // #abdomen como color no existe, pero no es una referencia (no va en url()): no se toca; #otro no es un id del dibujo.
    + '<path style="fill:url(#pelo-5-lupa);stroke:#abdomen"/><a href="#otro">x</a></g></svg>';
  assert.equal(renombrarIds(svg, 'lupa'), esperado);
});

test('Copia de un avatar real con muchos accesorios y texturas: los mismos dibujos y texturas, con ids propios y todas sus referencias dentro de la copia', () => {
  const receta = {
    ...recetaPorDefecto(),
    pelo: { ...recetaPorDefecto().pelo, acabado: 'acuarela', mechones: 'varios' },
    ropa: { arriba: 'collage-k06-chaqueta-cristal-delgado', colorArriba: '#fffaf7', abajo: 'collage-k06-falda-saten-delgado', colorAbajo: '#282126' },
    accesorio: 'collage-lightstick-estudio-encendido',
    accesoriosExtra: ['collage-gorro-punto', 'collage-k06-pendientes-cometa', 'collage-k06-pines-fan-signal', 'collage-k06-bolso-encore-rizo', 'collage-k06-pulseras-fanchant', 'auriculares'],
  };
  const original = dibujarAvatar(receta, { encuadre: 'cuerpo', alto: 200 });
  const copia = renombrarIds(original, 'lupa');
  const ids = (svg) => [...svg.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
  const referencias = (svg) => [...svg.matchAll(/url\(\s*['"]?#([\w.:-]+)|href="#([\w.:-]+)"/g)].map((m) => m[1] ?? m[2]);
  const idsOriginal = ids(original);
  const idsCopia = ids(copia);
  assert.ok(idsOriginal.length >= 8, `un avatar con ids de verdad (${idsOriginal.length})`);
  assert.ok(referencias(original).length >= 8, 'y con referencias de verdad');
  assert.deepEqual(idsCopia, idsOriginal.map((id) => `${id}-lupa`), 'cada id, con el sufijo');
  assert.equal(new Set([...idsOriginal, ...idsCopia]).size, idsOriginal.length * 2, 'ningún id repetido entre el avatar y su copia');
  for (const ref of referencias(copia)) assert.ok(idsCopia.includes(ref), `la copia usa sus propias definiciones: #${ref}`);
  const selectores = [...(/<style>([\s\S]*?)<\/style>/.exec(copia)?.[1] ?? '').matchAll(/#([a-z][\w-]*)(?=[\s.,{:[>])/gi)].map((m) => m[1]);
  assert.ok(selectores.length > 0 && selectores.every((s) => idsCopia.includes(s)), 'los colores, para la copia');
  // Lo demás es idéntico: los mismos trazos y las mismas texturas incrustadas, a su resolución.
  assert.equal(copia.replaceAll('-lupa', ''), original);
  const texturas = (svg) => [...svg.matchAll(/<image\b[^>]*href="(data:image\/png;base64,[^"]+)"/g)].map((m) => m[1]);
  assert.ok(texturas(original).length >= 4, 'con texturas');
  assert.deepEqual(texturas(copia), texturas(original), 'las texturas, las originales');
});

test('Del puntero al dibujo: encaje y aCaja tienen en cuenta los márgenes de «meet» (letterboxing)', () => {
  // Sin márgenes: el avatar a 320 px de ancho, con su proporción.
  const justo = encaje(320, (320 * 450) / 350, CAJA);
  cerca(justo.escala, 320 / 350, 'escala');
  cerca(justo.x, 0, 'sin margen a los lados');
  cerca(justo.y, 0, 'sin margen arriba');
  // Más ancho que el dibujo: margen a los lados, repartido (xMidYMid).
  const ancho = encaje(400, 300, CAJA);
  cerca(ancho.escala, 300 / 450, 'manda el alto');
  cerca(ancho.x, (400 - 350 * (300 / 450)) / 2, 'margen izquierdo');
  cerca(ancho.y, 0, 'sin margen arriba');
  // El centro del elemento es el centro del dibujo; las esquinas del dibujo, las de la caja.
  const centro = aCaja(200, 150, ancho, CAJA);
  cerca(centro.x, 200, 'x del centro');
  cerca(centro.y, 220, 'y del centro');
  const esquina = aCaja(ancho.x, 0, ancho, CAJA);
  cerca(esquina.x, 25, 'borde izquierdo del dibujo');
  cerca(esquina.y, -5, 'borde de arriba');
});

test('La zona ampliada: 2,5 veces lo que se ve, siempre dentro del dibujo', () => {
  const escala = 320 / 350;
  const t = tamanoVentana(300, 300, escala);
  cerca(t.ancho, 300 / (escala * AUMENTO), 'ancho, en unidades del dibujo');
  cerca(t.alto, t.ancho, 'visor cuadrado, zona cuadrada');
  // En el centro, centrada.
  const c = ventana(CAJA, { x: 200, y: 220 }, t.ancho, t.alto);
  cerca(c.x, 200 - t.ancho / 2, 'x');
  cerca(c.y, 220 - t.alto / 2, 'y');
  // En una esquina, se para en el borde: nunca enseña lo que hay fuera del dibujo.
  const arriba = ventana(CAJA, { x: -1000, y: -1000 }, t.ancho, t.alto);
  cerca(arriba.x, CAJA.x, 'borde izquierdo');
  cerca(arriba.y, CAJA.y, 'borde de arriba');
  cerca(arriba.centro.x, CAJA.x + t.ancho / 2, 'el centro también se corrige');
  const abajo = ventana(CAJA, { x: 1000, y: 1000 }, t.ancho, t.alto);
  cerca(abajo.x + abajo.ancho, CAJA.x + CAJA.ancho, 'borde derecho');
  cerca(abajo.y + abajo.alto, CAJA.y + CAJA.alto, 'borde de abajo');
  // Si la zona fuera más grande que el dibujo, el dibujo, centrado.
  const grande = ventana(CAJA, { x: 0, y: 0 }, 500, 600);
  cerca(grande.x, CAJA.x + (CAJA.ancho - 500) / 2, 'centrado a lo ancho');
  cerca(grande.y, CAJA.y + (CAJA.alto - 600) / 2, 'centrado a lo alto');
  // Empieza por la cara, que es donde hay más detalle.
  const inicio = centroInicial(CAJA);
  cerca(inicio.x, 200, 'en medio');
  assert.ok(inicio.y > CAJA.y && inicio.y < CAJA.y + CAJA.alto / 2, 'en la mitad de arriba');
});

test('Con el teclado: las flechas mueven la zona; las demás teclas, no', () => {
  const c = { x: 100, y: 100 };
  assert.deepEqual(moverConTecla('ArrowLeft', c, 10), { x: 90, y: 100 });
  assert.deepEqual(moverConTecla('ArrowRight', c, 10), { x: 110, y: 100 });
  assert.deepEqual(moverConTecla('ArrowUp', c, 10), { x: 100, y: 90 });
  assert.deepEqual(moverConTecla('ArrowDown', c, 10), { x: 100, y: 110 });
  assert.equal(moverConTecla('Tab', c, 10), null, 'el tabulador sigue saliendo del visor');
  assert.equal(moverConTecla('a', c, 10), null);
});

test('El panel, dentro de la pantalla y sin tapar el avatar: a la derecha si cabe, si no a la izquierda y, si no, debajo', () => {
  const avatar = { left: 200, right: 520 };
  assert.equal(ladoDelPanel(avatar, 1280, 330), 'derecha');
  assert.equal(ladoDelPanel({ left: 700, right: 1020 }, 1280, 330), 'izquierda');
  assert.equal(ladoDelPanel({ left: 65, right: 325 }, 390, 330), 'debajo', 'en el móvil');
  // Justo en el límite, con el hueco de separación y el margen de la pantalla.
  assert.equal(ladoDelPanel({ left: 10, right: 900 }, 900 + 16 + 330 + 16, 330), 'derecha');
  assert.equal(ladoDelPanel({ left: 10, right: 900 }, 900 + 16 + 330 + 15, 330), 'debajo');
  assert.equal(ladoDelPanel({ left: 16 + 330 + 16, right: 900 }, 1000, 330), 'izquierda');
  assert.equal(ladoDelPanel({ left: 16 + 330 + 15, right: 900 }, 1000, 330), 'debajo');
});
