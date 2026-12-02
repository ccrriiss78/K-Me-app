// SERVICIO de recuperación del acceso (D149, E0159). Sin correo: un código que genera K-ME.
// - El código: 30 símbolos de un alfabeto de 32 sin letras que se confunden (sin I, L, O ni U), al azar de
//   crypto: 150 bits. Se enseña en 6 grupos de 5 para leerlo y copiarlo, y se acepta escrito como sea.
// - Se guarda solo su hash (Argon2id, como las contraseñas): nunca en claro, ni en la sesión ni en la URL.
// - Recuperar: alias público + código. Si vale, un permiso de 10 minutos (cuenta y versión del código, del
//   servidor) para ver el usuario o poner una contraseña nueva. Hacerlo gasta el código y da uno nuevo, en
//   una sola instrucción que compara la versión: si dos peticiones llegan a la vez, solo vale una.
// - Las cuentas de antes no tienen código: lo generan en «Gestionar mi cuenta» mientras pueden entrar.
// No promete el cumplimiento de ningún estándar de identidad: es la recuperación sin correo que decidió la
// autora para una app local de demostración.

import { randomBytes } from 'node:crypto';
import argon2 from 'argon2';
import * as Usuario from '../models/usuarioModel.js';
import { OPCIONES_ARGON, validarPassword, hashPassword, passwordCorrecta } from './authService.js';

export const ALFABETO = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
export const LONGITUD = 30;
export const ENTROPIA_BITS = LONGITUD * Math.log2(ALFABETO.length); // 150
export const AUTORIZACION_MS = 10 * 60 * 1000;
const GRUPO = 5;
// Al escribirlo, la O se lee como 0 y la I y la L, como 1 (no están en el alfabeto).
const EQUIVALENCIAS = { O: '0', I: '1', L: '1' };

function errorConCodigo(mensaje, codigo) {
  const e = new Error(mensaje);
  e.codigo = codigo;
  return e;
}

// Cada byte da sus 5 bits de abajo: como 256 es múltiplo de 32, los 32 símbolos son igual de probables.
export function generarCodigo() {
  let limpio = '';
  for (const byte of randomBytes(LONGITUD)) limpio += ALFABETO[byte & 31];
  return formatearCodigo(limpio);
}

export function formatearCodigo(limpio) {
  return limpio.match(new RegExp(`.{1,${GRUPO}}`, 'g')).join('-');
}

// El código tal como se guarda y se compara (30 símbolos, sin guiones), o null si no lo es.
export function normalizarCodigo(texto) {
  if (typeof texto !== 'string' || texto.length > 80) return null;
  const limpio = texto.toUpperCase().replace(/[\s-]/g, '').replace(/[OIL]/g, (c) => EQUIVALENCIAS[c]);
  if (limpio.length !== LONGITUD) return null;
  for (const c of limpio) if (!ALFABETO.includes(c)) return null;
  return limpio;
}

export async function hashCodigo(codigo) {
  const limpio = normalizarCodigo(codigo);
  if (!limpio) throw new Error('No es un código de recuperación.');
  return argon2.hash(limpio, OPCIONES_ARGON);
}

export async function verificarCodigo(hash, codigo) {
  const limpio = normalizarCodigo(codigo);
  if (typeof hash !== 'string' || !limpio) return false;
  try {
    return await argon2.verify(hash, limpio);
  } catch {
    return false;
  }
}

// Un hash de relleno: sin cuenta, sin código o con un código mal escrito, se hace el mismo trabajo que con
// uno de verdad, para que el tiempo de respuesta no diga si el alias existe.
let hashRelleno;
async function trabajoDeRelleno() {
  hashRelleno ??= await argon2.hash(formatearCodigo('0'.repeat(LONGITUD)).replace(/-/g, ''), OPCIONES_ARGON);
  await argon2.verify(hashRelleno, 'relleno').catch(() => false);
}

// ── El permiso de recuperar (va en la sesión del servidor; nunca lo decide el navegador) ──────────────────
export function crearPermiso({ idUsuario, version }, ahora = Date.now()) {
  return { idUsuario: String(idUsuario), version, caduca: ahora + AUTORIZACION_MS };
}

export function permisoVigente(permiso, ahora = Date.now()) {
  if (!permiso || typeof permiso !== 'object') return null;
  const { idUsuario, version, caduca } = permiso;
  if (typeof idUsuario !== 'string' || !/^\d+$/.test(idUsuario)) return null;
  if (!Number.isInteger(version) || typeof caduca !== 'number' || caduca <= ahora) return null;
  return permiso;
}

// ¿Valen el alias y el código? Devuelve { idUsuario, version } o null, con el mismo trabajo en todos los casos.
export async function comprobarCodigo({ alias, codigo }) {
  const aliasLimpio = typeof alias === 'string' ? alias.trim() : '';
  const cuenta = Usuario.NOMBRE_REGEX.test(aliasLimpio) ? await Usuario.buscarRecuperacionPorAlias(aliasLimpio) : null;
  if (!cuenta?.recuperacion_hash || !normalizarCodigo(codigo)) {
    await trabajoDeRelleno();
    return null;
  }
  const vale = await verificarCodigo(cuenta.recuperacion_hash, codigo);
  return vale ? { idUsuario: cuenta.id, version: cuenta.recuperacion_version } : null;
}

// Con el permiso: ver el usuario ('usuario') o poner una contraseña nueva ('password'). Los errores del
// formulario se comprueban ANTES: no gastan el código. Si el código ya se gastó o se cambió, CODIGO_USADO.
// Devuelve { usuario, alias, codigo (el nuevo), passwordCambiada }.
export async function completar({ permiso, accion, password, repetida }) {
  if (accion === 'password') {
    const error = validarPassword(password);
    if (error) throw errorConCodigo(error, 'PASSWORD_NO_VALIDA');
    if (password !== repetida) throw errorConCodigo('Las dos contraseñas no coinciden.', 'PASSWORDS_DISTINTAS');
  } else if (accion !== 'usuario') {
    throw errorConCodigo('Elige qué quieres recuperar.', 'ACCION_NO_VALIDA');
  }
  const codigo = generarCodigo();
  const [nuevoHash, nuevoHashPassword] = await Promise.all([hashCodigo(codigo), accion === 'password' ? hashPassword(password) : null]);
  const cuenta = await Usuario.consumirRecuperacion({ id: permiso.idUsuario, version: permiso.version, nuevoHash, nuevoHashPassword });
  if (!cuenta) throw errorConCodigo('Este código ya no vale: se ha usado o se ha cambiado. Vuelve a empezar.', 'CODIGO_USADO');
  return { usuario: cuenta.usuario, alias: cuenta.alias, codigo, passwordCambiada: accion === 'password' };
}

// «Gestionar mi cuenta»: un código nuevo con la contraseña actual. El anterior deja de valer.
export async function renovarCodigo({ idUsuario, password }) {
  if (!(await passwordCorrecta({ idUsuario, password }))) throw errorConCodigo('La contraseña actual no es correcta.', 'PASSWORD_INCORRECTA');
  const codigo = generarCodigo();
  await Usuario.renovarRecuperacion({ id: idUsuario, nuevoHash: await hashCodigo(codigo) });
  return codigo;
}

export const tieneRecuperacion = (idUsuario) => Usuario.tieneRecuperacion(idUsuario);
