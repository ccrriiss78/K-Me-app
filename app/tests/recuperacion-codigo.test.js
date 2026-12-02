// EL CÓDIGO DE RECUPERACIÓN (D149, E0159). Lo genera K-ME en el servidor (nunca lo inventa la persona):
// - 30 símbolos de un alfabeto de 32 sin letras que se confunden (sin I, L, O ni U): 150 bits de azar, de
//   crypto (nunca Math.random); se enseña en 6 grupos de 5 para leerlo y copiarlo.
// - Al escribirlo da igual usar minúsculas, guiones o espacios; la O se lee como 0 y la I o la L, como 1.
// - Se guarda solo su representación segura (Argon2id, como las contraseñas): nunca el código en claro.
// - El permiso para recuperar dura 10 minutos.
// No necesitan base de datos.  Desde app/:  npm test

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import * as R from '../src/services/recuperacionService.js';

const FORMATO = /^[0-9A-HJKMNP-TV-Z]{5}(-[0-9A-HJKMNP-TV-Z]{5}){5}$/;

test('1. Un código: 30 símbolos del alfabeto sin letras confusas, en 6 grupos de 5, con al menos 128 bits de azar', () => {
  assert.equal(R.ALFABETO, '0123456789ABCDEFGHJKMNPQRSTVWXYZ');
  assert.equal(R.ALFABETO.length, 32);
  assert.equal(R.LONGITUD, 30);
  assert.ok(R.ENTROPIA_BITS >= 128, `${R.ENTROPIA_BITS} bits`);
  assert.equal(R.ENTROPIA_BITS, R.LONGITUD * Math.log2(R.ALFABETO.length));
  const vistos = new Set();
  for (let i = 0; i < 200; i++) {
    const c = R.generarCodigo();
    assert.match(c, FORMATO);
    assert.doesNotMatch(c, /[ILOU]/);
    vistos.add(c);
  }
  assert.equal(vistos.size, 200, 'nunca se repite');
});

test('2. El azar sale de crypto del servidor, nunca de Math.random', async () => {
  const fuente = await readFile(new URL('../src/services/recuperacionService.js', import.meta.url), 'utf8');
  assert.match(fuente, /from 'node:crypto'/);
  assert.match(fuente, /randomBytes\(/);
  assert.doesNotMatch(fuente, /Math\.random/);
  // Cada byte da 5 bits (256 es múltiplo de 32): todos los símbolos, igual de probables.
  const cuenta = new Map();
  for (let i = 0; i < 400; i++) for (const s of R.generarCodigo().replace(/-/g, '')) cuenta.set(s, (cuenta.get(s) ?? 0) + 1);
  assert.equal(cuenta.size, 32, 'salen los 32 símbolos');
});

test('3. Al escribirlo: minúsculas, guiones y espacios dan igual; O es 0, I y L son 1; lo que no es un código, null', () => {
  const c = R.generarCodigo();
  const limpio = c.replace(/-/g, '');
  assert.equal(R.normalizarCodigo(c), limpio);
  assert.equal(R.normalizarCodigo(c.toLowerCase()), limpio);
  assert.equal(R.normalizarCodigo(` ${c.replace(/-/g, ' ')} `), limpio);
  assert.equal(R.normalizarCodigo('O0IL1'.repeat(6)), '00111'.repeat(6));
  for (const malo of ['', 'ABC', limpio + 'A', limpio.slice(1) + 'U', 12345, null, undefined, 'Ñ'.repeat(30)]) {
    assert.equal(R.normalizarCodigo(malo), null, String(malo));
  }
  assert.equal(R.formatearCodigo(limpio), c);
});

test('4. Solo se guarda su representación segura (Argon2id), que sirve para comprobarlo y no lo contiene', async () => {
  const c = R.generarCodigo();
  const hash = await R.hashCodigo(c);
  assert.match(hash, /^\$argon2id\$/);
  assert.ok(!hash.includes(c.replace(/-/g, '')) && !hash.includes(c), 'el código no va en el hash');
  assert.equal(await R.verificarCodigo(hash, c), true);
  assert.equal(await R.verificarCodigo(hash, c.toLowerCase().replace(/-/g, ' ')), true, 'escrito de otra forma, también');
  assert.equal(await R.verificarCodigo(hash, R.generarCodigo()), false, 'otro código, no');
  assert.equal(await R.verificarCodigo(hash, 'no es un código'), false);
  assert.equal(await R.verificarCodigo(null, c), false, 'sin código guardado, no');
});

test('5. El permiso para recuperar dura 10 minutos y solo vale con su cuenta y su versión', () => {
  const ahora = Date.now();
  // El id de la cuenta, como lo da PostgreSQL (BIGSERIAL: texto de cifras); la versión, un entero.
  const permiso = R.crearPermiso({ idUsuario: '7', version: 3 }, ahora);
  assert.deepEqual(Object.keys(permiso).sort(), ['caduca', 'idUsuario', 'version']);
  assert.equal(R.AUTORIZACION_MS, 10 * 60 * 1000);
  assert.equal(R.permisoVigente(permiso, ahora + 60_000)?.idUsuario, '7');
  assert.equal(R.permisoVigente(permiso, ahora + R.AUTORIZACION_MS + 1), null, 'caducado');
  for (const malo of [null, undefined, {}, { idUsuario: '7' }, { idUsuario: 'x7', version: 3, caduca: ahora + 1000 }, { idUsuario: '7', version: '3', caduca: ahora + 1000 }, 'texto']) {
    assert.equal(R.permisoVigente(malo, ahora), null, JSON.stringify(malo));
  }
});
