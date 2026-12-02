// SERVICIO de autenticación: reglas de negocio sobre cuentas, contraseñas y acceso.
// Lo usan los controladores web (entrar y registro) y la herramienta local de cuentas.
// Cada cuenta tiene un usuario (privado, para entrar) y un alias (público). D020.

import argon2 from 'argon2';
import * as Usuario from '../models/usuarioModel.js';
import { aliasNoPermitido } from '../catalogos/palabras-no-permitidas.js';
import { generarCodigo, hashCodigo } from './recuperacionService.js';

// Parámetros recomendados por OWASP para Argon2id (memoria 64 MiB, 3 iteraciones, 4 hilos).
// También para el código de recuperación (recuperacionService.js).
export const OPCIONES_ARGON = { type: argon2.argon2id, memoryCost: 65536, timeCost: 3, parallelism: 4 };

export const hashPassword = (password) => argon2.hash(password, OPCIONES_ARGON);

// Longitud de la contraseña: de 12 a 128 caracteres, sin reglas de composición
// (no se exigen mayúsculas, números ni símbolos). Decisión de la autora, D016.
const PASSWORD_MIN = 12;
const PASSWORD_MAX = 128;

// Hash de "relleno" para que un usuario inexistente tarde lo mismo que uno real
// (evita adivinar qué usuarios existen midiendo el tiempo de respuesta).
let hashRelleno;

// Error de datos con un código, para que el controlador decida qué mensaje enseña (D021).
function errorDatos(mensaje, codigo = 'DATOS_NO_VALIDOS') {
  const e = new Error(mensaje);
  e.codigo = codigo;
  return e;
}

export function validarUsuario(usuario) {
  if (typeof usuario !== 'string' || !Usuario.NOMBRE_REGEX.test(usuario)) {
    return 'El usuario debe tener entre 3 y 30 caracteres: letras, números o guion bajo.';
  }
  return null;
}

// Si se pasa el usuario, comprueba además que el alias sea distinto: si fueran iguales,
// el usuario dejaría de ser secreto.
export function validarAlias(alias, usuario) {
  if (typeof alias !== 'string' || !Usuario.NOMBRE_REGEX.test(alias)) {
    return 'El alias debe tener entre 3 y 30 caracteres: letras, números o guion bajo.';
  }
  if (typeof usuario === 'string' && alias.toLowerCase() === usuario.toLowerCase()) {
    return 'El alias tiene que ser distinto de tu usuario.';
  }
  return null;
}

export function validarPassword(password) {
  if (typeof password !== 'string' || password.length < PASSWORD_MIN) {
    return `La contraseña debe tener al menos ${PASSWORD_MIN} caracteres.`;
  }
  if (password.length > PASSWORD_MAX) return `La contraseña no puede superar ${PASSWORD_MAX} caracteres.`;
  return null;
}

// Crea la cuenta y la devuelve ({ id, usuario, alias, creado_en, codigoRecuperacion }).
// Desde D149, con su código de recuperación: se guarda solo su hash, en la misma inserción, y el código se
// devuelve UNA vez para enseñarlo («Guarda tu código»); no se guarda en ningún otro sitio.
// Si algo falla, lanza un error con codigo: DATOS_NO_VALIDOS, ALIAS_IGUAL_USUARIO,
// ALIAS_NO_PERMITIDO, USUARIO_DUPLICADO o ALIAS_DUPLICADO.
export async function crearCuenta({ usuario, alias, password }) {
  const errorUsuario = validarUsuario(usuario);
  if (errorUsuario) throw errorDatos(errorUsuario);
  const errorAlias = validarAlias(alias);
  if (errorAlias) throw errorDatos(errorAlias);
  const errorDistinto = validarAlias(alias, usuario);
  if (errorDistinto) throw errorDatos(errorDistinto, 'ALIAS_IGUAL_USUARIO');
  // El alias es público (cabecera, Connect y, si se quiere, el sello): sin palabras no permitidas (D042).
  if (aliasNoPermitido(alias)) throw errorDatos('Ese alias no está permitido.', 'ALIAS_NO_PERMITIDO');
  const errorPass = validarPassword(password);
  if (errorPass) throw errorDatos(errorPass);
  const codigoRecuperacion = generarCodigo();
  const [hashDeLaPassword, hashRecuperacion] = await Promise.all([hashPassword(password), hashCodigo(codigoRecuperacion)]);
  const cuenta = await Usuario.crear({ usuario, alias, hashPassword: hashDeLaPassword, hashRecuperacion });
  return { ...cuenta, codigoRecuperacion };
}

// El id (texto) de la cuenta con ese usuario, o null. Solo para reconocer, en el registro, la cuenta que el
// mismo navegador acaba de crear; nunca se enseña.
export async function idDeUsuario(usuario) {
  if (typeof usuario !== 'string' || !Usuario.NOMBRE_REGEX.test(usuario)) return null;
  const cuenta = await Usuario.buscarPorUsuario(usuario);
  return cuenta ? String(cuenta.id) : null;
}

// ¿Es esa la contraseña de la cuenta? (Para «Gestionar mi cuenta»: siempre con la cuenta de la sesión.)
export async function passwordCorrecta({ idUsuario, password }) {
  if (typeof password !== 'string' || password.length > PASSWORD_MAX) return false;
  const hash = await Usuario.hashPasswordDe(idUsuario);
  if (!hash) return false;
  return argon2.verify(hash, password).catch(() => false);
}

// Cambia la contraseña desde «Gestionar mi cuenta»: la actual, la nueva y su repetición. Cierra las demás
// sesiones de la cuenta (no la de ahora: el controlador la renueva). Errores con codigo:
// PASSWORD_INCORRECTA, PASSWORD_NO_VALIDA o PASSWORDS_DISTINTAS; nada cambia.
export async function cambiarPassword({ idUsuario, actual, nueva, repetida, sidActual }) {
  if (!(await passwordCorrecta({ idUsuario, password: actual }))) throw errorDatos('La contraseña actual no es correcta.', 'PASSWORD_INCORRECTA');
  const errorPass = validarPassword(nueva);
  if (errorPass) throw errorDatos(errorPass, 'PASSWORD_NO_VALIDA');
  if (nueva !== repetida) throw errorDatos('Las dos contraseñas no coinciden.', 'PASSWORDS_DISTINTAS');
  await Usuario.cambiarPassword({ id: idUsuario, hashPassword: await hashPassword(nueva), salvoSid: sidActual });
}

// Devuelve la cuenta ({ id, alias, creado_en }) si el usuario y la contraseña son correctos; si no, null.
// No devuelve el usuario: lo que se guarda en la sesión y se muestra es el alias.
export async function comprobarCredenciales({ usuario, password }) {
  if (typeof usuario !== 'string' || typeof password !== 'string') return null;
  // Más de 128 caracteres nunca es una contraseña válida: se rechaza ANTES de calcular
  // ningún hash. Así nadie puede hacer trabajar al servidor enviando textos enormes.
  // Devuelve null, igual que una contraseña incorrecta: se ve el mismo mensaje.
  if (password.length > PASSWORD_MAX) return null;
  const cuenta = await Usuario.buscarPorUsuario(usuario);
  if (!cuenta) {
    hashRelleno ??= await hashPassword('relleno');
    await argon2.verify(hashRelleno, password); // mismo coste de tiempo, resultado ignorado
    return null;
  }
  const correcta = await argon2.verify(cuenta.hash_password, password);
  if (!correcta) return null;
  return { id: cuenta.id, alias: cuenta.alias, creado_en: cuenta.creado_en };
}
