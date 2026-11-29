// LUPA (D091 en «Mi K-ME», E0107; D094 en Colección «K», E0109), siguiendo la muestra de ChatGPT: el
// botón «Ver detalles», su ayuda y el panel con «Salir de lupa». Es opcional y solo para mirar: no
// cambia nada, no guarda nada y no envía nada al servidor.
//
// Mejora progresiva: las vistas traen el botón, la ayuda y el panel ocultos (hidden; marcado común en
// views/_lupa.ejs). Este script los enseña; sin él, la página es la de siempre y no hay un botón que no
// funcione. Prepara todas las lupas de la página (en «Mi K-ME», una; en Colección «K», una por
// artículo) y deja abierta una sola cada vez.
//
// Cómo se usa:
// - «Ver detalles» (clic, toque, Enter o Espacio) abre el panel; el foco pasa al visor.
// - Con el ratón, al moverlo por la imagen, el visor enseña esa zona ampliada (2,5×), y un marco
//   fucsia la señala. Sin abrir la lupa, pasar el ratón no hace nada.
// - Con el dedo: se arrastra la imagen dentro del visor (solo ahí; fuera, la página se desplaza como
//   siempre). Un toque en la imagen lleva la lupa a ese punto.
// - Con el teclado, en el visor: las flechas mueven la zona; Inicio vuelve al punto de partida.
// - «Salir de lupa», Escape o «Ver detalles» otra vez la cierran, y el foco vuelve a «Ver detalles».
//
// Cada lupa se encuentra a partir de su botón: la imagen es el elemento role="img" de su padre (con el
// SVG y el marco dentro) y el panel, el de su aria-controls. El visor enseña una COPIA del mismo SVG
// (con sus trazos y texturas originales), con los ids renombrados para no repetir los del original. Se
// crea al abrir y se quita al cerrar. Los escuchadores de la lupa abierta (teclado de la página y tamaño
// de la ventana) se quitan todos juntos al cerrar (AbortController); los de cada botón, imagen y visor
// se ponen una sola vez. Los cálculos están en lupa-calculos.js, probados en tests/lupa-calculos.test.js.

import {
  AUMENTO, leerCaja, renombrarIds, encaje, aCaja, tamanoVentana, ventana, moverConTecla, centroInicial, ladoDelPanel,
} from './lupa-calculos.js';

const HUECO = 16; // entre la imagen y el panel, y con el borde de la pantalla

// La lupa abierta (como mucho una): sus piezas, la copia, el centro de la zona ampliada (en unidades
// del dibujo), el paso de las flechas, el arrastre en curso y el controlador de sus escuchadores.
let abierta = null;
const preparadas = new WeakSet();

// El editor dibuja su SVG después de cargar. Las páginas estáticas siguen preparándose al entrar.
export function prepararLupas(raiz = document) {
  for (const boton of raiz.querySelectorAll('.lupa__abrir')) preparar(boton);
}
prepararLupas();

