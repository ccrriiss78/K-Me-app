// SERVICIO de Connect (D038): las reglas del muro. No sabe nada de HTTP ni de vistas.
// Si algo falla, lanza un error con codigo: EMOCION_NO_VALIDA, REACCION_NO_VALIDA,
// OPCION_NO_VALIDA, ICONOS_NO_VALIDOS, DISENO_NO_EXISTE (avatar o sello que no es de la cuenta) o
// NO_EXISTE (publicación que no existe o que no es de quien la quiere borrar).
//
// El diseño de cada publicación (Q7, Q11; E0072) es una COPIA del avatar o del sello: si después se
// editan o se borran, la publicación no cambia. Sin elegir, la imagen de perfil (el avatar; si no
// hay, el sello); si no hay ninguna, el muro enseña la inicial.

import * as Publicacion from '../models/publicacionModel.js';
import * as Reacciones from '../models/reaccionesModel.js';
import * as Avatar from '../models/avatarModel.js';
import * as Sello from '../models/selloModel.js';
import * as Perfil from '../models/perfilModel.js';
import { dibujarAvatar } from './avatarCatalogo.js';
import { dibujar as dibujarSello } from './selloService.js';
import {
  REACCIONES, MAX_REACCIONES_POR_TIPO, EMOCION_RETIRADA, MAX_ICONOS_MENSAJE, TIPO_MENSAJE_POR_DEFECTO,
  buscarEmocion, buscarReaccion, buscarIconoMensaje, buscarTipoMensaje, buscarRetoConnect,
} from '../catalogos/connect.js';

// Tamaño del diseño en la photocard del muro. Desde D097 (E0113, la dirección A+C), el avatar de
// cuerpo entero, para distinguir su ropa y sus accesorios (antes, solo la cara a 70 px). El CSS
// ajusta el tamaño (connect-ac.css).
const ALTO_CUERPO_MURO = 150;
const ANCHO_SELLO_MURO = 66;
// El mini diseño del iniciador («¿Qué quieres compartir hoy?»): la cara del avatar o el sello.
const ALTO_CARA_INICIADOR = 44;
const ANCHO_SELLO_INICIADOR = 31;
// Publicaciones por página del muro; las demás, con «Ver más» (D097).
export const POR_PAGINA = 30;
// Valor del desplegable «Diseño»: vacío (la imagen de perfil), «avatar:id» o «sello:id».
const VALOR_DISENO = /^(avatar|sello):([1-9]\d{0,17})$/;

function errorConCodigo(codigo) {
  const e = new Error(codigo);
  e.codigo = codigo;
  return e;
}

// El id de una publicación llega en la URL: solo vale un número entero positivo.
// (Hasta 18 cifras, para no pasar del máximo de BIGINT.)
function leerId(valor) {
  return typeof valor === 'string' && /^[1-9]\d{0,17}$/.test(valor) ? valor : null;
}

// Cuánto hace, en palabras: «ahora mismo», «hace 5 min», «hace 2 h», «ayer», «hace 3 días» o la fecha.
export function haceCuanto(fecha, ahora = new Date()) {
  const segundos = Math.round((ahora - fecha) / 1000);
  if (segundos < 60) return 'ahora mismo';
  const minutos = Math.floor(segundos / 60);
  if (minutos < 60) return `hace ${minutos} min`;
  const horas = Math.floor(minutos / 60);
  if (horas < 24) return `hace ${horas} h`;
  const dias = Math.floor(horas / 24);
  if (dias === 1) return 'ayer';
  if (dias < 7) return `hace ${dias} días`;
  return fecha.toLocaleDateString('es-ES', { day: 'numeric', month: 'short', timeZone: 'Europe/Madrid' });
}

// Las reacciones del catálogo con sus números para quien mira: total, suyas, si ha llegado al tope
// y la etiqueta que lee un lector de pantalla. La usan el muro y las respuestas en JSON (y, desde D118,
// la conversación de «Luces que nos unen», con las mismas reglas).
export function construirReacciones(totales, mias) {
  const reacciones = REACCIONES.map((r) => {
    const total = totales[r.id] ?? 0;
    const suyas = mias[r.id] ?? 0;
    const completa = suyas >= MAX_REACCIONES_POR_TIPO;
    const tuyas = suyas ? `, ${suyas} ${suyas === 1 ? 'tuya' : 'tuyas'}` : '';
    const accion = completa ? `Has llegado al máximo de ${MAX_REACCIONES_POR_TIPO}.` : 'Añadir una más.';
    return { ...r, total, mias: suyas, completa, etiqueta: `${r.texto}: ${total} en total${tuyas}. ${accion}` };
  });
  return { reacciones, totalMias: reacciones.reduce((suma, r) => suma + r.mias, 0) };
}

