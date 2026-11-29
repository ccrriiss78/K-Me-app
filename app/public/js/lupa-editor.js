// Adaptador del editor a la lupa común. No cambia la receta, el renderizador ni el guardado.
import { prepararLupas, refrescarLupa } from './lupa-avatar.js';

const editor = document.getElementById('avatar-studio');
const zona = editor?.querySelector('#avatar-grande');
if (zona) {
  // El visor ocupa su sitio debajo del avatar: nunca flota encima de las herramientas.
  if (zona.parentElement) zona.parentElement.dataset.lupaColocacion = 'debajo';
  const sincronizar = () => {
    if (!zona.querySelector(':scope > svg')) return;
    // El editor reemplaza el contenido entero de #avatar-grande al dibujar.
    if (!zona.querySelector(':scope > .lupa__marco')) {
      const marco = document.createElement('span');
      marco.className = 'lupa__marco'; marco.hidden = true;
      marco.setAttribute('aria-hidden', 'true'); zona.append(marco);
    }
    prepararLupas(editor);
    refrescarLupa(editor);
  };
  const esSvg = n => n.nodeType === 1 && n.tagName.toLowerCase() === 'svg';
  new MutationObserver(registros => {
    if (registros.some(r => [...r.addedNodes, ...r.removedNodes].some(esSvg))) sincronizar();
  }).observe(zona, { childList: true });
  sincronizar();
}
