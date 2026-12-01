// CATÁLOGO de Connect (D038): las emociones que se eligen al publicar y las reacciones del muro.
//
// Es la única lista que hay que tocar para cambiarlas:
// - «id»: lo que se guarda en la base de datos. No cambies el id de algo ya usado: las publicaciones
//   y reacciones guardadas con ese id dejarían de reconocerse (la emoción se vería como «retirada»
//   y la reacción dejaría de contarse).
// - «texto»: lo que se lee en la página. Se puede cambiar cuando quieras.
// - «icono»: el dibujo, un SVG en app/public/img/connect/. Se puede sustituir por otro archivo.
//   Los de las reacciones se pintan con el color del botón (máscara CSS): dibújalos en negro sobre
//   fondo transparente. Los de las emociones se muestran tal cual (caritas con el marco del logo).
// Para añadir una, añade una línea con un id nuevo y su icono. Para retirarla, quítala de la lista.
// Listas propuestas por el asistente por encargo de la autora (22/11/2026, E0051).

export const EMOCIONES = [
  { id: 'feliz', texto: 'Feliz', icono: '/img/connect/emociones/feliz.svg' },
  { id: 'emocion', texto: '¡Qué emoción!', icono: '/img/connect/emociones/emocion.svg' },
  { id: 'orgullo', texto: 'Orgullo fan', icono: '/img/connect/emociones/orgullo.svg' },
  { id: 'flechazo', texto: 'Flechazo', icono: '/img/connect/emociones/flechazo.svg' },
  { id: 'energia', texto: 'Energía a tope', icono: '/img/connect/emociones/energia.svg' },
  { id: 'risa', texto: '¡Qué risa!', icono: '/img/connect/emociones/risa.svg' },
  { id: 'sorpresa', texto: '¡Sorpresa!', icono: '/img/connect/emociones/sorpresa.svg' },
  { id: 'nervios', texto: 'Nervios de concierto', icono: '/img/connect/emociones/nervios.svg' },
  { id: 'comeback', texto: 'Esperando el comeback', icono: '/img/connect/emociones/comeback.svg' },
  { id: 'lagrimas', texto: 'Lágrimas de emoción', icono: '/img/connect/emociones/lagrimas.svg' },
  { id: 'gratitud', texto: 'Gratitud', icono: '/img/connect/emociones/gratitud.svg' },
  { id: 'calma', texto: 'En calma', icono: '/img/connect/emociones/calma.svg' },
  { id: 'nostalgia', texto: 'Nostalgia', icono: '/img/connect/emociones/nostalgia.svg' },
  { id: 'bajon', texto: 'Un poco de bajón', icono: '/img/connect/emociones/bajon.svg' },
];

// Cada pulsación suma una reacción más: dar muchas es una forma de darle más fuerza (D038).
// Tope por persona, publicación y tipo, para que nadie inunde el muro. Se puede cambiar aquí.
export const MAX_REACCIONES_POR_TIPO = 10;

const REACCIONES_BASE = [
  { id: 'corazon', texto: 'Corazón', icono: '/img/connect/reacciones/corazon.svg' },
  { id: 'aplauso', texto: 'Aplauso', icono: '/img/connect/reacciones/aplauso.svg' },
  { id: 'lightstick', texto: 'Lightstick', icono: '/img/connect/reacciones/lightstick.svg' },
  { id: 'minicorazon', texto: 'Mini corazón', icono: '/img/connect/reacciones/minicorazon.svg' },
  { id: 'brillas', texto: 'Brillas', icono: '/img/connect/reacciones/brillas.svg' },
  { id: 'fuego', texto: 'Fuego', icono: '/img/connect/reacciones/fuego.svg' },
  { id: 'fanchant', texto: 'Fanchant', icono: '/img/connect/reacciones/fanchant.svg' },
  { id: 'corona', texto: 'Corona', icono: '/img/connect/reacciones/corona.svg' },
  { id: 'flores', texto: 'Flores', icono: '/img/connect/reacciones/flores.svg' },
  { id: 'llorar', texto: 'Llorar', icono: '/img/connect/reacciones/llorar.svg' },
  { id: 'emocion', texto: 'Me emociona', icono: '/img/connect/reacciones/emocion.svg' },
  { id: 'tristeza', texto: 'Me entristece', icono: '/img/connect/reacciones/tristeza.svg' },
  { id: 'abrazo', texto: 'Un abrazo', icono: '/img/connect/reacciones/abrazo.svg' },
  { id: 'risa', texto: 'Me hace reír', icono: '/img/connect/reacciones/risa.svg' },
  { id: 'sorpresa', texto: 'Me sorprende', icono: '/img/connect/reacciones/sorpresa.svg' },
];

