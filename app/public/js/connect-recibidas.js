// CONNECT: LAS REACCIONES QUE RECIBEN TUS PUBLICACIONES (D158, E0169). Hasta ahora el muro no se actualizaba
// solo; con este script, cada 15 segundos y solo con la página a la vista, pregunta al servidor
// («/connect/recibidas», JSON) si OTRAS personas han reaccionado a tus publicaciones (también a tus
// participaciones en retos) después de la marca con la que llegó la página. Si hay algo nuevo:
// - pone sus números en el muro, con la misma función que al reaccionar (connect.js);
// - realza esas reacciones, dice el aviso en pantalla y, si lo has activado, suena (avisos-kme.js).
// Lo de antes de cargar, lo propio, lo retirado y lo repetido no avisan (avisos-calculos.js). Se para con la
// pestaña oculta y sigue al volver; sin sesión, se para. Sin este script, el muro funciona como siempre.

import { crearAvisos } from './avisos-kme.js';
import { reaccionesNuevas } from './avisos-calculos.js';

const CADA = 15000;
const raiz = document.querySelector('.connect--ac[data-recibidas]');
if (raiz) iniciar(raiz);

function iniciar(raiz) {
  const avisos = crearAvisos({ cuenta: raiz.dataset.cuenta ?? '' });
  const inicial = Number(raiz.dataset.recibidas);
  let visto = Number.isFinite(inicial) ? inicial : null;
  let temporizador = null;
  let parado = false;
  let enMarcha = false;

  function programar() {
    clearTimeout(temporizador);
    temporizador = null;
    if (parado || document.visibilityState !== 'visible') return;
    temporizador = setTimeout(consultar, CADA);
  }

  async function consultar() {
    temporizador = null;
    if (parado || enMarcha || document.visibilityState !== 'visible') return;
    enMarcha = true;
    const inicio = avisos.inicioConsulta();
    try {
      const respuesta = await fetch(`/connect/recibidas?desde=${visto ?? 0}`, {
        credentials: 'same-origin', cache: 'no-store', headers: { accept: 'application/json' },
      });
      if (respuesta.status === 401) { parado = true; return; }
      if (!respuesta.ok) return;
      const datos = await respuesta.json();
      const { ids, visto: nuevo } = reaccionesNuevas(visto, datos);
      visto = nuevo;
      if (ids.length > 0) {
        const elementos = [];
        for (const p of datos.publicaciones ?? []) {
          if (!ids.includes(String(p.id))) continue;
          const articulo = document.getElementById(`publicacion-${p.id}`);
          if (!articulo) continue; // en otra página del muro: solo el aviso
          articulo.dispatchEvent(new CustomEvent('kme:aplicar-reacciones', { detail: p, bubbles: true }));
          const reacciones = articulo.querySelector('form.reacciones');
          if (reacciones) elementos.push(reacciones);
        }
        avisos.reaccionesRecibidas(elementos, ids.length === 1 ? 'Nuevas reacciones en tu publicación.' : 'Nuevas reacciones en tus publicaciones.');
      }
      avisos.revisado(inicio);
    } catch {
      // Sin red: se vuelve a intentar en la próxima.
    } finally {
      enMarcha = false;
      programar();
    }
  }

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') { if (!temporizador) consultar(); } else { clearTimeout(temporizador); temporizador = null; }
  });
  window.addEventListener('pagehide', () => { clearTimeout(temporizador); temporizador = null; });
  window.addEventListener('pageshow', (evento) => { if (evento.persisted) consultar(); });
  programar();
}
