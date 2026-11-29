// SERVICIO del canje de Kpopis en Colección «K» (E0083).
// - El catálogo de canje (src/catalogos/canje.js) dice qué piezas se canjean y su precio.
// - Canjear: errores con «codigo» (el controlador decide el mensaje): NO_EXISTE, YA_ES_TUYA y
//   SALDO_INSUFICIENTE (con «falta»).
// - Una pieza de canje solo se puede llevar si es de la cuenta: comprobarPropiedad lo exige al
//   guardar un avatar (avatarService). Las demás piezas especiales son gratis.

import * as Canje from '../models/canjeModel.js';
import { CANJE, buscarCanje, textoTuyo } from '../catalogos/canje.js';
import { textoKpopis, KPOPI } from '../catalogos/recompensas.js';
import { obtenerCatalogo, recetaPorDefecto, dibujarAvatar } from './avatarCatalogo.js';
import { saldoDeSesion } from './recompensaService.js';
import { oportunidadesHoy } from './retoService.js';

function errorCanje(codigo, extra = {}) {
  const e = new Error(codigo);
  e.codigo = codigo;
  return Object.assign(e, extra);
}

// La familia de la pieza elegida en una parte del avatar (o su id, si no tiene familia).
const familiaDe = (ruta, id) => obtenerCatalogo().pieza(ruta, id)?.familia ?? id;

// Las familias de canje que la cuenta todavía NO tiene (en el editor no se pueden poner).
export async function familiasBloqueadas(idUsuario) {
  const tuyas = await Canje.familias(idUsuario);
  return CANJE.map((p) => p.familia).filter((f) => !tuyas.has(f));
}

// Para la pestaña «K» del editor (T068): las familias que no tienes y, de cada una, su nombre, su precio y,
// en la ropa, su color de muestra (del catálogo del servidor, el mismo de la página de canje), con el saldo
// de la cuenta. El editor las enseña «por canjear»; canjear se hace siempre en la página de canje, y
// guardar una pieza que no es tuya sigue dando 403.
export async function datosParaEditor(idUsuario) {
  const [bloqueadas, { saldo }] = await Promise.all([familiasBloqueadas(idUsuario), saldoDeSesion(idUsuario)]);
  const precios = Object.fromEntries(bloqueadas.map((f) => {
    const { nombre, precio, colorMuestra } = buscarCanje(f);
    return [f, { nombre, precio, ...(colorMuestra ? { colorMuestra } : {}) }];
  }));
  return { bloqueadas, canje: { saldo, precios } };
}

// «volver» (T068): la dirección del avatar del que vienes, para regresar después de canjear. Solo una de
// tus páginas de avatar, escrita exactamente así; cualquier otra cosa (otra web, otra página), null.
export const volverValido = (valor) => (typeof valor === 'string' && /^\/studio\/avatares\/(nuevo|\d{1,12})$/.test(valor) ? valor : null);

// Lanza PIEZA_NO_ES_TUYA si la receta lleva una pieza de canje que la cuenta no tiene.
export async function comprobarPropiedad(idUsuario, receta) {
  const bloqueadas = new Set(await familiasBloqueadas(idUsuario));
  if (!bloqueadas.size) return;
  // Con varios accesorios (D071), también cada uno de «accesoriosExtra».
  const extra = Array.isArray(receta.accesoriosExtra) ? receta.accesoriosExtra : [];
  for (const [ruta, id] of [['ropa.arriba', receta.ropa?.arriba], ['ropa.abajo', receta.ropa?.abajo], ['accesorio', receta.accesorio], ...extra.map((x) => ['accesorio', x])]) {
    if (id && bloqueadas.has(familiaDe(ruta, id))) throw errorCanje('PIEZA_NO_ES_TUYA');
  }
}

// La vista previa: el avatar de presentación con la pieza, en la variante de su cuerpo. No gasta nada.
function vistaPrevia(pieza) {
  const receta = recetaPorDefecto();
  if (pieza.ruta === 'accesorio') {
    // Un accesorio, solo: sin los auriculares de la receta por defecto. El catálogo elige su variante.
    receta.accesorio = pieza.familia;
    receta.accesoriosExtra = [];
  } else {
    const variante = obtenerCatalogo().piezas(pieza.ruta).find((p) => p.familia === pieza.familia && p.cuerpoCompatible === receta.cuerpo);
    if (pieza.ruta === 'ropa.arriba') receta.ropa = { ...receta.ropa, arriba: variante.id, colorArriba: pieza.colorMuestra ?? receta.ropa.colorArriba };
    if (pieza.ruta === 'ropa.abajo') receta.ropa = { ...receta.ropa, abajo: variante.id, colorAbajo: pieza.colorMuestra ?? receta.ropa.colorAbajo };
  }
  return dibujarAvatar(receta, { encuadre: 'cuerpo', alto: 220 });
}

// El catálogo para la página: cada pieza con su precio, si ya es tuya y su vista previa; y el saldo.
// Desde E0115: «Ya es tuyo/tuya/son tuyos» de cada pieza y, si alguna pieza que no tienes cuesta más
// de lo que tienes, la ayuda para ganar Kpopis con lo que la cuenta puede ganar hoy (retoService).
export async function verCatalogo(idUsuario) {
  const tuyas = await Canje.familias(idUsuario);
  const { saldo } = await saldoDeSesion(idUsuario);
  const piezas = CANJE.map((p) => ({ ...p, precioTexto: textoKpopis(p.precio), tuya: tuyas.has(p.familia), tuyoTexto: textoTuyo(p), svg: vistaPrevia(p) }));
  const falta = piezas.some((p) => !p.tuya && p.precio > saldo);
  return {
    saldo: textoKpopis(saldo),
    iconoKpopi: KPOPI.icono,
    piezas,
    // (No «ayuda»: así se llama el texto opcional de la lupa en _lupa.ejs, que hereda las variables.)
    ayudaKpopis: falta ? await oportunidadesHoy(idUsuario) : null,
  };
}

export async function canjear({ idUsuario, familia }) {
  const pieza = buscarCanje(typeof familia === 'string' ? familia : '');
  if (!pieza) throw errorCanje('NO_EXISTE');
  const r = await Canje.canjear({ idUsuario, familia: pieza.familia, precio: pieza.precio });
  if (r.resultado === 'ya') throw errorCanje('YA_ES_TUYA');
  if (r.resultado === 'saldo') throw errorCanje('SALDO_INSUFICIENTE', { falta: r.falta });
  return pieza;
}