// Lo que se muestra si una publicación guarda una emoción que ya no está en la lista.
export const EMOCION_RETIRADA = { id: null, texto: 'Emoción retirada', icono: '/img/connect/emociones/calma.svg' };

// MENSAJE CON ICONOS (E0072): además de la emoción, quien publica puede añadir un mensaje de 1 a 5
// iconos de esta lista cerrada, en el orden que quiera, como una frase con emojis. Sin texto libre.
// - «id»: lo que se guarda (columna «iconos» de la publicación, migración 008). No cambies el id de
//   uno ya usado: en las publicaciones guardadas, un id que ya no está en la lista no se ve.
// - Emociones y reacciones usan los mismos dibujos de arriba. Los del universo K-pop están en
//   public/img/connect/mensaje/ (de una tinta, como las reacciones), más la estrella y la nota de los
//   adornos del sello.
// Para añadir uno, añade una línea con un id nuevo y su dibujo.
export const MAX_ICONOS_MENSAJE = 5;

export const GRUPOS_ICONOS = [
  { id: 'emociones', texto: 'Emociones' },
  { id: 'reacciones', texto: 'Reacciones' },
  { id: 'kpop', texto: 'Universo K-pop' },
  // Desde D088 (E0103): más variedad, como los emojis, pensada a partir de frases reales de fans.
  { id: 'gestos', texto: 'Gestos' },
  { id: 'celebrar', texto: 'Celebrar' },
  { id: 'planes', texto: 'Planes' },
  { id: 'simbolos', texto: 'Símbolos' },
];

const ICONOS_KPOP = [
  ['corazon-dedos', 'Corazón con los dedos', '/img/connect/mensaje/corazon-dedos.svg'],
  ['microfono', 'Micrófono', '/img/connect/mensaje/microfono.svg'],
  ['photocard', 'Photocard', '/img/connect/mensaje/photocard.svg'],
  ['album', 'Álbum', '/img/connect/mensaje/album.svg'],
  ['entrada', 'Entrada de concierto', '/img/connect/mensaje/entrada.svg'],
  ['pancarta', 'Pancarta', '/img/connect/mensaje/pancarta.svg'],
  ['camara', 'Cámara (fancam)', '/img/connect/mensaje/camara.svg'],
  ['estrella', 'Estrella', '/img/sello/motivos/estrella.svg'],
  ['nota', 'Nota musical', '/img/sello/motivos/nota.svg'],
];

// Iconos nuevos (D088, E0103), dibujados por el asistente en una tinta, como los del universo K-pop.
// Salen de frases reales que querría escribir un fan, por ejemplo:
// - «¡Mañana es el cumple de mi bias!»: calendario + cumpleaños + corazón con los dedos;
// - «¡Ánimo con los exámenes!»: estudiar + ¡ánimo! + corazón;
// - «¿Cuándo es el comeback?» (Pregunta): calendario + esperando el comeback;
// - «Aprende la coreografía» (Reto): nota musical + baile + cronómetro;
// - «Buenas noches, fans»: buenas noches + a dormir + mini corazón.
// [grupo, id, nombre, archivo en public/img/connect/mensaje/]
const ICONOS_NUEVOS = [
  ['gestos', 'gesto-hola', '¡Hola!', 'hola'],
  ['gestos', 'gesto-pulgar', '¡Genial! (pulgar arriba)', 'pulgar'],
  ['gestos', 'gesto-animo', '¡Ánimo! (puño en alto)', 'animo'],
  ['gestos', 'gesto-amigos', 'Amigos del fandom', 'amigos'],
  ['celebrar', 'celebrar-cumple', 'Cumpleaños', 'tarta'],
  ['celebrar', 'celebrar-trofeo', '¡Primer puesto! (trofeo)', 'trofeo'],
  ['celebrar', 'celebrar-suerte', 'Suerte (trébol)', 'trebol'],
  ['celebrar', 'celebrar-arcoiris', 'Todo irá bien (arcoíris)', 'arcoiris'],
  ['planes', 'plan-calendario', 'Calendario', 'calendario'],
  ['planes', 'plan-cronometro', 'Cronómetro', 'cronometro'],
  ['planes', 'plan-auriculares', 'Escuchando música', 'auriculares'],
  ['planes', 'plan-baile', 'Baile (zapatillas)', 'baile'],
  ['planes', 'plan-estudiar', 'Estudiar (libro)', 'libro'],
  ['planes', 'plan-escribir', 'Escribir (lápiz)', 'lapiz'],
  ['planes', 'plan-pantalla', 'Ver un programa (tele)', 'pantalla'],
  ['planes', 'plan-directo', 'Directo (móvil)', 'movil'],
  ['planes', 'plan-bubble-tea', 'Bubble tea', 'bubble-tea'],
  ['simbolos', 'simbolo-pregunta', 'Interrogación', 'pregunta'],
  ['simbolos', 'simbolo-bucle', 'En bucle', 'bucle'],
  ['simbolos', 'simbolo-noche', 'Buenas noches (luna)', 'luna'],
  ['simbolos', 'simbolo-dormir', 'A dormir (Zzz)', 'zzz'],
];

