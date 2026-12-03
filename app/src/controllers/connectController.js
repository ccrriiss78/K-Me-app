// CONTROLADOR de Connect (D038): recibe la petición, llama al servicio y elige la vista.
// Todas las rutas son privadas (requiereSesion) y los POST llevan CSRF (ver routes/index.js).
// Después de cada acción se vuelve al muro (patrón «enviar y redirigir»: recargar no repite la acción).
// Excepción: si el script del muro (public/js/connect.js) pide JSON al reaccionar o al quitar
// reacciones, se responde solo con los números de esa publicación, y el muro no se recarga.
// Sin JavaScript, todo funciona igual, recargando.

import * as connect from '../services/connectService.js';
import {
  EMOCIONES, MAX_REACCIONES_POR_TIPO, ICONOS_MENSAJE, GRUPOS_ICONOS, MAX_ICONOS_MENSAJE, RETO_CONNECT,
} from '../catalogos/connect.js';

const ERRORES_VISIBLES = {
  EMOCION_NO_VALIDA: 'Elige una emoción de la lista.',
  REACCION_NO_VALIDA: 'Esa reacción no existe.',
  OPCION_NO_VALIDA: 'Esa opción no existe.',
  ICONOS_NO_VALIDOS: 'Elige hasta 5 iconos de la lista.',
  // El reto de Connect (E0115).
  ICONOS_RETO_NO_VALIDOS: `Elige exactamente ${RETO_CONNECT.iconos} iconos de la lista.`,
  YA_PARTICIPASTE: 'Ya has participado en este reto.',
  RETO_CERRADO: 'Este reto ya está cerrado.',
};

// El filtro del muro (desde E0115): «Todo» y «Retos del fan», las participaciones unidas a un reto. Sin
// Pregunta, Ánimo ni Recomendación (sus publicaciones de antes siguen en «Todo», con su etiqueta).
const FILTROS = [{ id: '', texto: 'Todo' }, { id: 'reto', texto: 'Retos del fan' }];

// pagina: { tipo, antes } de la dirección (solo al ver el muro; tras un error, el muro desde el principio).
async function pintarMuro(req, res, estado, extra = {}, pagina = {}) {
  const idUsuario = req.session.usuarioId;
  const [muro, disenos, mini, reto, recibidas] = await Promise.all([
    connect.verPaginaMuro({ idUsuario, tipo: pagina.tipo, antes: pagina.antes }),
    connect.disenosParaPublicar(idUsuario),
    connect.miniDiseno({ idUsuario, alias: req.session.alias }),
    connect.verRetoConnect({ idUsuario, idReto: RETO_CONNECT.id }),
    connect.marcaRecibidas(idUsuario),
  ]);
  res.status(estado).render('connect', {
    titulo: 'Connect',
    // La dirección visual A+C (D097): su hoja, solo en Connect.
    estilosExtra: ['/css/connect-ac.css'],
    filtros: FILTROS,
    filtroTipo: muro.tipo ?? '',
    antes: muro.antes,
    siguiente: muro.siguiente,
    miniDiseno: mini,
    emociones: EMOCIONES,
    maxReacciones: MAX_REACCIONES_POR_TIPO,
    disenos,
    iconosMensaje: ICONOS_MENSAJE,
    gruposIconos: GRUPOS_ICONOS,
    maxIconos: MAX_ICONOS_MENSAJE,
    publicaciones: muro.publicaciones,
    // La marca de partida de los avisos de reacciones recibidas (D158): lo de antes de cargar no avisa.
    recibidas,
    // El reto de Connect (E0115): su tarjeta y su compositor (abierto en la página si se pidió
    // «participar=1» o si hubo un error al participar).
    reto,
    participar: false,
    errorReto: null,
    participacion: false,
    error: null,
    publicada: false,
    eliminada: false,
    ...extra,
  });
}

// ¿Pide JSON el script del muro? Un formulario normal pide HTML.
const quiereJson = (req) => req.accepts(['html', 'json']) === 'json';

