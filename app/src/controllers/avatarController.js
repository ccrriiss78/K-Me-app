// CONTROLADOR de Avatar Studio (contrato v1 con ChatGPT, 23/11/2026).
// - Páginas: «Mis avatares» y el editor (nuevo o guardado). El editor lo monta el script de ChatGPT
//   (public/js/avatar-studio.js) en el contenedor #avatar-studio, con los datos del contrato.
// - Rutas JSON para ese script: listar, leer, crear, guardar (con versión), duplicar y borrar.
//   Duplicar y borrar también funcionan con un formulario normal (sin JavaScript): vuelven a la lista.
// Todas son privadas (requiereSesionOJson) y los POST llevan CSRF (ver routes/index.js).

import * as avatares from '../services/avatarService.js';
import { dibujarAvatar, obtenerCatalogo } from '../services/avatarCatalogo.js';
import { estaConfirmado, leerBorrados } from '../services/borrarVarios.js';
import { datosParaEditor } from '../services/canjeService.js';
import { recetaPresentacion } from '../catalogos/presentacion.js';
import { SUGERENCIAS_NOMBRE } from '../catalogos/avatar-nombres.js';

const ERRORES = {
  OPCION_NO_VALIDA: [400, 'Esa opción no existe.'],
  NOMBRE_NO_VALIDO: [400, 'Ponle al avatar un nombre de 1 a 40 caracteres.'],
  RECETA_DEMASIADO_GRANDE: [413, 'El avatar ocupa demasiado para guardarlo.'],
  LIMITE: [409, `Ya tienes ${avatares.MAX_AVATARES} avatares, el máximo. Borra uno para crear otro.`],
  VERSION: [409, 'Este avatar ha cambiado desde que lo abriste.'],
  NO_EXISTE: [404, 'Ese avatar no existe.'],
  PIEZA_NO_ES_TUYA: [403, 'Esa prenda todavía no es tuya: canjéala en Colección «K».'],
};

// ¿Lo pide un script (JSON) o el navegador (una página)?
const quiereJson = (req) => req.is('application/json') || req.accepts(['html', 'json']) === 'json';

function responderErrorJson(err, res, next) {
  const conocido = ERRORES[err.codigo];
  if (!conocido) return next(err); // fallo inesperado (por ejemplo, de la base de datos)
  const [estado, error] = conocido;
  return res.status(estado).json(err.codigo === 'VERSION' ? { error, version: err.version } : { error });
}

function noExiste(res) {
  return res.status(404).render('error', { titulo: 'No encontrado', mensaje: 'Ese avatar no existe.' });
}

// La página «Mis avatares» (diseño aprobado por la autora el 30/11; E0123): UN avatar cada vez, el que pide
// ?avatar=<id> si es de la cuenta (si no, el primero: el más reciente), con su posición, el anterior y el
// siguiente; todos por su nombre en el selector y en «Gestionar colección». Con un aviso o un error si los
// hay. «elegir» y «nombreEscrito»: al volver de un nombre que no se ha guardado, ese avatar y lo escrito.
async function pintarLista(req, res, estado = 200, { error = null, elegir = null, nombreEscrito = null } = {}) {
  const filas = await avatares.verAvatares(req.session.usuarioId);
  const pedido = String(elegir ?? req.query.avatar ?? '');
  const indice = Math.max(0, filas.findIndex((f) => String(f.id) === pedido));
  const fila = filas[indice] ?? null;
  res.status(estado).render('avatares', {
    titulo: 'Mis avatares',
    estilosExtra: ['/css/mis-avatares.css'],
    avatares: filas.map((f) => ({ id: String(f.id), nombre: f.nombre })),
    elegido: fila ? { ...avatares.resumen(fila), dibujo: dibujarAvatar(fila.composicion, { encuadre: 'cuerpo' }) } : null,
    posicion: indice + 1,
    anterior: indice > 0 ? { id: String(filas[indice - 1].id), nombre: filas[indice - 1].nombre } : null,
    siguiente: filas[indice + 1] ? { id: String(filas[indice + 1].id), nombre: filas[indice + 1].nombre } : null,
    sugerencias: SUGERENCIAS_NOMBRE,
    nombreEscrito,
    maximo: avatares.MAX_AVATARES,
    eliminado: req.query.eliminado === '1',
    borrados: leerBorrados(req.query.borrados, avatares.MAX_AVATARES),
    duplicado: req.query.duplicado === '1',
    nombreGuardado: req.query.nombre === 'guardado',
    error,
  });
}

