// SERVICIO de la conversación de «Luces que nos unen» (D118, encargo de la autora del 29/11): elegir una
// actuación, publicar mensajes de iconos sobre ella y reaccionar a los de otros fans. Reglas, todas del
// servidor (el navegador solo dice qué actuación, qué iconos y qué reacción):
// - solo en los encuentros con «actuaciones» en el catálogo (Primer Encore no tiene conversación);
// - la actuación, del catálogo del encuentro; los iconos, de 1 a 5 del catálogo de Connect, sin texto;
// - el mensaje guarda su encuentro y su actuación de cuando se publicó, para siempre;
// - límites por cuenta y encuentro: un mensaje cada ESPERA segundos y POR_HORA en una hora;
// - reacciones con las reglas y el catálogo de Connect; borrar, solo lo propio (si no, «no existe»);
// - NADA de esto da Kpopis, tesoros, apoyos ni energía (las condiciones de YouTube no dejan premiar ver
//   vídeos ni participar en torno a ellos, y la autora tampoco lo quiere).
// Errores con «codigo» (el controlador elige el mensaje): NO_EXISTE, SIN_CONVERSACION,
// ACTUACION_NO_VALIDA, ICONOS_NO_VALIDOS, DEMASIADO_SEGUIDO, DEMASIADOS, MENSAJE_NO_EXISTE,
// REACCION_NO_VALIDA, OPCION_NO_VALIDA.

import * as Mensajes from '../models/encuentroMensajeModel.js';
import * as Reacciones from '../models/reaccionesModel.js';
import { ENCUENTROS, buscarEncuentro } from '../catalogos/encuentros.js';
import { buscarActuacion, actuacionElegida, nombreActuacion } from '../catalogos/actuaciones.js';
import {
  buscarIconoMensaje, MAX_ICONOS_MENSAJE, buscarReaccion, MAX_REACCIONES_POR_TIPO, ICONOS_MENSAJE, GRUPOS_ICONOS,
} from '../catalogos/connect.js';
import { construirReacciones, miniDiseno, haceCuanto } from './connectService.js';
import { datosVideo } from './videoEncuentro.js';
import { buscarGrupos } from '../../public/js/encuentro-buscar.js';

export const ESPERA = 10; // segundos entre dos mensajes de la misma cuenta (doble clic, ráfagas)
export const POR_HORA = 20; // mensajes de la misma cuenta en una hora, en el encuentro
export const EN_MURO = 40; // los más recientes que se ven en cada vista del muro

function error(codigo) {
  const e = new Error(codigo);
  e.codigo = codigo;
  return e;
}

// El encuentro, si existe y tiene conversación.
function conversacionOError(id, catalogo) {
  const e = typeof id === 'string' ? buscarEncuentro(id, catalogo) : null;
  if (!e) throw error('NO_EXISTE');
  if (!e.actuaciones?.length) throw error('SIN_CONVERSACION');
  return e;
}

// El id de un mensaje llega en la URL: solo un número entero positivo (hasta 18 cifras, BIGINT).
const leerId = (valor) => (typeof valor === 'string' && /^[1-9]\d{0,17}$/.test(valor) ? valor : null);

// Los iconos: llegan los desplegables (los vacíos no cuentan); de 1 a 5, todos del catálogo.
export function leerIconos(valor) {
  const lista = (valor === undefined ? [] : [].concat(valor)).filter((v) => v !== '');
  if (lista.length < 1 || lista.length > MAX_ICONOS_MENSAJE || !lista.every((v) => typeof v === 'string' && buscarIconoMensaje(v))) {
    throw error('ICONOS_NO_VALIDOS');
  }
  return lista;
}

// Lo que la página necesita de una actuación: su nombre y los datos del reproductor.
const paraVer = (a) => ({ ...a, nombre: nombreActuacion(a), video: datosVideo({ id: a.video.id, titulo: nombreActuacion(a), canal: a.video.canal }) });

