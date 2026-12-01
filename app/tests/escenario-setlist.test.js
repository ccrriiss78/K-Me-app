// Pruebas de «Setlist del fan» (propuesta B de «Mi escenario», elegida por la autora; D099, E0114).
// - Las clases van como los temas de un setlist: una lista ordenada, con su número (01, 02, 03).
// - La clase EN CURSO destaca: borde fucsia, la etiqueta «En curso» (en mayúsculas por estilo), el
//   progreso en texto («2 de 3 preguntas acertadas») y «Seguir», grande.
// - Cuál es la clase en curso (la autora, E0114): la que tiene preguntas a medias; si hay varias, la
//   última que tocaste; si no hay ninguna a medias, no se destaca ninguna.
// - Las demás siguen disponibles: sin candados, sin bloqueos y sin atenuarlas.
// - El progreso es de cada cuenta: otra cuenta no ve tu clase en curso.
// Necesitan una base de datos real configurada en app/.env.local (las pruebas de CSS, no).
// Ejecutar desde app/:  npm test

import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { readFileSync } from 'node:fs';
import { RETOS } from '../src/catalogos/hangul-live.js';

let servidor, base, cerrarPool, consulta;
const sufijo = crypto.randomBytes(4).toString('hex');
const password = 'Prueba-' + crypto.randomBytes(6).toString('hex');
const A = { usuario: `test_${sufijo}_sa`, alias: `fan_${sufijo}_sa` }; // dos clases a medias
const B = { usuario: `test_${sufijo}_sb`, alias: `fan_${sufijo}_sb` }; // cuenta nueva (y otra cuenta)
const C = { usuario: `test_${sufijo}_sc`, alias: `fan_${sufijo}_sc` }; // la 001 completada

const CSS = readFileSync(new URL('../public/css/escenario.css', import.meta.url), 'utf8');

function hayConfiguracion() {
  return ['PGHOST', 'PGDATABASE', 'PGUSER', 'PGPASSWORD', 'SESSION_SECRET']
    .every((k) => process.env[k] && !process.env[k].startsWith('CAMBIAR_POR'));
}

function navegador() {
  let cookie = '';
  async function pedir(ruta, { metodo = 'GET', datos } = {}) {
    const res = await fetch(base + ruta, {
      method: metodo,
      redirect: 'manual',
      headers: { cookie, ...(datos ? { 'content-type': 'application/x-www-form-urlencoded' } : {}) },
      body: datos ? new URLSearchParams(datos).toString() : undefined,
    });
    const setCookie = res.headers.get('set-cookie');
    if (setCookie) cookie = setCookie.split(';')[0];
    return { estado: res.status, destino: res.headers.get('location'), html: await res.text() };
  }
  async function tokenCsrf() {
    let r = await pedir('/entrar');
    if (r.estado === 302) r = await pedir('/mi-kme');
    return /name="_csrf" value="([a-f0-9]+)"/.exec(r.html)[1];
  }
  return {
    pedir,
    enviar: async (ruta, datos = {}) => pedir(ruta, { metodo: 'POST', datos: { _csrf: await tokenCsrf(), ...datos } }),
  };
}

async function entrarComo(cuenta) {
  const nav = navegador();
  const r = await nav.enviar('/entrar', { usuario: cuenta.usuario, password });
  assert.equal(r.estado, 302, `entra ${cuenta.alias}`);
  return nav;
}

const texto = (html) => html.replace(/<(script|style)[\s\S]*?<\/\1>/g, '').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ');
// La tarjeta de una clase: su <li> entero (no lleva otros <li> dentro).
const tarjeta = (html, id) => new RegExp(`<li[^>]*data-reto="${id}"[\\s\\S]*?</li>`).exec(html)?.[0] ?? '';
const enCurso = (li) => /\bsetlist__tema--en-curso\b/.test(li);
const etiquetaEnCurso = (li) => /<span class="etiqueta etiqueta--en-curso">En curso<\/span>/.test(li);
const boton = (li, textoBoton) => new RegExp(`<a class="boton[^"]*"[^>]*href="/escenario/[\\w-]+"[^>]*>${textoBoton}</a>`).exec(li)?.[0] ?? '';
// Que la clase la hayas tocado hace un rato (el progreso guarda cuándo la tocaste por última vez).
const tocadaHace = (id, idReto, minutos) => consulta(
  `UPDATE retos_progreso SET actualizado_en = now() - make_interval(mins => $3) WHERE id_usuario = $1 AND id_reto = $2`,
  [id, idReto, minutos],
);

