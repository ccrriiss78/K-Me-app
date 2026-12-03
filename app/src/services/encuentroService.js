// SERVICIO de los encuentros de Mi escenario (E0115): «PRIMER ENCORE» y, desde la continuidad de Encore
// (29/11), «Luces que nos unen», sin premio. Reglas, todas del servidor (el navegador solo dice qué acción
// pulsó), las mismas en cada encuentro y con las aportaciones de cada uno aparte:
// - cada acción del catálogo, una vez por cuenta y encuentro (repetirla no suma);
// - energía = mínimo(100, aportaciones ÷ meta × 100); se puede seguir aportando mientras esté abierto;
// - si el encuentro tiene premio, al llegar a la meta quien haya aportado al menos una vez lo recoge UNA
//   vez (un tesoro); mirar sin aportar no da premio; quien llega tarde puede aportar y recogerlo;
// - cerrado: no se aporta, pero lo ganado se recoge;
// - sin Kpopis.
// Errores con «codigo»: NO_EXISTE, CERRADO, ACCION_NO_VALIDA, NO_PUEDE_RECOGER, SIN_PREMIO (el controlador
// elige el mensaje). «catalogo» es opcional: los tests prueban las reglas con encuentros propios.

import * as Encuentro from '../models/encuentroModel.js';
import { ENCUENTROS, buscarEncuentro } from '../catalogos/encuentros.js';
import { buscarTesoro } from '../catalogos/recompensas.js';
import { miniDiseno } from './connectService.js';
import { datosVideo } from './videoEncuentro.js';
import { verConversacion, firmaMuro } from './conversacionService.js';
import { recibidas as reaccionesRecibidas } from '../models/reaccionesModel.js';

function error(codigo) {
  const e = new Error(codigo);
  e.codigo = codigo;
  return e;
}

export const energia = (aportaciones, meta) => Math.min(100, Math.round((aportaciones / meta) * 100));

function encuentroOError(id, catalogo) {
  const e = typeof id === 'string' ? buscarEncuentro(id, catalogo) : null;
  if (!e) throw error('NO_EXISTE');
  return e;
}

// El estado del encuentro tal como lo ve la cuenta. «fans» lleva solo lo público (el alias y sus acciones).
// Tres cosas distintas: «completo» (la cuenta ha dado todos sus apoyos), «alcanzada» (la meta de todos) y,
// si hay premio, «recogido». «otros»: los demás encuentros del catálogo, para llegar a ellos.
async function estadoDe(idUsuario, e, catalogo) {
  const [{ aportaciones, fans }, recogido] = await Promise.all([
    Encuentro.estado({ idEncuentro: e.id }),
    e.premio ? Encuentro.tieneTesoro({ idUsuario, idTesoro: e.premio }) : false,
  ]);
  const mias = fans.find((f) => String(f.id_usuario) === String(idUsuario))?.acciones ?? [];
  const alcanzada = aportaciones >= e.meta;
  const premio = e.premio ? buscarTesoro(e.premio) : null;
  // D118: la conversación (si el encuentro tiene actuaciones) y su firma, para que el script renueve el muro.
  const conversacion = Boolean(e.actuaciones?.length);
  return {
    estado: {
      id: e.id, nombre: e.nombre, lema: e.lema, texto: e.texto ?? null, meta: e.meta, abierto: e.abierto,
      aportaciones, energia: energia(aportaciones, e.meta), alcanzada,
      // Fans distintos que han aportado su luz (por sus aportaciones; nunca gente conectada o viendo).
      fansLuz: fans.length,
      conversacion, muro: conversacion ? await firmaMuro(e.id) : undefined,
      // D158: las reacciones de otras personas a tus mensajes (para el aviso); sin conversación, null.
      recibidas: conversacion ? await reaccionesRecibidas({ muro: 'encuentro', idUsuario, idEncuentro: e.id }) : null,
      acciones: e.acciones.map((a) => ({ ...a, usada: mias.includes(a.id) })),
      fans: fans.map((f) => ({ alias: f.alias, acciones: f.acciones, esMio: String(f.id_usuario) === String(idUsuario) })),
      mias, completo: e.acciones.every((a) => mias.includes(a.id)), reconocimiento: e.reconocimiento,
      recogido, puedeRecoger: Boolean(premio) && alcanzada && mias.length > 0 && !recogido,
      premio,
      otros: catalogo.filter((o) => o.id !== e.id).map((o) => ({ id: o.id, nombre: o.nombre })),
      video: datosVideo(e.video), // independiente de los apoyos, la meta y el premio
    },
    filas: fans,
  };
}