function responderError(err, req, res, next) {
  const json = quiereJson(req);
  if (err.codigo === 'NO_EXISTE') {
    if (json) return res.status(404).json({ error: 'Esa publicación no existe.' });
    return res.status(404).render('error', { titulo: 'No encontrado', mensaje: 'Esa publicación no existe.' });
  }
  // Un avatar o sello que no es de la cuenta (o que se acaba de borrar en otra pestaña): 404, como
  // en el resto de K-ME, pero con el muro y el formulario para elegir otro.
  if (err.codigo === 'DISENO_NO_EXISTE') return pintarMuro(req, res, 404, { error: 'Ese diseño no existe. Elige otro.' }).catch(next);
  const mensaje = ERRORES_VISIBLES[err.codigo];
  if (mensaje && json) return res.status(400).json({ error: mensaje });
  if (mensaje) return pintarMuro(req, res, 400, { error: mensaje }).catch(next);
  return next(err); // fallo inesperado (por ejemplo, de la base de datos): página de error
}

// Tras reaccionar o quitar: el estado nuevo en JSON para el script, o volver al muro.
async function responderReacciones(req, res) {
  if (quiereJson(req)) {
    return res.json(await connect.estadoReacciones({ idUsuario: req.session.usuarioId, idPublicacion: req.params.id }));
  }
  return res.redirect(`/connect#publicacion-${req.params.id}`);
}

// Los avisos de reacciones recibidas (D158): public/js/connect-recibidas.js lo pide cada 15 s con la página a
// la vista. Solo JSON, sin guardar en caché; solo el contenido de la cuenta de la sesión.
export async function recibidas(req, res, next) {
  try {
    res.set('Cache-Control', 'no-store').json(await connect.recibidas({ idUsuario: req.session.usuarioId, desde: req.query.desde }));
  } catch (err) {
    next(err);
  }
}

export async function mostrarMuro(req, res, next) {
  try {
    await pintarMuro(req, res, 200, {
      publicada: req.query.publicada === '1',
      eliminada: req.query.eliminada === '1',
      participacion: req.query.participacion === '1',
      participar: req.query.participar === '1',
    }, { tipo: req.query.tipo, antes: req.query.antes });
  } catch (err) {
    next(err);
  }
}

export async function publicar(req, res, next) {
  try {
    const { emocion, diseno, iconos } = req.body;
    await connect.publicar({ idUsuario: req.session.usuarioId, emocion, diseno, iconos });
    res.redirect('/connect?publicada=1');
  } catch (err) {
    responderError(err, req, res, next);
  }
}

// El reto de Connect (E0115): publicar la participación. Si algo no vale, el muro con el compositor del
// reto abierto y el aviso dentro (como el compositor normal).
export async function participarReto(req, res, next) {
  try {
    const { emocion, diseno, iconos } = req.body;
    const { id } = await connect.participarReto({ idUsuario: req.session.usuarioId, idReto: req.params.id, emocion, diseno, iconos });
    res.redirect(`/connect?participacion=1#publicacion-${id}`);
  } catch (err) {
    const mensaje = ERRORES_VISIBLES[err.codigo];
    if (mensaje && err.codigo !== 'NO_EXISTE') return pintarMuro(req, res, 400, { errorReto: mensaje, participar: true }).catch(next);
    responderError(err, req, res, next);
  }
}

export async function reaccionar(req, res, next) {
  try {
    await connect.reaccionar({ idUsuario: req.session.usuarioId, idPublicacion: req.params.id, tipo: req.body.tipo });
    await responderReacciones(req, res);
  } catch (err) {
    responderError(err, req, res, next);
  }
}

export async function quitarReacciones(req, res, next) {
  try {
    await connect.quitarReacciones({ idUsuario: req.session.usuarioId, idPublicacion: req.params.id, que: req.body.que });
    await responderReacciones(req, res);
  } catch (err) {
    responderError(err, req, res, next);
  }
}

export async function eliminarPublicacion(req, res, next) {
  try {
    await connect.eliminar({ idUsuario: req.session.usuarioId, idPublicacion: req.params.id });
    res.redirect('/connect?eliminada=1');
  } catch (err) {
    responderError(err, req, res, next);
  }
}
