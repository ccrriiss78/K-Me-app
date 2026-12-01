// Reutiliza el bloque original y sus formularios. Sin dialog nativo, el enlace
// conserva su destino en la página. Los apoyos y las recompensas siguen en encuentro.js.
export function prepararApoyosEmergentes(raiz) {
  const panel = raiz.querySelector('#tu-apoyo');
  if (!panel || raiz.querySelector('#apoyos-dialogo') ||
      typeof HTMLDialogElement === 'undefined' || !HTMLDialogElement.prototype.showModal) return;

  const dialogo = document.createElement('dialog');
  dialogo.id = 'apoyos-dialogo';
  dialogo.className = 'apoyos-dialogo';
  dialogo.setAttribute('aria-labelledby', 'titulo-apoyo');
  const cabecera = document.createElement('div');
  cabecera.className = 'apoyos-dialogo__cabecera';
  const cerrar = document.createElement('button');
  cerrar.type = 'button';
  cerrar.className = 'boton boton--secundario';
  cerrar.textContent = 'Cerrar ×';
  cerrar.setAttribute('aria-label', 'Cerrar apoyos');
  cabecera.append(cerrar);
  dialogo.append(cabecera);
  dialogo.append(panel);
  raiz.append(dialogo);

  // El mismo aviso que actualiza encuentro.js debe ser visible dentro del modal.
  // Al cerrar vuelve a su sitio para los demás mensajes de la página.
  const aviso = raiz.querySelector('#encuentro-aviso');
  const sitioAviso = document.createComment('Sitio del aviso del encuentro');
  aviso?.before(sitioAviso);
  const acceso = 'a[href="#tu-apoyo"]';
  let volverALaConversacion = false;
  function indicarVentana(enlace) {
    enlace?.setAttribute('aria-haspopup', 'dialog');
    enlace?.setAttribute('aria-controls', dialogo.id);
  }
  indicarVentana(raiz.querySelector(acceso));

  // Delegación: la barra y el panel se renuevan al recibir nuevos apoyos.
  raiz.addEventListener('click', (evento) => {
    const enlace = evento.target.closest?.(acceso);
    if (!enlace || !raiz.contains(enlace) || evento.button !== 0 ||
        evento.ctrlKey || evento.metaKey || evento.shiftKey || evento.altKey) return;
    evento.preventDefault();
    indicarVentana(enlace);
    if (dialogo.open) return;
    if (aviso) dialogo.insertBefore(aviso, dialogo.querySelector('#tu-apoyo'));
    dialogo.showModal();
  });
  cerrar.addEventListener('click', () => dialogo.close());
  dialogo.addEventListener('click', (evento) => {
    const enlace = evento.target.closest?.('a[href="#conversacion"]');
    if (!enlace || evento.button !== 0 || evento.ctrlKey || evento.metaKey || evento.shiftKey || evento.altKey) return;
    evento.preventDefault();
    volverALaConversacion = true;
    dialogo.close();
  });
  dialogo.addEventListener('close', () => {
    if (aviso) sitioAviso.after(aviso);
    const enlace = raiz.querySelector(acceso);
    indicarVentana(enlace);
    if (volverALaConversacion) {
      volverALaConversacion = false;
      const titulo = raiz.querySelector('#titulo-conversacion');
      if (titulo) {
        titulo.setAttribute('tabindex', '-1');
        titulo.focus({ preventScroll: true });
        titulo.scrollIntoView({ block: 'start', behavior: 'instant' });
        return;
      }
    }
    enlace?.focus({ preventScroll: true });
  });
}