// «Mis avatares» (página) o su lista en JSON.
export async function mostrarAvatares(req, res, next) {
  try {
    if (quiereJson(req)) {
      const filas = await avatares.verAvatares(req.session.usuarioId);
      return res.json({
        maximo: avatares.MAX_AVATARES,
        avatares: filas.map((f) => ({ ...avatares.resumen(f), actualizadoEn: f.actualizado_en.toISOString() })),
      });
    }
    await pintarLista(req, res);
  } catch (err) {
    next(err);
  }
}

// Borrar varios o todos (D058).
// - Formulario sin «confirmar»: página de confirmación con el número y los nombres (no borra nada).
// - Con «confirmar»: borra los ids confirmados y vuelve a la lista con «?borrados=N».
// - JSON (el editor, al llegar al límite): siempre con «confirmar»; responde { borrados }.
const NADA_QUE_BORRAR = 'Elige al menos un avatar para borrar.';
export async function borrarAvatares(req, res, next) {
  const json = quiereJson(req);
  const idUsuario = req.session.usuarioId;
  const cuerpo = req.body ?? {};
  try {
    if (!estaConfirmado(cuerpo)) {
      if (json) return res.status(400).json({ error: 'Falta la confirmación.' });
      const lista = await avatares.prepararBorrado({ idUsuario, cuerpo });
      if (!lista.length) return await pintarLista(req, res, 400, { error: NADA_QUE_BORRAR });
      return res.render('borrar-varios', {
        titulo: 'Borrar avatares', lista, singular: 'avatar', plural: 'avatares',
        accion: '/studio/avatares/borrar', volver: '/studio/avatares',
        aviso: 'Los sellos que lleven alguno de estos avatares conservan su copia. Si alguno es tu imagen de perfil, el perfil se quedará sin él.',
      });
    }
    const borrados = await avatares.borrarVarios({ idUsuario, cuerpo });
    if (json) return res.json({ borrados });
    res.redirect(`/studio/avatares?borrados=${borrados}`);
  } catch (err) {
    if (err.codigo !== 'NADA_QUE_BORRAR') return next(err);
    if (json) return res.status(400).json({ error: NADA_QUE_BORRAR });
    try {
      await pintarLista(req, res, 400, { error: NADA_QUE_BORRAR });
    } catch (e) {
      next(e);
    }
  }
}

// «Volver a tu sello» (D115): si vienes de Sello Studio, la dirección de ese sello. Solo una dirección de
// un sello de K-ME («nuevo» o un número), escrita tal cual: nada de otras páginas ni de otros sitios. Si el
// sello no es de la cuenta, al volver su página da 404, como siempre.
const volverASello = (valor) => (typeof valor === 'string' && /^\/studio\/sellos\/(nuevo|\d{1,12})$/.test(valor) ? valor : null);

async function pintarEditor(req, res, { id = '', version = '', nombre = 'Mi avatar' } = {}) {
  // Colección «K» (E0083): las piezas de canje que la cuenta aún no tiene no se pueden poner; desde T068 se
  // ven «por canjear», con su nombre y su precio, y el saldo de la cuenta (canje).
  const { bloqueadas, canje } = await datosParaEditor(req.session.usuarioId);
  // Un avatar nuevo empieza con el de presentación (la Base 01 del editor con los ojos que eligió la autora,
  // E0123); uno guardado, con su receta.
  const presentacion = id ? null : avatares.leerReceta(recetaPresentacion(obtenerCatalogo().datos.bases[0].avatar));
  res.render('avatar-editor', {
    titulo: id ? 'Editar avatar' : 'Nuevo avatar', id, version, nombre, bloqueadas, canje, presentacion,
    volverSello: volverASello(req.query.volver),
    // Los estilos aprobados del editor, limitados a su contenedor (T037).
    // y los de las partes propias de la app (nombre, «Guardar», límite).
    estilosExtra: ['/editor/css/kme-muestras-app.css', '/css/avatar-studio.css'],
  });
}

export async function nuevoAvatar(req, res, next) {
  try { await pintarEditor(req, res); } catch (err) { next(err); }
}

// El editor con un avatar guardado (página) o el avatar en JSON.
export async function abrirAvatar(req, res, next) {
  const json = quiereJson(req);
  try {
    const fila = await avatares.abrir({ idUsuario: req.session.usuarioId, idAvatar: req.params.id });
    if (json) return res.json({ ...avatares.resumen(fila), receta: fila.composicion });
    await pintarEditor(req, res, { id: String(fila.id), version: String(fila.version), nombre: fila.nombre });
  } catch (err) {
    if (!json && err.codigo === 'NO_EXISTE') return noExiste(res);
    if (json) return responderErrorJson(err, res, next);
    next(err);
  }
}

