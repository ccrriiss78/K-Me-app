// CONTROLADOR de los encuentros de Mi escenario (E0115): «PRIMER ENCORE · Sin fan no hay idol».
// Todas las rutas son privadas y los POST llevan CSRF (routes/index.js). Las reglas, en el servicio.
// - Sin JavaScript: aportar y recoger vuelven a la página (patrón POST, redirección, GET: recargar no
//   repite nada) con un aviso que sale del catálogo, nunca del texto de la URL.
// - Con JavaScript (public/js/encuentro.js, que pide JSON): «/estado» devuelve lo compartido cada 5 s,
//   y aportar y recoger responden el estado nuevo, sin recargar.
// - Un error (una acción que no existe, el encuentro cerrado, recoger antes de tiempo) pinta la misma
//   página con su mensaje (400), o el mensaje en JSON.

import * as encuentros from '../services/encuentroService.js';
import { permitirMarcoYouTube } from '../services/videoEncuentro.js';

const ESTILOS = ['/css/escenario.css'];
const quiereJson = (req) => req.accepts(['html', 'json']) === 'json';
const pagina = (id) => `/escenario/encuentros/${encodeURIComponent(id)}`;

const MENSAJES = {
  ACCION_NO_VALIDA: 'Esa acción no existe.',
  CERRADO: 'Este encuentro está cerrado: ya no se puede aportar.',
  NO_PUEDE_RECOGER: 'Todavía no puedes recoger el lightstick.',
  SIN_PREMIO: 'Este encuentro no tiene nada que recoger.',
};

// El aviso al volver de un formulario: solo si el valor es una acción del catálogo (o «recogido» y de
// verdad lo tiene); si no, ninguno.
function avisoDe(query, e) {
  const accion = (id) => e.acciones.find((a) => a.id === id);
  if (accion(query.aportado)) return `${accion(query.aportado).hecho}. ¡Gracias por tu apoyo!`;
  if (accion(query.repetido)) return 'Ya diste este apoyo: cada uno cuenta una vez.';
  if (query.recogido === '1' && e.recogido && e.premio) return `¡Tu ${e.premio.clase.toLowerCase()} ${e.premio.nombre} ya está en Mis tesoros!`;
  return '';
}

async function pintar(req, res, { estado = 200, error = null } = {}) {
  const encuentro = await encuentros.verPagina({ idUsuario: req.session.usuarioId, id: req.params.id });
  if (encuentro.video) permitirMarcoYouTube(res); // solo esta página, y solo al reproductor de YouTube
  res.status(estado).render('encuentro', {
    titulo: encuentro.nombre, estilosExtra: ESTILOS, encuentro, aviso: error ? '' : avisoDe(req.query, encuentro), error,
    estadoPublico: encuentros.publico(encuentro), // para el script: lo mismo que «/estado»
  });
}

async function responderError(err, req, res, next) {
  if (err.codigo === 'NO_EXISTE') {
    if (quiereJson(req)) return res.status(404).json({ error: 'Ese encuentro no existe.' });
    return res.status(404).render('error', { titulo: 'No encontrado', mensaje: 'Ese encuentro no existe.' });
  }
  const mensaje = MENSAJES[err.codigo];
  if (!mensaje) return next(err);
  if (quiereJson(req)) return res.status(400).json({ error: mensaje });
  try {
    await pintar(req, res, { estado: 400, error: mensaje });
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
