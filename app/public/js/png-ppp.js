// LA RESOLUCIÓN DE UN PNG (el bloque pHYs), para que las imprentas y los programas lean el tamaño previsto.
// Sin página: lo usan los diseños para productos y la impresión libre (kme-productos.js) y el PNG de la
// photocard del sello (sello-impresion.js). Probado en Node (tests/imprimir.test.js).
// - Si el PNG no lleva pHYs, se añade justo después de IHDR.
// - Si lo lleva con otro valor (por ejemplo, 96 ppp) o sin unidad, se cambia EN SU SITIO: nunca hay dos.
// - Si ya dice lo pedido, el archivo sale igual.
// Solo cambia ese dato (y su CRC): los píxeles, la transparencia y el resto de trozos no se tocan.

const TABLA_CRC = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();
export function crc32(bytes) {
  let c = 0xffffffff;
  for (const b of bytes) c = TABLA_CRC[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

const FIRMA = [137, 80, 78, 71, 13, 10, 26, 10];
const tipoTrozo = (b, pos) => String.fromCharCode(b[pos + 4], b[pos + 5], b[pos + 6], b[pos + 7]);

// Píxeles por metro, como los guarda el PNG: 300 ppp = 11811; 150 ppp = 5906.
export const pppAPixelesPorMetro = (ppp) => Math.round(ppp / 0.0254);

// El trozo pHYs entero (largo, tipo, datos y CRC): 21 bytes.
function trozoPhys(ppm) {
  const trozo = new Uint8Array(21);
  const dv = new DataView(trozo.buffer);
  dv.setUint32(0, 9);
  trozo.set([0x70, 0x48, 0x59, 0x73], 4); // «pHYs»
  dv.setUint32(8, ppm);
  dv.setUint32(12, ppm);
  trozo[16] = 1; // en metros
  dv.setUint32(17, crc32(trozo.subarray(4, 17)));
  return trozo;
}

export function pngConPpp(bytes, ppp = 300) {
  const b = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  if (b.length < 33 || FIRMA.some((v, n) => b[n] !== v) || tipoTrozo(b, 8) !== 'IHDR') return b;
  const leer32 = (pos) => ((b[pos] << 24) | (b[pos + 1] << 16) | (b[pos + 2] << 8) | b[pos + 3]) >>> 0;
  const ppm = pppAPixelesPorMetro(ppp);
  const nuevo = trozoPhys(ppm);
  for (let pos = 8; pos + 8 <= b.length;) {
    const largo = leer32(pos);
    const tipo = tipoTrozo(b, pos);
    if (tipo === 'pHYs' && largo === 9) {
      const igual = nuevo.every((v, n) => b[pos + n] === v);
      if (igual) return b;
      const salida = b.slice();
      salida.set(nuevo, pos); // mismo largo: se cambia en su sitio
      return salida;
    }
    if (tipo === 'IDAT' || tipo === 'IEND') break; // pHYs va siempre antes de los píxeles
    pos += 12 + largo;
  }
  const fin = 33; // la firma (8) y el bloque IHDR (25)
  const salida = new Uint8Array(b.length + nuevo.length);
  salida.set(b.subarray(0, fin));
  salida.set(nuevo, fin);
  salida.set(b.subarray(fin), fin + nuevo.length);
  return salida;
}