function preparar(abrir) {
  if (preparadas.has(abrir)) return;
  const raiz = abrir.parentElement;
  const zona = raiz?.querySelector(':scope > [role="img"]');
  const original = zona?.querySelector(':scope > svg');
  const marco = zona?.querySelector(':scope > .lupa__marco');
  const panel = document.getElementById(abrir.getAttribute('aria-controls'));
  const salir = panel?.querySelector('.lupa__salir');
  const visor = panel?.querySelector('.lupa__visor');
  const ayuda = document.getElementById(abrir.getAttribute('aria-describedby'));
  const caja = leerCaja(original?.getAttribute('viewBox'));
  if (!(raiz && zona && original && marco && panel && salir && visor && caja)) return;
  const l = { raiz, zona, original, marco, abrir, panel, salir, visor, caja };
  preparadas.add(abrir);

  raiz.dataset.lupa = 'lista';
  abrir.hidden = false;
  if (ayuda) ayuda.hidden = false;

  // Los escuchadores de siempre (una sola vez): cada uno comprueba si su lupa es la abierta.
  const esLaAbierta = () => abierta?.l === l;
  abrir.addEventListener('click', () => (esLaAbierta() ? cerrarLupa() : abrirLupa(l)));
  salir.addEventListener('click', () => cerrarLupa());

  // El ratón (o el lápiz) por la imagen mueve la zona; un toque o un clic la lleva a ese punto.
  zona.addEventListener('pointermove', (e) => {
    if (esLaAbierta() && e.pointerType !== 'touch') apuntar(e.clientX, e.clientY);
  });
  zona.addEventListener('click', (e) => {
    if (esLaAbierta()) apuntar(e.clientX, e.clientY);
  });

  // Arrastrar dentro del visor: la imagen sigue al dedo (o al ratón), como al mover un mapa.
  visor.addEventListener('pointerdown', (e) => {
    if (!esLaAbierta() || (e.pointerType === 'mouse' && e.button !== 0)) return;
    visor.setPointerCapture(e.pointerId);
    abierta.arrastre = { id: e.pointerId, x: e.clientX, y: e.clientY };
  });
  visor.addEventListener('pointermove', (e) => {
    const a = esLaAbierta() ? abierta.arrastre : null;
    if (!a || a.id !== e.pointerId) return;
    const unidadesPorPixel = 1 / (medidas(l).ajuste.escala * AUMENTO);
    abierta.centro = {
      x: abierta.centro.x - (e.clientX - a.x) * unidadesPorPixel,
      y: abierta.centro.y - (e.clientY - a.y) * unidadesPorPixel,
    };
    a.x = e.clientX;
    a.y = e.clientY;
    programar();
  });
  const soltar = (e) => { if (esLaAbierta() && abierta.arrastre?.id === e.pointerId) abierta.arrastre = null; };
  for (const tipo of ['pointerup', 'pointercancel', 'lostpointercapture']) visor.addEventListener(tipo, soltar);

  // El teclado en el visor: las flechas mueven la zona; Inicio vuelve al punto de partida.
  visor.addEventListener('keydown', (e) => {
    if (!esLaAbierta()) return;
    const centro = e.key === 'Home' ? centroInicial(caja) : moverConTecla(e.key, abierta.centro, abierta.paso);
    if (!centro) return;
    e.preventDefault(); // que las flechas no desplacen la página
    abierta.centro = centro;
    programar();
  });
}

// La imagen en la pantalla y cómo encaja su dibujo dentro (márgenes de «meet», si los hay).
function medidas(l) {
  const r = l.original.getBoundingClientRect();
  return { r, ajuste: encaje(r.width, r.height, l.caja) };
}

// Al lado de la imagen si cabe (el visor, como mucho tan alto como la imagen), y si no, debajo.
function colocar() {
  const { l } = abierta;
  // Se mide con el panel fuera del flujo: si no, en una tarjeta estrecha (Colección «K») el panel ocupa
  // sitio un instante, empuja la imagen y la medida sale desplazada (E0109).
  l.panel.dataset.lado = 'derecha';
  const { r } = medidas(l);
  const lado = Math.round(Math.min(320, Math.max(220, r.height - 110)));
  const anchoPanel = lado + 26; // el visor, el relleno (2 × 12) y el borde
  const sitio = l.raiz.dataset.lupaColocacion === 'debajo' ? 'debajo' : ladoDelPanel(r, document.documentElement.clientWidth, anchoPanel, HUECO, HUECO);
  l.panel.dataset.lado = sitio;
  if (sitio === 'debajo') {
    for (const p of ['--lupa-visor', 'left', 'top']) l.panel.style.removeProperty(p);
    return;
  }
  l.panel.style.setProperty('--lupa-visor', `${lado}px`);
  const f = l.raiz.getBoundingClientRect();
  const izquierda = sitio === 'derecha' ? r.right - f.left + HUECO : r.left - f.left - HUECO - l.panel.offsetWidth;
  l.panel.style.left = `${Math.round(izquierda)}px`;
  l.panel.style.top = `${Math.round(r.top - f.top)}px`;
}

// Lleva el centro al visor (el viewBox de la copia) y al marco de la imagen. Una vez por fotograma.
function pintar() {
  if (!abierta) return;
  const { l } = abierta;
  const { r, ajuste } = medidas(l);
  const v = l.visor.getBoundingClientRect();
  const t = tamanoVentana(v.width, v.height, ajuste.escala, AUMENTO);
  const w = ventana(l.caja, abierta.centro, t.ancho, t.alto);
  abierta.centro = w.centro;
  abierta.paso = w.ancho / 5;
  abierta.copia.setAttribute('viewBox', `${w.x} ${w.y} ${w.ancho} ${w.alto}`);
  const z = l.zona.getBoundingClientRect();
  l.marco.style.left = `${r.left - z.left + ajuste.x + (w.x - l.caja.x) * ajuste.escala}px`;
  l.marco.style.top = `${r.top - z.top + ajuste.y + (w.y - l.caja.y) * ajuste.escala}px`;
  l.marco.style.width = `${w.ancho * ajuste.escala}px`;
  l.marco.style.height = `${w.alto * ajuste.escala}px`;
}
function programar() {
  if (!abierta || abierta.pendiente) return;
  abierta.pendiente = true;
  const esta = abierta;
  requestAnimationFrame(() => { if (abierta === esta) { esta.pendiente = false; pintar(); } });
}

