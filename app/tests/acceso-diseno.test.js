// LAS PANTALLAS DE ACCESO (D149, E0159): Entrar, Crear tu cuenta, Recuperar acceso y Guarda tu código, con el
// diseño aprobado (la foto del concierto, el velo, el logo de siempre y el lema una vez al pie), según las
// referencias de la autora (acceso-recuperacion-propuesta-02dic, fuera del proyecto):
// - el logo, a 240 px en el ordenador (220 en portátiles bajos; 85 px de alto en el móvil), con su proporción;
// - campos de 48 px (44 en el móvil) con letra de 16 px; ninguna ayuda por debajo de 0,8 rem;
// - Entrar: «¿Has olvidado tu usuario o contraseña?» y «Crear cuenta», secundaria;
// - Registro: «Crear tu cuenta», las dos parejas de campos de siempre y el aviso «Tu acceso, protegido»;
// - Guarda tu código: Copiar y Descargar (con JavaScript, en un archivo aparte), y sin JavaScript, el código se
//   puede seleccionar. Nada de scripts en la vista ni de guardarlo en el navegador.
// No necesitan base de datos.  Desde app/:  npm test

import { test } from 'node:test';
import assert from 'node:assert/strict';
import ejs from 'ejs';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const pintar = (vista, datos = {}) => ejs.renderFile(fileURLToPath(new URL(`../src/views/${vista}.ejs`, import.meta.url)),
  { titulo: 'K-ME', csrfToken: 'ficticio', error: null, aliasSesion: null, ...datos });
const leer = (ruta) => readFile(new URL(ruta, import.meta.url), 'utf8');
const sinComentarios = (css) => css.replace(/\/\*[\s\S]*?\*\//g, '');
const FONDO = '<picture class="acceso__fondo" aria-hidden="true">';
const LOGO = '<img src="/img/logo-kme.svg" alt="K-ME" width="279" height="400">';
const CODIGO = 'ABCDE-FGHJK-MNPQR-STVWX-YZ012-34567';

test('1. Entrar: «¿Has olvidado tu usuario o contraseña?» tras «Entrar» y antes de «Crear cuenta», que sigue como acción secundaria', async () => {
  const html = await pintar('entrar');
  const campos = /<div class="entrada-campos">([\s\S]*?)<!-- fin campos -->/.exec(html)?.[1] ?? '';
  const orden = ['<button type="submit" class="boton">Entrar</button>', '<a class="recuperar-enlace" href="/recuperar">¿Has olvidado tu usuario o contraseña?</a>',
    '<a class="registro-acceso__crear" href="/registro">Crear cuenta</a>'];
  let desde = -1;
  for (const pieza of orden) { const i = campos.indexOf(pieza); assert.ok(i > desde, pieza); desde = i; }
});

test('2. Crear tu cuenta: el diseño de Entrar (foto, logo, lema al pie), las dos parejas de siempre y el aviso «Tu acceso, protegido»', async () => {
  const html = await pintar('registro');
  assert.ok(html.includes(FONDO), 'la foto del concierto, como en Entrar');
  assert.match(html, /<link rel="stylesheet" href="\/css\/entrada\.css">/);
  assert.match(html, /<section class="tarjeta tarjeta--entrada acceso acceso--registro" aria-labelledby="titulo-registro">/);
  const marca = /<div class="entrada-marca">([\s\S]*?)<\/div>/.exec(html)?.[1] ?? '';
  assert.ok(marca.includes(LOGO), 'el logo de siempre');
  assert.doesNotMatch(marca, /lema-marca/, 'el lema, al pie y no debajo del logo');
  assert.match(html, /<h1 id="titulo-registro">Crear tu cuenta<\/h1>/);
  for (const [id, etiqueta] of [['usuario', 'Usuario'], ['alias', 'Alias público'], ['password', 'Contraseña'], ['password_repetida', 'Repetir contraseña']]) {
    assert.match(html, new RegExp(`<label for="${id}">${etiqueta}</label>`), etiqueta);
    assert.match(html, new RegExp(`<input id="${id}" name="${id}"`), id);
  }
  const nota = /<div class="seguridad-nota"[^>]*>([\s\S]*?)<\/div>/.exec(html)?.[1] ?? '';
  assert.match(nota, /<strong>Tu acceso, protegido<\/strong>/);
  assert.match(nota, /Al terminar recibirás un código para recuperar tu cuenta sin correo\. Guárdalo en un lugar seguro\./);
  assert.ok(html.indexOf('class="seguridad-nota"') < html.indexOf('>Crear cuenta</button>'), 'el aviso, antes de crear');
  assert.match(html, /<a class="recuperar-enlace" href="\/entrar">¿Ya tienes cuenta\? Entrar<\/a>/);
  const pie = /<footer class="pie[^"]*">([\s\S]*?)<\/footer>/.exec(html)?.[1] ?? '';
  assert.match(pie, /class="lema-marca lema-marca--pie"/);
  assert.equal((html.replace(/<[^>]+>/g, '').match(/Sin fan no hay idol\./g) ?? []).length, 1);
});