export const ICONOS_MENSAJE = [
  ...EMOCIONES.map((e) => ({ id: `cara-${e.id}`, grupo: 'emociones', texto: e.texto, icono: e.icono })),
  ...REACCIONES_BASE.map((r) => ({ id: `reaccion-${r.id}`, grupo: 'reacciones', texto: r.texto, icono: r.icono })),
  ...ICONOS_KPOP.map(([id, texto, icono]) => ({ id: `kpop-${id}`, grupo: 'kpop', texto, icono })),
  ...ICONOS_NUEVOS.map(([grupo, id, texto, archivo]) => ({ id, grupo, texto, icono: `/img/connect/mensaje/${archivo}.svg` })),
];

// Los mismos dibujos para componer y reaccionar en ambos muros. Los quince tipos
// antiguos conservan sus ids de base de datos; los demás usan el id del mensaje.
export const REACCIONES = [
  ...REACCIONES_BASE.map(r => ({ ...r, idMensaje: `reaccion-${r.id}`, grupoTexto: 'Apoyo fan' })),
  ...ICONOS_MENSAJE.filter(i => i.grupo !== 'reacciones').map(i => ({
    id: i.id, idMensaje: i.id, texto: i.texto, icono: i.icono,
    grupoTexto: GRUPOS_ICONOS.find(g => g.id === i.grupo).texto,
    imagen: i.grupo === 'emociones',
  })),
];

export const buscarIconoMensaje = (id) => ICONOS_MENSAJE.find((i) => i.id === id) ?? null;

// TIPO DE MENSAJE (D084, E0099): qué es el mensaje con iconos, para que en el muro se entienda. Sale
// delante de los iconos. Lista cerrada, decidida por la autora; sin elegir, «Mensaje».
// - «id»: lo que se guarda (columna «tipo_mensaje», migración 012). No cambies el id de uno ya usado:
//   en las publicaciones guardadas, un id que ya no está en la lista se ve como «Mensaje».
// - «texto»: lo que se lee. Se puede cambiar cuando quieras.
export const TIPOS_MENSAJE = [
  { id: 'mensaje', texto: 'Mensaje' },
  { id: 'reto', texto: 'Reto' },
  { id: 'pregunta', texto: 'Pregunta' },
  { id: 'animo', texto: 'Ánimo' },
  { id: 'recomendacion', texto: 'Recomendación' },
];
export const TIPO_MENSAJE_POR_DEFECTO = 'mensaje';

// EL RETO DE CONNECT (encargo de ChatGPT de actividades y lightsticks, E0115): un único reto fijo piloto,
// sin fechas ni administración. Desde él se publica un «Reto» (el compositor normal ya no lo ofrece):
// exactamente «iconos» iconos del catálogo (se pueden repetir), con la emoción de siempre. La primera vez
// da «kpopis» (clave «connect-reto:<id>» en kpopis_movimientos, una sola vez por cuenta y reto).
// «id» es estable: va en la base de datos (connect_retos_participaciones, migración 013). «abierto» en
// false deja de aceptar participaciones.
export const RETO_CONNECT = {
  id: 'concierto-tres-iconos',
  titulo: 'Tu concierto en tres iconos',
  texto: '¿Cómo vivirías ese momento? Combina tres iconos y compártelo con tu avatar o sello',
  iconos: 3,
  kpopis: 5,
  abierto: true,
};
export const buscarRetoConnect = (id) => (id === RETO_CONNECT.id ? RETO_CONNECT : null);
export const buscarTipoMensaje = (id) => TIPOS_MENSAJE.find((t) => t.id === id) ?? null;

export const buscarEmocion = (id) => EMOCIONES.find((e) => e.id === id) ?? null;
export const buscarReaccion = (id) => REACCIONES.find((r) => r.id === id) ?? null;
