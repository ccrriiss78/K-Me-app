// CONTROLADOR de los encuentros de Mi escenario (E0115): «PRIMER ENCORE · Sin fan no hay idol».
// Todas las rutas son privadas y los POST llevan CSRF (routes/index.js). Las reglas, en el servicio.
// - Sin JavaScript: aportar y recoger vuelven a la página (patrón POST, redirección, GET: recargar no
//   repite nada) con un aviso que sale del catálogo, nunca del texto de la URL.
// - Con JavaScript (public/js/encuentro.js, que pide JSON): «/estado» devuelve lo compartido cada 5 s,
//   y aportar y recoger responden el estado nuevo, sin recargar.
// - Un error (una acción que no existe, el encuentro cerrado, recoger antes de tiempo) pinta la misma
//   página con su mensaje (400), o el mensaje en JSON.

// Desde D118, en «Luces que nos unen», la conversación: la página recibe ?actuacion= (la que ve cada fan;
// nada se guarda), ?muro=todo y ?buscar= (sin JavaScript); publicar, reaccionar, quitar y borrar
// responden JSON al script (public/js/encuentro-conversacion.js y connect.js), sin recargar el
// reproductor, o vuelven a la página sin JavaScript.

import * as encuentros from '../services/encuentroService.js';
import * as conversacion from '../services/conversacionService.js';
import { permitirMarcoYouTube } from '../services/videoEncuentro.js';

// Los estilos del encuentro y, para el compositor (la paleta de iconos) y el muro, los de Connect A+C.
const ESTILOS = ['/css/connect-ac.css', '/css/escenario.css'];
const quiereJson = (req) => req.accepts(['html', 'json']) === 'json';
const pagina = (id) => `/escenario/encuentros/${encodeURIComponent(id)}`;
const conActuacion = (id, actuacion) => `${pagina(id)}?actuacion=${encodeURIComponent(actuacion)}`;

// [estado HTTP, mensaje]. NO_EXISTE, SIN_CONVERSACION y MENSAJE_NO_EXISTE pintan la página de error; los
// demás, la del encuentro con su mensaje.
const MENSAJES = {
  ACCION_NO_VALIDA: [400, 'Esa acción no existe.'],
  CERRADO: [400, 'Este encuentro está cerrado: ya no se puede aportar.'],
  NO_PUEDE_RECOGER: [400, 'Todavía no puedes recoger el lightstick.'],
  SIN_PREMIO: [400, 'Este encuentro no tiene nada que recoger.'],
  ACTUACION_NO_VALIDA: [400, 'Esa actuación no está en el encuentro.'],
  ICONOS_NO_VALIDOS: [400, 'Elige entre 1 y 5 iconos de la lista.'],
  REACCION_NO_VALIDA: [400, 'Esa reacción no existe.'],
  OPCION_NO_VALIDA: [400, 'Esa opción no existe.'],
  DEMASIADO_SEGUIDO: [429, 'Espera unos segundos antes de publicar otro mensaje.'],
  DEMASIADOS: [429, 'Has publicado muchos mensajes en poco tiempo. Vuelve dentro de un rato.'],
};
const NO_ENCONTRADO = {
  NO_EXISTE: 'Ese encuentro no existe.',
  SIN_CONVERSACION: 'Este encuentro no tiene conversación.',
  MENSAJE_NO_EXISTE: 'Ese mensaje no existe.',
};

// El aviso al volver de un formulario: solo si el valor es una acción del catálogo (o «recogido» y de
// verdad lo tiene, o «publicado» y «borrado» en un encuentro con conversación); si no, ninguno.
function avisoDe(query, e) {
  const accion = (id) => e.acciones.find((a) => a.id === id);
  if (accion(query.aportado)) return `${accion(query.aportado).hecho}. ¡Gracias por tu apoyo!`;
  if (accion(query.repetido)) return 'Ya diste este apoyo: cada uno cuenta una vez.';
  if (query.recogido === '1' && e.recogido && e.premio) return `¡Tu ${e.premio.clase.toLowerCase()} ${e.premio.nombre} ya está en Mis tesoros!`;
  if (query.publicado === '1' && e.conversacion) return 'Tu mensaje ya está en la conversación.';
  if (query.borrado === '1' && e.conversacion) return 'Mensaje borrado.';
  return '';
}

async function pintar(req, res, { estado = 200, error = null } = {}) {
  const encuentro = await encuentros.verPagina({
    idUsuario: req.session.usuarioId, id: req.params.id,
    // Tras un error al publicar, la página sigue en la actuación del mensaje.
    actuacion: req.query.actuacion ?? req.body?.actuacion, vista: req.query.muro, busqueda: req.query.buscar,
  });
  if (encuentro.video) permitirMarcoYouTube(res); // solo esta página, y solo al reproductor de YouTube
  res.status(estado).render('encuentro', {
    // La sala (Luces) y Primer Encore (D147), cada uno con su hoja: la composición de uno no alcanza al otro.
    titulo: encuentro.nombre, estilosExtra: [...ESTILOS, encuentro.conv ? '/css/encuentro-sala.css' : '/css/encuentro-encore.css'], encuentro, aviso: error ? '' : avisoDe(req.query, encuentro), error,
    estadoPublico: encuentros.publico(encuentro), // para el script: lo mismo que «/estado»
  });
}