test('3. Recuperar acceso: alias público y código, con el mismo diseño y la vuelta a Entrar', async () => {
  const html = await pintar('recuperar');
  assert.ok(html.includes(FONDO) && html.includes(LOGO));
  assert.match(html, /<h1 id="titulo-recuperar">Recuperar acceso<\/h1>/);
  assert.match(html, /Vuelve a tu cuenta sin correo\./);
  assert.match(html, /<form method="post" action="\/recuperar" class="formulario">\s*<input type="hidden" name="_csrf" value="ficticio">/);
  assert.match(html, /<label for="alias">Tu alias público<\/label>/);
  assert.match(html, /<input id="alias" name="alias" type="text" required minlength="3" maxlength="30"[^>]*autocomplete="off"/);
  assert.match(html, /<label for="codigo">Código de recuperación<\/label>/);
  assert.match(html, /<input id="codigo" name="codigo" type="text" required[^>]*autocomplete="off"[^>]*spellcheck="false"/);
  assert.match(html, /<button type="submit" class="boton">Verificar mi código<\/button>/);
  assert.match(html, /<a class="recuperar-enlace" href="\/entrar"><span aria-hidden="true">←<\/span> Volver a entrar<\/a>/);
});

test('4. Guarda tu código: el código, Copiar y Descargar (con JavaScript, en su archivo), la advertencia y la salida', async () => {
  const html = await pintar('codigo-recuperacion', { codigo: CODIGO, alias: 'fan_muestra', contexto: 'registro' });
  assert.ok(html.includes(FONDO) && html.includes(LOGO));
  assert.match(html, /<h1 id="titulo-codigo">Guarda tu código<\/h1>/);
  assert.match(html, new RegExp(`<strong class="codigo__valor" id="codigo-valor">${CODIGO}</strong>`));
  assert.match(html, /<button type="button" class="boton boton--secundario" data-copiar hidden>Copiar código<\/button>/);
  assert.match(html, /<button type="button" class="boton boton--secundario" data-descargar data-alias="fan_muestra" hidden>Descargar<\/button>/);
  assert.match(html, /<p class="codigo__estado" role="status" data-codigo-estado><\/p>/);
  assert.match(html, /Guárdalo en un lugar seguro\. Si pierdes la contraseña y este código, no podremos recuperar tu cuenta\./);
  assert.match(html, /<a class="boton codigo__seguir" href="\/entrar\?registro=1">Ya lo he guardado · Ir a entrar<\/a>/);
  assert.match(html, /<script src="\/js\/codigo-recuperacion\.js" defer><\/script>/);
  assert.doesNotMatch(html, /onclick|<script>(?!<\/script>)|<script(?![^>]*\bsrc=)/, 'nada de scripts en la vista');
});

