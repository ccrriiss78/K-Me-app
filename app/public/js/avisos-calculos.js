// LOS CÁLCULOS DE LOS AVISOS CON SONIDO (D158, E0169), sin navegador: así se prueban en Node
// (tests/avisos-sonido.test.js). Los usan avisos-kme.js (el navegador), preferencias-sonido.js («Gestionar mi
// cuenta»), connect-recibidas.js (Connect) y encuentro.js (los encuentros). Aquí no se toca la página ni el
// audio: solo se decide.

export const CATEGORIAS = Object.freeze(['logros', 'reacciones']);

// Las dos preferencias, independientes y DESACTIVADAS al empezar.
export const PREFERENCIAS_INICIALES = Object.freeze({ logros: false, reacciones: false });

// Se guardan en el dispositivo (localStorage), una clave por cuenta: dos cuentas en el mismo navegador no se
// mezclan. Las metas ya celebradas, igual.
export const clavePreferencias = (cuenta) => `kme-sonidos:${cuenta}`;
export const claveCelebradas = (cuenta) => `kme-metas-celebradas:${cuenta}`;

// Lee lo guardado: solo un «true» de verdad activa una categoría; cualquier otra cosa, desactivada.
export function leerPreferencias(texto) {
  let datos = null;
  try { datos = JSON.parse(texto); } catch { /* nada guardado o estropeado */ }
  const valido = Boolean(datos) && typeof datos === 'object' && !Array.isArray(datos);
  return { logros: valido && datos.logros === true, reacciones: valido && datos.reacciones === true };
}

// Cambia una sola categoría; la otra se queda como estaba.
export function conPreferencia(prefs, categoria, activa) {
  const actuales = { logros: prefs?.logros === true, reacciones: prefs?.reacciones === true };
  if (!CATEGORIAS.includes(categoria)) return actuales;
  return { ...actuales, [categoria]: activa === true };
}

// Las metas ya celebradas por esta cuenta en este dispositivo (sus ids estables: la dirección del encuentro).
export function leerCelebradas(texto) {
  try {
    const lista = JSON.parse(texto);
    return Array.isArray(lista) ? lista.filter((x) => typeof x === 'string').slice(-100) : [];
  } catch {
    return [];
  }
}
export const conCelebrada = (celebradas, idMeta) => (celebradas.includes(idMeta) ? [...celebradas] : [...celebradas, idMeta]);

// Se celebra solo al VER el paso de «no conseguida» a «conseguida» (una consulta o tu apoyo), y una vez por
// meta. Al cargar la página no hay «antes»: una meta antigua ya conseguida nunca se celebra.
export function debeCelebrar({ antes, ahora, celebradas, idMeta }) {
  return Boolean(antes && antes.alcanzada === false && ahora?.alcanzada === true && !celebradas.includes(idMeta));
}

// Reacciones nuevas de otras personas en el contenido propio. El servidor manda «recibidas»: «ultima», el
// número de la última reacción de OTRAS personas en tu contenido (las propias ya no cuentan), y «por», el de
// cada contenido. Los números de las reacciones solo crecen: lo que supera la marca es nuevo; retirar una
// reacción hace bajar «ultima» y no avisa (la marca no retrocede); lo repetido no la supera. Sin marca (al
// cargar la página), nunca avisa: solo la fija.
export function reaccionesNuevas(visto, recibidas) {
  if (!recibidas || typeof recibidas.ultima !== 'number' || !Number.isFinite(recibidas.ultima)) return { ids: [], visto };
  if (typeof visto !== 'number') return { ids: [], visto: recibidas.ultima };
  const ids = Object.entries(recibidas.por ?? {}).filter(([, n]) => typeof n === 'number' && n > visto).map(([id]) => id);
  return { ids, visto: Math.max(visto, recibidas.ultima) };
}

// Las ráfagas: como mucho un sonido de reacciones por ventana. Lo que llega dentro de la ventana se ve, pero
// no suena; nunca se guarda para después.
export const VENTANA_REACCIONES = 8000;
export function crearAgrupador(ventana = VENTANA_REACCIONES) {
  let ultimo = -Infinity;
  return {
    debeSonar(ahora) {
      if (ahora - ultimo < ventana) return false;
      ultimo = ahora;
      return true;
    },
  };
}

// Suena solo si su preferencia está activa, la pestaña se ve, no hay vídeo y no suena otro.
export const puedeSonar = ({ activa, visible, video, sonando }) => activa === true && visible === true && !video && !sonando;
