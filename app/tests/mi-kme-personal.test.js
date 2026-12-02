// «Mi K-ME» definitiva: la versión H con perfil y el estado vacío I, los dos aprobados por la autora (D129,
// E0129; entrega entrega-claude-mi-kme-definitiva-H, fuera del proyecto). Desde D153 (E0161), el estado vacío
// ya no lleva «Tu espacio empieza contigo»: lo sustituye el saludo bajo el título.
// - El fondo: la fotografía decorativa de la entrega, en dos WebP tal cual (huellas del manifiesto): la del
//   móvil hasta 600 px y la del ordenador desde 601, con consultas que no se solapan (solo se descarga
//   una). Suavizada por CSS (contrast(.88) saturate(.92)), desvanecida y continuada con un degradado hasta
//   el carbón #272226. El PNG original, fuera de public/ (app/assets/), como el de «Entrar».
// - Sin la prueba anterior en esta pantalla: ni la hoja «Tu luz» (mi-kme-luz.css), ni sus adornos, ni la
//   franja de fans. Sus archivos se quedan en el proyecto, sin usar, con sus huellas.
// - El título, en el flujo, con su raya: 28 px hasta las tarjetas en el ordenador y 24 en el móvil, y
//   aire arriba para la foto (excepción de Mi K-ME a D128).
// - Mis Kpopis: centrados la moneda con el saldo y «Canjear Kpopis»; lo demás, a la izquierda. Desde
//   2026-12-01, el contenido reparte el alto de la tarjeta (centrado bajo el título).
// - Sin imagen de perfil: la bienvenida, con «Crear mi primer avatar» o, si la cuenta ya tiene avatares,
//   «Elegir mi avatar». Lo decide el servidor con los avatares de la cuenta de la sesión.
// - El pie oscuro, solo en Mi K-ME.
// Las primeras pruebas no necesitan base de datos; las demás, sí (app/.env.local). Desde app/:  npm test

import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { readFile, readdir, access } from 'node:fs/promises';

const APP = new URL('../', import.meta.url);
const HOJA = new URL('public/css/mi-kme-personal.css', APP);
const VISTA = new URL('src/views/mi-kme.ejs', APP);
const CARPETA = new URL('public/img/mi-kme-personal/', APP);
const ORIGINAL = new URL('assets/mi-kme-personal/mi-kme-fondo-original.png', APP);
// Los dos fondos de la entrega (MANIFIESTO-RECURSOS.json): huella, medidas y peso máximo.
const FONDOS = {
  'mi-kme-fondo-desktop.webp': { sha256: 'c4ba0b4fea078138dee7afc58e66a46b53c98aa51e2880f95880a29ea4d09ca0', ancho: 1536, alto: 1024, max: 100_000 },
  'mi-kme-fondo-movil.webp': { sha256: 'c652bf44f5c10607f9ee79bd246ec1a519cbec917cec000a29b5bf066376b756', ancho: 1056, alto: 768, max: 36_000 },
};