// Un punto de la pantalla (ratón o toque sobre la imagen) → centro de la zona ampliada.
function apuntar(clienteX, clienteY) {
  const { r, ajuste } = medidas(abierta.l);
  abierta.centro = aCaja(clienteX - r.left, clienteY - r.top, ajuste, abierta.l.caja);
  programar();
}

function abrirLupa(l) {
  if (abierta) cerrarLupa({ devolverFoco: false }); // una lupa cada vez
  // La receta puede haber cambiado desde que se preparó el botón.
  l.original = l.zona.querySelector(':scope > svg');
  l.marco = l.zona.querySelector(':scope > .lupa__marco');
  l.caja = leerCaja(l.original?.getAttribute('viewBox'));
  if (l.original && !l.marco) {
    l.marco = document.createElement('span'); l.marco.className = 'lupa__marco';
    l.marco.hidden = true; l.marco.setAttribute('aria-hidden', 'true'); l.zona.append(l.marco);
  }
  if (!(l.original && l.marco && l.caja)) return;
  // La copia: el mismo dibujo, con ids propios, sin tamaño fijo (lo llena el visor) y oculta a los
  // lectores de pantalla (el visor ya dice qué es).
  l.visor.innerHTML = renombrarIds(l.original.outerHTML, 'lupa');
  const copia = l.visor.querySelector('svg');
  copia.removeAttribute('width');
  copia.removeAttribute('height');
  copia.setAttribute('preserveAspectRatio', 'xMidYMid meet');
  copia.setAttribute('aria-hidden', 'true');
  copia.setAttribute('focusable', 'false');
  abierta = { l, copia, centro: centroInicial(l.caja), paso: 20, pendiente: false, arrastre: null, controlador: new AbortController() };
  l.raiz.dataset.lupa = 'activa';
  l.abrir.setAttribute('aria-expanded', 'true');
  l.panel.hidden = false;
  l.marco.hidden = false;
  colocar();
  pintar();
  const { signal } = abierta.controlador;
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { e.preventDefault(); cerrarLupa(); }
  }, { signal });
  window.addEventListener('resize', () => { colocar(); programar(); }, { signal });
  // El foco, al visor (para las flechas). En el móvil, el panel va debajo: se trae a la vista.
  l.visor.focus({ preventScroll: true });
  if (l.panel.dataset.lado === 'debajo') l.panel.scrollIntoView({ block: 'nearest' });
}

// Actualiza el detalle de una lupa abierta cuando el editor sustituye su SVG. Conserva el foco,
// el aumento y el centro; pintar() limita el recorte a la nueva caja. Las otras páginas no lo llaman.
export function refrescarLupa(raiz) {
  if (!abierta || !raiz.contains(abierta.l.abrir)) return;
  const { l } = abierta;
  const original = l.zona.querySelector(':scope > svg');
  const marco = l.zona.querySelector(':scope > .lupa__marco');
  const caja = leerCaja(original?.getAttribute('viewBox'));
  if (!(original && marco && caja)) { cerrarLupa(); return; }
  l.original = original; l.marco = marco; l.caja = caja;
  l.visor.innerHTML = renombrarIds(original.outerHTML, 'lupa');
  const copia = l.visor.querySelector('svg');
  copia.removeAttribute('width'); copia.removeAttribute('height');
  copia.setAttribute('preserveAspectRatio', 'xMidYMid meet');
  copia.setAttribute('aria-hidden', 'true'); copia.setAttribute('focusable', 'false');
  abierta.copia = copia; marco.hidden = false;
  colocar(); programar();
}

function cerrarLupa({ devolverFoco = true } = {}) {
  if (!abierta) return;
  const { l, arrastre, controlador } = abierta;
  if (arrastre && l.visor.hasPointerCapture(arrastre.id)) l.visor.releasePointerCapture(arrastre.id);
  controlador.abort();
  abierta = null;
  l.visor.replaceChildren();
  l.panel.hidden = true;
  l.marco.hidden = true;
  delete l.panel.dataset.lado;
  for (const p of ['--lupa-visor', 'left', 'top']) l.panel.style.removeProperty(p);
  l.raiz.dataset.lupa = 'lista';
  l.abrir.setAttribute('aria-expanded', 'false');
  if (devolverFoco) l.abrir.focus();
}
