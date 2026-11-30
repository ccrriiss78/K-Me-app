// DISEÑOS PARA OTROS PRODUCTOS (D119, «Imprimir y llevar contigo»): camiseta, tote bag y taza.
// Sin página: lo usan el servidor (la vista previa sin JavaScript) y el navegador (al cambiar de opción y
// al descargar). Probado en Node (tests/imprimir.test.js).
// - componerDiseno: el DISEÑO que se entrega a la imprenta. Solo las creaciones (el SVG que dibuja la app
//   desde su receta, con sus recursos), colocadas en una composición fija, centradas, enteras y sin
//   deformar (cada una conserva su propio encuadre y su proporción, con preserveAspectRatio «meet»), con
//   margen y SIN fondo: el exterior es transparente; el sello conserva el fondo que forma parte de él.
//   Con los dos (la autora, 29/11): uno al lado del otro, con la misma altura y sobre la misma línea de
//   base, o, si el soporte lo permite (no en la taza), uno encima del otro, con el mismo ancho y en el mismo
//   eje; separados según el producto y en el orden que se elija (primero, o arriba, el avatar o el sello).
//   Sus píxeles, para 300 ppp: camiseta, 3000 en el lado largo (25,4 cm); tote bag, 2700 (22,9 cm); taza,
//   900 de alto (7,6 cm).
// - vistaPrevia: el EJEMPLO orientativo: el diseño sobre un dibujo sencillo del producto (SVG propio). No
//   es un modelo comercial ni su área de impresión real. El diseño descargado nunca lleva este dibujo.
// - pngConPpp: añade al PNG del lienzo el dato de 300 ppp (el bloque pHYs), para que las imprentas lean el
//   tamaño previsto.
// - ampliacion: cuánto se agranda una imagen incorporada (las texturas de foto de algunas prendas): un
//   lienzo grande no mejora un recurso pequeño, y la página avisa si pasa de AMPLIACION_MAXIMA.

import { renombrarIds } from './lupa-calculos.js';

export const PPP = 300;
export const AMPLIACION_MAXIMA = 2;

// Cada producto: cómo se mide el archivo (camiseta y tote bag, por su lado largo, «ladoPx»; la taza, por su
// alto, «altoPx») y, con los dos, la separación entre ellos, que depende del soporte:
// - «hueco»: uno al lado del otro, en milésimas de su altura (en la taza, más, para que se vean a cada lado);
// - «huecoColumna»: uno encima del otro, en milésimas de su ancho; null si el soporte no lo permite (la
//   taza: con unos 7,6 cm de alto, cada uno quedaría muy pequeño).
// Desde E0123, el tamaño se puede cambiar (en centímetros, con «cmMin» y «cmMax»): los píxeles de arriba son
// el punto de partida, a 300 ppp.
export const PRODUCTOS = Object.freeze([
  Object.freeze({ id: 'camiseta', nombre: 'Camiseta', archivo: 'camiseta', orientacion: 'vertical', ladoPx: 3000, hueco: 160, huecoColumna: 120, cmMin: 5, cmMax: 40 }),
  Object.freeze({ id: 'tote', nombre: 'Tote bag', archivo: 'tote-bag', orientacion: 'vertical', ladoPx: 2700, hueco: 120, huecoColumna: 100, cmMin: 5, cmMax: 38 }),
  Object.freeze({ id: 'taza', nombre: 'Taza', archivo: 'taza', orientacion: 'horizontal', altoPx: 900, hueco: 400, huecoColumna: null, cmMin: 3, cmMax: 10 }),
]);

// --- Tamaño y resolución (E0123): píxeles = centímetros / 2,54 × ppp ---
// La resolución es la del ARCHIVO (cuántos píxeles por pulgada); la calidad de la impresora se elige en su
// diálogo. Pocas opciones y claras: 300 ppp (por defecto) o 150.
export const RESOLUCIONES = Object.freeze([300, 150]);
export const leerPpp = (valor) => (RESOLUCIONES.includes(Number(valor)) ? Number(valor) : PPP);
export const pxDesdeCm = (cm, ppp) => Math.round((cm / 2.54) * ppp);
export const cmDesdePx = (px, ppp) => Math.round((px / ppp) * 2.54 * 10) / 10;
const r1 = (n) => Math.round(n * 10) / 10;

