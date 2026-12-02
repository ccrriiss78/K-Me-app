// CONTROLADOR del registro por formulario (T016). Sin correo (D018).
// Al terminar no abre sesión: lleva a /entrar con un aviso (D019).
// Los errores no dan pistas: código 400 y el mismo mensaje para todo (D021), salvo dos casos
// que no revelan nada de otras cuentas: el alias público ya en uso y el alias igual al usuario.
// Tras un error el formulario vuelve vacío (D022). Excepción (D036): si el error es solo del alias,
// se devuelve el usuario escrito para no tener que repetirlo. Las contraseñas nunca se devuelven.

// Desde D149 (E0159), al crearla no se va a /entrar: la respuesta enseña «Guarda tu código» con el código de
// recuperación real, sin caché y sin redirección (así el código no pasa por la sesión ni por una URL). Si el
// mismo navegador reenvía el formulario (recargar), no se crea otra cuenta (el usuario y el alias son únicos)
// y se le explica qué hacer; a cualquier otro, el mensaje general de siempre.

import { crearCuenta, idDeUsuario } from '../services/authService.js';
import { sinCache } from '../middleware/sinCache.js';

const MENSAJE_GENERAL = 'No se ha podido crear la cuenta. Revisa los datos y vuelve a intentarlo.';
const MENSAJES_VISIBLES = {
  ALIAS_DUPLICADO: 'Ese alias ya lo usa otro fan.', // el alias es público: decirlo no revela nada
  ALIAS_IGUAL_USUARIO: 'El alias tiene que ser distinto de tu usuario.',
  ALIAS_NO_PERMITIDO: 'Ese alias no está permitido. Elige otro.', // D042
};
// Errores que solo dependen del alias. En todos, el usuario ya ha pasado su validación
// (crearCuenta lo comprueba antes), así que se puede devolver al formulario tal cual.
const ERRORES_DEL_ALIAS = new Set(['ALIAS_DUPLICADO', 'ALIAS_IGUAL_USUARIO', 'ALIAS_NO_PERMITIDO']);

const texto = (valor) => (typeof valor === 'string' ? valor : '');

export function mostrarRegistro(req, res) {
  if (req.session.usuarioId) return res.redirect('/mi-kme');
  res.render('registro', { titulo: 'Crear cuenta', error: null });
}

export async function procesarRegistro(req, res, next) {
  if (req.session.usuarioId) return res.redirect('/mi-kme');
  const usuario = texto(req.body.usuario).trim();
  const alias = texto(req.body.alias).trim();
  const password = texto(req.body.password);
  const repetida = texto(req.body.password_repetida);
  const rechazar = (mensaje, { errorEnAlias = false } = {}) => res.status(400).render('registro', {
    titulo: 'Crear cuenta',
    error: mensaje,
    errorEnAlias,
    usuarioEscrito: errorEnAlias ? usuario : '',
  });

  if (password !== repetida) return rechazar(MENSAJE_GENERAL);
  let cuenta;
  try {
    cuenta = await crearCuenta({ usuario, alias, password });
  } catch (err) {
    if (!err.codigo) return next(err); // fallo inesperado (por ejemplo, de la base de datos): página de error
    // ¿Es la cuenta que este navegador acaba de crear? (La sesión guarda solo su id, nunca el usuario.)
    if ((err.codigo === 'USUARIO_DUPLICADO' || err.codigo === 'ALIAS_DUPLICADO') && req.session.cuentaRecienCreada) {
      try {
        if ((await idDeUsuario(usuario)) === req.session.cuentaRecienCreada) {
          return res.status(409).render('registro', { titulo: 'Crear cuenta', error: null, yaCreada: true });
        }
      } catch (e) {
        return next(e);
      }
    }
    return rechazar(MENSAJES_VISIBLES[err.codigo] ?? MENSAJE_GENERAL, { errorEnAlias: ERRORES_DEL_ALIAS.has(err.codigo) });
  }
  req.session.cuentaRecienCreada = String(cuenta.id);
  sinCache(res);
  res.render('codigo-recuperacion', {
    titulo: 'Guarda tu código', contexto: 'registro', codigo: cuenta.codigoRecuperacion, alias: cuenta.alias,
  });
}
