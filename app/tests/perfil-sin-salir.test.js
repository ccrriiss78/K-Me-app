// «USAR EN MI PERFIL» SIN SALIR DE SELLO STUDIO (la autora, 2/12, E0163). Antes, poner un sello en el perfil
// llevaba siempre a «Mi K-ME». Ahora, desde Sello Studio:
// - te quedas donde estabas («Mis sellos» o el editor del sello) y sale el aviso «Sello añadido a tu perfil»
//   con el enlace «Ver en Mi K-ME»;
// - desde ese enlace, «Mi K-ME» enseña arriba «← Volver a Mis sellos» (o «← Volver a tu sello»);
// - la vuelta solo puede ser a Sello Studio: cualquier otra dirección se ignora y se va a «Mi K-ME», como
//   siempre (y desde «Mi K-ME», sin «volver», nada cambia);
// - la cabecera enseña el avatar Y el sello del perfil cuando hay los dos (antes, solo el avatar).
// Necesitan app/.env.local. Ejecutar desde app/:  npm test

import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { readFileSync } from 'node:fs';
import { recetaPorDefecto } from '../src/services/avatarCatalogo.js';

let servidor, base, cerrarPool, consulta;
const sufijo = crypto.randomBytes(4).toString('hex');
const password = 'Prueba-' + crypto.randomBytes(6).toString('hex');
const A = { usuario: `test_${sufijo}_pa`, alias: `fan_${sufijo}_pa` };
const B = { usuario: `test_${sufijo}_pb`, alias: `fan_${sufijo}_pb` };
const hayConfiguracion = () => ['PGHOST', 'PGDATABASE', 'PGUSER', 'PGPASSWORD', 'SESSION_SECRET'].every((k) => process.env[k] && !process.env[k].startsWith('CAMBIAR_POR'));

function navegador() {
  let cookie = '';
  async function pedir(ruta, { metodo = 'GET', datos, cuerpoJson } = {}) {
    const tipo = cuerpoJson !== undefined ? { 'content-type': 'application/json', accept: 'application/json' } : datos ? { 'content-type': 'application/x-www-form-urlencoded' } : {};
    const res = await fetch(base + ruta, { method: metodo, redirect: 'manual', headers: { cookie, ...tipo }, body: cuerpoJson !== undefined ? JSON.stringify(cuerpoJson) : datos ? new URLSearchParams(datos).toString() : undefined });
    const c = res.headers.get('set-cookie'); if (c) cookie = c.split(';')[0];
    const html = await res.text();
    let cuerpo = null; try { cuerpo = JSON.parse(html); } catch { /* HTML */ }
    return { estado: res.status, destino: res.headers.get('location'), html, cuerpo };
  }
  const token = async () => /name="_csrf" value="([a-f0-9]+)"/.exec((await pedir(cookie ? '/mi-kme' : '/entrar')).html)[1];
  return {
    pedir,
    enviar: async (ruta, datos = {}) => pedir(ruta, { metodo: 'POST', datos: { _csrf: await token(), ...datos } }),
    api: async (ruta, json) => pedir(ruta, { metodo: 'POST', cuerpoJson: { _csrf: await token(), ...json } }),
  };
}
const sello = (nombre) => ({ nombre, borde: 'negro', fondo: 'blanco', palabra: 'amor', color_palabra: 'fucsia', avatar: '', encuadre: 'rostro', mostrar_alias: 'si', color_alias: 'negro', motivo1: 'corazon', color_motivo1: 'fucsia', motivo2: '', color_motivo2: 'negro', motivo3: '', color_motivo3: 'negro' });
const cabecera = (html) => /<header[\s\S]*?<\/header>/.exec(html)?.[0] ?? '';
const aviso = (html) => /<p class="perfil-aviso"[\s\S]*?<\/p>/.exec(html)?.[0] ?? '';
const selloDelPerfil = async (id) => {
  const v = (await consulta('SELECT id_sello_perfil FROM usuarios WHERE id = $1', [id])).rows[0].id_sello_perfil;
  return v === null ? null : Number(v);
};