// Para la página: la actuación elegida (?actuacion=; si no vale, la primera), la lista (filtrada por
// ?buscar=, solo dentro de los grupos del catálogo) y el muro (?muro=todo: todo el encuentro; si no, solo
// la elegida), con los EN_MURO mensajes más recientes.
export async function verConversacion({ idUsuario, encuentro, actuacion, vista, busqueda, ahora = new Date() }) {
  const elegida = actuacionElegida(actuacion, encuentro.actuaciones);
  const todo = vista === 'todo';
  const filas = await Mensajes.listar({ idEncuentro: encuentro.id, idActuacion: todo ? null : elegida.id, idUsuario, limite: EN_MURO + 1 });
  const visibles = filas.slice(0, EN_MURO);
  // Cada mensaje, con su propio dibujo de perfil (cada dibujo lleva sus propios ids).
  const disenos = await Promise.all(visibles.map((f) => miniDiseno({ idUsuario: f.id_usuario, alias: f.alias })));
  const texto = typeof busqueda === 'string' ? busqueda.slice(0, 60) : '';
  return {
    actuaciones: encuentro.actuaciones.map(paraVer),
    encontradas: new Set(buscarGrupos(encuentro.actuaciones, texto).map((a) => a.id)),
    busqueda: texto,
    elegida: paraVer(elegida),
    vista: todo ? 'todo' : 'actuacion',
    hayMas: filas.length > EN_MURO, enMuro: EN_MURO,
    // Para el compositor: los iconos de Connect, por grupos (la paleta de connect-publicar.js los lee).
    iconos: ICONOS_MENSAJE, gruposIconos: GRUPOS_ICONOS, maxIconos: MAX_ICONOS_MENSAJE,
    mensajes: visibles.map((f, n) => {
      const a = buscarActuacion(f.id_actuacion, encuentro.actuaciones);
      const { reacciones, totalMias } = construirReacciones(f.totales, f.mias);
      return {
        id: String(f.id), alias: f.alias, esMio: f.es_mio, inicial: f.alias.charAt(0).toUpperCase(), diseno: disenos[n],
        creadoEn: f.creado_en, hace: haceCuanto(f.creado_en, ahora),
        actuacion: a ? { id: a.id, nombre: nombreActuacion(a) } : null, // una retirada del catálogo: sin enlace
        iconos: (f.iconos ?? []).map(buscarIconoMensaje).filter(Boolean),
        reacciones, totalMias,
      };
    }),
  };
}

// La firma del muro, para «/estado» (el script renueva el muro cuando cambia).
export const firmaMuro = (idEncuentro) => Mensajes.firma({ idEncuentro });

export async function publicar({ idUsuario, id, actuacion, iconos, catalogo = ENCUENTROS }) {
  const e = conversacionOError(id, catalogo);
  const a = buscarActuacion(actuacion, e.actuaciones);
  if (!a) throw error('ACTUACION_NO_VALIDA');
  const lista = leerIconos(iconos);
  const r = await Mensajes.crear({ idUsuario, idEncuentro: e.id, idActuacion: a.id, iconos: lista, espera: ESPERA, porHora: POR_HORA });
  if (r.limite === 'seguido') throw error('DEMASIADO_SEGUIDO');
  if (r.limite === 'muchos') throw error('DEMASIADOS');
  return { id: r.id, actuacion: a.id };
}

// El mensaje (de este encuentro) al que se reacciona, o MENSAJE_NO_EXISTE.
async function mensajeOError(e, idMensaje) {
  const id = leerId(idMensaje);
  const m = id ? await Mensajes.leer({ idEncuentro: e.id, id }) : null;
  if (!m) throw error('MENSAJE_NO_EXISTE');
  return m;
}

// Suma una reacción (como en Connect: hasta MAX_REACCIONES_POR_TIPO de cada tipo por persona).
// Devuelve el mensaje (su actuación, para volver sin JavaScript).
export async function reaccionar({ idUsuario, id, idMensaje, tipo, catalogo = ENCUENTROS }) {
  const e = conversacionOError(id, catalogo);
  const m = await mensajeOError(e, idMensaje);
  if (typeof tipo !== 'string' || !buscarReaccion(tipo)) throw error('REACCION_NO_VALIDA');
  await Reacciones.sumarReaccion({ muro: 'encuentro', id: m.id, idUsuario, tipo, maximo: MAX_REACCIONES_POR_TIPO });
  return m;
}

// Quita las reacciones propias: que = 'ultima' o 'todas'.
export async function quitarReacciones({ idUsuario, id, idMensaje, que, catalogo = ENCUENTROS }) {
  const e = conversacionOError(id, catalogo);
  const m = await mensajeOError(e, idMensaje);
  if (que !== 'ultima' && que !== 'todas') throw error('OPCION_NO_VALIDA');
  await Reacciones.quitarReacciones({ muro: 'encuentro', id: m.id, idUsuario, todas: que === 'todas' });
  return m;
}

// Las reacciones de un mensaje para quien mira (la respuesta en JSON, como en Connect).
export async function estadoReacciones({ idUsuario, idMensaje }) {
  const { totales, mias } = await Reacciones.reaccionesDe({ muro: 'encuentro', id: idMensaje, idUsuario });
  return construirReacciones(totales, mias);
}

// Borra el mensaje si es tuyo; si no existe o es de otra cuenta, MENSAJE_NO_EXISTE (no se dice que exista
// uno ajeno). Devuelve su actuación.
export async function eliminar({ idUsuario, id, idMensaje, catalogo = ENCUENTROS }) {
  const e = conversacionOError(id, catalogo);
  const idM = leerId(idMensaje);
  const actuacion = idM ? await Mensajes.eliminar({ idEncuentro: e.id, id: idM, idUsuario }) : null;
  if (!actuacion) throw error('MENSAJE_NO_EXISTE');
  return actuacion;
}
