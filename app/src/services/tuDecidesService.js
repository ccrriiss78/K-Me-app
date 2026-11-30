// SERVICIO de «K-ME · TÚ DECIDES» (D080): reglas de la votación.
// - Solo se vota una de las propuestas del catálogo (lo demás: PROPUESTA_NO_VALIDA).
// - El voto es siempre de la cuenta de la sesión; votar otra vez lo sustituye.
// - Los resultados son los porcentajes de todos los votos reales, sin nombres; se enseñan después
//   de votar.
// - Desde D120: solo cuentan los votos por propuestas activas. Los de una propuesta retirada (FAN EVENTS)
//   se guardan aparte con su significado; quien la votó lo lee («votoRetirado») y puede elegir otra.
import * as Voto from '../models/votoModel.js';
import { PROPUESTAS, esPropuesta, porcentajes, buscarRetirada } from '../catalogos/tu-decides.js';

export async function votar({ idUsuario, propuesta }) {
  if (typeof propuesta !== 'string' || !esPropuesta(propuesta)) {
    const e = new Error('PROPUESTA_NO_VALIDA');
    e.codigo = 'PROPUESTA_NO_VALIDA';
    throw e;
  }
  await Voto.votar(idUsuario, propuesta);
}

// Lo que necesita el bloque de «Mi K-ME»: las propuestas, cuál eligió la cuenta y, si ya votó, el
// porcentaje de cada una y el total de votos.
export async function verTuDecides(idUsuario) {
  const guardado = await Voto.miVoto(idUsuario);
  const miVoto = esPropuesta(guardado) ? guardado : null; // solo un voto por una propuesta activa
  const recuento = miVoto ? await Voto.recuento() : {};
  const porcentaje = porcentajes(recuento);
  // Sin voto activo, ¿votó una propuesta que ya no está? Entonces se le explica (y puede elegir otra).
  const retirada = miVoto ? null : buscarRetirada(await Voto.votoRetirado(idUsuario));
  return {
    miVoto,
    conResultados: Boolean(miVoto),
    // El total, solo de las propuestas activas (los votos retirados no cuentan).
    total: PROPUESTAS.reduce((suma, p) => suma + (recuento[p.id] ?? 0), 0),
    votoRetirado: retirada ? { titulo: retirada.titulo, motivo: retirada.motivo } : null,
    propuestas: PROPUESTAS.map((p) => ({ ...p, elegida: p.id === miVoto, porcentaje: porcentaje[p.id] })),
  };
}
