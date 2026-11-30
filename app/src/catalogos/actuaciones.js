// CATÁLOGO DE ACTUACIONES de «Luces que nos unen» (D118, encargo de la autora del 29/11): 12 grupos, 6
// masculinos y 6 femeninos (BTS, Stray Kids y ENHYPEN, obligatorios), un vídeo por grupo. Los eligió el
// asistente por reconocimiento, variedad y disponibilidad, y los comprobó el 29/11:
// - con oEmbed de YouTube (existe, su título, su canal y que se puede insertar);
// - en Chrome, que el reproductor arranca.
// Todos son de canales oficiales: del grupo o de su agencia (HYBE LABELS, JYP Entertainment, SMTOWN,
// STARSHIP, KQ ENTERTAINMENT y BLACKPINK).
// - «id»: estable. Va en la base de datos (encuentro_mensajes.id_actuacion): un id ya usado NUNCA cambia de
//   vídeo ni se borra, porque los mensajes guardados lo nombran. Para cambiar el vídeo de un grupo, añade
//   una línea con un id nuevo (y la prueba de tests/encuentro-actuaciones.test.js).
// - «grupo» y «titulo»: lo que se ve («grupo · título»). Sin hangul fuera del catálogo validado: los
//   títulos, con su nombre latino oficial.
// - «alias»: otros nombres con los que se busca el grupo (TXT, SVT).
// - «tipo»: masculino o femenino, solo para mantener el equilibrio del catálogo.
// - «video»: el identificador de YouTube (11 caracteres) y el canal que lo publica.
// Sin búsqueda abierta en YouTube, su Data API ni panel de administración: se edita a mano.

export const ACTUACIONES = Object.freeze([
  { id: 'bts-dynamite', grupo: 'BTS', alias: ['Bangtan'], tipo: 'masculino', titulo: 'Dynamite', video: { id: 'gdZLi9oWNZg', canal: 'HYBE LABELS' } },
  { id: 'stray-kids-gods-menu', grupo: 'Stray Kids', tipo: 'masculino', titulo: "God's Menu", video: { id: 'TQTlCHxyuu8', canal: 'JYP Entertainment' } },
  { id: 'enhypen-drunk-dazed', grupo: 'ENHYPEN', tipo: 'masculino', titulo: 'Drunk-Dazed', video: { id: 'Fc7-Oe0tj5k', canal: 'HYBE LABELS' } },
  { id: 'seventeen-super', grupo: 'SEVENTEEN', alias: ['SVT'], tipo: 'masculino', titulo: 'Super', video: { id: '-GQg25oP0S4', canal: 'HYBE LABELS' } },
  { id: 'txt-0x1-lovesong', grupo: 'TOMORROW X TOGETHER (TXT)', alias: ['TXT'], tipo: 'masculino', titulo: '0X1=LOVESONG (I Know I Love You)', video: { id: 'd5bbqKYu51w', canal: 'HYBE LABELS' } },
  { id: 'ateez-bouncy', grupo: 'ATEEZ', tipo: 'masculino', titulo: 'BOUNCY (K-HOT CHILLI PEPPERS)', video: { id: 'U0G5OA6ZH5w', canal: 'KQ ENTERTAINMENT' } },
  { id: 'blackpink-ddu-du-ddu-du', grupo: 'BLACKPINK', tipo: 'femenino', titulo: 'DDU-DU DDU-DU', video: { id: 'IHNzOHi8sJs', canal: 'BLACKPINK' } },
  { id: 'twice-tt', grupo: 'TWICE', tipo: 'femenino', titulo: 'TT', video: { id: 'ePpPVE-GGJw', canal: 'JYP Entertainment' } },
  { id: 'aespa-next-level', grupo: 'aespa', tipo: 'femenino', titulo: 'Next Level', video: { id: '4TWR90KJl84', canal: 'SMTOWN' } },
  { id: 'ive-love-dive', grupo: 'IVE', tipo: 'femenino', titulo: 'LOVE DIVE', video: { id: 'Y8JFxS1HlDo', canal: 'STARSHIP' } },
  { id: 'le-sserafim-antifragile', grupo: 'LE SSERAFIM', tipo: 'femenino', titulo: 'ANTIFRAGILE', video: { id: 'pyf8cbqyfPs', canal: 'HYBE LABELS' } },
  { id: 'itzy-dalla-dalla', grupo: 'ITZY', tipo: 'femenino', titulo: 'DALLA DALLA', video: { id: 'pNfTK39k55U', canal: 'JYP Entertainment' } },
].map((a) => Object.freeze({ ...a, video: Object.freeze(a.video) })));

// Una actuación del catálogo por su id; cualquier otra cosa (otro id, texto raro, una lista), null.
export const buscarActuacion = (id, catalogo = ACTUACIONES) => (typeof id === 'string' ? catalogo.find((a) => a.id === id) ?? null : null);

// La que se ve: la pedida si existe; si no, la primera del catálogo.
export const actuacionElegida = (id, catalogo = ACTUACIONES) => buscarActuacion(id, catalogo) ?? catalogo[0] ?? null;

// «grupo · título», como se nombra en la página.
export const nombreActuacion = (a) => `${a.grupo} · ${a.titulo}`;
