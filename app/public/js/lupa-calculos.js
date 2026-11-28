// LUPA DEL AVATAR EN «MI K-ME» (D091, E0107): los cálculos, sin tocar el navegador, para poder
// probarlos en Node (tests/lupa-calculos.test.js). Los usa public/js/lupa-avatar.js.
//
// Cómo funciona la lupa: el visor enseña una COPIA del mismo SVG del avatar (con sus trazos y sus
// texturas originales, nunca una captura), con otro viewBox, más pequeño: el trozo del dibujo que se
// está mirando. Como es un dibujo vectorial, al ampliarlo se vuelve a dibujar nítido.
// Medidas: la «caja» es el viewBox del avatar (en unidades del dibujo); la «escala», cuántos píxeles de
// pantalla ocupa cada unidad; la «ventana», el trozo de la caja que enseña el visor.

// Aumento inicial (la muestra de ChatGPT): 2,5 veces lo que se ve en la página.
export const AUMENTO = 2.5;

// '25 -5 350 450' → { x: 25, y: -5, ancho: 350, alto: 450 }; null si no son cuatro números o la caja
// no tiene tamaño.
export function leerCaja(viewBox) {
  const n = String(viewBox ?? '').trim().split(/[\s,]+/).map(Number);
  if (n.length !== 4 || n.some((v) => !Number.isFinite(v)) || n[2] <= 0 || n[3] <= 0) return null;
  return { x: n[0], y: n[1], ancho: n[2], alto: n[3] };
}

const escaparRegExp = (texto) => texto.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// La copia del SVG, con ids propios: a cada id le añade «-sufijo», y lo mismo a todo lo que lo nombra:
// url(#id) (degradados, máscaras, recortes, patrones), href="#id" y xlink:href="#id", y #id en el
// <style> de los colores (svgDelAvatar limita sus reglas al id del dibujo). Así la copia no usa las
// definiciones del original ni las repite. Solo cambia los ids que existen en el dibujo: un #fff5ef
// de un color, o un enlace a otra parte de la página, se quedan igual.
export function renombrarIds(svg, sufijo) {
  const texto = String(svg);
  const ids = [...new Set([...texto.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]))];
  if (ids.length === 0) return texto;
  // Los más largos primero, para que «pelo-5-b» no se lea como «pelo-5».
  const nombres = ids.sort((a, b) => b.length - a.length).map(escaparRegExp).join('|');
  const nuevo = (id) => `${id}-${sufijo}`;
  return texto
    .replace(new RegExp(`(\\sid=")(${nombres})(")`, 'g'), (_, a, id, z) => a + nuevo(id) + z)
    .replace(new RegExp(`(url\\(\\s*['"]?#)(${nombres})(?=['"]?\\s*\\))`, 'g'), (_, a, id) => a + nuevo(id))
    .replace(new RegExp(`(\\shref="#|\\sxlink:href="#)(${nombres})(")`, 'g'), (_, a, id, z) => a + nuevo(id) + z)
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/g, (estilo) => estilo.replace(
      new RegExp(`#(${nombres})(?![\\w-])`, 'g'), (_, id) => '#' + nuevo(id)));
}

// Dónde queda el dibujo dentro de su elemento, con preserveAspectRatio="xMidYMid meet": la escala (la
// menor de las dos, para que quepa entero) y el margen que sobra a cada lado (x, y), repartido a partes
// iguales. Si el elemento tiene la misma proporción que el dibujo, los márgenes son 0.
export function encaje(anchoPx, altoPx, caja) {
  const escala = Math.min(anchoPx / caja.ancho, altoPx / caja.alto);
  return { escala, x: (anchoPx - caja.ancho * escala) / 2, y: (altoPx - caja.alto * escala) / 2 };
}

// Un punto del elemento (en píxeles, desde su esquina de arriba a la izquierda) → unidades del dibujo.
export function aCaja(px, py, ajuste, caja) {
  return { x: caja.x + (px - ajuste.x) / ajuste.escala, y: caja.y + (py - ajuste.y) / ajuste.escala };
}

// Cuánto dibujo cabe en el visor: el visor (en píxeles) entre los píxeles que ocupa cada unidad ya
// ampliada. Con 2,5×, el visor enseña 2,5 veces más pequeño (y más grande en pantalla) lo que se ve.
export function tamanoVentana(visorAncho, visorAlto, escala, aumento = AUMENTO) {
  return { ancho: visorAncho / (escala * aumento), alto: visorAlto / (escala * aumento) };
}

// La ventana alrededor de un centro, siempre dentro del dibujo: en los bordes se para (y corrige el
// centro, para que las flechas y el arrastre no se «acumulen» fuera). Si la ventana fuese más grande
// que el dibujo, lo centra.
export function ventana(caja, centro, ancho, alto) {
  const limitar = (c, inicio, largo, tam) => (tam >= largo ? inicio + largo / 2 : Math.min(Math.max(c, inicio + tam / 2), inicio + largo - tam / 2));
  const cx = limitar(centro.x, caja.x, caja.ancho, ancho);
  const cy = limitar(centro.y, caja.y, caja.alto, alto);
  return { x: cx - ancho / 2, y: cy - alto / 2, ancho, alto, centro: { x: cx, y: cy } };
}

// Las flechas mueven la zona ampliada un paso (en unidades del dibujo); las demás teclas, nada (null).
export function moverConTecla(tecla, centro, paso) {
  const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[tecla];
  return d ? { x: centro.x + d[0] * paso, y: centro.y + d[1] * paso } : null;
}

// Al abrir, la lupa empieza por la cara (en medio, a un tercio de la altura), donde hay más detalle.
export function centroInicial(caja) {
  return { x: caja.x + caja.ancho / 2, y: caja.y + caja.alto * 0.28 };
}

// Dónde va el panel para no tapar el avatar y quedar dentro de la pantalla: a su derecha si cabe (con
// 16 px de hueco y 16 de margen), si no a su izquierda y, si tampoco, debajo (en el móvil).
// avatar: el rectángulo del dibujo en la pantalla (left, right); anchoPantalla y anchoPanel, en píxeles.
export function ladoDelPanel(avatar, anchoPantalla, anchoPanel, hueco = 16, margen = 16) {
  if (anchoPantalla - avatar.right >= hueco + anchoPanel + margen) return 'derecha';
  if (avatar.left >= hueco + anchoPanel + margen) return 'izquierda';
  return 'debajo';
}