// Estado de las reacciones de una publicación para quien mira (para actualizar el muro sin recargar).
export async function estadoReacciones({ idUsuario, idPublicacion }) {
  const id = leerId(idPublicacion);
  if (!id) throw errorConCodigo('NO_EXISTE');
  const { totales, mias } = await Publicacion.reaccionesDe({ idPublicacion: id, idUsuario });
  return construirReacciones(totales, mias);
}

// Las reacciones que otras personas han dado a tus publicaciones (también las del reto), para los avisos
// (D158): «ultima» (la marca), «por» (de cada publicación, solo las que pasan de «desde») y sus números, para
// ponerlos en el muro sin recargar. «desde» llega de la página: si no es un número válido, cuenta como 0.
export const MAXIMO_RECIBIDAS = 30;
export async function recibidas({ idUsuario, desde }) {
  const marca = /^\d{1,15}$/.test(String(desde ?? '')) ? Number(desde) : 0;
  const { ultima, por } = await Reacciones.recibidas({ muro: 'connect', idUsuario });
  const nuevas = Object.entries(por).filter(([, n]) => n > marca).sort((a, b) => b[1] - a[1]).slice(0, MAXIMO_RECIBIDAS);
  const publicaciones = await Promise.all(nuevas.map(async ([id]) => {
    const { totales, mias } = await Publicacion.reaccionesDe({ idPublicacion: Number(id), idUsuario });
    return { id: Number(id), ...construirReacciones(totales, mias) };
  }));
  return { ultima, por: Object.fromEntries(nuevas), publicaciones };
}

// La marca de partida del muro: la última reacción ajena a tus publicaciones al pintar la página.
export async function marcaRecibidas(idUsuario) {
  return (await Reacciones.recibidas({ muro: 'connect', idUsuario })).ultima;
}

// Lo que se dibuja en la photocard de una publicación: el avatar de cuerpo entero o el sello entero
// (con el alias de quien publica), o null para enseñar la inicial. Siempre desde la COPIA guardada en
// la publicación, nunca desde el perfil actual de quien publica.
function dibujoDelDiseno(diseno, alias) {
  if (diseno?.tipo === 'avatar') {
    return { tipo: 'avatar', svg: dibujarAvatar(diseno.copia, { encuadre: 'cuerpo', alto: ALTO_CUERPO_MURO }) };
  }
  if (diseno?.tipo === 'sello') {
    return { tipo: 'sello', dibujo: dibujarSello(diseno.copia, alias), ancho: ANCHO_SELLO_MURO };
  }
  return null;
}

// El mini diseño del iniciador del muro (D097): la cara del avatar del perfil o, si no hay, su sello;
// sin ninguno, null (la vista pone la inicial). Es un dibujo nuevo, con sus propios ids: el de la
// cabecera no se puede repetir en la página.
export async function miniDiseno({ idUsuario, alias }) {
  const { avatar, sello } = await Perfil.leer(idUsuario);
  if (avatar) return { tipo: 'avatar', svg: dibujarAvatar(avatar.composicion, { encuadre: 'rostro', alto: ALTO_CARA_INICIADOR }) };
  if (sello) return { tipo: 'sello', dibujo: dibujarSello(sello.composicion, alias), ancho: ANCHO_SELLO_INICIADOR };
  return null;
}

// Una página del muro (D097), sin cambiar la base de datos: como mucho POR_PAGINA publicaciones,
// filtradas por tipo de mensaje si se pide, y las que van después de «antes» («Ver más»). Un tipo o un
// «antes» que no valen se ignoran (el muro entero, desde el principio). «siguiente»: el id desde el que
// sigue «Ver más», o null si no hay más.
export async function verPaginaMuro({ idUsuario, tipo, antes, ahora = new Date() }) {
  // Desde E0115, el filtro es «Todo» o «Retos del fan» (tipo «reto»: las publicaciones unidas a un reto).
  const filtroTipo = tipo === 'reto' ? 'reto' : null;
  const desde = leerId(antes);
  const todas = await verMuro({ idUsuario, ahora, tipo: filtroTipo, antes: desde, limite: POR_PAGINA + 1 });
  const publicaciones = todas.slice(0, POR_PAGINA);
  return {
    publicaciones,
    tipo: filtroTipo,
    antes: desde,
    siguiente: todas.length > POR_PAGINA ? publicaciones.at(-1).id : null,
  };
}

