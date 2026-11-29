// EL VÍDEO DE UN ENCUENTRO (encargo de la autora del 29/11, bloque 3): una actuación grabada de YouTube en
// «Luces que nos unen», elegida por la autora (catalogos/encuentros.js, «video»). Condiciones de YouTube
// (player_parameters, required-minimum-functionality, developer-policies-guide), leídas el 29/11:
// - el reproductor oficial, un iframe sencillo (sin la API: no se controla ni se escucha), con sus
//   controles, su marca y sus anuncios, sin nada encima y de al menos 200 × 200 px;
// - sin reproducción automática: la inicia cada persona; verlo no da nada y no se mide;
// - el reproductor necesita el Referer: el iframe lo pide (strict-origin-when-cross-origin), porque la app
//   manda «sin Referer» en todas sus páginas;
// - modo de privacidad mejorada (youtube-nocookie.com) y, siempre, el enlace a YouTube.

// Solo el formato de un identificador de YouTube (11 caracteres): nunca se pinta otra cosa.
const ID_YOUTUBE = /^[A-Za-z0-9_-]{11}$/;
const ORIGEN_REPRODUCTOR = 'https://www.youtube-nocookie.com';

// Lo que necesita la vista, o null si el encuentro no tiene vídeo (o no es válido).
export function datosVideo(video) {
  if (!video || typeof video.id !== 'string' || !ID_YOUTUBE.test(video.id)) return null;
  return {
    embed: `${ORIGEN_REPRODUCTOR}/embed/${video.id}?rel=0&playsinline=1`,
    enlace: `https://www.youtube.com/watch?v=${video.id}`,
    titulo: typeof video.titulo === 'string' && video.titulo ? video.titulo : 'la actuación del encuentro',
    canal: typeof video.canal === 'string' && video.canal ? video.canal : null,
  };
}

// Abre la CSP de ESTA respuesta al reproductor de YouTube (frame-src), y solo a él. Las demás páginas
// siguen con la política de siempre (helmet: sin marcos de fuera).
export function permitirMarcoYouTube(res) {
  const csp = res.getHeader('Content-Security-Policy');
  if (typeof csp === 'string' && !/(^|;)\s*frame-src\b/.test(csp)) res.setHeader('Content-Security-Policy', `${csp};frame-src ${ORIGEN_REPRODUCTOR}`);
}
