// La marca de la pestaña «K» en la muestra autónoma (encargo de la autora del 29/11, 2.5): llega por el
// catálogo (kme.json, «recursos»), como los demás dibujos, y el empaquetado la incrusta con el mismo
// mecanismo general, sin buscar y sustituir una línea concreta del código. Se reutiliza el archivo original.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { Catalogo } from '../js/catalogo.js';
import { montarEditorVisual } from '../js/kme-vista-visual.js';
import { documentoVisual } from './helpers/dom-visual.js';

const leer = (ruta) => readFileSync(new URL(ruta, import.meta.url), 'utf8');
const DATOS = JSON.parse(leer('../datos/kme.json'));
const MARCA = leer('../assets/kme/marca-coleccion.svg');
// El catálogo con sus dibujos, como lo preparan los demás tests del editor.
const URL_DATOS = new URL('../datos/kme.json', import.meta.url);
function catalogo(datos) {
  const archivos = new Map();
  for (const lista of Object.values(datos.piezas)) for (const p of lista) for (const capa in p.capas) {
    p.capas[capa] = [p.capas[capa]].flat();
    for (const a of p.capas[capa]) { const s = readFileSync(new URL(a, URL_DATOS), 'utf8'); archivos.set(a, s.slice(s.indexOf('>') + 1, s.lastIndexOf('</svg>'))); }
  }
  return new Catalogo(datos, archivos);
}

test('El catálogo declara la marca de Colección «K» como recurso, con el archivo original', () => {
  const ruta = DATOS.recursos?.marcaColeccion;
  assert.equal(ruta, '../assets/kme/marca-coleccion.svg');
  assert.ok(existsSync(new URL(ruta, new URL('../datos/kme.json', import.meta.url))), 'el archivo existe');
});

test('La pestaña «K» pinta la marca que le da el catálogo (y sin recurso, ninguna)', () => {
  const datos = structuredClone(DATOS);
  datos.recursos = { marcaColeccion: 'data:image/svg+xml;base64,AAAA' };
  const doc = documentoVisual();
  montarEditorVisual(doc, catalogo(datos));
  const todos = (n) => [n, ...(n.children || []).flatMap(todos)];
  const marca = todos(doc.getElementById('categorias')).find((n) => n.className === 'categoria__marca-k');
  assert.equal(marca?.src, 'data:image/svg+xml;base64,AAAA');
  const sin = structuredClone(DATOS); delete sin.recursos;
  const doc2 = documentoVisual();
  montarEditorVisual(doc2, catalogo(sin));
  assert.equal(todos(doc2.getElementById('categorias')).find((n) => n.className === 'categoria__marca-k'), undefined);
});

test('El editor ya no calcula la ruta de la marca por su cuenta y el empaquetado no sustituye una línea concreta', () => {
  assert.doesNotMatch(leer('../js/kme-vista-visual.js'), /marca-coleccion\.svg/, 'la ruta sale del catálogo');
  assert.doesNotMatch(leer('../scripts/empaquetar-muestra.mjs'), /marca-coleccion/, 'sin un caso especial para la marca');
  assert.match(leer('../scripts/empaquetar-muestra.mjs'), /datos\.recursos/, 'incrusta todos los recursos del catálogo');
});

test('La muestra autónoma lleva la marca original incrustada (abre sin servidor)', () => {
  const muestra = leer('../KME_ABRIR_MUESTRA.html');
  assert.ok(muestra.includes('data:image/svg+xml;base64,' + Buffer.from(MARCA).toString('base64')), 'la marca, dentro de la muestra');
  assert.doesNotMatch(muestra, /\.\.\/assets\/kme\/marca-coleccion\.svg/, 'sin rutas a archivos de fuera');
});
