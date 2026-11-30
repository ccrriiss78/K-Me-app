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
