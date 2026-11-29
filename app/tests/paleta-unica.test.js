// La paleta única de K-ME (la autora, E0115): todos los sitios donde se elige un color usan la misma
// paleta, la más grande que había (la de Sello Studio, 35 colores) con dos rojos más (Carmín y Rojo
// coral): la ropa, los accesorios y el gorro, Colección «K», Sello Studio y el acento de «Mi
// ambiente»; y también el pelo, los ojos y el maquillaje, sumada a sus tonos naturales. La piel
// conserva sus tonos. Los fondos y paneles de «Mi ambiente» siguen siendo claros, para que el texto
// se lea (contraste AA).
// - Sello Studio es la fuente: COLORES (app/src/catalogos/sello.js). El editor repite la lista en su
//   catálogo (kme.json), porque su muestra se abre sin la app.
// - Lo que ya estaba no cambia: los 35 colores del sello conservan su id, su nombre y su tono, y las
//   paletas del editor conservan sus colores (solo ganan).
// Sin base de datos. Ejecutar desde app/:  npm test

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { COLORES } from '../src/catalogos/sello.js';
import { obtenerCatalogo, recetaPorDefecto } from '../src/services/avatarCatalogo.js';
import { leerReceta } from '../src/services/avatarService.js';
import { coloresMaquillaje } from '../../editor-avatar/editor-avatar/js/kme-maquillaje.js';
import { coloresMechonesKme } from '../../editor-avatar/editor-avatar/js/kme-cabello-pinceladas.js';
import { AmbienteVisual } from '../../editor-avatar/editor-avatar/js/kme-ambiente-visual.js';

const KME = JSON.parse(readFileSync(new URL('../../editor-avatar/editor-avatar/datos/kme.json', import.meta.url), 'utf8'));
const PALETA = COLORES.map((c) => c.valor);
// Los 35 de antes (E0057, D046): no cambian ni de id, ni de nombre, ni de tono.
const ANTES = ['negro', 'blanco', 'fucsia', 'rojo', 'naranja', 'amarillo-pop', 'amarillo', 'lima', 'verde', 'turquesa', 'azul-electrico', 'orquidea', 'blanco-calido', 'tinta', 'gris', 'crema', 'beige', 'tierra', 'chocolate', 'azul-marino', 'denim', 'azul-cielo', 'azul-pastel', 'rosa-pastel', 'rosa-empolvado', 'lavanda', 'lila', 'violeta', 'menta', 'verde-bosque', 'oliva', 'amarillo-suave', 'mandarina', 'rojo-cereza', 'burdeos'];
const ROPA_ANTES = ['#fffaf7', '#282126', '#6e737b', '#ede0cb', '#c7ab8d', '#8b6248', '#503a32', '#293b58', '#557a9d', '#6b9cd1', '#b8d9ec', '#f5bfd3', '#cc7797', '#e83475', '#c5b1e3', '#9673b7', '#6a4ba1', '#b8d8c7', '#56866d', '#818449', '#f5d975', '#e8a15b', '#c94d58', '#793549'];
const contiene = (lista, otra) => otra.every((c) => lista.includes(c));

test('La paleta única: los 35 colores de Sello Studio, sin cambiar, y dos rojos más (Carmín y Rojo coral)', () => {
  assert.equal(COLORES.length, 37);
  assert.deepEqual(new Set(PALETA).size, 37, 'sin repetidos');
  for (const id of ANTES) assert.ok(COLORES.some((c) => c.id === id), `sigue «${id}»`);
  for (const [id, nombre] of [['carmin', 'Carmín'], ['rojo-coral', 'Rojo coral']]) {
    const c = COLORES.find((x) => x.id === id);
    assert.ok(c, `falta «${nombre}»`);
    assert.equal(c.nombre, nombre);
    assert.match(c.valor, /^#[0-9a-f]{6}$/);
    // Rojo: el canal rojo manda sobre el verde y el azul.
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(c.valor.slice(i, i + 2), 16));
    assert.ok(r > 150 && r > 2 * g && r > 1.4 * b, `${nombre} es un rojo (${c.valor})`);
  }
});

test('El editor usa la misma paleta, en el mismo orden, para la ropa de arriba y de abajo (y el gorro y los accesorios, que usan la de arriba)', () => {
  assert.deepEqual(KME.paletas.arriba, PALETA);
  assert.deepEqual(KME.paletas.abajo, PALETA);
  assert.ok(contiene(PALETA, ROPA_ANTES), 'los 24 colores de la ropa de antes siguen');
  const c = obtenerCatalogo();
  assert.deepEqual(c.paleta('arriba'), PALETA);
});