// El muro tal como lo ve quien tiene la sesión abierta, listo para la vista.
export async function verMuro({ idUsuario, ahora = new Date(), tipo = null, antes = null, limite = 50 }) {
  const filas = await Publicacion.listarMuro({ idUsuario, tipo, antes, limite });
  return filas.map((p) => {
    const { reacciones, totalMias } = construirReacciones(p.totales, p.mias);
    return {
      id: p.id,
      alias: p.alias,
      inicial: p.alias.charAt(0).toUpperCase(),
      dibujo: dibujoDelDiseno(p.diseno, p.alias),
      // Un icono que ya no está en el catálogo no se ve (como una emoción retirada, sin romper el muro).
      mensaje: (p.iconos ?? []).map(buscarIconoMensaje).filter(Boolean),
      // Qué es el mensaje (D084). Las publicaciones de antes, sin tipo, se ven como «Mensaje».
      tipoMensaje: buscarTipoMensaje(p.tipo_mensaje) ?? buscarTipoMensaje(TIPO_MENSAJE_POR_DEFECTO),
      esMia: p.es_mia,
      creadoEn: p.creado_en,
      hace: haceCuanto(p.creado_en, ahora),
      emocion: buscarEmocion(p.emocion) ?? EMOCION_RETIRADA,
      reacciones,
      totalMias,
    };
  });
}

// Los diseños que se ofrecen en «Publicar»: los avatares y sellos de la cuenta, por su nombre.
export async function disenosParaPublicar(idUsuario) {
  const [avatares, sellos] = await Promise.all([Avatar.listar(idUsuario), Sello.listar(idUsuario)]);
  const opcion = (f) => ({ id: String(f.id), nombre: f.nombre });
  return { avatares: avatares.map(opcion), sellos: sellos.map(opcion) };
}

// El mensaje con iconos: llegan los 5 desplegables (los vacíos no cuentan). Cada icono tiene que
// estar en el catálogo y no pueden ser más de MAX_ICONOS_MENSAJE.
export function leerIconos(valor) {
  const lista = valor === undefined ? [] : [].concat(valor);
  if (!lista.every((v) => typeof v === 'string')) throw errorConCodigo('ICONOS_NO_VALIDOS');
  const iconos = lista.filter((v) => v !== '');
  if (iconos.length > MAX_ICONOS_MENSAJE || !iconos.every(buscarIconoMensaje)) throw errorConCodigo('ICONOS_NO_VALIDOS');
  return iconos;
}

// El tipo del mensaje (D084): solo si hay iconos. Sin elegir, «mensaje»; uno que no está en la lista
// (o algo que no es un texto), error. Sin iconos no hay mensaje, así que tampoco tipo.
export function leerTipoMensaje(valor, iconos) {
  if (!iconos.length) return null;
  if (valor === undefined || valor === '') return TIPO_MENSAJE_POR_DEFECTO;
  if (typeof valor !== 'string' || !buscarTipoMensaje(valor)) throw errorConCodigo('TIPO_MENSAJE_NO_VALIDO');
  return valor;
}

// La copia del diseño elegido, siempre de la propia cuenta: un avatar o sello de otra cuenta «no
// existe». Vacío = la imagen de perfil del momento (Q11), que también se copia.
async function copiarDiseno({ idUsuario, valor }) {
  if (valor === undefined || valor === '') {
    const { avatar, sello } = await Perfil.leer(idUsuario);
    if (avatar) return { tipo: 'avatar', origen: avatar.id, copia: avatar.composicion };
    if (sello) return { tipo: 'sello', origen: sello.id, copia: sello.composicion };
    return null;
  }
  const elegido = typeof valor === 'string' ? VALOR_DISENO.exec(valor) : null;
  if (!elegido) throw errorConCodigo('DISENO_NO_EXISTE');
  const [, tipo, id] = elegido;
  const fila = tipo === 'avatar'
    ? await Avatar.buscar({ idUsuario, idAvatar: id })
    : await Sello.buscar({ idUsuario, idSello: id });
  if (!fila) throw errorConCodigo('DISENO_NO_EXISTE');
  return { tipo, origen: String(fila.id), copia: fila.composicion };
}

