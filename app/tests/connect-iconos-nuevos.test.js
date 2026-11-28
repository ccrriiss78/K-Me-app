// Iconos nuevos del mensaje de Connect (D088, E0103). La autora: «me parecen muy pocos iconos… inspírate
// en la variedad que hay de emojis… siguiendo el estilo de los que ya hay», a partir de «posibles frases
// reales» de fans («¡Mañana es el cumple de mi bias!», «¡Ánimo con los exámenes!», «¿Cuándo es el
// comeback?»…). Aprobados con «ok».
// - 21 iconos en cuatro grupos nuevos de la paleta: Gestos, Celebrar, Planes y Símbolos.
// - Como los del universo K-pop: SVG de 24 × 24 y una sola tinta (negro), sin scripts, enlaces, estilos
//   ni imágenes; ligeros.
// - Ninguno de antes cambia ni desaparece (los ids se guardan en las publicaciones).
// No necesitan base de datos. Desde app/:  npm test

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { ICONOS_MENSAJE, GRUPOS_ICONOS, EMOCIONES, REACCIONES } from '../src/catalogos/connect.js';

const NUEVOS = {
  gestos: ['gesto-hola', 'gesto-pulgar', 'gesto-animo', 'gesto-amigos'],
  celebrar: ['celebrar-cumple', 'celebrar-trofeo', 'celebrar-suerte', 'celebrar-arcoiris'],
  planes: ['plan-calendario', 'plan-cronometro', 'plan-auriculares', 'plan-baile', 'plan-estudiar', 'plan-escribir', 'plan-pantalla', 'plan-directo', 'plan-bubble-tea'],
  simbolos: ['simbolo-pregunta', 'simbolo-bucle', 'simbolo-noche', 'simbolo-dormir'],
};
const KPOP = ['kpop-corazon-dedos', 'kpop-microfono', 'kpop-photocard', 'kpop-album', 'kpop-entrada', 'kpop-pancarta', 'kpop-camara', 'kpop-estrella', 'kpop-nota'];

test('Catálogo: los grupos de antes y, detrás, Gestos, Celebrar, Planes y Símbolos, con sus 21 iconos nuevos', () => {
  assert.deepEqual(GRUPOS_ICONOS.map((g) => [g.id, g.texto]), [
    ['emociones', 'Emociones'], ['reacciones', 'Reacciones'], ['kpop', 'Universo K-pop'],
    ['gestos', 'Gestos'], ['celebrar', 'Celebrar'], ['planes', 'Planes'], ['simbolos', 'Símbolos'],
  ]);
  for (const [grupo, ids] of Object.entries(NUEVOS)) {
    assert.deepEqual(ICONOS_MENSAJE.filter((i) => i.grupo === grupo).map((i) => i.id), ids, grupo);
  }
  assert.equal(Object.values(NUEVOS).flat().length, 21);
  // Los de antes siguen todos, con sus ids.
  const ids = ICONOS_MENSAJE.map((i) => i.id);
  for (const id of [...EMOCIONES.map((e) => `cara-${e.id}`), ...REACCIONES.map((r) => `reaccion-${r.id}`), ...KPOP]) assert.ok(ids.includes(id), id);
  assert.equal(new Set(ids).size, ids.length, 'sin ids repetidos');
});

test('Cada icono nuevo es un SVG de 24 × 24, de una sola tinta, seguro y ligero, con su nombre', async () => {
  for (const id of Object.values(NUEVOS).flat()) {
    const icono = ICONOS_MENSAJE.find((i) => i.id === id);
    assert.ok(icono.texto, `${id}: tiene nombre`);
    assert.match(icono.icono, /^\/img\/connect\/mensaje\/[a-z-]+\.svg$/, id);
    const svg = await readFile(fileURLToPath(new URL(`../public${icono.icono}`, import.meta.url)), 'utf8');
    assert.match(svg, /^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg" viewBox="0 0 24 24">/, `${id}: 24 × 24`);
    assert.doesNotMatch(svg, /<script|<image|<style|<foreignObject|\son\w+\s*=|href|url\(|https?:\/\/(?!www\.w3\.org)/i, `${id}: nada externo ni ejecutable`);
    const colores = [...svg.matchAll(/(?:fill|stroke)="([^"]+)"/g)].map((m) => m[1].toLowerCase());
    for (const color of colores) assert.ok(['#000', 'none'].includes(color), `${id}: solo tinta negra (${color})`);
    assert.ok(Buffer.byteLength(svg) <= 1500, `${id}: ligero (${Buffer.byteLength(svg)} bytes)`);
  }
});