export async function crearAvatar(req, res, next) {
  try {
    const creado = await avatares.crear({ idUsuario: req.session.usuarioId, nombre: req.body?.nombre, receta: req.body?.receta });
    res.status(201).json(creado);
  } catch (err) {
    responderErrorJson(err, res, next);
  }
}

export async function guardarAvatar(req, res, next) {
  try {
    const guardado = await avatares.guardar({
      idUsuario: req.session.usuarioId,
      idAvatar: req.params.id,
      nombre: req.body?.nombre,
      receta: req.body?.receta,
      version: req.body?.version,
    });
    res.json(guardado);
  } catch (err) {
    responderErrorJson(err, res, next);
  }
}

// Cambiar solo el nombre desde «Mis avatares» (E0123): con la versión que se vio. Formulario: vuelve a ese
// avatar con «Nombre guardado.»; si no se puede, la página otra vez, con el mensaje y LO ESCRITO en el campo
// (nunca se pierde sin avisar). JSON: { id, nombre, version } o el error.
const CAMBIO_EN_OTRO_SITIO = 'Este avatar ha cambiado desde que abriste la página (por ejemplo, en el editor). Arriba ves el nombre que tiene ahora; si prefieres el tuyo, vuelve a guardarlo.';
export async function renombrarAvatar(req, res, next) {
  const json = quiereJson(req);
  const version = typeof req.body?.version === 'string' ? Number(req.body.version) : req.body?.version;
  try {
    const r = await avatares.renombrar({ idUsuario: req.session.usuarioId, idAvatar: req.params.id, nombre: req.body?.nombre, version });
    if (json) return res.json(r);
    res.redirect(`/studio/avatares?avatar=${r.id}&nombre=guardado`);
  } catch (err) {
    if (json) return responderErrorJson(err, res, next);
    if (err.codigo === 'NO_EXISTE') return noExiste(res);
    const escrito = typeof req.body?.nombre === 'string' ? req.body.nombre : '';
    if (err.codigo === 'NOMBRE_NO_VALIDO') return pintarLista(req, res, 400, { error: ERRORES.NOMBRE_NO_VALIDO[1], elegir: req.params.id, nombreEscrito: escrito }).catch(next);
    if (err.codigo === 'VERSION') return pintarLista(req, res, 409, { error: CAMBIO_EN_OTRO_SITIO, elegir: req.params.id, nombreEscrito: escrito }).catch(next);
    next(err);
  }
}

// Duplicar y borrar: JSON para el script, o volver a «Mis avatares» desde un formulario (al duplicar, con la
// copia a la vista).
export async function duplicarAvatar(req, res, next) {
  const json = quiereJson(req);
  try {
    const copia = await avatares.duplicar({ idUsuario: req.session.usuarioId, idAvatar: req.params.id });
    if (json) return res.status(201).json(copia);
    res.redirect(`/studio/avatares?avatar=${copia.id}&duplicado=1`);
  } catch (err) {
    if (json) return responderErrorJson(err, res, next);
    if (err.codigo === 'NO_EXISTE') return noExiste(res);
    if (err.codigo === 'LIMITE') return pintarLista(req, res, 409, { error: ERRORES.LIMITE[1], elegir: req.params.id }).catch(next);
    next(err);
  }
}

export async function eliminarAvatar(req, res, next) {
  const json = quiereJson(req);
  try {
    await avatares.eliminar({ idUsuario: req.session.usuarioId, idAvatar: req.params.id });
    if (json) return res.json({ eliminado: true });
    res.redirect('/studio/avatares?eliminado=1');
  } catch (err) {
    if (json) return responderErrorJson(err, res, next);
    if (err.codigo === 'NO_EXISTE') return noExiste(res);
    next(err);
  }
}

// Errores al leer el cuerpo JSON (mal formado o demasiado grande): respuesta en JSON, no la página
// de error. Se monta después de las rutas de Avatar Studio.
// eslint-disable-next-line no-unused-vars
export function erroresJsonAvatar(err, req, res, next) {
  if (err.type === 'entity.too.large') return res.status(413).json({ error: ERRORES.RECETA_DEMASIADO_GRANDE[1] });
  if (err.type === 'entity.parse.failed') return res.status(400).json({ error: 'No se ha podido leer el avatar.' });
  return next(err);
}
