// «MI CUENTA» EN LA CABECERA (D159, E0169; la autora: «si no lo busca ahí no lo ve», «búscale sitio»):
// «Gestionar mi cuenta» (los sonidos, la contraseña y el código de recuperación) ya no se encuentra solo al
// final de Mi K-ME. Al lado de «Salir» no cabe nada (a la fila le sobran 19 px: pasaría a dos filas), así que
// va DEBAJO de «Hola, alias», en la columna de la imagen de perfil: un enlace con un engranaje y «Mi cuenta»,
// de 44 px para pulsar, sin que la cabecera crezca (la autora lo aprobó así).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import ejs from 'ejs';

const leer = (p) => readFile(new URL(p, import.meta.url), 'utf8');
const sinComentarios = (css) => css.replace(/\/\*[\s\S]*?\*\//g, '');
const pintar = async (rutaActual = '/connect') => ejs.render(await leer('../src/views/_cabecera.ejs'), {
  titulo: 'Prueba', aliasSesion: 'fan_prueba', rutaActual, seccionActual: 'connect', perfilSesion: null,
  kpopisSesion: { icono: '/img/kpopi.svg', saldo: 5, nombre: 'Kpopis' }, csrfToken: 'ficticio',
});
const ENLACE = '<a class="nav__cuenta" href="/mi-cuenta" title="Gestionar mi cuenta"><span class="nav__cuenta-icono" aria-hidden="true"></span><span class="nav__cuenta-texto">Mi cuenta</span></a>';

test('1. Debajo de «Hola, alias», en la zona de la sesión: un enlace a «Gestionar mi cuenta» con su icono y «Mi cuenta»', async () => {
  const html = await pintar();
  const sesion = /<nav class="nav" aria-label="Sesión">([\s\S]*?)<\/nav>/.exec(html)?.[1] ?? '';
  const persona = /<span class="nav__persona">([\s\S]*?)<\/span>\s*(?=<a class="saldo-kpopis"|<form)/.exec(sesion)?.[1] ?? '';
  assert.match(persona, /^\s*<span class="nav__alias">Hola, <strong>fan_prueba<\/strong><\/span>/, 'primero el saludo, como siempre');
  assert.ok(persona.includes(ENLACE), 'debajo, el enlace');
  assert.equal((html.match(/href="\/mi-cuenta"/g) ?? []).length, 1, 'un solo acceso en la cabecera');
  const menu = /<nav class="menu"[^>]*>([\s\S]*?)<\/nav>/.exec(html)?.[1] ?? '';
  assert.equal((menu.match(/<a\b/g) ?? []).length, 5, 'las cinco pestañas no cambian');
});

test('2. En «Gestionar mi cuenta», el enlace se marca como la página actual', async () => {
  assert.match(await pintar('/mi-cuenta'), /<a class="nav__cuenta" href="\/mi-cuenta" aria-current="page" title="Gestionar mi cuenta">/);
  assert.doesNotMatch(await pintar('/connect'), /nav__cuenta"[^>]*aria-current/);
});

test('3. El engranaje: un dibujo propio, de una tinta, sin nada externo ni ejecutable', async () => {
  const svg = await leer('../public/img/menu/cuenta.svg');
  assert.match(svg, /^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg" viewBox="0 0 24 24"/);
  assert.doesNotMatch(svg, /<script|<image|<style|<foreignObject|\son\w+\s*=|href|url\(/i);
  const colores = new Set(svg.match(/#[0-9a-f]{3,6}\b/gi) ?? []);
  assert.ok(colores.size <= 1, 'una sola tinta');
});

test('4. Los estilos: la columna del saludo, 44 px para pulsar y el icono como máscara', async () => {
  const css = sinComentarios(await leer('../public/css/identidad.css'));
  assert.match(css, /\.nav__persona \{[^}]*display: flex;[^}]*flex-direction: column;/);
  assert.match(css, /\.nav__cuenta \{[^}]*min-height: 44px;/);
  assert.match(css, /\.nav__cuenta-icono \{[^}]*mask: url\('\/img\/menu\/cuenta\.svg'\)/);
  assert.doesNotMatch(css, /\.nav__alias \{ order: -1; \}/, 'el orden, en la columna (no se acumulan reglas sin efecto)');
});

test('5. Con avatar y sello en el perfil, el saldo se abrevia (la moneda y el número) para que «Mi cuenta» quepa en la fila', async () => {
  // La autora, con su cuenta (dos imágenes): la cabecera pasaba a dos filas (de 113 a 217 px, medido); eligió
  // «Texto + saldo abreviado». «Kpopis» sigue ahí para los lectores de pantalla.
  const css = sinComentarios(await leer('../public/css/identidad.css'));
  assert.match(css, /\.nav:has\(> \.perfil-cabecera--segunda\) \.saldo-kpopis__nombre \{[^}]*position: absolute;[^}]*width: 1px;[^}]*clip: rect\(0 0 0 0\);/);
});