before(async () => {
  if (!hayConfiguracion()) return;
  const { crearApp } = await import('../src/app.js');
  ({ cerrarPool, consulta } = await import('../src/config/db.js'));
  const { crearCuenta } = await import('../src/services/authService.js');
  for (const cuenta of [A, B, C]) cuenta.id = (await crearCuenta({ ...cuenta, password })).id;
  const { app } = crearApp();
  await new Promise((ok) => { servidor = app.listen(0, '127.0.0.1', ok); });
  base = `http://127.0.0.1:${servidor.address().port}`;
});

after(async () => {
  if (!servidor) return;
  try {
    const usuarios = [A.usuario, B.usuario, C.usuario];
    await consulta(`DELETE FROM sesiones WHERE sess->>'usuarioId' IN (SELECT id::text FROM usuarios WHERE usuario = ANY($1))`, [usuarios]);
    await consulta('DELETE FROM usuarios WHERE usuario = ANY($1)', [usuarios]);
  } finally {
    await new Promise((ok) => servidor.close(ok));
    await cerrarPool();
  }
});

// --- Estilos (sin base de datos) ---

test('La clase en curso destaca con borde fucsia; su etiqueta va en mayúsculas por estilo y «Seguir» es un botón grande', () => {
  const regla = (sel) => new RegExp(`(^|\\n|\\})\\s*${sel.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*\\{([^}]*)\\}`).exec(CSS)?.[2] ?? '';
  assert.match(regla('.setlist__tema--en-curso'), /border(-color)?:[^;]*var\(--kme-acento\)/, 'el borde de la clase en curso, del fucsia de la marca');
  assert.match(regla('.etiqueta--en-curso'), /text-transform:\s*uppercase/, '«EN CURSO», en mayúsculas por estilo (el texto sigue siendo «En curso»)');
  const seguir = regla('.setlist__seguir');
  assert.ok(Number(/min-height:\s*(\d+)px/.exec(seguir)?.[1]) >= 48, '«Seguir», de 48 px de alto como mínimo');
  assert.match(seguir, /font-size:\s*var\(--kme-t-boton\)/, '«Seguir», con el tamaño de botón de la escala común');
});

test('Las demás clases no parecen deshabilitadas: el setlist no atenúa, no apaga el color ni pone el cursor de prohibido', () => {
  const setlist = CSS.slice(CSS.indexOf('/* SETLIST DEL FAN'), CSS.indexOf('/* fin setlist */'));
  assert.ok(setlist.length > 100, 'falta el bloque «SETLIST DEL FAN» … «/* fin setlist */» de escenario.css');
  assert.doesNotMatch(setlist, /opacity:\s*0?\.\d|grayscale|saturate\(0|not-allowed|pointer-events:\s*none[^}]*\.boton/, 'nada de atenuar ni bloquear las demás clases');
});

