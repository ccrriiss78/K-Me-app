// «MIS AVATARES» con JavaScript (E0123). Mejora progresiva: sin este script, la página funciona con
// formularios y enlaces normales (el selector con «Ver», las flechas como enlaces y «Gestionar colección»
// abierto al final). Con él:
// - CAMBIAR DE AVATAR sin recargar: el selector y las flechas traen esta misma página para el avatar elegido
//   (/studio/avatares?avatar=<id>, que el servidor solo da si es de la cuenta) y cambian solo sus zonas
//   («paso» y «espacio»): el dibujo, el nombre, el estado del perfil y TODAS las acciones llegan del servidor
//   con el id nuevo; ninguna se queda con el anterior. Si algo falla, se va a esa página como sin script.
// - EL NOMBRE: las ideas rellenan el campo (se guarda con «Guardar nombre», como siempre) y se avisa de los
//   cambios sin guardar; antes de cambiar de avatar o de salir con un nombre sin guardar, se pregunta.
// - «GESTIONAR COLECCIÓN»: el <dialog> se abre como ventana modal (foco dentro, fondo sin interacción,
//   Escape y «Cancelar» lo cierran y el foco vuelve al botón). Elegir no borra: «Borrar los seleccionados»
//   lleva a la confirmación de siempre, y está desactivado mientras no hay nada elegido. Al cerrar, se
//   desmarca todo.
// Nada de HTML del navegador: lo que llega del servidor se lee con DOMParser y se importa.

const raiz = document.querySelector('[data-mis-avatares]');
if (raiz) iniciar();