const huella = (b) => crypto.createHash('sha256').update(b).digest('hex');
// Ancho y alto de un WebP (con pérdida VP8, sin pérdida VP8L o extendido VP8X).
function medidasWebp(b) {
  assert.equal(b.toString('ascii', 0, 4), 'RIFF');
  assert.equal(b.toString('ascii', 8, 12), 'WEBP');
  const tipo = b.toString('ascii', 12, 16);
  if (tipo === 'VP8 ') return { ancho: b.readUInt16LE(26) & 0x3fff, alto: b.readUInt16LE(28) & 0x3fff };
  if (tipo === 'VP8L') { const n = b.readUInt32LE(21); return { ancho: (n & 0x3fff) + 1, alto: ((n >> 14) & 0x3fff) + 1 }; }
  if (tipo === 'VP8X') return { ancho: b.readUIntLE(24, 3) + 1, alto: b.readUIntLE(27, 3) + 1 };
  throw new Error('WebP desconocido: ' + tipo);
}
const sinComentarios = (css) => css.replace(/\/\*[\s\S]*?\*\//g, '');
// Las reglas de la hoja (selector → declaraciones), con la @media en la que están, si están en una.
function reglas(css) {
  const lista = [];
  const bloque = /(@media[^{]*)\{((?:[^{}]*\{[^{}]*\})*[^{}]*)\}|([^{}@]+)\{([^{}]*)\}/g;
  for (const m of sinComentarios(css).matchAll(bloque)) {
    if (m[1]) for (const r of m[2].matchAll(/([^{}]+)\{([^{}]*)\}/g)) lista.push({ media: m[1].trim(), selector: r[1].trim(), cuerpo: r[2] });
    else lista.push({ media: null, selector: m[3].trim(), cuerpo: m[4] });
  }
  return lista;
}
const hoja = () => readFile(HOJA, 'utf8');
const de = (lista, prueba) => lista.filter((r) => prueba.test(r.selector));

test('Los fondos: los dos WebP de la entrega, byte a byte, con sus medidas y su peso, y nada más en su carpeta', async () => {
  assert.deepEqual((await readdir(CARPETA)).sort(), Object.keys(FONDOS).sort(), 'solo los dos WebP: ni el PNG, ni capturas, ni la maqueta');
  for (const [nombre, f] of Object.entries(FONDOS)) {
    const b = await readFile(new URL(nombre, CARPETA));
    assert.equal(huella(b), f.sha256, `${nombre}, sin regenerar`);
    assert.deepEqual(medidasWebp(b), { ancho: f.ancho, alto: f.alto }, nombre);
    assert.ok(b.length <= f.max, `${nombre}: ${b.length} bytes`);
  }
});

test('El PNG original se guarda fuera de public/ (app/assets/), tal cual', async () => {
  const b = await readFile(ORIGINAL);
  assert.equal(b.toString('latin1', 1, 4), 'PNG');
  assert.equal(huella(b), 'cc9ca94628201fcad29b6f7068db57cdfa2da09b5d4cca203a12df562558e729');
  await assert.rejects(access(new URL('public/img/mi-kme-personal/mi-kme-fondo-original.png', APP)), 'nunca en public/');
});

test('La hoja: la foto del móvil solo hasta 600 px y la del ordenador solo desde 601 (nunca las dos), suavizada, desvanecida y con el degradado hasta el carbón', async () => {
  const css = await hoja();
  const lista = reglas(css);
  const movil = lista.filter((r) => r.cuerpo.includes('mi-kme-fondo-movil.webp'));
  const ordenador = lista.filter((r) => r.cuerpo.includes('mi-kme-fondo-desktop.webp'));
  assert.equal(movil.length, 1, 'la del móvil, en una regla');
  assert.equal(ordenador.length, 1, 'la del ordenador, en una regla');
  assert.equal(movil[0].media, '@media (max-width: 600px)');
  assert.equal(ordenador[0].media, '@media (min-width: 601px)');
  for (const r of [...movil, ...ordenador]) assert.match(r.selector, /^\.contenido:has\(> \.mi-kme--personal\)::before$/, 'en la capa de la foto');
  const capa = de(lista, /^\.contenido:has\(> \.mi-kme--personal\)::before$/).filter((r) => r.media === null).map((r) => r.cuerpo).join(';');
  assert.match(capa, /pointer-events: none;/, 'decorativa: sin pulsaciones');
  assert.match(capa, /z-index: -1;/, 'detrás del contenido');
  assert.match(capa, /filter: contrast\(\.88\) saturate\(\.92\);/, 'suavizada por CSS');
  assert.match(capa, /mask-image: linear-gradient\(180deg, #000 0 75%, transparent 100%\);/, 'se desvanece al final');
  const movilCapa = movil[0].cuerpo;
  assert.match(movilCapa, /background-size: auto 440px;/);
  assert.match(movilCapa, /background-position: right top;/);
  assert.match(movilCapa, /height: 550px;/);
  assert.match(movilCapa, /mask-image: linear-gradient\(180deg, #000 0 64%, transparent 100%\);/);
  assert.match(sinComentarios(css), /#272226/, 'el degradado continúa hasta el carbón');
  assert.doesNotMatch(css, /data:|https?:\/\//, 'ni imágenes incrustadas ni nada de fuera');
  assert.doesNotMatch(css, /\.png/, 'ningún PNG');
  assert.doesNotMatch(css, /!important/);
  assert.doesNotMatch(css, /@keyframes|animation\s*:|transition\s*:/, 'quieta');
  assert.doesNotMatch(css, /mi-kme-luz|luz-adornos|mi-kme__fans/, 'nada de la prueba anterior');
});

// Desde D153 (E0161, cambiado con permiso de la autora), entre el título y las tarjetas va el saludo: el
// título le deja 8 px y el saludo, 20 px hasta las tarjetas (18 en el móvil). Antes, 28 px (24 en el móvil)
// del título a las tarjetas.
test('El título, en el flujo y con su raya: 8 px hasta el saludo y el saludo, 20 px hasta las tarjetas (18 en el móvil), sin posiciones ni alturas fijas', async () => {
  const lista = reglas(await hoja());
  const titulo = de(lista, /\.mi-kme--personal > h1$/);
  assert.ok(titulo.some((r) => r.media === null && /margin-bottom: 8px;/.test(r.cuerpo)), '8 px hasta el saludo en el ordenador');
  assert.ok(titulo.some((r) => r.media === '@media (max-width: 600px)' && /margin-bottom: 8px;/.test(r.cuerpo)), 'y en el móvil');
  const saludo = de(lista, /^\.mi-kme--personal \.mi-kme__saludo$/);
  assert.ok(saludo.some((r) => r.media === null && /margin: 0 0 20px;/.test(r.cuerpo)), 'el saludo, 20 px hasta las tarjetas en el ordenador');
  assert.ok(saludo.some((r) => r.media === '@media (max-width: 600px)' && /margin-bottom: 18px;/.test(r.cuerpo)), '18 px en el móvil');
  for (const r of titulo) assert.doesNotMatch(r.cuerpo, /position|(^|[\s;])(top|bottom|height):|font-size/, `${r.selector}: el título común (D128), solo con otro aire`);
  // Contraste (E0129, medido en Chrome): desde 1440 px el título va sobre el rosa de la foto (3:1 o más,
  // AA de letra grande), como en H, sin halo; por debajo cae sobre la chaqueta vaquera o el bolso, y lleva
  // un halo rosa claro que separa las letras del fondo oscuro.
  assert.ok(titulo.some((r) => r.media === '@media (max-width: 1439px)' && /text-shadow: 0 0 1px #f6dfe6/.test(r.cuerpo)), 'por debajo de 1440 px, el halo claro');
  assert.ok(titulo.filter((r) => r.media === null).every((r) => !/text-shadow/.test(r.cuerpo)), 'desde 1440 px, como en H');
});

// La autora (E0154, con una captura de su portátil: unos 1510 × 730 px útiles con Windows al 125 %): al
// cargar, el avatar y el sello se cortaban. Más arriba el título (con aire hasta las tarjetas), menos aire
// dentro de las tarjetas del perfil y el contenido algo más estrecho, para que las tarjetas no tapen los
// fragmentos del fondo; el avatar y el sello, centrados en su tarjeta. Sin tocar el hueco de la lupa.
test('Mi K-ME más arriba y más estrecha: el título a 24 px de la navegación, 980 px de ancho y menos aire en las tarjetas del perfil', async () => {
  const lista = reglas(await hoja());
  assert.ok(de(lista, /^\.contenido:has\(> \.mi-kme--personal\)$/).some((r) => r.media === null && /padding-top: 24px;/.test(r.cuerpo)), 'el título, a 24 px de la navegación en el ordenador');
  assert.ok(de(lista, /^\.tarjeta\.mi-kme\.mi-kme--personal$/).some((r) => r.media === null && /max-width: 980px;/.test(r.cuerpo)), 'el contenido, de 980 px como mucho');
  assert.ok(de(lista, /\.mi-kme--personal \.perfil__tarjeta$/).some((r) => /padding: 1rem 1\.25rem 1\.1rem;/.test(r.cuerpo)), 'menos aire dentro de las tarjetas');
  assert.ok(de(lista, /\.mi-kme--personal \.perfil__tarjeta > h3$/).some((r) => /margin-bottom: \.6rem;/.test(r.cuerpo)), 'y bajo su título');
  assert.ok(de(lista, /\.mi-kme--personal \.perfil__imagen\[data-perfil="avatar"\] > span$/).some((r) => /padding-top: 3\.6rem/.test(r.cuerpo)), 'el hueco de la lupa, como estaba');
  // En ventanas bajas (como su portátil), el avatar se ajusta a la altura útil, con su proporción (el
  // encuadre de cuerpo entero, 350 × 450); en las altas, como siempre (320 px de ancho).
  const avatarBajo = de(lista, /\.mi-kme--personal \.perfil__imagen\[data-perfil="avatar"\] > span > svg$/).filter((r) => /max-height: \d+px/.test(r.media ?? ''));
  assert.ok(avatarBajo.length >= 1, 'una regla para las ventanas bajas');
  for (const r of avatarBajo) assert.match(r.cuerpo, /width: min\(100%, max\(260px, min\(320px, calc\(\(100vh - \d+px\) \* \.7778\)\)\)\);/, `${r.media}: según la altura, sin bajar de 260 px`);
});

// Desde E0151 (la autora, con permiso para cambiar esta prueba): también la frase «Se ganan en…» va
// centrada; el título y la lista de movimientos siguen a la izquierda (una lista se lee mejor así).
test('Mis Kpopis: centrados la moneda con el saldo, la frase y «Canjear Kpopis»; el título y los movimientos, a la izquierda', async () => {
  const lista = reglas(await hoja());
  assert.ok(de(lista, /\.mi-kme--personal \.kpopis__saldo$/).some((r) => /justify-content: center;/.test(r.cuerpo)), 'la moneda y el saldo, en el centro');
  assert.ok(de(lista, /\.mi-kme--personal \.kpopis > \.nota$/).some((r) => /text-align: center;/.test(r.cuerpo)), 'la frase, en el centro');
  assert.ok(de(lista, /\.mi-kme--personal \.kpopis__canje$/).some((r) => /display: flex;/.test(r.cuerpo) && /flex-direction: column;/.test(r.cuerpo)), 'el botón, en su columna');
  assert.ok(de(lista, /\.mi-kme--personal \.kpopis__canjear$/).some((r) => /align-self: center;/.test(r.cuerpo)), '«Canjear Kpopis», en el centro');
  for (const r of lista.filter((x) => /kpopis/.test(x.selector))) {
    if (/kpopis__saldo$|kpopis__canjear$|kpopis > \.nota$/.test(r.selector)) continue;
    assert.doesNotMatch(r.cuerpo, /text-align: center|justify-content: center|align-items: center/, `${r.selector}: a la izquierda`);
  }
});

// La autora (E0151, con una captura): en el ordenador, con dos tesoros, la tarjeta tenía unos 200 px en
// blanco (medido en Chrome) y el saldo (32 px) y la frase (13,6 px) se veían pequeños. Más grandes, para
// aprovechar el sitio: la moneda, de 56 px; el saldo, de 1,9 a 2,5 rem según el ancho (y se parte en dos
// líneas si no cabe, con la letra al 200 %); la frase, a tamaño de texto, en un ancho cómodo de leer.
test('Mis Kpopis: el saldo y la frase, más grandes para aprovechar la tarjeta', async () => {
  const lista = reglas(await hoja());
  const saldo = de(lista, /\.mi-kme--personal \.kpopis__saldo$/).map((r) => r.cuerpo).join(';');
  assert.match(saldo, /font-size: clamp\(1\.9rem, [^;]+, 2\.5rem\);/, 'el saldo, de 1,9 a 2,5 rem');
  assert.match(saldo, /flex-wrap: wrap;/, 'si no cabe, en dos líneas');
  const nota = de(lista, /\.mi-kme--personal \.kpopis > \.nota$/).map((r) => r.cuerpo).join(';');
  assert.match(nota, /font-size: var\(--kme-t-texto\);/, 'la frase, a tamaño de texto (antes, de ayuda)');
  assert.match(nota, /max-width: \d+ch;/, 'en un ancho cómodo de leer');
  const vista = await readFile(VISTA, 'utf8');
  assert.match(vista, /<p class="kpopis__saldo"><img src="<%= recompensas\.iconoKpopi %>" alt="" width="56" height="56">/, 'la moneda, de 56 px (decorativa)');
});

// La autora (2026-12-01), al quitar la ayuda repetida: «reparte mejor el espacio». En el ordenador la
// tarjeta es tan alta como «Mis tesoros» y el contenido se quedaba arriba con un hueco blanco debajo.
// Ahora la tarjeta es una columna: el título arriba y el resto (saldo, nota, botón y movimientos) en el
// centro del alto que sobra; los movimientos, separados por una línea fina. Sin alturas fijas: en el
// móvil, donde no sobra alto, todo queda seguido como antes.
// Desde E0153 (la autora, con una captura y permiso para cambiar esta prueba): el bloque del saldo, la frase
// y «Canjear Kpopis» va centrado en el hueco entre el título y la línea de «Movimientos» (el mismo aire
// encima y debajo), y los movimientos, al final de la tarjeta.
test('Mis Kpopis reparte el alto de la tarjeta: el saldo, la frase y el botón, centrados entre el título y los movimientos', async () => {
  const lista = reglas(await hoja());
  assert.ok(de(lista, /\.mi-kme--personal \.kpopis$/).some((r) => r.media === null && /display: flex;/.test(r.cuerpo) && /flex-direction: column;/.test(r.cuerpo)), 'la tarjeta, en columna');
  assert.ok(de(lista, /\.mi-kme--personal \.kpopis__saldo$/).some((r) => /margin-top: auto;/.test(r.cuerpo)), 'el aire que sobra, encima del saldo');
  assert.ok(de(lista, /\.mi-kme--personal \.kpopis__canje$/).some((r) => /margin: [^;]* auto;|margin-bottom: auto;/.test(r.cuerpo)), 'y la misma cantidad debajo del botón');
  assert.ok(!de(lista, /\.mi-kme--personal \.kpopis > :last-child$/).some((r) => /margin-bottom: auto;/.test(r.cuerpo)), 'los movimientos, al final de la tarjeta (sin aire debajo)');
  assert.ok(de(lista, /\.mi-kme--personal \.kpopis__subtitulo$/).some((r) => /border-top: 1px solid/.test(r.cuerpo)), 'los movimientos, separados con una línea fina');
  for (const r of lista.filter((x) => /\.mi-kme--personal \.kpopis/.test(x.selector))) {
    assert.doesNotMatch(r.cuerpo, /(^|[\s;])(min-)?height:/, `${r.selector}: sin alturas fijas`);
  }
});

test('El pie oscuro, solo en Mi K-ME, con el lema una sola vez', async () => {
  const lista = reglas(await hoja());
  const pie = lista.filter((r) => /\.pie\b/.test(r.selector));
  assert.ok(pie.length, 'el pie, en esta hoja');
  for (const r of pie) assert.match(r.selector, /^\.contenido:has\(> \.mi-kme--personal\) \+ \.pie/, `${r.selector}: solo en Mi K-ME`);
  assert.ok(pie.some((r) => /background: #272226;/.test(r.cuerpo)));
});

test('La vista: la clase de la pantalla, sin los adornos ni la franja de la prueba anterior, y la bienvenida con sus dos casos', async () => {
  const vista = await readFile(VISTA, 'utf8');
  assert.match(vista, /<section class="tarjeta mi-kme mi-kme--personal" aria-labelledby="titulo-mi-kme">/);
  assert.doesNotMatch(vista, /luz-adornos|mi-kme__fans|mi-kme--luz/, 'nada de la prueba anterior');
  assert.equal((vista.match(/<h1[\s>]/g) ?? []).length, 1, 'un solo h1');
  // Desde D153 (E0161, con permiso de la autora), sin «Tu espacio empieza contigo»: la sustituye el saludo.
  assert.doesNotMatch(vista, /Tu espacio empieza contigo/);
  for (const texto of ['Crea tu primer avatar y dale tu estilo.', 'Crear mi primer avatar', 'Al guardarlo, podrás elegir «Usar en mi perfil».',
    'Elige uno de tus avatares para tu perfil.', 'Elegir mi avatar', 'Pulsa «Usar en mi perfil» en el avatar que elijas.']) {
    assert.ok(vista.includes(texto), texto);
  }
  // Los archivos de la prueba anterior siguen en el proyecto (sus pruebas comprueban sus huellas).
  for (const archivo of ['public/css/mi-kme-luz.css', 'public/img/mi-kme-luz/fondo-concierto.webp', 'public/img/fans/mi-kme-fans-color.png', 'public/img/fans/franja-fans.webp']) await access(new URL(archivo, APP));
});

// ---- Con la app y cuentas ficticias ----
const hayConfiguracion = () => ['PGHOST', 'PGDATABASE', 'PGUSER', 'PGPASSWORD', 'SESSION_SECRET']
  .every((k) => process.env[k] && !process.env[k].startsWith('CAMBIAR_POR'));
let servidor, base, cerrarPool, consulta, avatares, sellos, recetaPorDefecto;
const sufijo = crypto.randomBytes(4).toString('hex');
const password = 'Prueba-' + crypto.randomBytes(6).toString('hex');
const A = { usuario: `test_${sufijo}_mpa`, alias: `fan_${sufijo}_mpa` };
const B = { usuario: `test_${sufijo}_mpb`, alias: `fan_${sufijo}_mpb` };

before(async () => {
  if (!hayConfiguracion()) return;
  const { crearApp } = await import('../src/app.js');
  ({ cerrarPool, consulta } = await import('../src/config/db.js'));
  const { crearCuenta } = await import('../src/services/authService.js');
  avatares = await import('../src/services/avatarService.js');
  sellos = await import('../src/services/selloService.js');
  ({ recetaPorDefecto } = await import('../src/services/avatarCatalogo.js'));
  for (const c of [A, B]) c.id = (await crearCuenta({ ...c, password })).id;
  const { app } = crearApp();
  await new Promise((ok) => { servidor = app.listen(0, '127.0.0.1', ok); });
  base = `http://127.0.0.1:${servidor.address().port}`;
});
after(async () => {
  if (!servidor) return;
  try {
    const usuarios = [A.usuario, B.usuario];
    await consulta(`DELETE FROM sesiones WHERE sess->>'usuarioId' IN (SELECT id::text FROM usuarios WHERE usuario = ANY($1))`, [usuarios]);
    await consulta('DELETE FROM usuarios WHERE usuario = ANY($1)', [usuarios]);
  } finally { await new Promise((ok) => servidor.close(ok)); await cerrarPool(); }
});

function navegador() {
  let cookie = '';
  async function pedir(ruta, { metodo = 'GET', datos } = {}) {
    const res = await fetch(base + ruta, { method: metodo, redirect: 'manual', headers: { cookie, ...(datos ? { 'content-type': 'application/x-www-form-urlencoded' } : {}) }, body: datos ? new URLSearchParams(datos).toString() : undefined });
    const c = res.headers.get('set-cookie'); if (c) cookie = c.split(';')[0];
    return { estado: res.status, destino: res.headers.get('location'), cache: res.headers.get('cache-control'), html: await res.text() };
  }
  const token = async () => /name="_csrf" value="([a-f0-9]+)"/.exec((await pedir(cookie ? '/mi-kme' : '/entrar')).html)[1];
  return { pedir, enviar: async (ruta, datos) => pedir(ruta, { metodo: 'POST', datos: { _csrf: await token(), ...datos } }) };
}
async function entrar(cuenta) { const n = navegador(); assert.equal((await n.enviar('/entrar', { usuario: cuenta.usuario, password })).estado, 302); return n; }
// La imagen de perfil: desde su sección hasta Mis Kpopis y Mis tesoros.
const perfil = (html) => /<section class="perfil"[\s\S]*?(?=<div class="mi-kme__mio">)/.exec(html)?.[0] ?? '';
const texto = (html) => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
const perfilEnBd = async (id) => (await consulta('SELECT id_avatar_perfil AS avatar, id_sello_perfil AS sello FROM usuarios WHERE id = $1', [id])).rows[0];
const crearSello = (idUsuario) => sellos.crear({ idUsuario, cuerpo: {
  nombre: 'Sello de prueba', borde: 'negro', fondo: 'blanco', palabra: 'amor', color_palabra: 'fucsia', avatar: '', encuadre: 'rostro',
  mostrar_alias: 'si', color_alias: 'negro', motivo1: '', color_motivo1: 'negro', motivo2: '', color_motivo2: 'negro', motivo3: '', color_motivo3: 'negro',
} });

test('Mi K-ME definitiva, con la app', { skip: !hayConfiguracion() && 'falta app/.env.local' }, async (t) => {
  const navA = await entrar(A);

  await t.test('1. carga su hoja y no la de la prueba anterior; las demás páginas, ninguna de las dos', async () => {
    const mi = (await navA.pedir('/mi-kme')).html;
    assert.match(mi, /<link rel="stylesheet" href="\/css\/mi-kme-personal\.css">/);
    assert.doesNotMatch(mi, /mi-kme-luz\.css|luz-adornos|mi-kme__fans/);
    for (const ruta of ['/connect', '/escenario', '/studio/avatares']) assert.doesNotMatch((await navA.pedir(ruta)).html, /mi-kme-personal\.css/, ruta);
  });

  await t.test('2. las dos fotos se sirven con 7 días de caché; el PNG original no se puede pedir', async () => {
    for (const nombre of Object.keys(FONDOS)) {
      const r = await fetch(`${base}/img/mi-kme-personal/${nombre}`);
      assert.equal(r.status, 200, nombre);
      assert.match(r.headers.get('content-type'), /^image\/webp/);
      assert.match(r.headers.get('cache-control') ?? '', /max-age=604800/, `${nombre}: 7 días`);
    }
    for (const ruta of ['/img/mi-kme-personal/mi-kme-fondo-original.png', '/assets/mi-kme-personal/mi-kme-fondo-original.png', '/mi-kme-personal/mi-kme-fondo-original.png']) {
      assert.equal((await fetch(base + ruta)).status, 404, ruta);
    }
  });

  await t.test('3. sin imagen de perfil ni avatares: «Crea tu primer avatar…» y «Crear mi primer avatar», al editor nuevo, con su ayuda (sin «Tu espacio empieza contigo», D153)', async () => {
    const p = perfil((await navA.pedir('/mi-kme')).html);
    assert.match(p, /^<section class="perfil" aria-labelledby="titulo-perfil" data-perfil-tarjetas="0">/);
    assert.match(p, /<h2 id="titulo-perfil" class="solo-lectores">Tu imagen de perfil<\/h2>\s*<p>Crea tu primer avatar y dale tu estilo\.<\/p>/);
    assert.match(p, /<a class="perfil__empezar" href="\/studio\/avatares\/nuevo" aria-describedby="ayuda-empezar">Crear mi primer avatar<\/a>/);
    assert.match(p, /<p class="perfil__ayuda" id="ayuda-empezar">Al guardarlo, podrás elegir «Usar en mi perfil»\.<\/p>/);
    assert.doesNotMatch(p, /Elegir mi avatar|Todavía no has elegido/);
  });

  await t.test('4. los avatares de otra cuenta no cuentan: sigue «Crear mi primer avatar»', async () => {
    await avatares.crear({ idUsuario: B.id, nombre: 'De otra cuenta', receta: recetaPorDefecto() });
    const p = perfil((await navA.pedir('/mi-kme')).html);
    assert.match(p, /Crear mi primer avatar/);
    assert.doesNotMatch(p, /Elegir mi avatar/);
  });

  await t.test('5. con avatares guardados y ninguno elegido: «Elegir mi avatar», a Mis avatares, con su ayuda; abrir Mi K-ME no elige ninguno', async () => {
    await avatares.crear({ idUsuario: A.id, nombre: 'Mi primer avatar', receta: recetaPorDefecto() });
    const p = perfil((await navA.pedir('/mi-kme')).html);
    assert.match(p, /<h2 id="titulo-perfil" class="solo-lectores">Tu imagen de perfil<\/h2>\s*<p>Elige uno de tus avatares para tu perfil\.<\/p>/);
    assert.match(p, /<a class="perfil__empezar" href="\/studio\/avatares" aria-describedby="ayuda-empezar">Elegir mi avatar<\/a>/);
    assert.match(p, /<p class="perfil__ayuda" id="ayuda-empezar">Pulsa «Usar en mi perfil» en el avatar que elijas\.<\/p>/);
    assert.doesNotMatch(p, /Crear mi primer avatar|data-perfil="/);
    assert.deepEqual(await perfilEnBd(A.id), { avatar: null, sello: null }, 'nada se elige solo');
  });

  await t.test('6. solo sello y solo avatar: su tarjeta, sin la bienvenida ni una tarjeta vacía', async () => {
    const s = await crearSello(A.id);
    const idSello = typeof s === 'object' ? s.id : s;
    assert.equal((await navA.enviar('/perfil/sello', { sello: idSello })).estado, 302);
    let p = perfil((await navA.pedir('/mi-kme')).html);
    assert.match(p, /data-perfil-tarjetas="1"/);
    assert.match(p, /data-perfil="sello"/);
    assert.doesNotMatch(texto(p), /Tu espacio empieza contigo|Crear mi primer avatar|Elegir mi avatar/);
    const { rows: [av] } = await consulta('SELECT id FROM avatares WHERE id_usuario = $1 LIMIT 1', [A.id]);
    assert.equal((await navA.enviar('/perfil/avatar', { avatar: av.id })).estado, 302);
    assert.equal((await navA.enviar('/perfil/sello', { sello: '' })).estado, 302);
    p = perfil((await navA.pedir('/mi-kme')).html);
    assert.match(p, /data-perfil-tarjetas="1"/);
    assert.match(p, /data-perfil="avatar"/);
    assert.doesNotMatch(texto(p), /Crear mi primer avatar|Elegir mi avatar/, 'sin la bienvenida');
  });
});
