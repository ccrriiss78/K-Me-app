// Presentación de la energía: Detalles es un desplegable y Fans un diálogo.
// Reutiliza la lista del servidor, también cuando encuentro.js renueva sus zonas.
export function prepararPanelesEnergia(raiz) {
  if (raiz.dataset.panelesEnergia) return;
  raiz.dataset.panelesEnergia = 'listos';
  const puedeDialogo = typeof HTMLDialogElement !== 'undefined' && HTMLDialogElement.prototype.showModal;
  const dialogo = puedeDialogo ? document.createElement('dialog') : null;
  if (dialogo) {
    dialogo.id = 'fans-dialogo';
    dialogo.className = 'fans-dialogo';
    dialogo.setAttribute('aria-labelledby', 'titulo-fans');
    const cabecera = document.createElement('div');
    cabecera.className = 'fans-dialogo__cabecera';
    const cerrar = document.createElement('button');
    cerrar.type = 'button';
    cerrar.className = 'boton boton--secundario';
    cerrar.dataset.cerrarFans = '';
    cerrar.textContent = 'Cerrar ×';
    cerrar.setAttribute('aria-label', 'Cerrar fans');
    cabecera.append(cerrar);
    dialogo.append(cabecera);
    raiz.append(dialogo);
    cerrar.addEventListener('click', () => dialogo.close());
    dialogo.addEventListener('keydown', evento => {
      if (evento.key === 'Escape') { evento.preventDefault(); dialogo.close(); }
    });
    dialogo.addEventListener('click', evento => {
      if (evento.target !== dialogo) return;
      const rect = dialogo.getBoundingClientRect();
      if (evento.clientX < rect.left || evento.clientX > rect.right || evento.clientY < rect.top || evento.clientY > rect.bottom) dialogo.close();
    });
    dialogo.addEventListener('close', () => {
      sincronizar();
      const acceso = raiz.querySelector('[data-abrir-fans]');
      acceso?.setAttribute('aria-expanded', 'false');
      acceso?.focus({ preventScroll: true });
    });
  }

  function cerrarDetalles(enfocar = false) {
    for (const detalles of raiz.querySelectorAll('.energia__detalles[open]')) {
      detalles.open = false;
      if (enfocar) detalles.querySelector('summary')?.focus({ preventScroll: true });
    }
  }

  function sincronizar() {
    for (const detalles of raiz.querySelectorAll('.energia__detalles')) {
      const contenido = detalles.querySelector('.energia__detalle-contenido');
      if (!contenido || contenido.querySelector('[data-cerrar-detalles]')) continue;
      const cerrar = document.createElement('button');
      cerrar.type = 'button';
      cerrar.className = 'boton boton--secundario boton--pequeno';
      cerrar.dataset.cerrarDetalles = '';
      cerrar.textContent = 'Cerrar ×';
      cerrar.setAttribute('aria-label', 'Cerrar detalles');
      contenido.append(cerrar);
    }
    if (!dialogo) return;
    for (const desplegable of raiz.querySelectorAll('.energia__fans-panel')) {
      const resumen = desplegable.querySelector('summary');
      const panel = desplegable.querySelector('[data-zona="fans"]');
      if (!resumen || !panel) continue;
      const boton = document.createElement('button');
      boton.type = 'button';
      boton.className = 'energia__fans-boton';
      boton.dataset.abrirFans = '';
      boton.setAttribute('aria-haspopup', 'dialog');
      boton.setAttribute('aria-controls', dialogo.id);
      boton.setAttribute('aria-expanded', String(dialogo.open));
      boton.append(...resumen.childNodes);
      const anterior = dialogo.querySelector('[data-zona="fans"]');
      if (anterior) anterior.replaceWith(panel);
      else dialogo.append(panel);
      desplegable.replaceWith(boton);
    }
  }

  raiz.addEventListener('click', evento => {
    const objetivo = evento.target.closest?.('[data-abrir-fans], [data-cerrar-detalles]');
    if (!objetivo || !raiz.contains(objetivo)) return;
    if (objetivo.matches('[data-cerrar-detalles]')) { cerrarDetalles(true); return; }
    cerrarDetalles();
    if (dialogo && !dialogo.open) {
      objetivo.setAttribute('aria-expanded', 'true');
      dialogo.showModal();
    }
  });
  document.addEventListener('pointerdown', evento => {
    if (!evento.target.closest?.('.energia__detalles')) cerrarDetalles();
  });
  document.addEventListener('keydown', evento => {
    if (evento.key === 'Escape' && raiz.querySelector('.energia__detalles[open]')) {
      evento.preventDefault();
      cerrarDetalles(true);
    }
  });

  sincronizar();
  // La energía llega del servidor con el respaldo nativo. Convertimos su nuevo
  // acceso y trasladamos su lista actualizada al mismo diálogo, sin duplicados.
  const cambios = new MutationObserver(sincronizar);
  cambios.observe(raiz, { childList: true, subtree: true });
}