// Un número de centímetros escrito (con coma o punto, hasta tres cifras y decimales), redondeado a una
// décima; vacío, null; cualquier otra cosa, NaN.
function leerCm(valor) {
  if (valor === undefined || valor === null || String(valor).trim() === '') return null;
  const texto = String(valor).trim().replace(',', '.');
  if (!/^\d{1,3}(\.\d+)?$/.test(texto)) return NaN;
  return r1(Number(texto));
}

// Qué se mide en cada producto (el lado largo o, en la taza, el alto), sus límites y su tamaño de partida.
export function tamanoProducto(producto) {
  const p = PRODUCTOS.find((x) => x.id === producto);
  if (!p) return null;
  const pxPorDefecto = p.orientacion === 'vertical' ? p.ladoPx : p.altoPx;
  return { medida: p.orientacion === 'vertical' ? 'largo' : 'alto', cmMin: p.cmMin, cmMax: p.cmMax, cmPorDefecto: cmDesdePx(pxPorDefecto, PPP), pxPorDefecto };
}

// El tamaño pedido para un producto: { cm, error }. Vacío: el de siempre (cm null). Fuera de sus límites o
// mal escrito: el de siempre, con el aviso.
export function leerTamano({ producto, cm }) {
  const t = tamanoProducto(producto);
  const n = leerCm(cm);
  if (n === null || !t) return { cm: null, error: null };
  if (!(n >= t.cmMin && n <= t.cmMax)) return { cm: null, error: `Elige un tamaño entre ${coma(t.cmMin)} y ${coma(t.cmMax)} cm: mientras, se usa el de siempre.` };
  return { cm: n, error: null };
}

export const COMPOSICIONES = Object.freeze([
  Object.freeze({ id: 'avatar', nombre: 'Solo avatar', archivo: 'avatar', necesita: Object.freeze(['avatar']) }),
  Object.freeze({ id: 'sello', nombre: 'Solo sello', archivo: 'sello', necesita: Object.freeze(['sello']) }),
  Object.freeze({ id: 'ambos', nombre: 'Avatar y sello juntos', archivo: 'avatar-y-sello', necesita: Object.freeze(['avatar', 'sello']) }),
]);

// Con los dos, cómo van (la autora, 29/11): uno al lado del otro (siempre se puede) o uno encima del otro
// (solo si el soporte lo permite: «huecoColumna»).
export const DISPOSICIONES = Object.freeze([
  Object.freeze({ id: 'fila', nombre: 'Uno al lado del otro', archivo: 'y' }),
  Object.freeze({ id: 'columna', nombre: 'Uno encima del otro', archivo: 'sobre' }),
]);

// La disposición que de verdad se usa: «columna» solo con los dos y si el producto la permite; si no,
// «fila». Con una sola creación, null.
export function disposicionValida({ composicion, producto, disposicion }) {
  if (composicion !== 'ambos') return null;
  const p = PRODUCTOS.find((x) => x.id === producto);
  return disposicion === 'columna' && p?.huecoColumna != null ? 'columna' : 'fila';
}

// Con los dos, cuál va primero (a la izquierda, o arriba): lo elige quien diseña (la autora, 29/11).
export const ORDENES = Object.freeze([
  Object.freeze({ id: 'avatar', nombre: 'El avatar' }),
  Object.freeze({ id: 'sello', nombre: 'El sello' }),
]);

// La composición, en unidades propias (después se lleva a píxeles).
const MARGEN = 60;
const ANCHO_SOLO = 1000; // una creación sola en la camiseta o la tote bag
const ALTO = 1000; // una creación sola en la taza; y la altura de las dos, cuando van juntas

const r2 = (n) => Math.round(n * 100) / 100;
export const cmA300 = (px) => cmDesdePx(px, PPP);
function coma(n) { return String(n).replace('.', ','); }

// «1604 × 900 px · 13,6 × 7,6 cm a 300 ppp»
export const medidasTexto = (d) => `${d.anchoPx} × ${d.altoPx} px · ${coma(d.cm.ancho)} × ${coma(d.cm.alto)} cm a ${d.ppp ?? PPP} ppp`;

// El encuadre de un dibujo (el viewBox de su <svg>), o null.
export function leerCaja(svg) {
  const m = typeof svg === 'string' ? /<svg\b[^>]*\sviewBox="([^"]+)"/.exec(svg) : null;
  if (!m) return null;
  const [x, y, ancho, alto] = m[1].trim().split(/[\s,]+/).map(Number);
  return ancho > 0 && alto > 0 ? { x, y, ancho, alto } : null;
}

