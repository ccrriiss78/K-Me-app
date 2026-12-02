// CONTROLADOR de «Recuperar acceso» (D149, E0159). Sin correo: alias público + código de recuperación.
// - Paso 1 (/recuperar): si el alias y el código valen, la sesión se renueva (evita la fijación de sesión) y
//   guarda un permiso de 10 minutos SOLO para recuperar: la cuenta y la versión del código, del servidor. No se
//   guarda usuarioId: no es una sesión normal. Si no valen, el mismo mensaje sea cual sea el motivo.
// - Paso 2 (/recuperar/acceso): ver el usuario o poner una contraseña nueva. Gasta el código de una vez y da
//   uno nuevo, que se enseña una sola vez (sin caché); la sesión de la recuperación se cierra. Si otra petición
//   lo gastó antes (o se generó otro), 409 y vuelta al paso 1. Los errores del formulario no lo gastan.

import * as R from '../services/recuperacionService.js';
import { sinCache } from '../middleware/sinCache.js';

const TITULO = 'Recuperar acceso';
const NO_VALE = 'El alias o el código no son válidos.';
const ERRORES_DEL_FORMULARIO = new Set(['PASSWORD_NO_VALIDA', 'PASSWORDS_DISTINTAS', 'ACCION_NO_VALIDA']);
const texto = (valor) => (typeof valor === 'string' ? valor : '');

export function mostrarRecuperar(req, res) {
  if (req.session.usuarioId) return res.redirect('/mi-kme');
  res.render('recuperar', { titulo: TITULO, error: null });
}

export async function procesarRecuperar(req, res, next) {
  if (req.session.usuarioId) return res.redirect('/mi-kme');
  try {
    const valido = await R.comprobarCodigo({ alias: req.body.alias, codigo: req.body.codigo });
    if (!valido) return res.status(400).render('recuperar', { titulo: TITULO, error: NO_VALE });
    req.session.regenerate((err) => {
      if (err) return next(err);
      req.session.recuperacion = R.crearPermiso(valido);
      req.session.save((err2) => (err2 ? next(err2) : res.redirect('/recuperar/acceso')));
    });
  } catch (err) {
    next(err);
  }
}

// El permiso de la sesión, si sigue vigente; si no, se quita.
function permisoDe(req) {
  const permiso = R.permisoVigente(req.session.recuperacion);
  if (!permiso) delete req.session.recuperacion;
  return permiso;
}

export function mostrarAccesoRecuperado(req, res) {
  if (!permisoDe(req)) return res.redirect('/recuperar');
  sinCache(res);
  res.render('recuperar-acceso', { titulo: TITULO, error: null });
}

export async function completarRecuperacion(req, res, next) {
  const permiso = permisoDe(req);
  if (!permiso) return res.redirect('/recuperar');
  sinCache(res);
  let resultado;
  try {
    resultado = await R.completar({
      permiso, accion: req.body.accion, password: texto(req.body.password), repetida: texto(req.body.password_repetida),
    });
  } catch (err) {
    if (ERRORES_DEL_FORMULARIO.has(err.codigo)) return res.status(400).render('recuperar-acceso', { titulo: TITULO, error: err.message });
    if (err.codigo === 'CODIGO_USADO') {
      delete req.session.recuperacion;
      return res.status(409).render('recuperar', { titulo: TITULO, error: err.message });
    }
    return next(err);
  }
  // Hecho: la sesión de la recuperación se cierra; se vuelve a entrar por la puerta de siempre.
  req.session.destroy((err) => {
    if (err) return next(err);
    res.clearCookie('kme.sid');
    res.render('codigo-recuperacion', {
      titulo: 'Guarda tu código', contexto: 'recuperacion',
      codigo: resultado.codigo, alias: resultado.alias, usuario: resultado.usuario, passwordCambiada: resultado.passwordCambiada,
    });
  });
}
