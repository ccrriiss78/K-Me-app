// «Luces que nos unen» (D118): ¿sobre qué actuación es el mensaje que estás preparando? Probado en Node
// (tests/encuentro-conversacion.test.js). Al elegir otra actuación:
// - sin iconos en el mensaje, el mensaje pasa a ser sobre la nueva;
// - con un mensaje a medias, sigue siendo sobre la de antes (nunca cambia sin que lo digas) y la página
//   pregunta si lo quieres cambiar («preguntar»).
export function decidirDestino({ destino, nueva, conIconos }) {
  if (!conIconos || destino === nueva) return { destino: nueva, preguntar: false };
  return { destino, preguntar: true };
}