// Desde E0115 (el encargo del reto de Connect), publicar normal ya no elige tipo: con iconos es un
// «Mensaje» (lo que llegue en tipoMensaje no cuenta; «Reto» solo se publica desde el reto). No da Kpopis.
export async function publicar({ idUsuario, emocion, diseno, iconos }) {
  if (typeof emocion !== 'string' || !buscarEmocion(emocion)) throw errorConCodigo('EMOCION_NO_VALIDA');
  const mensaje = leerIconos(iconos);
  const tipo = leerTipoMensaje(undefined, mensaje);
  const copia = await copiarDiseno({ idUsuario, valor: diseno });
  return Publicacion.crearPublicacion({ idUsuario, emocion, diseno: copia, iconos: mensaje, tipoMensaje: tipo });
}

// EL RETO DE CONNECT (E0115): participar. Reglas, todas del servidor:
// - el reto existe y está abierto (si no, RETO_NO_EXISTE o RETO_CERRADO);
// - la emoción, como siempre (EMOCION_NO_VALIDA);
// - exactamente reto.iconos iconos del catálogo, que se pueden repetir; su significado no se evalúa
//   (si no, ICONOS_RETO_NO_VALIDOS);
// - el diseño, como en una publicación normal (una copia del de la cuenta, o la inicial);
// - una sola vez por cuenta y reto (si no, YA_PARTICIPASTE): la publicación, la unión al reto y los
//   Kpopis van juntos en una transacción (publicacionModel.crearParticipacion).
export async function participarReto({ idUsuario, idReto, emocion, diseno, iconos }) {
  const reto = buscarRetoConnect(idReto);
  if (!reto) throw errorConCodigo('NO_EXISTE');
  if (!reto.abierto) throw errorConCodigo('RETO_CERRADO');
  if (typeof emocion !== 'string' || !buscarEmocion(emocion)) throw errorConCodigo('EMOCION_NO_VALIDA');
  const lista = iconos === undefined ? [] : [].concat(iconos);
  if (lista.length !== reto.iconos || !lista.every((i) => typeof i === 'string' && buscarIconoMensaje(i))) throw errorConCodigo('ICONOS_RETO_NO_VALIDOS');
  if (await Publicacion.leerParticipacion({ idUsuario, idReto: reto.id })) throw errorConCodigo('YA_PARTICIPASTE');
  const copia = await copiarDiseno({ idUsuario, valor: diseno });
  const hecha = await Publicacion.crearParticipacion({ idUsuario, idReto: reto.id, emocion, diseno: copia, iconos: lista, kpopis: reto.kpopis });
  if (!hecha) throw errorConCodigo('YA_PARTICIPASTE');
  return { ...hecha, kpopis: reto.kpopis };
}

// El reto, para su tarjeta del muro: si la cuenta ya participó y, si su publicación sigue, cuál es.
export async function verRetoConnect({ idUsuario, idReto }) {
  const reto = buscarRetoConnect(idReto);
  if (!reto) return null;
  const hecha = await Publicacion.leerParticipacion({ idUsuario, idReto: reto.id });
  return { ...reto, completado: Boolean(hecha), idPublicacion: hecha?.id_publicacion ?? null };
}

// Suma una reacción. Devuelve 'sumada' o 'tope' (ya había dado el máximo de ese tipo).
export async function reaccionar({ idUsuario, idPublicacion, tipo }) {
  const id = leerId(idPublicacion);
  if (!id) throw errorConCodigo('NO_EXISTE');
  if (typeof tipo !== 'string' || !buscarReaccion(tipo)) throw errorConCodigo('REACCION_NO_VALIDA');
  const resultado = await Publicacion.sumarReaccion({ idPublicacion: id, idUsuario, tipo, maximo: MAX_REACCIONES_POR_TIPO });
  if (resultado === null) throw errorConCodigo('NO_EXISTE');
  return resultado;
}

// Quita las reacciones propias: que = 'ultima' (la última que diste) o 'todas'.
export async function quitarReacciones({ idUsuario, idPublicacion, que }) {
  const id = leerId(idPublicacion);
  if (!id) throw errorConCodigo('NO_EXISTE');
  if (que !== 'ultima' && que !== 'todas') throw errorConCodigo('OPCION_NO_VALIDA');
  const quitadas = await Publicacion.quitarReacciones({ idPublicacion: id, idUsuario, todas: que === 'todas' });
  if (quitadas === null) throw errorConCodigo('NO_EXISTE');
  return quitadas;
}

// Borra la publicación si es tuya. Si no existe o es de otra cuenta, NO_EXISTE (404): no se
// dice que exista una publicación ajena.
export async function eliminar({ idUsuario, idPublicacion }) {
  const id = leerId(idPublicacion);
  if (!id || !(await Publicacion.eliminarPublicacion({ id, idUsuario }))) throw errorConCodigo('NO_EXISTE');
}