before(async () => {
  if (!hayConfiguracion()) return;
  const { crearApp } = await import('../src/app.js');
  ({ cerrarPool, consulta } = await import('../src/config/db.js'));
  const { crearCuenta } = await import('../src/services/authService.js');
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

test('la cabecera con los dos: uno al lado del otro, al tamaño del logo y sin taparse; el saludo, en dos líneas', () => {
  const css = readFileSync(new URL('../public/css/identidad.css', import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  assert.ok(!css.includes('perfil-cabecera--insignia'), 'sin la insignia que tapaba el avatar');
  assert.doesNotMatch(css, /\.nav:has\(> \.perfil-cabecera--segunda\) \.perfil-cabecera\[/, 'con los dos, el mismo tamaño que el logo (sin reglas que los encojan)');
  assert.match(css, /\.perfil-cabecera--segunda \{ margin-left: -\.6rem; \}/, 'cerca del avatar, sin solaparse (el hueco del menú es de 1rem)');
  assert.match(css, /\.nav:has\(> \.perfil-cabecera--segunda\) \.nav__alias \{ display: grid; \}/);
});

test('Usar en mi perfil sin salir de Sello Studio', { skip: !hayConfiguracion() && 'falta app/.env.local' }, async (t) => {
  const navA = navegador();
  assert.equal((await navA.enviar('/entrar', { usuario: A.usuario, password })).estado, 302);
  const navB = navegador();
  assert.equal((await navB.enviar('/entrar', { usuario: B.usuario, password })).estado, 302);
  const idSello = Number(/\/studio\/sellos\/(\d+)/.exec((await navA.enviar('/studio/sellos', sello('Sello del perfil'))).destino)[1]);
  const otroSello = Number(/\/studio\/sellos\/(\d+)/.exec((await navA.enviar('/studio/sellos', sello('Otro sello'))).destino)[1]);

  await t.test('los botones «Usar en mi perfil» de Sello Studio dicen a dónde volver', async () => {
    const lista = (await navA.pedir('/studio/sellos')).html;
    assert.match(lista, /<form method="post" action="\/perfil\/sello">[\s\S]*?<input type="hidden" name="volver" value="\/studio\/sellos">[\s\S]*?<\/form>/);
    const editor = (await navA.pedir(`/studio/sellos/${idSello}?guardado=1`)).html;
    const form = /<form id="usar-en-perfil" method="post" action="\/perfil\/sello">([\s\S]*?)<\/form>/.exec(editor)?.[1] ?? '';
    assert.match(form, new RegExp(`<input type="hidden" name="volver" value="/studio/sellos/${idSello}">`));
  });

  await t.test('desde «Mis sellos»: se queda en «Mis sellos», con el aviso y «Ver en Mi K-ME»', async () => {
    const r = await navA.enviar('/perfil/sello', { sello: String(idSello), volver: '/studio/sellos' });
    assert.equal(r.estado, 302);
    assert.equal(r.destino, '/studio/sellos?perfil=sello#perfil-aviso');
    assert.equal(await selloDelPerfil(A.id), idSello);
    const pagina = (await navA.pedir(r.destino.split('#')[0])).html;
    assert.match(aviso(pagina), /^<p class="perfil-aviso" id="perfil-aviso" role="status">Sello añadido a tu perfil\. <a class="enlace" href="\/mi-kme\?volver=%2Fstudio%2Fsellos">Ver en Mi K-ME<\/a><\/p>$/);
    // Sin ?perfil=sello (una visita normal), sin aviso.
    assert.equal(aviso((await navA.pedir('/studio/sellos')).html), '');
  });

  await t.test('desde el editor del sello: se queda en el editor, con «En tu perfil», el aviso y «Ver en Mi K-ME»', async () => {
    const r = await navA.enviar('/perfil/sello', { sello: String(otroSello), volver: `/studio/sellos/${otroSello}` });
    assert.equal(r.destino, `/studio/sellos/${otroSello}?guardado=1&perfil=sello#sello-guardado`);
    assert.equal(await selloDelPerfil(A.id), otroSello);
    const pagina = (await navA.pedir(r.destino.split('#')[0])).html;
    const b = /<div class="sello-guardado" id="sello-guardado"[^>]*>[\s\S]*?<!-- fin sello guardado -->/.exec(pagina)?.[0] ?? '';
    assert.match(b, /<p class="perfil-marca">En tu perfil<\/p>/);
    assert.match(aviso(b), new RegExp(`href="/mi-kme\\?volver=%2Fstudio%2Fsellos%2F${otroSello}">Ver en Mi K-ME</a>`));
  });

  await t.test('una vuelta que no es de Sello Studio se ignora: va a «Mi K-ME», como siempre', async () => {
    for (const volver of ['https://ejemplo.com', '//ejemplo.com', '/studio/avatares', '/studio/sellos/abc', '/studio/sellos?x=1']) {
      const r = await navA.enviar('/perfil/sello', { sello: String(idSello), volver });
      assert.equal(r.destino, '/mi-kme', volver);
    }
  });

  await t.test('«Mi K-ME» con la vuelta: «← Volver a Mis sellos» o «← Volver a tu sello»; sin ella o rara, nada', async () => {
    assert.match((await navA.pedir('/mi-kme?volver=%2Fstudio%2Fsellos')).html, /<p class="mi-kme__volver"><a class="enlace" href="\/studio\/sellos"><span aria-hidden="true">←<\/span> Volver a Mis sellos<\/a><\/p>/);
    assert.match((await navA.pedir(`/mi-kme?volver=%2Fstudio%2Fsellos%2F${idSello}`)).html, new RegExp(`<p class="mi-kme__volver"><a class="enlace" href="/studio/sellos/${idSello}"><span aria-hidden="true">←</span> Volver a tu sello</a></p>`));
    for (const ruta of ['/mi-kme', '/mi-kme?volver=https%3A%2F%2Fejemplo.com', '/mi-kme?volver=%2Fstudio%2Favatares']) {
      assert.doesNotMatch((await navA.pedir(ruta)).html, /mi-kme__volver/, ruta);
    }
  });

  await t.test('la cabecera enseña el avatar y el sello del perfil cuando hay los dos', async () => {
    const idAvatar = (await navA.api('/studio/avatares', { nombre: 'Avatar del perfil', receta: recetaPorDefecto() })).cuerpo.id;
    await navA.enviar('/perfil/avatar', { avatar: String(idAvatar) });
    const arriba = cabecera((await navA.pedir('/mi-kme')).html);
    assert.match(arriba, /<a class="perfil-cabecera" href="\/mi-kme#titulo-perfil" data-perfil-cabecera="avatar" aria-label="Tu imagen de perfil, en Mi K-ME">\s*<svg/);
    assert.match(arriba, /<a class="perfil-cabecera perfil-cabecera--segunda" href="\/mi-kme#titulo-perfil" data-perfil-cabecera="sello" aria-label="Tu sello de perfil, en Mi K-ME">\s*<svg[^>]*class="sello/);
    assert.ok(arriba.indexOf('data-perfil-cabecera="avatar"') < arriba.indexOf('data-perfil-cabecera="sello"'), 'primero el avatar');
    // Con solo el avatar, solo el avatar.
    await navA.enviar('/perfil/sello', { sello: '' });
    assert.doesNotMatch(cabecera((await navA.pedir('/mi-kme')).html), /data-perfil-cabecera="sello"/);
  });

  await t.test('otra cuenta no puede poner tu sello en su perfil, ni volviendo a Sello Studio (404)', async () => {
    const r = await navB.enviar('/perfil/sello', { sello: String(idSello), volver: '/studio/sellos' });
    assert.equal(r.estado, 404);
    assert.match(r.html, /Ese sello no existe\./);
    assert.equal(await selloDelPerfil(B.id), null);
  });
});
