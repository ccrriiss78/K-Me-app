// LOS AVISOS DE K-ME, CON SONIDO (D158, E0169): la meta colectiva conseguida y las reacciones nuevas que
// otras personas dan a tu contenido. Lo usan encuentro.js (los dos encuentros) y connect-recibidas.js
// (Connect). Los cálculos, en avisos-calculos.js (probados en Node).
// - El aviso visual sale SIEMPRE (un halo, un realce y un texto en pantalla, que lee el lector de pantalla);
//   el sonido solo lo acompaña si su preferencia está activa («Gestionar mi cuenta», en este dispositivo).
// - Sin sonido con la pestaña oculta, ni lo que llegó mientras estaba oculta (la primera respuesta al volver
//   va callada), ni tras pulsar dentro del vídeo de «Luces» (D111: sin la API de YouTube, no se sabe si
//   suena; se silencia hasta salir de la página), ni con un vídeo o audio de la página en marcha.
// - Nunca dos sonidos a la vez ni guardados para después; las ráfagas de reacciones, un sonido por ventana.
// - Si el navegador no deja reproducir (no ha habido ninguna pulsación en la página), no pasa nada: el aviso
//   visual ya está.

import {
  leerPreferencias, clavePreferencias, claveCelebradas, leerCelebradas, conCelebrada, debeCelebrar,
  crearAgrupador, puedeSonar,
} from './avisos-calculos.js';
import { crearAvisoEnPantalla } from './aviso-kme-sitio.js';

const SONIDOS = { logros: '/sonidos/logro-meta.mp3', reacciones: '/sonidos/reaccion-recibida.mp3' };
const DURACION_HALO = 2800;
const DURACION_REALCE = 2400;
const DURACION_AVISO = 6000;
const MAXIMO_SONANDO = 1500; // por si no llega «ended»: los dos sonidos duran menos de un segundo

export function crearAvisos({ cuenta }) {
  const leer = (clave) => { try { return localStorage.getItem(clave); } catch { return null; } };
  const guardar = (clave, valor) => { try { localStorage.setItem(clave, valor); } catch { /* sin guardar */ } };
  const agrupador = crearAgrupador();
  const audios = {};
  let sonando = false;
  let videoTocado = false;
  let pendienteDeVolver = false;
  let volvioEn = -Infinity;

  // El vídeo de «Luces»: al pulsar dentro del reproductor, la ventana pierde el foco y lo tiene su iframe.
  window.addEventListener('blur', () => {
    setTimeout(() => { if (document.activeElement?.matches?.('.video-encuentro iframe')) videoTocado = true; }, 0);
  });
  const hayVideo = () => videoTocado || [...document.querySelectorAll('video, audio')].some((m) => !m.paused);

  // La pestaña: lo que llega mientras está oculta no suena al volver.
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') pendienteDeVolver = true;
    else volvioEn = performance.now();
  });
  // Quien consulta apunta cuándo empezó; la primera respuesta pedida después de volver lo cierra.
  const inicioConsulta = () => performance.now();
  function revisado(inicio) {
    if (pendienteDeVolver && document.visibilityState === 'visible' && inicio >= volvioEn) pendienteDeVolver = false;
  }

  // El aviso en pantalla, uno solo para la página (role="status": también lo lee el lector de pantalla). Va
  // donde se ve: dentro del diálogo modal abierto («Tu apoyo») o en la página (aviso-kme-sitio.js, E0170).
  const { avisar, recolocar } = crearAvisoEnPantalla({ documento: document, duracion: DURACION_AVISO });
  // Al abrirse o cerrarse un diálogo (su atributo «open»), el aviso que se está viendo pasa al sitio visible.
  new MutationObserver(recolocar).observe(document.body, { subtree: true, attributes: true, attributeFilter: ['open'] });

  function sonar(categoria) {
    const prefs = leerPreferencias(leer(clavePreferencias(cuenta)));
    const visible = document.visibilityState === 'visible' && !pendienteDeVolver;
    if (!puedeSonar({ activa: prefs[categoria], visible, video: hayVideo(), sonando })) return;
    audios[categoria] ??= new Audio(SONIDOS[categoria]);
    const audio = audios[categoria];
    sonando = true;
    const fin = () => { sonando = false; };
    const seguro = setTimeout(fin, MAXIMO_SONANDO);
    audio.addEventListener('ended', () => { clearTimeout(seguro); fin(); }, { once: true });
    audio.currentTime = 0;
    // Bloqueado por el navegador o sin red: no suena y la página sigue (el aviso visual ya está).
    Promise.resolve(audio.play()).catch(() => { clearTimeout(seguro); fin(); });
  }

  function realzar(elemento, clase, duracion) {
    elemento.classList.remove(clase);
    void elemento.offsetWidth; // para que vuelva a empezar
    elemento.classList.add(clase);
    setTimeout(() => elemento.classList.remove(clase), duracion);
  }

  // La meta: solo al ver el paso a conseguida, una vez por meta y cuenta (también entre pestañas).
  function celebrarMeta({ idMeta, raiz, antes, ahora }) {
    const celebradas = leerCelebradas(leer(claveCelebradas(cuenta)));
    if (!debeCelebrar({ antes, ahora, celebradas, idMeta })) return false;
    guardar(claveCelebradas(cuenta), JSON.stringify(conCelebrada(celebradas, idMeta)));
    realzar(raiz, 'encuentro--celebrando', DURACION_HALO);
    avisar('¡Meta conseguida! La luz está encendida.');
    sonar('logros');
    return true;
  }

  // Reacciones nuevas de otras personas: el realce en sus reacciones, el texto y, agrupado, el sonido.
  function reaccionesRecibidas(elementos, texto) {
    for (const elemento of elementos) realzar(elemento, 'reacciones--recibidas', DURACION_REALCE);
    avisar(texto);
    if (agrupador.debeSonar(Date.now())) sonar('reacciones');
  }

  return { celebrarMeta, reaccionesRecibidas, inicioConsulta, revisado };
}
