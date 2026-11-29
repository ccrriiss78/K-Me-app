import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { Catalogo } from '../js/catalogo.js';
import { montarEditorVisual } from '../js/kme-vista-visual.js';
import { documentoVisual } from './helpers/dom-visual.js';

async function preparar(){
  const url=new URL('../datos/kme.json',import.meta.url),datos=JSON.parse(await readFile(url,'utf8')),archivos=new Map();
  for(const lista of Object.values(datos.piezas))for(const p of lista)for(const capa in p.capas){p.capas[capa]=[p.capas[capa]].flat();for(const ruta of p.capas[capa]){const s=await readFile(new URL(ruta,url),'utf8');archivos.set(ruta,s.slice(s.indexOf('>')+1,s.lastIndexOf('</svg>')));}}
  const c=new Catalogo(datos,archivos),doc=documentoVisual(),vista=montarEditorVisual(doc,c);
  doc.buscar('Categoría: Colección «K»').click();doc.buscar('Accesorio: Gorro de punto').click();
  return {doc,vista};
}
test('Al llevar el gorro su propio color aparece antes de las paletas de la ropa, sin recorrer todos los accesorios',async()=>{
  const {doc}=await preparar();const grupos=doc.getElementById('panel-editor').children.filter(n=>n.tagName==='section');
  assert.equal(grupos[0].children[0].textContent,'Color del gorro');
});
test('Gris, amarillo y fucsia cambian el gorro y conservan independientes los colores del top y la falda',async()=>{
  const {doc,vista}=await preparar();const arriba=vista.estado.avatar.ropa.colorArriba,abajo=vista.estado.avatar.ropa.colorAbajo;
  for(const [nombre,color]of [['Gris','#6e737b'],['Amarillo suave','#f5d975'],['Fucsia','#e83475']]){
    const boton=doc.buscar('Color del gorro: '+nombre);assert.ok(boton,nombre);boton.click();
    assert.equal(vista.estado.avatar.colorGorro,color);
    assert.ok(doc.getElementById('avatar-grande').innerHTML.includes('.f-gorro-collage{fill:'+color+'}'));
    assert.equal(vista.estado.avatar.ropa.colorArriba,arriba);assert.equal(vista.estado.avatar.ropa.colorAbajo,abajo);
  }
});
