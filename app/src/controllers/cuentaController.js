// CONTROLADOR de «Gestionar mi cuenta» (D149, E0159), siempre con la cuenta de la sesión (nunca un id del
// navegador). Se llega desde un acceso discreto al final de Mi K-ME.
// - Cambiar la contraseña (la actual, la nueva y su repetición): cierra las demás sesiones de la cuenta y
//   renueva la de ahora (otro identificador, la misma duración), que sigue abierta.
// - Generar un código de recuperación nuevo (con la contraseña actual): el anterior deja de valer y el nuevo
//   se enseña una sola vez, sin caché. Las cuentas de antes lo configuran aquí.

import { cambiarPassword } from '../services/authService.js';
import * as R from '../services/recuperacionService.js';
import { sinCache } from '../middleware/sinCache.js';

const TITULO = 'Gestionar mi cuenta';
const ERRORES_DE_CONTRASENA = new Set(['PASSWORD_INCORRECTA', 'PASSWORD_NO_VALIDA', 'PASSWORDS_DISTINTAS']);
const texto = (valor) => (typeof valor === 'string' ? valor : '');

async function pintar(req, res, estado = 200, { error = null } = {}) {
  const tieneRecuperacion = await R.tieneRecuperacion(req.session.usuarioId);
  res.status(estado).render('mi-cuenta', {
    titulo: TITULO, estilosExtra: ['/css/mi-cuenta.css'], tieneRecuperacion, error,
    contrasenaCambiada: estado === 200 && req.query.contrasena === '1',
  });
}

export async function mostrarCuenta(req, res, next) {
  try {
    await pintar(req, res);
  } catch (err) {
    next(err);
  }
}

export async function cambiarContrasena(req, res, next) {
  try {
    await cambiarPassword({
      idUsuario: req.session.usuarioId, actual: texto(req.body.actual), nueva: texto(req.body.password),
      repetida: texto(req.body.password_repetida), sidActual: req.sessionID,
    });
  } catch (err) {
    if (!ERRORES_DE_CONTRASENA.has(err.codigo)) return next(err);
    try {
      return await pintar(req, res, 400, { error: err.message });
    } catch (e) {
      return next(e);
    }
  }
  // La sesión de aquí se renueva (las demás ya se cerraron), con la misma cuenta y la misma duración.
  const { usuarioId, alias } = req.session;
  const duracion = req.session.cookie.originalMaxAge;
  req.session.regenerate((err) => {
    if (err) return next(err);
    req.session.usuarioId = usuarioId;
    req.session.alias = alias;
    if (duracion) req.session.cookie.maxAge = duracion;
    req.session.save((err2) => (err2 ? next(err2) : res.redirect('/mi-cuenta?contrasena=1')));
  });
}

export async function nuevoCodigo(req, res, next) {
  try {
    const habia = await R.tieneRecuperacion(req.session.usuarioId);
    const codigo = await R.renovarCodigo({ idUsuario: req.session.usuarioId, password: texto(req.body.actual) });
    sinCache(res);
    res.render('mi-cuenta-codigo', { titulo: 'Tu código de recuperación', estilosExtra: ['/css/mi-cuenta.css'], codigo, alias: req.session.alias, habia });
  } catch (err) {
    if (err.codigo !== 'PASSWORD_INCORRECTA') return next(err);
    try {
      await pintar(req, res, 400, { error: err.message });
    } catch (e) {
      next(e);
    }
  }
}