export async function verEstado({ idUsuario, id, catalogo = ENCUENTROS }) {
  return (await estadoDe(idUsuario, encuentroOError(id, catalogo), catalogo)).estado;
}

// Para la página: el estado y, de cada fan que ha aportado, su diseño de perfil (la cara del avatar, el
// sello o la inicial), dibujado en el servidor. Con conversación (D118), también la actuación elegida
// («actuacion»), la lista (filtrada por «busqueda») y el muro («vista»: «todo» o la actuación); el
// reproductor es el de la actuación elegida.
export async function verPagina({ idUsuario, id, catalogo = ENCUENTROS, actuacion, vista, busqueda }) {
  const e = encuentroOError(id, catalogo);
  const { estado, filas } = await estadoDe(idUsuario, e, catalogo);
  const [disenos, conv] = await Promise.all([
    Promise.all(filas.map((f) => miniDiseno({ idUsuario: f.id_usuario, alias: f.alias }))),
    estado.conversacion ? verConversacion({ idUsuario, encuentro: e, actuacion, vista, busqueda }) : null,
  ]);
  return {
    ...estado, fans: estado.fans.map((f, n) => ({ ...f, diseno: disenos[n] })),
    conv, video: conv ? conv.elegida.video : estado.video,
  };
}

// Lo que va en JSON al navegador (cada 5 segundos): sin dibujos. «muro», la firma de la conversación (solo
// si la hay); «recibidas» (D158), los números de las reacciones ajenas a tus propios mensajes (null sin
// conversación).
export function publico(estado) {
  const { aportaciones, meta, energia: e, alcanzada, abierto, fans, mias, completo, recogido, puedeRecoger, muro, recibidas } = estado;
  return { aportaciones, meta, energia: e, alcanzada, abierto, fans: fans.map(({ alias, acciones, esMio }) => ({ alias, acciones, esMio })), mias, completo, recogido, puedeRecoger, muro, recibidas: recibidas ?? null };
}

// Para las entradas de Mi escenario: de cada encuentro, el nombre y la energía compartida, en el orden del
// catálogo (Primer Encore, el primero).
export async function resumenes({ catalogo = ENCUENTROS } = {}) {
  return Promise.all(catalogo.map(async (e) => {
    const { aportaciones } = await Encuentro.estado({ idEncuentro: e.id });
    return {
      id: e.id, nombre: e.nombre, lema: e.lema, meta: e.meta, aportaciones, energia: energia(aportaciones, e.meta),
      alcanzada: aportaciones >= e.meta, abierto: e.abierto, premio: e.premio ? buscarTesoro(e.premio) : null,
      simbolos: e.acciones.map((a) => a.simbolo),
    };
  }));
}

export async function aportar({ idUsuario, id, accion, catalogo = ENCUENTROS }) {
  const e = encuentroOError(id, catalogo);
  if (!e.abierto) throw error('CERRADO');
  if (typeof accion !== 'string' || !e.acciones.some((a) => a.id === accion)) throw error('ACCION_NO_VALIDA');
  const nueva = await Encuentro.aportar({ idUsuario, idEncuentro: e.id, accion });
  return { nueva, estado: (await estadoDe(idUsuario, e, catalogo)).estado };
}

export async function recoger({ idUsuario, id, catalogo = ENCUENTROS }) {
  const e = encuentroOError(id, catalogo);
  if (!e.premio) throw error('SIN_PREMIO'); // «Luces que nos unen»: no hay nada que recoger
  const r = await Encuentro.recoger({ idUsuario, idEncuentro: e.id, meta: e.meta, idTesoro: e.premio });
  if (r === 'no') throw error('NO_PUEDE_RECOGER');
  return r;
}
