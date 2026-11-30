// La franja del hangul en las expresiones de HANGUL LIVE (la autora, 29/11, opción A de tres capturas): el
// fucsia de las comillas del logo (#E83475) con menos saturación, #BD426F, y el hangul en blanco. Solo en las
// tarjetas de las expresiones (no en las opciones de las preguntas). Contraste AA.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const CSS = readFileSync(new URL('../public/css/escenario.css', import.meta.url), 'utf8');
const LOGO = readFileSync(new URL('../public/img/logo-kme.svg', import.meta.url), 'utf8');
const regla = (selector) => new RegExp(`(?:^|[}\\s])${selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*\\{([^}]*)\\}`).exec(CSS)?.[1] ?? '';
const rgb = (hex) => hex.replace('#', '').match(/../g).map((x) => parseInt(x, 16) / 255);
const lum = (hex) => { const [r, g, b] = rgb(hex).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
const contraste = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };
// Matiz y saturación (HSL) de un color.
function hs(hex) {
  const [r, g, b] = rgb(hex); const max = Math.max(r, g, b), min = Math.min(r, g, b), l = (max + min) / 2, d = max - min;
  const s = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1));
  const h = d === 0 ? 0 : max === r ? 60 * (((g - b) / d) % 6) : max === g ? 60 * ((b - r) / d + 2) : 60 * ((r - g) / d + 4);
  return { h: (h + 360) % 360, s };
}

test('Las expresiones llevan el hangul en blanco sobre una franja magenta #BD426F', () => {
  const r = regla('.expresion__hangul');
  assert.match(r, /background:\s*#bd426f/i);
  assert.match(r, /color:\s*#fff\b/i);
});

test('La franja sale del fucsia de las comillas del logo, con el mismo matiz y menos saturación', () => {
  assert.ok(LOGO.includes('#E83475'), 'el fucsia del logo');
  const logo = hs('#E83475'), franja = hs('#BD426F');
  assert.ok(Math.abs(logo.h - franja.h) < 3, `mismo matiz (${logo.h.toFixed(0)}° y ${franja.h.toFixed(0)}°)`);
  assert.ok(franja.s < logo.s - 0.2, 'unos tonos más desaturada');
});

test('El hangul blanco sobre la franja cumple el contraste AA (4,5 o más)', () => {
  assert.ok(contraste('#ffffff', '#BD426F') >= 4.5, contraste('#ffffff', '#BD426F').toFixed(2));
});

test('Las opciones de las preguntas no llevan la franja', () => {
  assert.doesNotMatch(regla('.opcion__hangul'), /background/);
});
