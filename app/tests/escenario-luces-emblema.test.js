// Propuesta B de Mi escenario (aceptada por la autora el 2/12/2026):
// 1) la foto de «Luces que nos unen» es el público con las manos en corazón, un WebP por dispositivo;
// 2) junto al título, el emblema de K-ME Connect original, sobre su propia base circular blanca y solo de adorno.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile, access } from 'node:fs/promises';
import crypto from 'node:crypto';
import ejs from 'ejs';
import { fileURLToPath } from 'node:url';

const url = (p) => new URL(p, import.meta.url);
const leer = (p) => readFile(url(p), 'utf8');
const huella = async (p) => crypto.createHash('sha256').update(await readFile(url(p))).digest('hex');
const existe = (p) => access(url(p)).then(() => true, () => false);
const pintar = async () => ejs.render(await leer('../src/views/escenario.ejs'), {
  titulo: 'Mi escenario', aliasSesion: 'fan_prueba', csrfToken: 'ficticio',
  seccionActual: 'escenario', tarjetas: [], encuentros: [],
}, { filename: fileURLToPath(url('../src/views/escenario.ejs')) });
const sinComentarios = (css) => css.replace(/\/\*[\s\S]*?\*\//g, '');
const hoja = async () => sinComentarios(await leer('../public/css/escenario-portada.css'));

test('Luces que nos unen enseña el público con el corazón: un WebP para el ordenador y otro para el móvil', async () => {
  const html = await pintar();
  const foto = /<section class="acceso-escenario acceso-escenario--musica"[\s\S]*?<picture>([\s\S]*?)<\/picture>/.exec(html)[1];
  assert.match(foto, /<source media="\(max-width: 600px\)" srcset="\/img\/mi-escenario\/luces-corazon-mobile\.webp" width="960" height="480">/);
  assert.match(foto, /<img class="acceso-escenario__foto" src="\/img\/mi-escenario\/luces-corazon-desktop\.webp" alt="" width="1440" height="480">/);
  assert.doesNotMatch(html, /musica-(desktop|mobile)/, 'ni rastro de la foto anterior');
  // El resto de la tarjeta no cambia.
  assert.match(html, /<h2 id="titulo-musica">Luces que nos unen<\/h2>/);
  assert.match(html, /Elige un grupo, disfruta una actuación y comparte lo que sientes\./);
  assert.match(html, /<a class="boton" href="\/escenario\/encuentros\/luces-que-nos-unen-001">[\s\S]*?Ver grupos y vídeos[\s\S]*?<\/a>/);
});

test('Las fotos son las preparadas, ligeras, con su fuente fuera de public y sin las antiguas', async () => {
  const recursos = {
    'luces-corazon-desktop.webp': 'aa3ed4e611067505acef38238dddaa8c7f93ccad7ea66d28c3ec175b55b46e80',
    'luces-corazon-mobile.webp': '852305e200fd0d96b0074a75959ea547477f47a6b31bac1dd376429460e79117',
  };
  for (const [nombre, sha] of Object.entries(recursos)) {
    const b = await readFile(url(`../public/img/mi-escenario/${nombre}`));
    assert.equal(b.subarray(8, 12).toString(), 'WEBP', nombre);
    assert.equal(crypto.createHash('sha256').update(b).digest('hex'), sha, nombre);
    assert.ok(b.length < 65_000, nombre);
  }
  assert.equal(await huella('../assets/mi-escenario/luces-publico-corazon.png'), '88767fcf9a324a51aa146ee0423b1cbfadab636ce7634883394b9255545a6d31', 'la fuente, tal cual');
  for (const vieja of ['musica-desktop.webp', 'musica-mobile.webp']) {
    assert.equal(await existe(`../public/img/mi-escenario/${vieja}`), false, `${vieja}, retirada`);
  }
});

test('El encuadre de la foto depende del dispositivo, sin deformarla y con la altura de siempre', async () => {
  const css = await hoja();
  assert.match(css, /\.acceso-escenario__foto \{[^}]*height: 230px;[^}]*object-fit: cover;[^}]*object-position: 55% 45%;/);
  assert.match(css, /@media \(max-width: 600px\) \{[^@]*\.acceso-escenario__foto \{ object-position: 50% 30%; \}/);
  assert.match(css, /@media \(max-width: 480px\) \{[^@]*\.acceso-escenario__foto \{ height: 174px; \}/);
});

test('Junto al título, el emblema de K-ME Connect original y de adorno: ni enlace ni texto', async () => {
  const html = await pintar();
  const cabecera = /<header class="titulo-pantalla">([\s\S]*?)<\/header>/.exec(html)[1];
  assert.match(cabecera, /^\s*<h1 id="titulo-escenario">Mi escenario<\/h1>\s*<span class="emblema-connect" aria-hidden="true"><img src="\/img\/logo-connect\.svg" alt="" width="158" height="164"><\/span>\s*$/);
  assert.doesNotMatch(cabecera, /<a\b|<button\b/);
  assert.equal(await huella('../public/img/logo-connect.svg'), await huella('../../K-ME-logos-revisados-v1.1/K-ME-logos-revisados-v1.1/01-logo-connect/K-ME-connect.svg'), 'el SVG, byte a byte el original');
  assert.match(html, /src="\/img\/logo-kme\.svg"/, 'el logo de la cabecera no cambia');
});

// Desde E0165 (con permiso de la autora): el acabado del emblema es la clase común .emblema-connect de
// identidad.css, también en Connect (su prueba, connect-emblema). Aquí, solo la colocación junto al título.
test('El emblema va a la derecha del título, con 18 px de separación (14 en el móvil)', async () => {
  const css = await hoja();
  assert.match(css, /\.portada-escenario \.titulo-pantalla \{[^}]*display: flex;[^}]*flex-wrap: wrap;[^}]*align-items: center;[^}]*gap: 18px;/);
  assert.match(css, /\.contenido \.portada-escenario h1 \{[^}]*flex: 0 0 auto;[^}]*max-width: 100%;/, 'el título no se parte para hacer sitio al emblema');
  assert.match(css, /@media \(max-width: 480px\) \{[^@]*\.portada-escenario \.titulo-pantalla \{[^}]*gap: 14px;/);
  assert.doesNotMatch(css, /emblema/, 'sin una copia del acabado del emblema en esta hoja');
});
