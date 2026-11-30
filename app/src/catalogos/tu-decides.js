// «K-ME · TÚ DECIDES» (D080, E0093): las propuestas FUTURAS que los fans pueden votar en «Mi K-ME».
// No son funcionalidades disponibles: la vista las marca como «Propuesta futura». Textos del encargo
// de la autora. En la base de datos solo se guarda el id (votos_tu_decides.propuesta).
// icono: la ruta del dibujo, dibujado por ChatGPT (T052, E0094; en public/img/tu-decides/). Es decorativo:
// la vista lo pinta con alt vacío, porque el título ya nombra la propuesta. Sin dibujo, sale sin icono.
// Las propuestas originales de cada una siguen en la bitácora: P030 (intercambios, a partir de P017 y
// P018), P027 (MY STAGE) y P015–P016 (eventos).
// Desde D120 (29/11): entra K-ME PRINT · Compra integrada (id nuevo, «kme-print») y sale FAN EVENTS (abajo,
// en RETIRADAS). Un id nunca se reutiliza con otro significado. «nota» (opcional): una aclaración corta
// en la tarjeta.
export const PROPUESTAS = [
  { id: 'exchange', titulo: 'K-ME EXCHANGE', texto: 'Intercambia prendas y accesorios de tu colección con otros fans.', icono: '/img/tu-decides/tu-decides-exchange.svg' },
  { id: 'my-stage', titulo: 'MY STAGE', texto: 'Crea pequeñas actuaciones musicales con tu avatar y compártelas dentro de K-ME.', icono: '/img/tu-decides/tu-decides-my-stage.svg' },
  {
    id: 'kme-print', titulo: 'K-ME PRINT · Compra integrada', texto: 'Encarga productos con tu avatar y tu sello desde K-ME y recíbelos en casa.',
    nota: 'Imprimir tus photocards y descargar tus diseños ya se puede, desde Mis avatares y Mis sellos: lo que se vota es encargarlos desde K-ME y recibirlos en casa.',
    icono: '/img/tu-decides/tu-decides-kme-print.svg',
  },
];

// Las que salieron de la votación, con su significado original: sus votos se guardan aparte (migración
// 016, votos_tu_decides_retirados), no cuentan en los resultados y nunca pasan a otra propuesta. «motivo»:
// lo que lee quien la votó.
export const RETIRADAS = [
  {
    id: 'fan-events', titulo: 'FAN EVENTS', texto: 'Participa en eventos colectivos, aporta energía al escenario y consigue recuerdos exclusivos.',
    retirada: '2026-11-29', motivo: 'Los encuentros de fans ya están en Mi escenario: PRIMER ENCORE y «Luces que nos unen».',
  },
];
export const buscarRetirada = (id) => RETIRADAS.find((p) => p.id === id) ?? null;

export const esPropuesta = (id) => PROPUESTAS.some((p) => p.id === id);

// Porcentaje de cada propuesta a partir del recuento real ({ id: votos }). Se redondea por el método
// del mayor resto, para que siempre sumen 100 (con 1, 1 y 1: 34, 33 y 33). Sin votos, todo a 0.
export function porcentajes(recuento) {
  const total = PROPUESTAS.reduce((suma, p) => suma + (recuento[p.id] ?? 0), 0);
  const resultado = Object.fromEntries(PROPUESTAS.map((p) => [p.id, 0]));
  if (!total) return resultado;
  const partes = PROPUESTAS.map((p) => {
    const exacto = ((recuento[p.id] ?? 0) * 100) / total;
    resultado[p.id] = Math.floor(exacto);
    return { id: p.id, resto: exacto - Math.floor(exacto) };
  });
  let falta = 100 - Object.values(resultado).reduce((a, b) => a + b, 0);
  for (const { id } of partes.sort((a, b) => b.resto - a.resto)) {
    if (falta <= 0) break;
    resultado[id] += 1;
    falta -= 1;
  }
  return resultado;
}