test('5. Los estilos: logo de 279/260/85 px, centrado con todo el bloque (del título al final), formulario de 800 px con el logo, campos y botones de 44 px con letra de 16 px y ninguna ayuda por debajo de 0,8 rem; sin cortar nada', async () => {
  const css = sinComentarios(await leer('../public/css/entrada.css'));
  // E0160 (la autora): el logo, algo más grande y centrado con todo el bloque, no solo con los campos.
  assert.match(css, /@media \(min-width: 960px\) \{[\s\S]*?\.acceso \.entrada-marca img \{[^}]*width: 279px;/);
  assert.match(css, /@media \(min-width: 960px\) and \(max-height: 760px\) \{[\s\S]*?\.acceso \.entrada-marca img \{[^}]*width: 260px;/);
  assert.match(css, /@media \(min-width: 960px\) \{[\s\S]*?\.acceso \.entrada-marca \{[^}]*grid-row: 1 \/ -1;[^}]*align-self: center;/);
  assert.match(css, /@media \(max-width: 959px\) \{[\s\S]*?\.acceso \.entrada-marca img \{[^}]*height: 85px;/);
  // E0160 (la autora): el formulario, más estrecho (800 px con el logo, antes 880) y los recuadros más bajos:
  // campos y botones de 44 px en todas partes, nunca menos (el mínimo cómodo para pulsar), con la letra de 16 px.
  assert.match(css, /@media \(min-width: 960px\) \{[\s\S]*?--ancho: min\(800px, calc\(80vw - 2\.5rem\)\);/);
  assert.match(css, /\.acceso \.formulario input:not\(\[type="checkbox"\]\) \{[^}]*min-height: 44px;[^}]*font-size: 1rem;/);
  assert.match(css, /\.acceso \.formulario \.boton \{[^}]*min-height: 44px;/);
  for (const m of css.matchAll(/min-height:\s*(\d+)px/g)) assert.ok(Number(m[1]) >= 44, `min-height ${m[1]}px`);
  for (const m of css.matchAll(/font-size:\s*([\d.]+)rem/g)) assert.ok(Number(m[1]) >= 0.8, `font-size ${m[1]}rem`);
  // Sin recortar para que quepa: el único overflow oculto es el de la capa decorativa de la foto.
  for (const m of css.matchAll(/([^{}]+)\{([^{}]*overflow:\s*hidden[^{}]*)\}/g)) assert.equal(m[1].trim(), '.acceso__fondo', `sin recortar: ${m[1].trim()}`);
});

test('6. El JavaScript de Copiar y Descargar: portapapeles con alternativa, archivo de texto, sin guardar nada en el navegador', async () => {
  const js = await leer('../public/js/codigo-recuperacion.js');
  assert.match(js, /navigator\.clipboard/);
  assert.match(js, /getSelection\(\)/, 'si no hay portapapeles, se selecciona el código');
  assert.match(js, /new Blob\(/);
  assert.match(js, /\.download = /);
  assert.doesNotMatch(js, /localStorage|sessionStorage|console\.|innerHTML|fetch\(/);
});

test('7. Las rutas: recuperar con límite y CSRF; Mi cuenta con sesión, límite y CSRF', async () => {
  const rutas = await leer('../src/routes/index.js');
  assert.match(rutas, /rutas\.get\('\/recuperar', mostrarRecuperar\)/);
  assert.match(rutas, /rutas\.post\('\/recuperar', limiteRecuperar, comprobarCsrf, procesarRecuperar\)/);
  assert.match(rutas, /rutas\.get\('\/recuperar\/acceso', mostrarAccesoRecuperado\)/);
  assert.match(rutas, /rutas\.post\('\/recuperar\/acceso', comprobarCsrf, completarRecuperacion\)/);
  assert.match(rutas, /rutas\.get\('\/mi-cuenta', requiereSesion, mostrarCuenta\)/);
  assert.match(rutas, /rutas\.post\('\/mi-cuenta\/contrasena', requiereSesion, limiteCuenta, comprobarCsrf, cambiarContrasena\)/);
  assert.match(rutas, /rutas\.post\('\/mi-cuenta\/codigo', requiereSesion, limiteCuenta, comprobarCsrf, nuevoCodigo\)/);
});

test('8. «Crear cuenta», con el ratón encima o el foco del teclado: las comillas del logo a los lados y el botón blanco con el filo fucsia, sin mover nada', async () => {
  // E0160 (la autora): el estado «encima» apenas se notaba.
  const css = sinComentarios(await leer('../public/css/entrada.css'));
  const bloque = /@media \(hover: hover\) \{([\s\S]*?)\n\}/.exec(css)?.[1] ?? '';
  assert.ok(bloque.includes('.registro-acceso__crear'), 'solo donde hay ratón: en una pantalla táctil, «Crear cuenta» sigue como estaba');
  // Las comillas: las del logo (los archivos de la pestaña actual), fuera del botón y ocultas en reposo.
  assert.match(bloque, /\.acceso \.registro-acceso__crear::before \{[^}]*right: calc\(100% \+ [^)]+\);[^}]*url\('\/img\/menu\/comilla-izquierda\.svg'\)/);
  assert.match(bloque, /\.acceso \.registro-acceso__crear::after \{[^}]*left: calc\(100% \+ [^)]+\);[^}]*url\('\/img\/menu\/comilla-derecha\.svg'\)/);
  assert.match(bloque, /\.acceso \.registro-acceso__crear::before,\s*\.acceso \.registro-acceso__crear::after \{[^}]*position: absolute;[^}]*opacity: 0;[^}]*pointer-events: none;/);
  // Su sitio está reservado siempre (margen), así que al aparecer no empujan nada.
  assert.match(bloque, /\.acceso \.registro-acceso__crear \{[^}]*position: relative;[^}]*margin-inline: [\d.]+rem;/);
  // Con el ratón y con el foco, lo mismo: se ven las comillas y el botón cambia de verdad.
  assert.match(bloque, /\.acceso \.registro-acceso__crear:hover,\s*\.acceso \.registro-acceso__crear:focus-visible \{[^}]*background: #fff;[^}]*border-color: #e83475;[^}]*box-shadow: 0 3px 0 #e83475;/);
  assert.match(bloque, /\.acceso \.registro-acceso__crear:hover::before, \.acceso \.registro-acceso__crear:hover::after,\s*\.acceso \.registro-acceso__crear:focus-visible::before, \.acceso \.registro-acceso__crear:focus-visible::after \{[^}]*opacity: 1;/);
  // El movimiento, solo si la persona no ha pedido menos movimiento.
  const sinMovimiento = bloque.replace(/@media \(prefers-reduced-motion: no-preference\) \{[^}]*\}\s*\}/g, '');
  assert.doesNotMatch(sinMovimiento, /transition|animation/, 'transiciones solo con prefers-reduced-motion: no-preference');
  // Con la letra grande en un móvil estrecho, el botón ocupa la columna sin salirse por los márgenes.
  assert.match(css, /@media \(max-width: 22em\) \{[\s\S]*?\.acceso \.registro-acceso__crear \{[^}]*align-self: stretch;/);
});
