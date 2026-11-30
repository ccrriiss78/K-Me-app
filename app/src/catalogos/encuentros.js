// CATÁLOGO DE ENCUENTROS de Mi escenario (E0115; retoma P019, «energía colectiva», sin audio, ritmo, chat,
// ranking ni cámara). Dos encuentros: el piloto, PRIMER ENCORE, y, desde la continuidad de Encore (29/11),
// «Luces que nos unen». Los encuentros nuevos se añaden a mano, con un id NUEVO: un id ya usado nunca se vacía
// ni cambia de sentido (sus aportaciones y sus tesoros son la historia de ese encuentro).
// - «id»: estable; va en la base de datos (encuentro_aportaciones, migración 014, y el origen del tesoro).
// - «texto» (opcional): de qué va el encuentro, bajo su cartel.
// - «meta»: las aportaciones que encienden la luz entre todos. Solo la usa el servidor.
// - «abierto»: en false ya no se aporta, pero lo ganado se sigue recogiendo. Sin fechas ni tareas.
// - «acciones»: cada fan puede usar cada una UNA vez en el encuentro (como mucho, tres aportaciones).
//   «simbolo», el dibujo que queda junto al fan (los de las reacciones de Connect).
// - «reconocimiento»: lo que ve quien ha dado todos sus apoyos.
// - «premio»: el tesoro que recoge, una vez, quien haya aportado al menos una vez cuando se llega a la
//   meta (src/catalogos/recompensas.js). Nunca se canjea. null: sin premio. Ningún encuentro da Kpopis.

// - «actuaciones» (opcional, D118): las que se pueden ver y comentar en el encuentro. Con ellas, la página
//   lleva el buscador, el reproductor y la conversación; sin ellas (Primer Encore), nada de eso.

import { ACTUACIONES } from './actuaciones.js';

// Los tres apoyos, los mismos en todos los encuentros.
const APOYOS = [
  { id: 'aplauso', texto: 'Un aplauso', hecho: 'Aplauso dado', simbolo: '/img/connect/reacciones/aplauso.svg' },
  { id: 'corazon', texto: 'Un corazón', hecho: 'Corazón dado', simbolo: '/img/connect/reacciones/corazon.svg' },
  { id: 'luz', texto: 'Arriba esa luz', hecho: 'Luz en alto', simbolo: '/img/connect/reacciones/lightstick.svg' },
];

export const ENCUENTROS = [
  {
    id: 'primer-encore-001',
    nombre: 'PRIMER ENCORE',
    lema: 'Sin fan no hay idol',
    meta: 6,
    abierto: true,
    acciones: APOYOS,
    reconocimiento: 'Tu luz ya forma parte de este Encore. Puedes volver para ver cómo crece nuestra energía',
    premio: 'lightstick-primer-encore',
  },
  // Textos de la autora (29/11). Sin premio: el objetivo es encender juntos el encuentro.
  {
    id: 'luces-que-nos-unen-001',
    nombre: 'Luces que nos unen',
    lema: 'Cada fan aporta su luz',
    texto: 'Un aplauso, un corazón y una luz en alto. Cada apoyo cuenta para encender juntos este encuentro',
    meta: 6,
    abierto: true,
    acciones: APOYOS,
    reconocimiento: 'Tu luz ya forma parte de este encuentro. Puedes volver para ver cómo crece nuestra energía',
    premio: null,
    // Desde D118 (29/11), en vez de un vídeo fijo (D111, el de Mnet K-POP que eligió la autora), cada fan
    // elige entre las 12 actuaciones del catálogo (catalogos/actuaciones.js) y habla de ellas con mensajes
    // de iconos y reacciones. Los apoyos de arriba siguen, como participación secundaria.
    actuaciones: ACTUACIONES,
  },
];

export const buscarEncuentro = (id, catalogo = ENCUENTROS) => catalogo.find((e) => e.id === id) ?? null;