test('Setlist del fan en «Hangul Live»', { skip: !hayConfiguracion() && 'falta app/.env.local' }, async (t) => {
  const navA = await entrarComo(A);
  const navB = await entrarComo(B);
  const navC = await entrarComo(C);

  await t.test('las clases son los temas de un setlist: una lista ordenada con su número 01, 02 y 03', async () => {
    const html = (await navB.pedir('/connect/hangul')).html;
    const lista = /<ol class="setlist"[\s\S]*?<\/ol>/.exec(html)?.[0] ?? '';
    assert.ok(lista, 'las clases, en una lista ordenada (<ol class="setlist">)');
    assert.deepEqual([...lista.matchAll(/data-reto="([\w-]+)"/g)].map((m) => m[1]), RETOS.map((r) => r.id));
    assert.deepEqual([...lista.matchAll(/<span class="setlist__numero" aria-hidden="true">(\d+)<\/span>/g)].map((m) => m[1]), ['01', '02', '03']);
  });

  await t.test('una cuenta nueva no tiene nada en curso: las tres clases, disponibles con «Empezar», sin candados ni bloqueos', async () => {
    const html = (await navB.pedir('/connect/hangul')).html;
    for (const reto of RETOS) {
      const li = tarjeta(html, reto.id);
      assert.ok(li, `falta la tarjeta de ${reto.id}`);
      assert.ok(!enCurso(li) && !etiquetaEnCurso(li), `${reto.id}: sin empezar, no está en curso`);
      assert.ok(texto(li).includes('Sin empezar'), `${reto.id}: dice «Sin empezar»`);
      assert.ok(boton(li, 'Empezar'), `${reto.id}: «Empezar» lleva a la clase`);
    }
    assert.doesNotMatch(html, /aria-current="step"/, 'nada marcado como en curso');
    assert.doesNotMatch(html, /\b(disabled|aria-disabled)\b|candado|bloquead/i, 'nada bloqueado ni con candado');
  });

  await t.test('con dos clases a medias, solo la última que tocaste está EN CURSO: borde, etiqueta, progreso en texto y «Seguir»', async () => {
    await navA.enviar('/escenario/hangul-live-001/preguntas/1', { respuesta: 'annyeonghaseyo' });
    await tocadaHace(A.id, 'hangul-live-001', 60);
    await navA.enviar('/escenario/hangul-live-002/preguntas/1', { respuesta: 'sarang' });
    await navA.enviar('/escenario/hangul-live-002/preguntas/2', { respuesta: 'haengbok' });
    const html = (await navA.pedir('/connect/hangul')).html;
    const [l1, l2, l3] = RETOS.map((r) => tarjeta(html, r.id));
    // La 002, la última que tocaste: en curso.
    assert.ok(enCurso(l2), 'la 002 lleva el borde de la clase en curso');
    assert.match(l2, /<li[^>]*aria-current="step"/, 'la 002 se anuncia como el paso en curso');
    assert.ok(etiquetaEnCurso(l2), 'la 002 lleva la etiqueta «En curso»');
    assert.ok(texto(l2).includes('2 de 3 preguntas acertadas'), 'la 002 dice su progreso en texto');
    assert.match(boton(l2, 'Seguir'), /\bsetlist__seguir\b/, 'la 002 tiene «Seguir», grande');
    // La 001, también a medias pero tocada antes: su progreso y «Seguir», sin destacar.
    assert.ok(!enCurso(l1) && !etiquetaEnCurso(l1), 'la 001 no está destacada');
    assert.ok(texto(l1).includes('1 de 3 preguntas acertadas'), 'la 001 dice su progreso');
    assert.ok(boton(l1, 'Seguir'), 'la 001 se puede seguir');
    assert.doesNotMatch(boton(l1, 'Seguir'), /setlist__seguir/, 'el «Seguir» grande es solo el de la clase en curso');
    // La 003, sin empezar y disponible.
    assert.ok(!enCurso(l3) && boton(l3, 'Empezar'), 'la 003, sin empezar y disponible');
    assert.equal((html.match(/setlist__tema--en-curso/g) ?? []).length, 1, 'una sola clase en curso');
  });

  await t.test('si vuelves a la otra clase a medias, pasa a ser la clase en curso', async () => {
    await navA.enviar('/escenario/hangul-live-001/preguntas/2', { respuesta: 'gomawoyo' });
    const html = (await navA.pedir('/connect/hangul')).html;
    assert.ok(enCurso(tarjeta(html, 'hangul-live-001')), 'ahora la 001 está en curso');
    assert.ok(texto(tarjeta(html, 'hangul-live-001')).includes('2 de 3 preguntas acertadas'));
    assert.ok(!enCurso(tarjeta(html, 'hangul-live-002')), 'y la 002 ya no destaca');
  });

  await t.test('una clase terminada no está en curso: «Completado el…» y «Repetir»; sin nada a medias, no se destaca ninguna', async () => {
    for (const [n, r] of [[1, 'annyeonghaseyo'], [2, 'gomawoyo'], [3, 'paiting']]) await navC.enviar(`/escenario/hangul-live-001/preguntas/${n}`, { respuesta: r });
    const html = (await navC.pedir('/connect/hangul')).html;
    const l1 = tarjeta(html, 'hangul-live-001');
    assert.ok(texto(l1).includes('Completado el') && boton(l1, 'Repetir'), 'la 001, completada, con «Repetir»');
    assert.doesNotMatch(html, /setlist__tema--en-curso|etiqueta--en-curso/, 'sin clases a medias, ninguna destaca');
  });

  await t.test('otra cuenta no ve tu clase en curso: para ella, nada está en curso', async () => {
    const html = (await navB.pedir('/connect/hangul')).html;
    assert.doesNotMatch(html, /setlist__tema--en-curso|etiqueta--en-curso|preguntas acertadas/);
    assert.equal((texto(html).match(/Sin empezar/g) ?? []).length, 3);
  });
});