// Pone un dibujo en su sitio: su <svg> sin tamaño ni posición propios, con los del sitio, y entero.
function colocar(svg, { tipo, x, y, ancho, alto }) {
  return svg.replace(/<svg\b[^>]*>/, (raiz) => raiz
    .replace(/\s(?:width|height|x|y|preserveAspectRatio|data-pieza)="[^"]*"/g, '')
    .replace('<svg', `<svg data-pieza="${tipo}" x="${r2(x)}" y="${r2(y)}" width="${r2(ancho)}" height="${r2(alto)}" preserveAspectRatio="xMidYMid meet"`));
}

// El diseño para la imprenta, o null si falta alguna creación o la opción no existe.
// avatar, sello: el SVG de cada creación (o null). orden: con los dos, cuál va primero (ORDENES; si no
// vale, el avatar). disposicion: con los dos, «fila» o «columna» (DISPOSICIONES; ver disposicionValida).
// - Una sola: entera, centrada, con margen.
// - Las dos, uno al lado del otro: la misma altura y la misma línea de base, separadas según el producto;
//   el primero, a la izquierda.
// - Las dos, uno encima del otro: el mismo ancho y centradas en el mismo eje, separadas según el producto;
//   el primero, arriba.
// cm, ppp (E0123): el tamaño del lado que se mide (ver tamanoProducto) y la resolución del archivo; sin
// ellos (o con el tamaño de siempre), los píxeles de siempre. Solo cambian la escala, nunca la composición.
export function componerDiseno({ avatar, sello, composicion, producto, orden = 'avatar', disposicion = 'fila', cm = null, ppp = PPP }) {
  const p = PRODUCTOS.find((x) => x.id === producto);
  const c = COMPOSICIONES.find((x) => x.id === composicion);
  if (!p || !c) return null;
  const primero = ORDENES.some((o) => o.id === orden) ? orden : 'avatar';
  const como = disposicionValida({ composicion: c.id, producto: p.id, disposicion });
  const tipos = c.id !== 'ambos' ? c.necesita : primero === 'sello' ? ['sello', 'avatar'] : ['avatar', 'sello'];
  const fuentes = { avatar, sello };
  const piezas = tipos.map((tipo) => ({ tipo, svg: fuentes[tipo], caja: leerCaja(fuentes[tipo]) }));
  if (piezas.some((pz) => !pz.caja)) return null;
  const proporcion = (pz) => pz.caja.ancho / pz.caja.alto;

  let ancho;
  let alto;
  if (piezas.length === 1) {
    const [pz] = piezas;
    const a = p.orientacion === 'vertical' ? ANCHO_SOLO : ALTO * proporcion(pz);
    const h = a / proporcion(pz);
    Object.assign(pz, { x: MARGEN, y: MARGEN, ancho: a, alto: h });
    ancho = a + 2 * MARGEN;
    alto = h + 2 * MARGEN;
  } else if (como === 'columna') {
    let y = MARGEN;
    for (const pz of piezas) {
      const h = ANCHO_SOLO / proporcion(pz);
      Object.assign(pz, { x: MARGEN, y, ancho: ANCHO_SOLO, alto: h }); // mismo ancho, mismo eje
      y += h + p.huecoColumna;
    }
    ancho = ANCHO_SOLO + 2 * MARGEN;
    alto = y - p.huecoColumna + MARGEN;
  } else {
    let x = MARGEN;
    for (const pz of piezas) {
      const a = ALTO * proporcion(pz);
      Object.assign(pz, { x, y: MARGEN, ancho: a, alto: ALTO }); // misma altura, misma línea de base
      x += a + p.hueco;
    }
    ancho = x - p.hueco + MARGEN;
    alto = ALTO + 2 * MARGEN;
  }

  const t = tamanoProducto(p.id);
  const pppUsado = leerPpp(ppp);
  const propio = typeof cm === 'number' && cm >= t.cmMin && cm <= t.cmMax && cm !== t.cmPorDefecto;
  const objetivo = propio ? pxDesdeCm(cm, pppUsado) : Math.round((t.pxPorDefecto * pppUsado) / PPP);
  const escala = p.orientacion === 'vertical' ? objetivo / Math.max(ancho, alto) : objetivo / alto;
  const anchoPx = Math.round(ancho * escala);
  const altoPx = Math.round(alto * escala);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${anchoPx}" height="${altoPx}" viewBox="0 0 ${r2(ancho)} ${r2(alto)}" data-diseno="${c.id}">${piezas.map((pz) => colocar(pz.svg, pz)).join('')}</svg>`;
  return {
    svg, anchoPx, altoPx, ppp: pppUsado, cm: { ancho: cmDesdePx(anchoPx, pppUsado), alto: cmDesdePx(altoPx, pppUsado) },
    producto: p.id, composicion: c.id, orden: c.id === 'ambos' ? primero : null, disposicion: como, piezas: piezas.map(({ tipo, x, y, ancho: a, alto: h }) => ({ tipo, x, y, ancho: a, alto: h })),
  };
}

