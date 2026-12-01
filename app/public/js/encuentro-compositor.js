// Solo la sala: la paleta compartida de Connect se despliega; el mensaje preparado queda visible.
// Los nodos se trasladan conservando sus escuchadores y los cinco campos que envía el formulario.
export function prepararCompositorCompacto(formulario) {
  const selector = formulario?.querySelector('[data-selector-iconos]');
  const resumen = formulario?.querySelector('[data-resumen-iconos]');
  if (!selector || !resumen) return;
  function preparar() {
    if (formulario.hasAttribute('data-compositor-compacto')) return;
    const paleta = selector.querySelector('.mensaje__paleta');
    if (!paleta) return; // si no arrancó la paleta, siguen disponibles los desplegables
    for (const clase of ['mensaje__contador', 'mensaje__vacio', 'mensaje-iconos--borrador']) {
      const nodo = selector.querySelector('.' + clase);
      if (nodo) resumen.append(nodo);
    }
    resumen.querySelector('.mensaje__vacio')?.classList.add('solo-lectores');
    formulario.querySelector('[data-mensaje] > .nota')?.classList.add('solo-lectores');
    selector.open = false;
    formulario.setAttribute('data-compositor-compacto', '');
    selector.addEventListener('keydown', evento => {
      if (evento.key !== 'Escape') return;
      evento.preventDefault();
      selector.open = false;
      selector.querySelector('summary').focus({ preventScroll: true });
    });
    document.addEventListener('pointerdown', evento => {
      if (!selector.contains(evento.target)) selector.open = false;
    });
  }
  preparar();
  if (!formulario.hasAttribute('data-compositor-compacto'))
    document.addEventListener('DOMContentLoaded', preparar, { once: true });
}
