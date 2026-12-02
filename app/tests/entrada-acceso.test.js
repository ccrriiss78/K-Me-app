// «ENTRAR EN K-ME», la pantalla definitiva (encargo de la autora del 30/11; E0127, D127):
// - La fotografía del concierto (recursos de la entrega V2), servida aparte de los controles: una sola
//   variante según el dispositivo (<picture>: WebP de escritorio o de móvil), nunca el PNG original, sin
//   base64 y con caché propia. Encima, el logo, el título, el formulario, el registro y el lema como
//   elementos reales de la web.
// - El orden: título; Usuario; Contraseña; «Mantener sesión abierta» y su ayuda; «Entrar»; y la zona
//   oscura «¿No tienes cuenta?» con «Crear cuenta». El formulario (method, action, campos, _csrf) no cambia.
// - El lema «Sin fan no hay idol.», una sola vez, al pie; el pie compartido ya no dice «cuentas ficticias».
// Necesitan app/.env.local (las de la página). Ejecutar desde app/:  npm test

import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';

const leer = (ruta) => readFileSync(new URL(ruta, import.meta.url));
const ENTRADA = '../public/img/entrada/';
// El PNG original solo se guarda como fuente: fuera de public/, para que la app no lo sirva (E0128).
const ORIGINAL = '../assets/entrada/fondo-concierto.png';
const sinComentarios = (css) => css.replace(/\/\*[\s\S]*?\*\//g, '');

// Ancho y alto de un WebP (con trozo VP8X, VP8 con pérdida o VP8L sin pérdida).
function medidasWebp(b) {
  assert.equal(b.subarray(0, 4).toString('latin1'), 'RIFF');
  assert.equal(b.subarray(8, 12).toString('latin1'), 'WEBP');
  const trozo = b.subarray(12, 16).toString('latin1');
  if (trozo === 'VP8X') return [1 + b.readUIntLE(24, 3), 1 + b.readUIntLE(27, 3)];
  if (trozo === 'VP8 ') return [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff];
  if (trozo === 'VP8L') { const v = b.readUInt32LE(21); return [1 + (v & 0x3fff), 1 + ((v >> 14) & 0x3fff)]; }
  throw new Error(`WebP desconocido: ${trozo}`);
}

test('el fondo: el PNG original tal cual (fuente, fuera de public/) y dos WebP para servir, sin ampliar y ligeros', () => {
  assert.equal(existsSync(new URL(`${ENTRADA}fondo-concierto.png`, import.meta.url)), false, 'el original no está entre lo que se sirve');
  const png = leer(ORIGINAL);
  assert.equal(crypto.createHash('sha256').update(png).digest('hex'), '93b85dc2ec91febf59fb5102d71229e0a47f164b26de3dad3fc5dd5b14b97562', 'el PNG de la entrega V2, sin recomprimir');
  assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [1536, 1024]);
  const escritorio = leer(`${ENTRADA}fondo-concierto-desktop.webp`);
  const movil = leer(`${ENTRADA}fondo-concierto-mobile.webp`);
  assert.deepEqual(medidasWebp(escritorio), [1536, 1024], 'escritorio: la foto entera, sin ampliar');
  const [anchoM, altoM] = medidasWebp(movil);
  assert.ok(altoM <= 1024 && anchoM < altoM, `móvil: un recorte vertical, sin ampliar (${anchoM} × ${altoM})`);
  assert.ok(escritorio.length < 520 * 1024, `escritorio, ligero (${Math.round(escritorio.length / 1024)} KB)`);
  assert.ok(movil.length < 220 * 1024 && movil.length < escritorio.length, `móvil, más ligero (${Math.round(movil.length / 1024)} KB)`);
});

test('el logo de la entrada es el de siempre, sin tocar', () => {
  assert.equal(crypto.createHash('sha256').update(leer('../public/img/logo-kme.svg')).digest('hex').slice(0, 20), '1859e5a7cbb618ef380c');
});

test('los estilos de la entrada: solo en su hoja, acotados a la pantalla, en rem y sin !important ni base64', () => {
  const css = sinComentarios(String(leer('../public/css/entrada.css')));
  assert.doesNotMatch(css, /!important/);
  assert.doesNotMatch(css, /data:image|base64|fondo-concierto\.png/, 'ni la imagen incrustada ni el PNG original');
  for (const [, selector] of css.matchAll(/(?:^|[{}])([^{}]+)\{/g)) {
    if (selector.trim().startsWith('@')) continue; // @media: no es un selector
    for (const s of selector.split(',')) assert.match(s.trim(), /^(\.acceso|\.pie--acceso|html:has\(\.acceso\))/, `acotado a la entrada: «${s.trim()}»`);
  }
  for (const [, valor] of css.matchAll(/font-size:\s*([^;}]+)/g)) assert.doesNotMatch(valor, /\d+px/, `la letra en rem (crece con la del navegador): ${valor}`);
  assert.match(css, /\.acceso__fondo\s*\{[^}]*background-color:/, 'un color de respaldo mientras carga la foto');
});

