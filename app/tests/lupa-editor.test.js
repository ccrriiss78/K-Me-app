import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const codigo = readFileSync(new URL('../public/js/lupa-editor.js', import.meta.url), 'utf8').replace(/^import[^\n]+\n/m, '');
function montar(conSvg = true) {
  const llamadas = { preparar: 0, refrescar: 0 };
  let observar;
  const zona = {
    svg: conSvg ? { nodeType: 1, tagName: 'svg' } : null, marco: null,
    querySelector(s) { return s === ':scope > svg' ? this.svg : this.marco; },
    append(n) { this.marco = n; },
  };
  const editor = { querySelector: () => zona };
  vm.runInNewContext(codigo, {
    document: { getElementById: () => editor, createElement: () => ({ setAttribute(k,v) { this[k]=v; } }) },
    MutationObserver: class { constructor(f) { observar=f; } observe(n,opts) { assert.equal(n,zona);assert.deepEqual(JSON.parse(JSON.stringify(opts)),{childList:true}); } },
    prepararLupas: r => { assert.equal(r,editor);llamadas.preparar++; },
    refrescarLupa: r => { assert.equal(r,editor);llamadas.refrescar++; },
  });
  return {zona,llamadas,cambiar: () => observar([{addedNodes:[zona.svg],removedNodes:[]}]),marco: () => observar([{addedNodes:[{nodeType:1,tagName:'SPAN'}],removedNodes:[]}])};
}
test('El editor prepara la lupa cuando ya existe el avatar y añade un marco oculto', () => {
  const x=montar();assert.equal(x.llamadas.preparar,1);assert.equal(x.llamadas.refrescar,1);
  assert.equal(x.zona.marco.className,'lupa__marco');assert.equal(x.zona.marco.hidden,true);assert.equal(x.zona.marco['aria-hidden'],'true');
});
test('Un avatar que llega después también prepara la lupa y cambiarlo actualiza su detalle', () => {
  const x=montar(false);assert.equal(x.llamadas.preparar,0);
  x.zona.svg={nodeType:1,tagName:'svg'};x.cambiar();assert.equal(x.llamadas.refrescar,1);
  const anterior=x.zona.marco;x.zona.marco=null;x.zona.svg={nodeType:1,tagName:'svg'};x.cambiar();
  assert.equal(x.llamadas.refrescar,2);assert.notEqual(x.zona.marco,anterior);
});
test('Añadir el marco no reinicia la lupa ni causa un bucle de redibujado', () => {
  const x=montar();x.marco();assert.equal(x.llamadas.preparar,1);assert.equal(x.llamadas.refrescar,1);
});
