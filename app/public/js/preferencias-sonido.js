// «GESTIONAR MI CUENTA»: LOS SONIDOS (D158, E0169). Dos interruptores independientes, desactivados al
// empezar: «Sonidos de logros y luces» y «Sonidos de reacciones recibidas». Se guardan en este dispositivo
// (localStorage), con una clave por cuenta (avisos-calculos.js); activar uno no toca el otro. Activar no hace
// sonar nada. Sin este script el bloque sigue oculto (sin JavaScript no hay sonidos).

import { leerPreferencias, conPreferencia, clavePreferencias } from './avisos-calculos.js';

const bloque = document.querySelector('[data-sonidos]');
if (bloque) iniciar(bloque);

function iniciar(bloque) {
  const clave = clavePreferencias(bloque.dataset.sonidos);
  const error = bloque.querySelector('[data-sonidos-error]');
  const leer = () => { try { return leerPreferencias(localStorage.getItem(clave)); } catch { return leerPreferencias(null); } };

  function pintar(prefs) {
    for (const control of bloque.querySelectorAll('[data-sonido]')) {
      const activa = prefs[control.dataset.sonido] === true;
      control.checked = activa;
      const estado = bloque.querySelector(`[data-estado-sonido="${control.dataset.sonido}"]`);
      if (estado) {
        estado.textContent = activa ? 'Activado' : 'Desactivado';
        estado.classList.toggle('mi-cuenta__sonido-estado--activo', activa);
      }
    }
  }

  bloque.addEventListener('change', (evento) => {
    const control = evento.target.closest?.('[data-sonido]');
    if (!control) return;
    const prefs = conPreferencia(leer(), control.dataset.sonido, control.checked);
    try {
      localStorage.setItem(clave, JSON.stringify(prefs));
      if (error) error.hidden = true;
    } catch {
      if (error) error.hidden = false;
    }
    pintar(prefs);
  });
  // Al volver con «Atrás», o si se cambió en otra pestaña, lo guardado manda.
  window.addEventListener('pageshow', (evento) => { if (evento.persisted) pintar(leer()); });
  window.addEventListener('storage', (evento) => { if (evento.key === clave) pintar(leer()); });

  pintar(leer());
  bloque.hidden = false;
}