// Los ejemplos de los productos (viewBox 0 0 400 400): un dibujo sencillo y neutro, y el sitio donde va el
// diseño. Orientativos: no son un modelo comercial ni su área de impresión real.
const TINTA = '#1a1a1a';
const LINEA = `fill="#fff" stroke="${TINTA}" stroke-width="3" stroke-linejoin="round"`;
const DETALLE = `fill="none" stroke="${TINTA}" stroke-opacity=".3" stroke-width="2" stroke-linecap="round"`;
const MAQUETAS = {
  camiseta: {
    area: { x: 122, y: 108, ancho: 156, alto: 180 },
    dibujo: `<path ${LINEA} d="M148 48 L104 62 L46 104 L76 160 L112 140 L112 372 L288 372 L288 140 L324 160 L354 104 L296 62 L252 48 C242 72 158 72 148 48 Z"/><path ${DETALLE} d="M160 54 C172 78 228 78 240 54"/>`,
  },
  tote: {
    area: { x: 106, y: 158, ancho: 188, alto: 190 },
    dibujo: `<path fill="none" stroke="${TINTA}" stroke-width="6" stroke-linecap="round" d="M150 132 C150 52 250 52 250 132"/><rect ${LINEA} x="90" y="128" width="220" height="252" rx="6"/><path ${DETALLE} d="M90 146 H310"/>`,
  },
  taza: {
    area: { x: 76, y: 128, ancho: 208, alto: 164 },
    dibujo: `<path fill="none" stroke="${TINTA}" stroke-width="18" stroke-linecap="round" d="M300 160 C352 160 356 262 300 262"/><path fill="none" stroke="#fff" stroke-width="11" stroke-linecap="round" d="M300 160 C352 160 356 262 300 262"/><rect ${LINEA} x="60" y="104" width="240" height="216" rx="16"/><ellipse ${DETALLE} cx="180" cy="110" rx="112" ry="8"/>`,
  },
};

// El diseño sobre el ejemplo del producto: SVG con su propio dibujo y una copia del diseño con ids propios
// (así no choca con la misma creación en otra parte de la página).
export function vistaPrevia({ diseno, producto }) {
  const p = PRODUCTOS.find((x) => x.id === producto);
  const m = MAQUETAS[producto];
  if (!p || !m || !diseno) return '';
  const copia = renombrarIds(diseno.svg, 'vista').replace(/<svg\b[^>]*>/, (raiz) => raiz
    .replace(/\s(?:width|height)="[^"]*"/g, '')
    .replace('<svg', `<svg x="${m.area.x}" y="${m.area.y}" width="${m.area.ancho}" height="${m.area.alto}" preserveAspectRatio="xMidYMid meet"`));
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400" class="producto-vista__svg" data-producto="${p.id}" role="img" aria-label="Ejemplo orientativo: tu diseño en una ${p.nombre.toLowerCase()}"><g data-producto-dibujo="">${m.dibujo}</g>${copia}</svg>`;
}

// --- El PNG ---

// La resolución del PNG (pHYs): en su propio módulo, porque también la usa el PNG del sello (E0123).
export { pngConPpp } from './png-ppp.js';

// --- B. IMPRESIÓN LIBRE EN CASA (E0123) ---
// Una creación sola, al ancho que se elija en centímetros; el alto sale de su proporción (no se deforma).
// Límites pensados para un folio A4 o carta con márgenes: de 2 a 18 cm de ancho y hasta 25 cm de alto.
export const LIBRE = Object.freeze({ anchoMin: 2, anchoMax: 18, altoMax: 25, anchoPorDefecto: 10 });

// El ancho escrito (con coma o punto); vacío, el de por defecto; si no es un número, NaN.
export function leerAnchoLibre(valor) {
  const n = leerCm(valor);
  return n === null ? LIBRE.anchoPorDefecto : n;
}