async function responderError(err, req, res, next) {
  if (NO_ENCONTRADO[err.codigo]) {
    const mensaje = NO_ENCONTRADO[err.codigo];
    if (quiereJson(req)) return res.status(404).json({ error: mensaje });
    return res.status(404).render('error', { titulo: 'No encontrado', mensaje });
  }
  if (!MENSAJES[err.codigo]) return next(err);
  const [estado, mensaje] = MENSAJES[err.codigo];
  if (quiereJson(req)) return res.status(estado).json({ error: mensaje });
  try {
    await pintar(req, res, { estado, error: mensaje });
  } catch (otro) {
    next(otro);
  }
}

export async function mostrarEncuentro(req, res, next) {
  try {
    await pintar(req, res);
  } catch (err) {
    await responderError(err, req, res, next);
  }
}

// Lo compartido, para el script (cada 5 segundos): sin dibujos, ids ni usuarios privados.
export async function estadoEncuentro(req, res, next) {
  try {
    const estado = await encuentros.verEstado({ idUsuario: req.session.usuarioId, id: req.params.id });
    res.set('Cache-Control', 'no-store').json(encuentros.publico(estado));
  } catch (err) {
    await responderError(err, req, res, next);
  }
}

export async function aportarEncuentro(req, res, next) {
  try {
    const { nueva, estado } = await encuentros.aportar({ idUsuario: req.session.usuarioId, id: req.params.id, accion: req.body?.accion });
    if (quiereJson(req)) return res.json({ nueva, estado: encuentros.publico(estado) });
    // La acción ya está validada (es del catálogo).
    res.redirect(`${pagina(estado.id)}?${nueva ? 'aportado' : 'repetido'}=${encodeURIComponent(req.body.accion)}#tu-apoyo`);
  } catch (err) {
    await responderError(err, req, res, next);
  }
}

export async function recogerPremio(req, res, next) {
  try {
    const idUsuario = req.session.usuarioId;
    const resultado = await encuentros.recoger({ idUsuario, id: req.params.id });
    if (quiereJson(req)) {
      const estado = await encuentros.verEstado({ idUsuario, id: req.params.id });
      return res.json({ resultado, estado: encuentros.publico(estado) });
    }
    res.redirect(`${pagina(req.params.id)}?recogido=1#premio`);
  } catch (err) {
    await responderError(err, req, res, next);
  }
}

// --- La conversación (D118) ---

// Publicar: JSON (201 y el id) o volver a la actuación del mensaje con el aviso.
export async function publicarMensaje(req, res, next) {
  try {
    const { id, actuacion } = await conversacion.publicar({
      idUsuario: req.session.usuarioId, id: req.params.id, actuacion: req.body?.actuacion, iconos: req.body?.iconos,
    });
    if (quiereJson(req)) return res.status(201).json({ id });
    res.redirect(`${conActuacion(req.params.id, actuacion)}&publicado=1#conversacion`);
  } catch (err) {
    await responderError(err, req, res, next);
  }
}

// Tras reaccionar o quitar: las reacciones del mensaje en JSON (como en Connect) o volver a él.
async function responderReacciones(req, res, mensaje) {
  if (quiereJson(req)) return res.json(await conversacion.estadoReacciones({ idUsuario: req.session.usuarioId, idMensaje: mensaje.id }));
  res.redirect(`${conActuacion(req.params.id, mensaje.id_actuacion)}#mensaje-${mensaje.id}`);
}

export async function reaccionarMensaje(req, res, next) {
  try {
    const mensaje = await conversacion.reaccionar({ idUsuario: req.session.usuarioId, id: req.params.id, idMensaje: req.params.idMensaje, tipo: req.body?.tipo });
    await responderReacciones(req, res, mensaje);
  } catch (err) {
    await responderError(err, req, res, next);
  }
}

export async function quitarReaccionesMensaje(req, res, next) {
  try {
    const mensaje = await conversacion.quitarReacciones({ idUsuario: req.session.usuarioId, id: req.params.id, idMensaje: req.params.idMensaje, que: req.body?.que });
    await responderReacciones(req, res, mensaje);
  } catch (err) {
    await responderError(err, req, res, next);
  }
}

// Borrar el propio: JSON o volver a su actuación con el aviso. Si no es tuyo, 404 (no se dice que exista).
export async function eliminarMensaje(req, res, next) {
  try {
    const actuacion = await conversacion.eliminar({ idUsuario: req.session.usuarioId, id: req.params.id, idMensaje: req.params.idMensaje });
    if (quiereJson(req)) return res.json({ eliminado: true });
    res.redirect(`${conActuacion(req.params.id, actuacion)}&borrado=1#conversacion`);
  } catch (err) {
    await responderError(err, req, res, next);
  }
}
