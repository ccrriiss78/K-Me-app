// Límites de intentos por dirección IP (express-rate-limit, contador en memoria).
// - Entrar: como máximo 10 intentos cada 15 minutos. Frena los ataques de fuerza bruta.
// - Registro: como máximo 10 intentos cada hora, contando también los fallidos (D019).
//   Frena la creación masiva de cuentas y que alguien vaya probando qué usuarios existen.

import rateLimit from 'express-rate-limit';

export const limiteIntentosLogin = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  handler: (req, res) => {
    res.status(429).render('entrar', {
      titulo: 'Entrar',
      error: 'Demasiados intentos. Espera unos minutos antes de volver a probar.',
    });
  },
});

// D149: recuperar el acceso (alias + código) y «Gestionar mi cuenta» (la contraseña actual): como máximo 10
// intentos FALLIDOS cada 15 minutos (los aciertos no cuentan). Frena a quien vaya probando códigos o
// contraseñas; con el límite alcanzado, ni el bueno pasa hasta que termine el plazo.
const MENSAJE_LIMITE = 'Demasiados intentos. Espera unos minutos antes de volver a probar.';

export const limiteRecuperar = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  skipSuccessfulRequests: true,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  handler: (req, res) => {
    res.status(429).render('recuperar', { titulo: 'Recuperar acceso', error: MENSAJE_LIMITE });
  },
});

export const limiteCuenta = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  skipSuccessfulRequests: true,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  handler: (req, res) => {
    res.status(429).render('mi-cuenta', { titulo: 'Gestionar mi cuenta', estilosExtra: ['/css/mi-cuenta.css'], tieneRecuperacion: null, error: MENSAJE_LIMITE });
  },
});

export const limiteRegistro = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 10,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  handler: (req, res) => {
    res.status(429).render('registro', {
      titulo: 'Crear cuenta',
      error: 'Demasiados registros desde este equipo. Espera una hora y vuelve a probar.',
    });
  },
});