// La creación lista para imprimir o descargar: su SVG dentro de un lienzo de anchoPx × altoPx (los píxeles
// salen de los centímetros y los ppp), entera y sin deformar. Si el ancho no vale, se usa el de por defecto
// y «error» dice por qué. null si el dibujo no tiene encuadre.
export function disenoLibre({ svg, anchoCm, ppp, tipo = 'creacion' }) {
  const caja = leerCaja(svg);
  if (!caja) return null;
  const pppUsado = leerPpp(ppp);
  const proporcion = caja.ancho / caja.alto;
  const anchoMaxAqui = Math.min(LIBRE.anchoMax, Math.floor(LIBRE.altoMax * proporcion * 10) / 10);
  let error = null;
  if (!(Number.isFinite(anchoCm) && anchoCm >= LIBRE.anchoMin && anchoCm <= LIBRE.anchoMax)) {
    error = `El ancho tiene que estar entre ${LIBRE.anchoMin} y ${LIBRE.anchoMax} cm: mientras, se usan ${LIBRE.anchoPorDefecto} cm.`;
  } else if (anchoCm / proporcion > LIBRE.altoMax) {
    error = `Así pasaría de ${LIBRE.altoMax} cm de alto: elige hasta ${coma(anchoMaxAqui)} cm de ancho. Mientras, se usan ${LIBRE.anchoPorDefecto} cm.`;
  }
  const ancho = error ? LIBRE.anchoPorDefecto : anchoCm;
  const altoCm = ancho / proporcion;
  const anchoPx = pxDesdeCm(ancho, pppUsado);
  const altoPx = pxDesdeCm(altoCm, pppUsado);
  const dibujo = colocar(svg, { tipo, x: 0, y: 0, ancho: caja.ancho, alto: caja.alto });
  return {
    svg: `<svg xmlns="http://www.w3.org/2000/svg" width="${anchoPx}" height="${altoPx}" viewBox="0 0 ${r2(caja.ancho)} ${r2(caja.alto)}" data-libre="${tipo}">${dibujo}</svg>`,
    anchoCm: ancho, altoCm, anchoPx, altoPx, cm: { ancho: r1(ancho), alto: r1(altoCm) }, ppp: pppUsado, anchoMaxAqui, error,
  };
}

// «10 × 12,9 cm · 1181 × 1519 px a 300 ppp»
export const medidasLibre = (d) => `${coma(d.cm.ancho)} × ${coma(d.cm.alto)} cm · ${d.anchoPx} × ${d.altoPx} px a ${d.ppp} ppp`;

// «kme-avatar-look-de-concierto-10x12,9cm-300ppp.png»
export function nombreLibre({ tipo, nombre, cm, ppp }) {
  return `${['kme', tipo, aNombre(nombre)].filter(Boolean).join('-')}-${coma(cm.ancho)}x${coma(cm.alto)}cm-${ppp}ppp.png`;
}

// --- A. PHOTOCARDS: los formatos fijos del editor (kme-impresion.js), con sus píxeles a 300 ppp ---
// Solo para decirlos en la página: los archivos los sigue haciendo el módulo del editor, sin cambios.
export const FORMATOS_PHOTOCARD = Object.freeze([
  { id: '55x85', ancho: 55, alto: 85 },
  { id: '54x86', ancho: 54, alto: 86 },
].map((f) => Object.freeze({ ...f, anchoPx: Math.round((f.ancho / 25.4) * PPP), altoPx: Math.round((f.alto / 25.4) * PPP) })));

// Cuánto se agranda una imagen de «natural» píxeles mostrada a «mostrado» (1 si no se agranda).
export const ampliacion = (natural, mostrado) => (natural > 0 ? Math.max(1, mostrado / natural) : Infinity);

const aNombre = (texto) => String(texto ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
  .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40).replace(/-+$/, '');

// «kme-camiseta-avatar-y-sello-mi-avatar-mi-sello.png» (con el sello primero, «…-sello-y-avatar-…»; uno
// encima del otro, «…-avatar-sobre-sello-…»; los nombres, en el mismo orden).
export function nombreDiseno({ producto, composicion, orden = 'avatar', disposicion = 'fila', nombres = [] }) {
  const p = PRODUCTOS.find((x) => x.id === producto)?.archivo ?? 'producto';
  const enlace = DISPOSICIONES.find((d) => d.id === disposicionValida({ composicion, producto, disposicion }))?.archivo;
  const c = enlace ? (orden === 'sello' ? ['sello', enlace, 'avatar'] : ['avatar', enlace, 'sello']).join('-')
    : COMPOSICIONES.find((x) => x.id === composicion)?.archivo ?? 'diseno';
  return `${['kme', p, c, ...nombres.map(aNombre).filter(Boolean)].join('-')}.png`;
}
