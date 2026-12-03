// EL AVISO CON «TU APOYO» ABIERTO (E0170; encargo de la autora del 3/12/2026). En «Luces que nos unen», «Dar
// apoyo» abre un diálogo modal nativo (showModal): va en la capa superior del navegador, por encima de
// cualquier z-index, y deja inerte el resto de la página. El aviso (.aviso-kme) vivía en <body>: quedaba
// debajo del diálogo, sin verse ni leerse, y sus 6 segundos se agotaban allí. Ahora el aviso va donde se ve:
// dentro del diálogo modal abierto, o en <body> si no hay ninguno, y se recoloca al abrir o cerrar el diálogo
// conservando el mensaje y el tiempo que le queda, sin anunciarlo otra vez.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { crearAvisoEnPantalla } from '../public/js/aviso-kme-sitio.js';

const leer = (p) => readFile(new URL(p, import.meta.url), 'utf8');
const sinComentarios = (css) => css.replace(/\/\*[\s\S]*?\*\//g, '');

// Un documento de imitación: <body>, un <dialog> que se abre con showModal y se cierra, elementos con clases y
// atributos, y un registro de lo que pasa con el texto (para saber si se anuncia otra vez).
function crearDocumento() {
  const nodo = (nombre) => {
    const clases = new Set();
    const atributos = new Map();
    const n = {
      nombre, hijos: [], parentNode: null, _texto: '', escrituras: 0,
      classList: {
        add: (c) => clases.add(c), remove: (c) => clases.delete(c), contains: (c) => clases.has(c),
        toggle: (c, si) => { (si ?? !clases.has(c)) ? clases.add(c) : clases.delete(c); },
      },
      set className(v) { clases.clear(); v.split(/\s+/).filter(Boolean).forEach((c) => clases.add(c)); },
      get className() { return [...clases].join(' '); },
      setAttribute: (k, v) => atributos.set(k, String(v)), getAttribute: (k) => (atributos.has(k) ? atributos.get(k) : null),
      removeAttribute: (k) => atributos.delete(k), hasAttribute: (k) => atributos.has(k),
      get textContent() { return this._texto; }, set textContent(v) { this._texto = v; this.escrituras += 1; },
      append(h) { quitar(h); h.parentNode = n; n.hijos.push(h); },
      prepend(h) { quitar(h); h.parentNode = n; n.hijos.unshift(h); },
    };
    return n;
  };
  const quitar = (h) => { if (h.parentNode) { h.parentNode.hijos = h.parentNode.hijos.filter((x) => x !== h); h.parentNode = null; } };
  const body = nodo('body');
  const dialogo = nodo('dialog');
  body.append(dialogo);
  dialogo.open = false;
  return {
    body, dialogo,
    createElement: nodo,
    querySelector: (sel) => (sel === 'dialog:modal' && dialogo.open ? dialogo : null),
    abrir() { dialogo.open = true; }, cerrar() { dialogo.open = false; },
  };
}
// Temporizadores y fotogramas que se avanzan a mano.
function crearReloj() {
  let t = 0; let n = 0;
  const pendientes = new Map();
  const fotogramas = [];
  return {
    programar: (f, ms) => { const id = ++n; pendientes.set(id, { f, cuando: t + ms }); return id; },
    cancelar: (id) => pendientes.delete(id),
    fotograma: (f) => fotogramas.push(f),
    pintar() { while (fotogramas.length) fotogramas.shift()(); },
    avanzar(ms) { t += ms; for (const [id, p] of [...pendientes]) if (p.cuando <= t) { pendientes.delete(id); p.f(); } },
    programados: () => pendientes.size,
  };
}
const montar = () => {
  const doc = crearDocumento(); const reloj = crearReloj();
  const aviso = crearAvisoEnPantalla({ documento: doc, programar: reloj.programar, cancelar: reloj.cancelar, fotograma: reloj.fotograma, duracion: 6000 });
  return { doc, reloj, aviso, region: aviso.region };
};

test('1. Sin diálogo abierto, el aviso va en la página, como siempre', () => {
  const { doc, reloj, aviso, region } = montar();
  aviso.avisar('Nuevas reacciones en tu mensaje.');
  reloj.pintar();
  assert.equal(region.parentNode, doc.body);
  assert.equal(region.textContent, 'Nuevas reacciones en tu mensaje.');
  assert.ok(region.classList.contains('aviso-kme--visible'));
  assert.equal(region.classList.contains('aviso-kme--en-dialogo'), false);
});

test('2. Con «Tu apoyo» abierto, el aviso va DENTRO del diálogo (en la página quedaría tapado e inerte)', () => {
  const { doc, reloj, aviso, region } = montar();
  doc.abrir();
  aviso.avisar('¡Meta conseguida! La luz está encendida.');
  reloj.pintar();
  assert.equal(region.parentNode, doc.dialogo, 'dentro del diálogo modal');
  assert.equal(doc.dialogo.hijos[0], region, 'arriba del todo, antes de sus controles');
  assert.ok(region.classList.contains('aviso-kme--en-dialogo'));
  assert.ok(region.classList.contains('aviso-kme--visible'));
  assert.equal(region.getAttribute('aria-live'), null, 'se anuncia como siempre (role="status")');
});

test('3. Si se abre el diálogo durante un aviso, el aviso pasa dentro con el mismo texto y el tiempo que le quedaba, sin anunciarse otra vez', () => {
  const { doc, reloj, aviso, region } = montar();
  aviso.avisar('Nuevas reacciones en tu mensaje.');
  reloj.pintar();
  const escrituras = region.escrituras;
  reloj.avanzar(2000);
  doc.abrir();
  aviso.recolocar();
  assert.equal(region.parentNode, doc.dialogo);
  assert.equal(region.textContent, 'Nuevas reacciones en tu mensaje.');
  assert.equal(region.escrituras, escrituras, 'el texto no se vuelve a escribir');
  assert.equal(region.getAttribute('aria-live'), 'off', 'mientras se mueve, el lector no lo vuelve a leer');
  reloj.pintar();
  assert.equal(region.getAttribute('aria-live'), null, 'y después vuelve a ser un aviso normal');
  reloj.avanzar(3999);
  assert.ok(region.classList.contains('aviso-kme--visible'), 'le quedaban 4 segundos');
  reloj.avanzar(1);
  assert.equal(region.classList.contains('aviso-kme--visible'), false, 'y se va al cumplirlos (6 en total)');
});

test('4. Si se cierra el diálogo durante un aviso, el aviso vuelve a la página y sigue a la vista', () => {
  const { doc, reloj, aviso, region } = montar();
  doc.abrir();
  aviso.avisar('¡Meta conseguida! La luz está encendida.');
  reloj.pintar();
  reloj.avanzar(1000);
  doc.cerrar();
  aviso.recolocar();
  reloj.pintar();
  assert.equal(region.parentNode, doc.body);
  assert.equal(region.classList.contains('aviso-kme--en-dialogo'), false);
  assert.ok(region.classList.contains('aviso-kme--visible'));
  reloj.avanzar(5000);
  assert.equal(region.classList.contains('aviso-kme--visible'), false);
});

test('5. Varios avisos seguidos: uno solo en pantalla (el último), con su tiempo entero, y nunca dos', () => {
  const { doc, reloj, aviso, region } = montar();
  aviso.avisar('Nuevas reacciones en tu mensaje.');
  reloj.pintar();
  reloj.avanzar(4000);
  doc.abrir();
  aviso.avisar('¡Meta conseguida! La luz está encendida.');
  reloj.pintar();
  assert.equal(region.textContent, '¡Meta conseguida! La luz está encendida.');
  assert.equal(reloj.programados(), 1, 'un solo temporizador');
  const enPantalla = [...doc.body.hijos, ...doc.dialogo.hijos].filter((h) => h.className.includes('aviso-kme'));
  assert.equal(enPantalla.length, 1, 'un solo aviso en toda la página');
  reloj.avanzar(5999);
  assert.ok(region.classList.contains('aviso-kme--visible'));
});

test('6. Sin aviso activo, abrir o cerrar el diálogo no mueve nada ni escribe nada', () => {
  const { doc, aviso, region } = montar();
  doc.abrir();
  aviso.recolocar();
  assert.equal(region.parentNode, doc.body);
  assert.equal(region.escrituras, 0);
});

test('7. El navegador: recoloca el aviso al abrir o cerrar cualquier diálogo; el sonido no se toca', async () => {
  const avisos = await leer('../public/js/avisos-kme.js');
  assert.match(avisos, /from '\.\/aviso-kme-sitio\.js'/);
  assert.match(avisos, /new MutationObserver\(/);
  assert.match(avisos, /attributeFilter: \['open'\]/, 'el atributo «open» de los diálogos');
  const sitio = await leer('../public/js/aviso-kme-sitio.js');
  assert.doesNotMatch(sitio, /\.play\(|Audio|sonar/, 'mover el aviso no hace sonar nada');
  assert.match(sitio, /dialog:modal/);
  // encuentro-apoyos.js (el diálogo) no cambia: el foco, el teclado y Escape siguen siendo los suyos.
  assert.doesNotMatch(await leer('../public/js/encuentro-apoyos.js'), /aviso-kme/);
});

test('8. Los estilos: dentro del diálogo, el aviso va en su sitio (pegado arriba), no flotando encima de los controles', async () => {
  const css = sinComentarios(await leer('../public/css/identidad.css'));
  const dentro = /\.aviso-kme--en-dialogo \{([^}]*)\}/.exec(css)?.[1] ?? '';
  assert.match(dentro, /position: sticky;/, 'en el flujo del diálogo y a la vista al desplazarse');
  assert.match(dentro, /top: 0;/);
  assert.match(dentro, /transform: none;/);
  assert.doesNotMatch(dentro, /z-index: \d{3,}/, 'no se arregla subiendo el z-index');
  assert.match(css, /\.aviso-kme--en-dialogo:not\(\.aviso-kme--visible\) \{[^}]*display: none;/, 'sin aviso, no ocupa sitio en el diálogo');
});