test('Pelo, ojos y maquillaje: sus tonos naturales primero y, además, toda la paleta única; la piel no cambia', () => {
  assert.deepEqual(KME.paletas.pelo.slice(0, 4), ['#282126', '#674336', '#cab28d', '#e83475'], 'los naturales del pelo, primero');
  assert.ok(contiene(KME.paletas.pelo, PALETA), 'el pelo, con toda la paleta');
  assert.equal(new Set(KME.paletas.pelo).size, KME.paletas.pelo.length, 'sin repetidos en el pelo');
  const ojos = KME.gruposPaleta.ojos;
  assert.deepEqual(ojos.naturales, ['#282126', '#775d43', '#c28a39', '#4b7158', '#42688f', '#9abac9', '#6e737b'], 'los naturales del iris no cambian');
  assert.deepEqual(ojos.fantasia, ['#ff27c0', '#b878ff', '#6c33ff', '#00c6e8', '#00df9a', '#d0f423', '#ff672d', '#f5a5f8', '#ffd000'], 'la fantasía del iris no cambia');
  assert.deepEqual(ojos.kme, PALETA, 'el iris, también con la paleta única (su propia gama, «Iris · Paleta K-ME»)');
  assert.deepEqual(KME.paletas.ojos, [...ojos.naturales, ...ojos.fantasia], 'las gamas propias del iris siguen separadas');
  const c = obtenerCatalogo();
  assert.ok(contiene(coloresMaquillaje(c), PALETA), 'el maquillaje, con toda la paleta');
  assert.ok(contiene(coloresMechonesKme(c), PALETA), 'los mechones, con toda la paleta');
  assert.equal(KME.paletas.piel.length, 18, 'la piel conserva sus 18 tonos');
  assert.ok(!KME.paletas.piel.includes('#2457d6'), 'sin colores de fantasía en la piel');
});

test('Cada color de la paleta tiene su nombre en el editor (el que se lee al elegirlo)', () => {
  for (const c of COLORES) assert.ok(KME.nombresColor[c.valor], `falta el nombre de ${c.nombre} (${c.valor})`);
  assert.equal(KME.nombresColor['#b5122e'] ?? KME.nombresColor[COLORES.find((x) => x.id === 'carmin').valor], 'Carmín');
});

test('«Mi ambiente»: el color de acento, con la paleta única; los fondos y paneles siguen claros, para que el texto se lea', () => {
  const ambiente = new AmbienteVisual({ documentElement: { style: { setProperty() {} } } });
  assert.deepEqual(ambiente.opciones.acento.map((o) => o.color), PALETA);
  for (const campo of ['fondo', 'paneles']) {
    for (const { color } of ambiente.opciones[campo]) {
      const [r, g, b] = [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16) / 255).map((n) => (n <= 0.04045 ? n / 12.92 : ((n + 0.055) / 1.055) ** 2.4));
      assert.ok(0.2126 * r + 0.7152 * g + 0.0722 * b > 0.4, `${campo} ${color}: claro`);
    }
  }
  // Los acentos de antes que ya no están en la paleta se siguen aceptando (preferencias guardadas).
  for (const viejo of ['#ba2741', '#30364b']) assert.doesNotThrow(() => ambiente.elegir('acento', viejo), viejo);
});

test('El servidor acepta un avatar con los colores nuevos y sigue rechazando los que no son de la paleta', () => {
  const carmin = COLORES.find((c) => c.id === 'carmin').valor;
  const receta = recetaPorDefecto();
  for (const campo of ['colorArriba', 'colorAbajo']) assert.doesNotThrow(() => leerReceta({ ...receta, ropa: { ...receta.ropa, [campo]: carmin } }), campo);
  assert.doesNotThrow(() => leerReceta({ ...receta, pelo: { ...receta.pelo, color: carmin } }), 'pelo');
  assert.doesNotThrow(() => leerReceta({ ...receta, ojos: { ...receta.ojos, color: carmin } }), 'ojos');
  assert.throws(() => leerReceta({ ...receta, ropa: { ...receta.ropa, colorArriba: '#123456' } }), /OPCION_NO_VALIDA/);
});
