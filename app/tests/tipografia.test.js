// Pruebas de la tipografía común de K-ME (D100, E0114; la autora, 28/11/2026).
// 1. Una familia principal común (la de siempre de la app, con los respaldos del hangul) para
//    navegación, textos, formularios, ayudas, estados y controles. Sin fuentes nuevas ni servicios
//    externos.
// 2. El editor de avatar usa la misma familia que la app (antes, «Segoe UI Variable» y Arial).
// 3. Una escala compartida: título de página, de sección y de tarjeta, texto, ayudas, etiquetas y
//    botones, la misma en la app y en el editor.
// 4. Los botones especiales pueden variar peso, inclinación o mayúsculas, nunca la familia.
// 5. La letra manuscrita, solo en los adornos del editor, y sin Comic Sans ni «cursive».
// 6. Las creaciones guardadas (sellos, PDF de la photocard) conservan su propia letra.
// Sin base de datos. Ejecutar desde app/:  npm test

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';

const leer = (ruta) => readFileSync(new URL(ruta, import.meta.url), 'utf8');
const sinComentarios = (css) => css.replace(/\/\*[\s\S]*?\*\//g, '');
const HOJAS_APP = readdirSync(new URL('../public/css/', import.meta.url)).filter((f) => f.endsWith('.css'));
const APP = Object.fromEntries(HOJAS_APP.map((f) => [f, sinComentarios(leer(`../public/css/${f}`))]));
const EDITOR = sinComentarios(leer('../../editor-avatar/editor-avatar/css/kme-muestras.css'));
const EDITOR_APP = sinComentarios(leer('../../editor-avatar/editor-avatar/css/kme-muestras-app.css'));

// Las reglas de una hoja: [selector, declaraciones], también las de dentro de @media.
function reglas(css) {
  const lista = [];
  for (const m of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) lista.push([m[1].trim().replace(/\s+/g, ' ').replace(/^@media[^{]*/, ''), m[2]]);
  return lista;
}
const declaracion = (cuerpo, propiedad) => [...cuerpo.matchAll(new RegExp(`(?:^|;)\\s*${propiedad}\\s*:\\s*([^;]+)`, 'g'))].map((m) => m[1].trim());
const variable = (css, nombre) => new RegExp(`${nombre}\\s*:\\s*([^;]+);`).exec(css)?.[1].trim();
// El tamaño de un selector exacto (el último que lo declara, como en el navegador).
function tamano(css, selector) {
  const t = reglas(css).filter(([s]) => s.split(',').map((x) => x.trim()).includes(selector)).flatMap(([, c]) => declaracion(c, 'font-size'));
  return t.at(-1);
}
const TODAS_APP = Object.values(APP).join('\n');

const FAMILIA = 'system-ui, -apple-system, "Segoe UI", Roboto, "Malgun Gothic", "Apple SD Gothic Neo", "Noto Sans KR", sans-serif';
const ESCALA = ['--kme-t-pagina', '--kme-t-seccion', '--kme-t-tarjeta', '--kme-t-texto', '--kme-t-ayuda', '--kme-t-etiqueta', '--kme-t-boton'];

test('1. Una sola familia para toda la interfaz: --kme-fuente, la de siempre de la app con los respaldos del hangul, definida una vez', () => {
  const definiciones = HOJAS_APP.filter((f) => /--kme-fuente\s*:/.test(APP[f]));
  assert.deepEqual(definiciones, ['estilos.css'], '--kme-fuente se define solo en estilos.css');
  assert.equal(variable(APP['estilos.css'], '--kme-fuente'), FAMILIA);
  assert.ok(FAMILIA.startsWith('system-ui, -apple-system, "Segoe UI", Roboto'), 'parte de la fuente base de siempre');
  assert.match(tamano(APP['estilos.css'], 'body') ?? '', /var\(--kme-t-texto\)/, 'el texto de la página, con el tamaño de texto de la escala');
  const body = reglas(APP['estilos.css']).filter(([s]) => s === 'body').flatMap(([, c]) => declaracion(c, 'font-family'));
  assert.deepEqual(body, ['var(--kme-fuente)']);
});

test('1. Ninguna hoja de la app declara otra familia: solo var(--kme-fuente) o inherit', () => {
  for (const [hoja, css] of Object.entries(APP)) {
    for (const [selector, cuerpo] of reglas(css)) {
      for (const valor of declaracion(cuerpo, 'font-family')) {
        assert.ok(['var(--kme-fuente)', 'inherit'].includes(valor), `${hoja} · ${selector}: font-family «${valor}»`);
      }
      for (const valor of declaracion(cuerpo, 'font')) assert.ok(valor === 'inherit', `${hoja} · ${selector}: font «${valor}» (que cambia la familia)`);
    }
  }
});

test('1. Los controles (botones, campos, desplegables) heredan la letra de la página, no la del navegador', () => {
  const regla = reglas(APP['estilos.css']).find(([s, c]) => ['button', 'input', 'select', 'textarea'].every((e) => new RegExp(`(^|[\\s,(])${e}([\\s,)]|$)`).test(s)) && declaracion(c, 'font-family').includes('inherit'));
  assert.ok(regla, 'falta la regla «button, input, select, textarea { font-family: inherit }»');
});

test('1. Sin fuentes nuevas ni servicios externos: ni @font-face, ni @import, ni hojas de fuera', () => {
  for (const [hoja, css] of [...Object.entries(APP), ['kme-muestras.css', EDITOR]]) {
    assert.doesNotMatch(css, /@font-face|@import|fonts\.googleapis|url\(\s*['"]?https?:/i, hoja);
  }
  for (const vista of readdirSync(new URL('../src/views/', import.meta.url))) {
    const html = leer(`../src/views/${vista}`);
    for (const [, href] of html.matchAll(/<link[^>]*href="([^"]+)"/g)) assert.ok(href.startsWith('/') || href.startsWith('<%'), `${vista}: <link> a «${href}»`);
  }
});

test('2. El editor de avatar usa la misma familia que la app, también en la copia de la app', () => {
  assert.equal(variable(EDITOR, '--kme-fuente'), FAMILIA, 'el editor define --kme-fuente igual que la app (la muestra se abre sin la app)');
  const raiz = reglas(EDITOR).filter(([s]) => s === ':root').flatMap(([, c]) => declaracion(c, 'font-family'));
  assert.deepEqual(raiz, ['var(--kme-fuente)'], 'la letra del editor es la común');
  for (const [selector, cuerpo] of reglas(EDITOR)) {
    for (const valor of declaracion(cuerpo, 'font-family')) {
      assert.ok(['var(--kme-fuente)', 'inherit', 'var(--kme-fuente-mano)'].includes(valor) || /monospace/.test(valor), `kme-muestras.css · ${selector}: font-family «${valor}»`);
    }
  }
  assert.doesNotMatch(EDITOR + EDITOR_APP, /Segoe UI Variable|Arial/, 'sin la familia propia de antes del editor');
  assert.match(EDITOR_APP, /\.avatar-studio\{font-family:var\(--kme-fuente\)/, 'la copia de la app, regenerada con la familia común');
});

test('3. Una escala compartida: los mismos 7 tamaños en la app y en el editor', () => {
  for (const nombre of ESCALA) {
    const enApp = variable(APP['estilos.css'], nombre);
    assert.ok(enApp, `estilos.css define ${nombre}`);
    assert.equal(variable(EDITOR, nombre), enApp, `el editor usa el mismo ${nombre}`);
  }
  assert.match(variable(APP['estilos.css'], '--kme-t-pagina'), /^clamp\(2rem,.*3rem\)$/, 'el título de página va de 2 rem (móvil) a 3 rem (ordenador)');
});

test('3. Todos los títulos de página (h1) usan el tamaño común, en la app y en el editor', () => {
  for (const [hoja, css] of [...Object.entries(APP), ['kme-muestras.css', EDITOR]]) {
    for (const [selector, cuerpo] of reglas(css)) {
      // Los h1 y los títulos que hacen de h1 (Connect); no sus adornos (::after) ni el acento («muy tú.»).
      const esTitulo = selector.split(',').some((s) => /(^|[\s>])h1$|connect__titulo$/.test(s.trim()));
      if (!esTitulo) continue;
      // Única excepción, con permiso de la autora (E0127, D127): «Entrar en K-ME» en el ordenador, a 56 px
      // (3,5 rem) como en la referencia aprobada. Solo esa regla de entrada.css.
      const esEntrada = hoja === 'entrada.css' && selector === '.acceso .entrada-formulario > h1';
      for (const valor of declaracion(cuerpo, 'font-size')) assert.ok(valor === 'var(--kme-t-pagina)' || (esEntrada && valor === '3.5rem'), `${hoja} · ${selector}: ${valor}`);
    }
  }
  assert.equal(tamano(APP['estilos.css'], 'h1'), 'var(--kme-t-pagina)');
});

test('3. Los papeles de la escala se reconocen entre pantallas: secciones, tarjetas, ayudas, etiquetas y botones', () => {
  const papeles = {
    'var(--kme-t-seccion)': [['identidad.css', '.perfil > h2'], ['identidad.css', '.tesoros > h2'], ['identidad.css', '.tu-decides h2'], ['connect-ac.css', '.connect--ac .muro__titulo'], ['connect-ac.css', '.compositor__titulo'], ['escenario.css', '.escenario__subtitulo'], ['kme-muestras.css', '.panel-editor>h2']],
    'var(--kme-t-tarjeta)': [['identidad.css', '.perfil__tarjeta > h3'], ['identidad.css', '.tesoro__nombre'], ['identidad.css', '.tu-decides__titulo'], ['escenario.css', '.reto-tarjeta__titulo'], ['escenario.css', '.final__titulo'], ['estilos.css', '.sellos-lista__nombre']],
    // La ayuda de «Canjear Kpopis» se quitó el 1/12 (la autora: repetía la nota de arriba); en su lugar,
    // la de la bienvenida de Mi K-ME (D129). Cambiado con permiso de la autora (E0150).
    'var(--kme-t-ayuda)': [['mi-kme-personal.css', '.mi-kme--personal .perfil__ayuda'], ['connect-ac.css', '.compositor__ayuda'], ['identidad.css', '.lupa__ayuda']],
    'var(--kme-t-etiqueta)': [['escenario.css', '.etiqueta'], ['identidad.css', '.tesoro__clase'], ['estilos.css', '.mensaje-publicado__tipo'], ['kme-muestras.css', '.eyebrow']],
    'var(--kme-t-boton)': [['identidad.css', '.boton']],
  };
  for (const [valor, lista] of Object.entries(papeles)) {
    // El valor de la escala escrito tal cual también vale (lo llevaba así la ayuda de «Canjear Kpopis»,
    // quitada el 1/12: «.85rem»).
    const literal = variable(APP['estilos.css'], /var\((--[\w-]+)\)/.exec(valor)[1]);
    for (const [hoja, selector] of lista) {
      const css = hoja === 'kme-muestras.css' ? EDITOR : APP[hoja];
      assert.ok([valor, literal].includes(tamano(css, selector)), `${hoja} · ${selector}: ${tamano(css, selector)} (se esperaba ${valor})`);
    }
  }
});

test('3. Nada de letra diminuta: ningún texto de la interfaz baja del tamaño de etiqueta (0,8 rem)', () => {
  // Solo se libran los adornos: los ::before y ::after, los de .luz-adornos (aria-hidden) y los rótulos
  // del marco de la vista previa del editor («ASÍ VA TU CREACIÓN», «K-ME ORIGINAL»), que son dibujo.
  const adorno = /::?(before|after)|luz-adornos|cabecera-photocard|rotulo-escenario/;
  const pequeno = (v) => {
    if (/^var\(--kme-t-/.test(v) || /^clamp\(/.test(v)) return false;
    const n = parseFloat(v);
    return (/rem$/.test(v) && n < 0.8) || (/px$/.test(v) && n < 12.8) || (/(^|[^r])em$/.test(v) && n < 0.8);
  };
  for (const [hoja, css] of [...Object.entries(APP), ['kme-muestras.css', EDITOR]]) {
    for (const [selector, cuerpo] of reglas(css)) {
      if (adorno.test(selector)) continue;
      for (const valor of declaracion(cuerpo, 'font-size')) assert.ok(!pequeno(valor), `${hoja} · ${selector}: ${valor}`);
    }
  }
});

test('5. La letra manuscrita, solo en los adornos del editor («muy tú.» y «Aquí se viene a crear.»), sin Comic Sans ni «cursive»', () => {
  assert.equal(variable(EDITOR, '--kme-fuente-mano'), '"Segoe Print", "Bradley Hand", var(--kme-fuente)', 'si no hay Segoe Print ni Bradley Hand, la común');
  const conMano = reglas(EDITOR).filter(([, c]) => declaracion(c, 'font-family').includes('var(--kme-fuente-mano)')).map(([s]) => s);
  assert.deepEqual([...new Set(conMano)].sort(), ['.nota-taller', 'h1>span'], 'solo el acento del título y la nota del taller');
  for (const [hoja, css] of [...Object.entries(APP), ['kme-muestras.css', EDITOR], ['kme-muestras-app.css', EDITOR_APP]]) {
    assert.doesNotMatch(css, /Comic Sans|cursive/i, hoja);
  }
  // «Empieza por aquí ↘» es una instrucción: va con la letra común.
  const empieza = reglas(EDITOR).filter(([s]) => s.includes('.bases-bloque>.microtitulo')).flatMap(([, c]) => declaracion(c, 'font-family'));
  assert.ok(empieza.every((v) => v !== 'var(--kme-fuente-mano)'), '«Empieza por aquí», con la letra común');
  // Los dos adornos manuscritos no son instrucciones: el lector de pantalla los lee como parte del título o como lema.
  const html = leer('../src/views/avatar-editor.ejs');
  assert.match(html, /<h1>Hazlo <span>muy tú\.<\/span><\/h1>/);
  assert.match(html, /<p class="nota-taller">Aquí se viene<br>a crear\.<\/p>/);
});

test('6. Las creaciones guardadas conservan su letra: el hangul y el alias de los sellos, y el PDF de la photocard', () => {
  const sello = leer('../src/services/selloDibujo.js');
  assert.ok(sello.includes(`const FUENTE_HANGUL = "'Malgun Gothic', 'Apple SD Gothic Neo', 'Noto Sans KR', 'Noto Sans CJK KR', sans-serif";`));
  assert.ok(sello.includes(`const FUENTE_ALIAS = "'Segoe UI', system-ui, -apple-system, Roboto, sans-serif";`));
  assert.match(leer('../public/js/kme-photocard.js'), /\/BaseFont \/Helvetica/);
  assert.match(leer('../../editor-avatar/editor-avatar/js/kme-impresion.js'), /\/BaseFont \/Helvetica/);
});
