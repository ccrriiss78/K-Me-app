// Los cálculos del script del encuentro (public/js/encuentro.js, E0115), sin navegador: así se prueban en
// Node (tests/encuentro-script.test.js). Comparan el estado compartido de antes con el de ahora (lo que
// devuelve «/estado») y dicen qué zonas de la página hay que renovar. El servidor decide todo: aquí no se
// calcula la energía ni quién puede recoger, solo se compara lo que ha llegado.

// «muro» (D118): la conversación de «Luces que nos unen»; cambia con su firma (mensajes y reacciones).
export const ZONAS = ['energia', 'acciones', 'premio', 'fans', 'muro'];

// Lo que decide cómo se ve el premio (la misma clave que pone la vista en «data-clave»).
export const clavePremio = (e) => [e.alcanzada, e.puedeRecoger, e.recogido, e.abierto].join('|');

const ordenadas = (lista) => [...(lista ?? [])].sort().join(',');
const fansIguales = (a = [], b = []) => a.length === b.length
  && a.every((f, n) => f.alias === b[n].alias && f.esMio === b[n].esMio && f.acciones.join(',') === b[n].acciones.join(','));

// Las zonas que han cambiado, en el orden de la página. Sin estado anterior, todas.
export function zonasQueCambian(antes, ahora) {
  if (!antes) return [...ZONAS];
  const cambian = new Set();
  if (antes.aportaciones !== ahora.aportaciones || antes.meta !== ahora.meta || antes.energia !== ahora.energia) cambian.add('energia');
  // La zona de tus apoyos lleva también «Tu participación» (la meta y el tesoro, desde el 29/11).
  if (antes.abierto !== ahora.abierto || ordenadas(antes.mias) !== ordenadas(ahora.mias)
    || antes.alcanzada !== ahora.alcanzada || antes.recogido !== ahora.recogido) cambian.add('acciones');
  if (clavePremio(antes) !== clavePremio(ahora)) cambian.add('premio');
  if (!fansIguales(antes.fans, ahora.fans)) cambian.add('fans');
  if (antes.muro !== ahora.muro) cambian.add('muro');
  return ZONAS.filter((z) => cambian.has(z));
}

// Lee el estado que la página trae escrito (data-estado). Si no se puede leer, null: el script lo pide.
export function leerEstado(texto) {
  try {
    const e = JSON.parse(texto);
    return e && typeof e === 'object' && Array.isArray(e.fans) && Array.isArray(e.mias) ? e : null;
  } catch {
    return null;
  }
}