function iniciar() {
  let enviando = false; // al guardar el nombre, salir de la página es lo esperado

  // --- El nombre ---
  const campoNombre = () => raiz.querySelector('#nombre-avatar');
  const nombrePendiente = () => {
    const campo = campoNombre();
    return Boolean(campo) && campo.value.trim() !== campo.dataset.nombreGuardado;
  };
  function prepararNombre() {
    const form = raiz.querySelector('[data-form-nombre]');
    const campo = campoNombre();
    if (!form || !campo) return;
    const estado = form.querySelector('[data-estado-nombre]');
    const ideas = form.querySelector('[data-sugerencias]');
    const botones = ideas ? [...ideas.querySelectorAll('[data-sugerencia]')] : [];
    const pintar = () => {
      for (const b of botones) b.setAttribute('aria-pressed', String(b.dataset.sugerencia === campo.value.trim()));
      const pendiente = nombrePendiente();
      form.classList.toggle('mis-avatares__nombre-form--pendiente', pendiente);
      if (estado) estado.textContent = pendiente ? 'Sin guardar: pulsa «Guardar nombre».' : '';
    };
    if (ideas) {
      ideas.hidden = false;
      ideas.addEventListener('click', (evento) => {
        const boton = evento.target.closest('[data-sugerencia]');
        if (!boton) return;
        campo.value = boton.dataset.sugerencia; // solo rellena: se guarda con el botón
        pintar();
      });
    }
    campo.addEventListener('input', pintar);
    form.addEventListener('submit', () => { enviando = true; });
    pintar();
  }
  window.addEventListener('beforeunload', (evento) => {
    if (enviando || !nombrePendiente()) return;
    evento.preventDefault();
    evento.returnValue = '';
  });
  window.addEventListener('pageshow', () => { enviando = false; });

  // --- Cambiar de avatar sin recargar ---
  const selector = raiz.querySelector('[data-selector-avatar]');
  const lista = selector?.querySelector('[data-ver-avatar]');
  const anuncio = raiz.querySelector('[data-anuncio]');
  let actual = lista?.value ?? null;
  let pidiendo = 0;
  async function verAvatar(id, origen) {
    if (!id || id === actual) return;
    if (nombrePendiente() && !window.confirm('Tienes un nombre sin guardar. ¿Quieres cambiar de avatar sin guardarlo?')) {
      lista.value = actual;
      return;
    }
    const numero = ++pidiendo;
    const destino = `/studio/avatares?avatar=${encodeURIComponent(id)}`;
    const espacio = raiz.querySelector('[data-zona="espacio"]');
    espacio?.setAttribute('aria-busy', 'true');
    try {
      const respuesta = await fetch(destino, { credentials: 'same-origin', headers: { accept: 'text/html' } });
      if (!respuesta.ok || respuesta.redirected) throw new Error(`HTTP ${respuesta.status}`);
      const doc = new DOMParser().parseFromString(await respuesta.text(), 'text/html');
      if (numero !== pidiendo) return; // ya se ha pedido otro
      const nuevoEspacio = doc.querySelector('[data-zona="espacio"]');
      if (!nuevoEspacio) throw new Error('Sin el avatar');
      raiz.querySelector('[data-zona="espacio"]').replaceWith(document.importNode(nuevoEspacio, true));
      const nuevoPaso = doc.querySelector('[data-zona="paso"]');
      if (nuevoPaso) raiz.querySelector('[data-zona="paso"]')?.replaceWith(document.importNode(nuevoPaso, true));
      for (const aviso of raiz.querySelectorAll(':scope > .aviso')) aviso.remove(); // eran del avatar anterior
      actual = id;
      lista.value = id;
      history.replaceState(null, '', destino);
      prepararNombre();
      // El foco sigue donde estaba: en la misma flecha (si todavía se puede usar) o en el selector.
      const paso = origen?.dataset?.paso;
      if (paso) (raiz.querySelector(`a[data-paso="${paso}"]`) ?? lista).focus();
      const nombre = raiz.querySelector('#nombre-visible')?.textContent ?? '';
      const posicion = raiz.querySelector('[data-posicion]')?.textContent ?? '';
      if (anuncio) anuncio.textContent = `Ves «${nombre}», ${posicion}.`;
    } catch (error) {
      console.error(error);
      window.location.assign(destino); // como sin JavaScript
    }
  }
  if (selector && lista) {
    selector.querySelector('[data-ver-sin-js]')?.setAttribute('hidden', '');
    selector.addEventListener('submit', (evento) => { evento.preventDefault(); verAvatar(lista.value, lista); });
    lista.addEventListener('change', () => verAvatar(lista.value, lista));
    selector.addEventListener('click', (evento) => {
      const flecha = evento.target.closest('a[data-paso]');
      if (!flecha || evento.button !== 0 || evento.ctrlKey || evento.metaKey || evento.shiftKey || evento.altKey) return;
      evento.preventDefault();
      verAvatar(new URL(flecha.href).searchParams.get('avatar'), flecha);
    });
  }
  prepararNombre();

  // --- «Gestionar colección» ---
  const dialogo = raiz.querySelector('[data-gestion]');
  const abrir = raiz.querySelector('[data-abrir-gestion]');
  if (dialogo && abrir && typeof dialogo.showModal === 'function') {
    dialogo.close(); // sin JavaScript se ve abierto en la página; con él, se abre como ventana
    abrir.hidden = false;
    raiz.querySelector('[data-gestion-sin-js]')?.setAttribute('hidden', '');
    const casillas = [...dialogo.querySelectorAll('input[name="ids"]')];
    const borrarElegidos = dialogo.querySelector('[data-borrar-seleccionados]');
    const recuento = dialogo.querySelector('[data-recuento]');
    const contar = () => {
      const n = casillas.filter((c) => c.checked).length;
      if (borrarElegidos) borrarElegidos.disabled = n === 0;
      if (recuento) {
        recuento.textContent = n === 0 ? 'Ningún avatar elegido. Se pedirá confirmación antes de borrar.'
          : `${n} ${n === 1 ? 'avatar elegido' : 'avatares elegidos'}. Se pedirá confirmación antes de borrar.`;
      }
    };
    for (const boton of dialogo.querySelectorAll('[data-cerrar-gestion]')) {
      boton.hidden = false;
      boton.addEventListener('click', () => dialogo.close());
    }
    dialogo.addEventListener('change', contar);
    // Solo cuenta el cierre de lo que abrió la persona (el close() del principio también avisa, más tarde, y
    // no debe llevarse el foco al cargar la página).
    let abiertoPorTi = false;
    abrir.addEventListener('click', () => { contar(); abiertoPorTi = true; dialogo.showModal(); });
    dialogo.addEventListener('close', () => {
      if (!abiertoPorTi) return;
      abiertoPorTi = false;
      for (const casilla of casillas) casilla.checked = false; // cerrar o cancelar no borra ni deja nada elegido
      contar();
      abrir.focus();
    });
    contar();
  }
}
