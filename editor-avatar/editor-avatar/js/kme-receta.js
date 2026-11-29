// VALORES PERMITIDOS de la receta del avatar (contrato v1 con la app, D052; T037).
// Las piezas y los colores se comprueban con el catálogo (kme.json). Las demás opciones de la
// receta tienen aquí su lista EXACTA: es la única fuente de verdad del editor y del servidor de la
// app (app/src/services/avatarService.js). Si se añade una opción a «porDefecto», hay que darle su
// lista aquí: el test tests/kme-receta.test.js lo comprueba.
import { grosoresKme } from './kme-grosores.js';
import { estilosMechonesKme } from './kme-cabello-pinceladas.js';

// Acabados del cabello que ofrece el editor (EditorVisual.elegirAcabadoPelo usa esta misma lista).
export const acabadosPeloKme = ['tinta', 'acuarela', 'pinceladas'];

// VARIOS ACCESORIOS A LA VEZ (D071). «accesorio» es el último elegido y «accesoriosExtra», los demás
// puestos. La regla, la misma para el editor y el servidor: una lista de ids distintos del catálogo,
// sin «ninguno» ni el principal, solo si hay principal, y como mucho uno por ranura.
export function accesoriosExtraValidos(catalogo, avatar) {
  const extra = avatar?.accesoriosExtra;
  if (!Array.isArray(extra)) return false;
  if (!extra.length) return true;
  const ids = [avatar.accesorio, ...extra];
  if (avatar.accesorio === 'ninguno' || new Set(ids).size !== ids.length) return false;
  const piezas = ids.map((id) => (typeof id === 'string' ? catalogo.pieza('accesorio', id) : null));
  if (piezas.some((p) => !p?.ranura)) return false;
  return new Set(piezas.map((p) => p.ranura)).size === piezas.length;
}

// UN COLOR POR ACCESORIO de Colección «K» (E0115). «coloresAccesorio» es un mapa { idDelAccesorio:
// color }. La regla, la misma para el editor y el servidor: un objeto (no una lista), solo con piezas
// que el catálogo deja recolorear («coloresPropios») y solo con colores de la paleta única (la de la
// ropa). Vacío vale: el avatar se ve como siempre.
export function coloresAccesorioValidos(catalogo, mapa) {
  if (!mapa || typeof mapa !== 'object' || Array.isArray(mapa)) return false;
  const propios = catalogo.datos.coloresPropios ?? {};
  const paleta = catalogo.paleta('arriba');
  return Object.entries(mapa).every(([id, color]) => Object.hasOwn(propios, id) && typeof color === 'string' && paleta.includes(color));
}

export function valoresPermitidos(catalogo) {
  return {
    grosorCejas: [...grosoresKme],
    'maquillaje.grosorLabios': [...grosoresKme],
    'pelo.acabado': [...acabadosPeloKme],
    'pelo.mechones': estilosMechonesKme.map(([id]) => id),
    // Sin fondo propio: el fondo lo pone el sello o la página. Si algún día el catálogo trae fondos,
    // también valen sus ids.
    fondo: ['ninguno', ...(catalogo.datos.piezas.fondo ?? []).map((p) => p.id)],
    // Campos del editor anterior (colores.js): el editor visual no los cambia nunca.
    'maquillaje.sombra': [null],
    'maquillaje.labial': [null],
  };
}
