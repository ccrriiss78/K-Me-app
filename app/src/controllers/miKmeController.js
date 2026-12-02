// CONTROLADOR de la página privada "Mi K-ME". Solo se llega aquí con sesión válida.
// Muestra el alias público, nunca el usuario con el que se entra (D020), y la imagen de perfil
// (D044): el avatar y el sello elegidos, que ya ha leído el middleware cargarPerfil.

import { buscarPorId } from '../models/usuarioModel.js';
import { tieneAvatares } from '../services/avatarService.js';
import { imagenesMiKme } from '../services/perfilService.js';
import { misRecompensas } from '../services/recompensaService.js';
import { verTuDecides } from '../services/tuDecidesService.js';
import { tieneRecuperacion } from '../services/recuperacionService.js';

export async function mostrarMiKme(req, res, next) {
  try {
    const cuenta = await buscarPorId(req.session.usuarioId);
    if (!cuenta) {
      // La cuenta ya no existe: cerramos la sesión huérfana.
      return req.session.destroy(() => res.redirect('/entrar'));
    }
    const perfil = imagenesMiKme(res.locals.perfilSesion, cuenta.alias);
    // Sin imagen de perfil, la bienvenida (D129; desde D153, sin título visible): si la cuenta ya tiene
    // avatares, invita a elegir uno; si no, a crear el primero. Se pregunta a la base de datos por la
    // cuenta de la sesión (que no haya imagen de perfil no quiere decir que no haya avatares). No se
    // elige nada solo: el fan pulsa «Usar en mi perfil».
    const bienvenida = !perfil.avatar && !perfil.sello
      ? { conAvatares: await tieneAvatares(req.session.usuarioId) }
      : null;
    // «Mis Kpopis» y «Mis tesoros» (D063, D064).
    const recompensas = await misRecompensas(req.session.usuarioId);
    // «K-ME · TÚ DECIDES» (D080): el voto de la cuenta y, si ya votó, los resultados. «?voto=guardado»
    // llega de la redirección tras votar y enseña la confirmación.
    const tuDecides = { ...(await verTuDecides(req.session.usuarioId)), guardado: req.query.voto === 'guardado' };
    // «Mi K-ME» definitiva (H, D129): su hoja, solo en esta página. Sustituye a la de la propuesta D «Tu
    // luz, tu historia» (E0104, mi-kme-luz.css), que se guarda sin usar.
    // ¿Tiene ya código de recuperación? (D149: las cuentas de antes ven el aviso para configurarlo.)
    const recuperacion = await tieneRecuperacion(req.session.usuarioId);
    // E0163: desde el aviso de Sello Studio («Ver en Mi K-ME»), la vuelta: solo a «Mis sellos» o a un sello.
    const volver = typeof req.query.volver === 'string' && /^\/studio\/sellos(?:\/\d+)?$/.test(req.query.volver)
      ? { href: req.query.volver, texto: req.query.volver === '/studio/sellos' ? 'Volver a Mis sellos' : 'Volver a tu sello' }
      : null;
    res.render('mi-kme', { titulo: 'Mi K-ME', estilosExtra: ['/css/mi-kme-personal.css'], cuenta, perfil, bienvenida, recompensas, tuDecides, recuperacion, volver });
  } catch (err) {
    next(err);
  }
}
