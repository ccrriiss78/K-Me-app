// AVATAR DE PRESENTACIÓN de K-ME Studio: con el que empieza un avatar nuevo.
// Desde E0123 (la autora, 30/11; D125): la Base 01 del editor TAL CUAL (kme.json, «bases»): moño, auriculares
// de estrella, camiseta con la estrella, falda negra y los ojos «Dulces» de iris realista, con el guiño
// derecho, en Azul eléctrico (#2457d6). Es también a la que lleva «Restaurar base»: un solo sitio que cambiar
// (kme.json, con su prueba en editor-avatar/editor-avatar/tests/base-01-ojos.test.js y la de
// app/tests/canje.test.js). Antes (E0083) llevaba el gorro de punto y la falda con botas de Colección «K».
// Los avatares guardados no cambian.
export function recetaPresentacion(base) {
  return structuredClone(base);
}
