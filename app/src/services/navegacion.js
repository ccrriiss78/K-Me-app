// La sección de la navegación que corresponde a cada ruta (E0128, D128). La cabecera marca esa pestaña
// con aria-current="page", y solo esa: una sola función decide, así que nunca se marcan dos.
// - Colección «K» es parte de Avatar Studio (sus piezas son del avatar).
// - «Imprimir y llevar contigo» es de los dos Studios: marca Sello Studio si se abre con un sello y sin
//   avatar (?sello=…, como desde «Mis sellos» o el editor del sello); si no, Avatar Studio.
// (La autora, 30/11: «Avatar Studio; Imprimir, según».)

// ¿Es la ruta esa dirección o una de dentro? (/studio/sellos y /studio/sellos/3, pero no /studio/sellosx.)
import { RETOS } from '../catalogos/hangul-live.js';

const dentroDe = (ruta, base) => ruta === base || ruta.startsWith(`${base}/`);
// Un valor de la consulta que sea un texto con algo (no vacío ni repetido).
const conValor = (valor) => typeof valor === 'string' && valor !== '';

export function seccionDeRuta(ruta = '', consulta = {}) {
  if (typeof ruta !== 'string') return null;
  const q = consulta ?? {};
  if (ruta === '/mi-kme' || ruta === '/mi-cuenta' || dentroDe(ruta, '/mi-cuenta')) return 'mi-kme'; // «Gestionar mi cuenta» (D149), dentro de Mi K-ME
  if (dentroDe(ruta, '/studio/avatares') || ruta === '/studio/coleccion-k') return 'avatares';
  if (dentroDe(ruta, '/studio/sellos')) return 'sellos';
  if (dentroDe(ruta, '/studio/imprimir')) return conValor(q.sello) && !conValor(q.avatar) ? 'sellos' : 'avatares';
  if (dentroDe(ruta, '/connect')) return 'connect';
  // Las direcciones guardadas de las clases no cambian al mover su entrada a Connect.
  if (RETOS.some((reto) => dentroDe(ruta, `/escenario/${reto.id}`))) return 'connect';
  if (dentroDe(ruta, '/escenario')) return 'escenario';
  return null;
}