let servidor, base, cerrarPool;
const hayConfiguracion = () => ['PGHOST', 'PGDATABASE', 'PGUSER', 'PGPASSWORD', 'SESSION_SECRET'].every((k) => process.env[k] && !process.env[k].startsWith('CAMBIAR_POR'));
before(async () => {
  if (!hayConfiguracion()) return;
  const { crearApp } = await import('../src/app.js');
  ({ cerrarPool } = await import('../src/config/db.js'));
  const { app } = crearApp();
  await new Promise((ok) => { servidor = app.listen(0, '127.0.0.1', ok); });
  base = `http://127.0.0.1:${servidor.address().port}`;
});
after(async () => {
  if (!servidor) return;
  try { await new Promise((ok) => servidor.close(ok)); } finally { await cerrarPool(); }
});
const pedir = async (ruta, opciones = {}) => {
  const res = await fetch(base + ruta, { redirect: 'manual', ...opciones });
  return { estado: res.status, html: await res.text(), cabeceras: res.headers };
};
const texto = (html) => html.replace(/<(script|style|svg)[\s\S]*?<\/\1>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');

test('Entrar en K-ME (pantalla definitiva)', { skip: !hayConfiguracion() && 'falta app/.env.local' }, async (t) => {
  await t.test('el fondo: una <picture> decorativa con la variante de escritorio o la de móvil (nunca el PNG)', async () => {
    const { estado, html } = await pedir('/entrar');
    assert.equal(estado, 200);
    const fondo = /<picture class="acceso__fondo" aria-hidden="true">[\s\S]*?<\/picture>/.exec(html)?.[0] ?? '';
    assert.ok(fondo, 'hay una <picture> de fondo, decorativa');
    assert.match(fondo, /<source media="\(min-width: 960px\)" srcset="\/img\/entrada\/fondo-concierto-desktop\.webp" type="image\/webp" width="1536" height="1024">/);
    assert.match(fondo, /<img src="\/img\/entrada\/fondo-concierto-mobile\.webp" alt="" width="768" height="1024" decoding="async" fetchpriority="high">/);
    assert.doesNotMatch(html, /fondo-concierto\.png|data:image|base64,/, 'ni el PNG original ni imágenes incrustadas');
    assert.doesNotMatch(html, /<link[^>]*rel="preload"/, 'sin precargas que bajen la variante que no toca');
    assert.match(html, /<link rel="stylesheet" href="\/css\/entrada\.css">/);
    // Desde D149 (E0159, con permiso de la autora), «Crear cuenta» comparte este diseño: la misma hoja y la misma
    // <picture> de fondo, con las mismas reglas de descarga.
    const registro = (await pedir('/registro')).html;
    assert.match(registro, /<link rel="stylesheet" href="\/css\/entrada\.css">/, '«Crear cuenta» usa la hoja de Entrar');
    assert.ok(registro.includes(fondo), '«Crear cuenta» lleva la misma <picture> de fondo que Entrar');
    assert.doesNotMatch(registro, /fondo-concierto\.png|data:image|base64,|<link[^>]*rel="preload"/, '«Crear cuenta», sin el PNG, imágenes incrustadas ni precargas');
  });

  await t.test('las imágenes del fondo se sirven desde la app, con su tipo y una semana de caché', async () => {
    for (const nombre of ['fondo-concierto-desktop.webp', 'fondo-concierto-mobile.webp']) {
      const res = await fetch(`${base}/img/entrada/${nombre}`);
      assert.equal(res.status, 200, nombre);
      assert.equal(res.headers.get('content-type'), 'image/webp', nombre);
      assert.match(res.headers.get('cache-control') ?? '', /max-age=604800/, `${nombre}: caché de 7 días`);
      await res.arrayBuffer();
    }
    // El original (en app/assets/) no se puede pedir desde el navegador.
    for (const ruta of ['/img/entrada/fondo-concierto.png', '/assets/entrada/fondo-concierto.png']) {
      const res = await fetch(base + ruta);
      assert.equal(res.status, 404, `${ruta}: no se sirve`);
      await res.arrayBuffer();
    }
  });

  await t.test('el logo grande (400 px de alto, con su proporción) en la marca, antes del título y sin lema debajo', async () => {
    const { html } = await pedir('/entrar');
    const marca = /<div class="entrada-marca">([\s\S]*?)<\/div>/.exec(html)?.[1] ?? '';
    assert.match(marca, /<img src="\/img\/logo-kme\.svg" alt="K-ME" width="279" height="400">/);
    assert.doesNotMatch(marca, /lema-marca|Sin <strong>fan/, 'el lema no va debajo del logo');
    assert.ok(html.indexOf('entrada-marca') < html.indexOf('<h1 id="titulo-entrar">Entrar en K-ME</h1>'));
  });

  await t.test('el orden: título; Usuario, Contraseña, mantener sesión y su ayuda, Entrar; y el registro como botón secundario', async () => {
    const { html } = await pedir('/entrar');
    const campos = /<div class="entrada-campos">([\s\S]*?)<!-- fin campos -->/.exec(html)?.[1] ?? '';
    const orden = ['<label for="usuario">Usuario</label>', '<label for="password">Contraseña</label>', 'Mantener sesión abierta',
      'Sin marcar, la sesión se cierra tras 24 h sin usar K-ME; marcada, tras 7 días. No la marques en un ordenador compartido.',
      '<button type="submit" class="boton">Entrar</button>', '<span>¿No tienes cuenta?</span>', '<a class="registro-acceso__crear" href="/registro">Crear cuenta</a>'];
    let desde = -1;
    for (const pieza of orden) { const i = campos.indexOf(pieza); assert.ok(i > desde, `en su sitio: ${pieza.slice(0, 40)}`); desde = i; }
    assert.match(campos, /<p class="registro-acceso">/);
    // El formulario, como siempre.
    assert.match(campos, /<form method="post" action="\/entrar" class="formulario">\s*<input type="hidden" name="_csrf" value="[a-f0-9]+">/);
    for (const campo of ['name="usuario" type="text" required minlength="3" maxlength="30"', 'name="password" type="password" required minlength="12" maxlength="128" autocomplete="current-password"', 'name="mantener_sesion" type="checkbox" value="1" aria-describedby="ayuda-mantener"']) assert.ok(campos.includes(campo), campo);
  });

  await t.test('los avisos van con el título, fuera del bloque que centra el logo; los errores, escapados y sin pistas', async () => {
    const primera = await pedir('/entrar');
    const cookie = (primera.cabeceras.get('set-cookie') ?? '').split(';')[0];
    const token = /name="_csrf" value="([a-f0-9]+)"/.exec(primera.html)[1];
    const malo = await pedir('/entrar', { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded', cookie }, body: new URLSearchParams({ _csrf: token, usuario: 'nadie_x', password: 'x'.repeat(12) }).toString() });
    assert.equal(malo.estado, 401);
    assert.match(malo.html, /<div class="acceso__avisos">\s*<p class="aviso aviso--error" role="alert">Los datos introducidos no son válidos\.<\/p>\s*<\/div>/);
    assert.ok(malo.html.indexOf('acceso__avisos') < malo.html.indexOf('<div class="entrada-campos">'), 'antes de los campos');
    assert.ok(malo.html.indexOf('<h1 id="titulo-entrar">') < malo.html.indexOf('acceso__avisos'), 'después del título');
    assert.doesNotMatch(malo.html, /value="nadie_x"/, 'el formulario no se rellena con lo escrito (D022)');
  });

  await t.test('el lema, una sola vez, al pie y con sus rayitas; el pie ya no dice «cuentas ficticias de prueba»', async () => {
    const { html } = await pedir('/entrar');
    assert.match(html, /<footer class="pie pie--acceso">\s*<p class="lema-marca lema-marca--pie">Sin <strong>fan<\/strong> no hay <strong>idol<\/strong>\.<\/p>\s*<\/footer>/);
    assert.equal(html.replace(/<[^>]+>/g, '').match(/Sin fan no hay idol\./g)?.length, 1, 'una sola vez');
    for (const ruta of ['/entrar', '/registro', '/esta-pagina-no-existe']) {
      assert.doesNotMatch(texto((await pedir(ruta)).html), /cuentas ficticias|fase 1/, `${ruta}: sin el aviso de pruebas`);
    }
    const otra = (await pedir('/esta-pagina-no-existe')).html;
    assert.match(otra, /<footer class="pie pie--marca">\s*<p class="lema-marca lema-marca--pie">Sin <strong>fan<\/strong> no hay <strong>idol<\/strong>\.<\/p>\s*<\/footer>/, 'las demás páginas comparten el lema de marca');
  });
});
