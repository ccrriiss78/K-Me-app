// CONTROLADOR de la imagen de perfil (D044, D055). Solo se llega aquí con sesión y token CSRF.
// Elegir o quitar vuelve a «Mi K-ME», donde se ve el resultado (salvo el sello desde Sello Studio, E0163). Algo que no existe en la cuenta
// (también lo de otra cuenta) da 404 con un mensaje claro.

import * as perfil from '../services/perfilService.js';

const ERRORES = {
  AVATAR_NO_EXISTE: [404, 'Ese avatar no existe.'],
  SELLO_NO_EXISTE: [404, 'Ese sello no existe.'],
};

// E0163: desde Sello Studio, el sello se pone en el perfil sin salir de allí («volver»: solo «Mis sellos» o
// el editor de un sello; cualquier otra cosa se ignora). Se vuelve con el aviso «Sello añadido a tu perfil».
const VOLVER_SELLO = /^\/studio\/sellos(?:\/\d+)?$/;
function destino(req) {
  const volver = req.body.volver;
  if (typeof volver !== 'string' || !VOLVER_SELLO.test(volver)) return '/mi-kme';
  return volver === '/studio/sellos' ? '/studio/sellos?perfil=sello#perfil-aviso' : `${volver}?guardado=1&perfil=sello#sello-guardado`;
}

function responder(accion) {
  return async (req, res, next) => {
    try {
      await accion(req);
      res.redirect(destino(req));
    } catch (err) {
      const conocido = ERRORES[err.codigo];
      if (!conocido) return next(err);
      res.status(conocido[0]).render('error', { titulo: 'No encontrado', mensaje: conocido[1] });
    }
  };
}

export const elegirAvatarPerfil = responder((req) => perfil.elegirAvatar({ idUsuario: req.session.usuarioId, valor: req.body.avatar }));
export const elegirSelloPerfil = responder((req) => perfil.elegirSello({ idUsuario: req.session.usuarioId, valor: req.body.sello }));
