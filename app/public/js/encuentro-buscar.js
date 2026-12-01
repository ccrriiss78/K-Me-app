// «Buscar grupo» en «Luces que nos unen» (D118): solo dentro de los grupos del catálogo de actuaciones,
// sin distinguir mayúsculas, acentos, espacios ni signos («le sse» encuentra LE SSERAFIM), y también por
// sus otros nombres («TXT», «SVT»). La misma función la usan el servidor (sin JavaScript, ?buscar=) y el
// navegador (filtra la lista al escribir): un módulo sin página, probado en Node
// (tests/encuentro-actuaciones.test.js).

// Solo letras y números, en minúsculas y sin acentos.
export const normalizar = (texto) => String(texto ?? '')
  .normalize('NFD').replace(/[̀-ͯ]/g, '')
  .toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');

// Las actuaciones cuyo grupo (o uno de sus otros nombres) contiene lo buscado. Sin texto, todas; con
// texto que no tiene letras ni números (por ejemplo, «!!»), ninguna.
export function buscarGrupos(actuaciones, busqueda) {
  if (String(busqueda ?? '').trim() === '') return [...actuaciones];
  const buscado = normalizar(busqueda);
  if (!buscado) return [];
  return actuaciones.filter((a) => [a.grupo, ...(a.alias ?? [])].some((nombre) => normalizar(nombre).includes(buscado)));
}

// Primeras sugerencias equilibradas; «Ver todos» y las búsquedas conservan el catálogo completo.
export function sugerenciasDeGrupos(actuaciones, busqueda, { todos = false } = {}) {
  if (todos) return [...actuaciones];
  if (String(busqueda ?? '').trim()) return buscarGrupos(actuaciones, busqueda);
  const iniciales = new Set(['BTS', 'Stray Kids', 'ENHYPEN', 'BLACKPINK', 'TWICE', 'aespa']);
  return actuaciones.filter(a => iniciales.has(a.grupo));
}

export function moverSugerencia(actual, paso, total) {
  if (!total) return -1;
  if (actual < 0) return paso < 0 ? total - 1 : 0;
  return (actual + paso + total) % total;
}
