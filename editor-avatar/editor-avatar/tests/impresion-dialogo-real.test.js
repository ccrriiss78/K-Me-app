// «Imprimir avatar» tiene que abrir de verdad el diálogo de impresión (E0123).
// En Chrome (comprobado con la app real, ventana visible): después de document.open() la ventana pierde sus
// escuchadores y el aviso «load» no llega nunca, así que esperar a «load» dejaba solo el dibujo abierto, sin
// diálogo. Esta ventana de prueba se comporta igual que Chrome en eso.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as modulo from '../js/kme-impresion.js';

function ventanaComoChrome() {
  const v = { html: '', imprimir: 0, foco: 0, cerrada: false, escuchadores: {} };
  v.addEventListener = (nombre, fn) => { (v.escuchadores[nombre] ??= []).push(fn); };
  v.avisar = (nombre) => { for (const fn of v.escuchadores[nombre] ?? []) fn(); };
  v.focus = () => { v.foco++; };
  v.print = () => { v.imprimir++; };
  v.close = () => { v.cerrada = true; };
  v.document = {
    readyState: 'loading',
    open() { v.escuchadores = {}; }, // como en Chrome: document.open() borra los escuchadores de la ventana
    write(s) { v.html += s; },
    close() { v.document.readyState = 'complete'; }, // y «load» no se vuelve a avisar
    querySelectorAll: () => [],
  };
  return v;
}
const esperar = (ms) => new Promise((ok) => setTimeout(ok, ms));

test('«Imprimir avatar» llama de verdad a print() aunque «load» no llegue (como en Chrome)', async () => {
  const v = ventanaComoChrome();
  modulo.abrirImpresionAvatar('<svg viewBox="0 0 400 480"><path data-avatar="actual"/></svg>', () => v);
  assert.match(v.html, /data-avatar="actual"/);
  await esperar(300);
  assert.equal(v.imprimir, 1, 'se abre el diálogo de impresión');
  assert.equal(v.foco, 1);
  assert.equal(v.cerrada, false, 'la ventana sigue abierta mientras se elige');
  v.avisar('afterprint');
  assert.equal(v.cerrada, true, 'al imprimir o cancelar, la ventana se cierra y vuelves a la app');
  v.avisar('load');
  assert.equal(v.imprimir, 1, 'nunca dos diálogos');
});

test('si el navegador bloquea la ventana, lo dice y propone otra salida (no da por hecho que se imprime)', () => {
  assert.throws(() => modulo.abrirImpresionAvatar('<svg/>', () => null), (error) => {
    assert.match(error.message, /bloquead/i);
    assert.match(error.message, /PDF/);
    return true;
  });
});
