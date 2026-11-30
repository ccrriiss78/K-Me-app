// Solo presentación. El servidor valida, dibuja y guarda; sin JS funciona el formulario original.
(() => {
  'use strict';
  const form = document.querySelector('[data-sello-editor]');
  if (!form) return;
  // Si falta una capacidad, queda el formulario original, incluido su botón de vista previa.
  if (typeof fetch !== 'function' || typeof AbortController !== 'function'
    || typeof FormData !== 'function' || typeof URLSearchParams !== 'function' || typeof DOMParser !== 'function'
    || !window.KME_SVG) return;
  const botonVista = form.querySelector('button[name="accion"][value="vista"]');
  const nodos = Object.fromEntries(['dibujo', 'avisos', 'ayuda', 'error', 'estado', 'cambios']
    .map(k => [k, document.querySelector(`[data-sello-${k}]`)]));
  if (Object.values(nodos).some(n => !n)) return;
  // «Sello guardado» con «Usar en mi perfil» (D116): solo mientras no haya cambios sin guardar, porque lo
  // que se pone en el perfil es lo guardado.
  const bloqueGuardado = document.querySelector('[data-sello-guardado]');
  const campos = new Set(['palabra', 'color_palabra', 'avatar', 'encuadre', 'mostrar_alias', 'color_alias',
    'borde', 'fondo', 'motivo1', 'motivo2', 'motivo3', 'color_motivo1', 'color_motivo2', 'color_motivo3']);
  const inicialPendiente = form.dataset.selloPendiente === 'true';
  const firma = () => JSON.stringify([...new FormData(form)].filter(([k]) => campos.has(k) || k === 'nombre').sort());
  const inicial = firma();
  let pendiente = inicialPendiente, enviando = false, automatico = true, temporizador, controlador, revision = 0;

  function marcarCambios() {
    pendiente = inicialPendiente || firma() !== inicial;
    nodos.cambios.textContent = pendiente ? 'Tienes cambios sin guardar' : 'Tus cambios se guardan cuando pulses Guardar.';
    nodos.cambios.dataset.pendiente = String(pendiente);
    if (bloqueGuardado) bloqueGuardado.hidden = pendiente;
  }
  function error(mensaje) {
    nodos.error.textContent = mensaje;
    nodos.error.hidden = !mensaje;
  }
  function enviarVistaNormal() {
    automatico = false;
    revision++;
    clearTimeout(temporizador);
    controlador?.abort();
    if (botonVista) botonVista.hidden = false;
    nodos.estado.textContent = 'Vista previa automática no disponible. Utiliza «Ver cómo queda».';
    if (botonVista && typeof form.requestSubmit === 'function') {
      // Conserva CSRF, versión, selecciones y la validación nativa. El submit de abajo
      // deja pasar este envío; accion=vista impide que se guarde accidentalmente.
      form.requestSubmit(botonVista);
    } else {
      const accion = document.createElement('input');
      accion.type = 'hidden'; accion.name = 'accion'; accion.value = 'vista';
      form.append(accion);
      enviando = true;
      form.submit();
    }
  }
  // El filtro de seguridad está en svg-seguro.js, que se carga antes (E0079): sin scripts ni enlaces
  // externos, y solo texturas PNG incrustadas y pequeñas (lote collage 01).
  const svgSeguro = (texto) => window.KME_SVG.svgSeguro(texto);
  function mostrarAyuda(ayuda) {
    nodos.ayuda.replaceChildren();
    nodos.ayuda.hidden = !ayuda;
    if (!ayuda) return;
    // Todo el texto, incluida la ayuda del catálogo, se inserta sin interpretar HTML.
    const hangul = document.createElement('span');
    hangul.setAttribute('lang', 'ko');
    hangul.textContent = ayuda.hangul;
    nodos.ayuda.append(hangul, ` · se lee ${ayuda.lectura} · significa «${ayuda.significado}»`);
  }
  async function actualizar() {
    if (!automatico) return;
    clearTimeout(temporizador);
    const numero = ++revision;
    controlador?.abort();
    controlador = new AbortController();
    const query = new URLSearchParams();
    for (const [k, v] of new FormData(form)) if (campos.has(k)) query.append(k, v);
    if (form.dataset.selloId) query.set('sello', form.dataset.selloId);
    nodos.dibujo.setAttribute('aria-busy', 'true');
    nodos.estado.textContent = 'Actualizando tu sello…';
    error('');
    try {
      const res = await fetch(`/studio/sellos/vista-previa?${query}`, {
        headers: { Accept: 'application/json' }, signal: controlador.signal, credentials: 'same-origin', cache: 'no-store',
      });
      // Una respuesta antigua tampoco puede provocar un envío del formulario.
      if (numero !== revision) return;
      if (res.redirected || !res.headers.get('content-type')?.includes('application/json')) {
        nodos.dibujo.removeAttribute('aria-busy');
        enviarVistaNormal();
        return;
      }
      const datos = await res.json();
      if (numero !== revision) return;
      if (!res.ok) {
        error(typeof datos.error === 'string' ? datos.error : 'Revisa las opciones del sello.');
        nodos.estado.textContent = 'No se ha podido actualizar. Se conserva la vista anterior.';
        return;
      }
      const svg = svgSeguro(datos.svg);
      svg.classList?.add('sello--editor');
      nodos.dibujo.replaceChildren(svg);
      const avisos = Array.isArray(datos.avisos) ? datos.avisos : [];
      nodos.avisos.replaceChildren(...avisos.map(texto => {
        const li = document.createElement('li'); li.textContent = String(texto); return li;
      }));
      nodos.avisos.hidden = !avisos.length;
      mostrarAyuda(datos.ayuda);
      nodos.estado.textContent = avisos.length ? 'Vista previa actualizada. Revisa los avisos de contraste.' : 'Vista previa actualizada.';
    } catch (err) {
      if (numero !== revision || err.name === 'AbortError') return;
      error('No se pudo actualizar la vista previa. Puedes volver a intentarlo o guardar mediante el formulario.');
      nodos.estado.textContent = 'Se conserva la vista anterior.';
    } finally {
      if (numero === revision) nodos.dibujo.removeAttribute('aria-busy');
    }
  }
  function actualizarMuestra(control) {
    const grupo = control.closest?.('.muestras');
    if (!grupo) return;
    const nombre = grupo.querySelector('[data-color-elegido]');
    if (nombre) nombre.textContent = control.dataset.nombre;
    const punto = grupo.querySelector('[data-color-actual]');
    if (punto && /^#[0-9a-f]{6}$/i.test(control.dataset.color || '')) punto.style.setProperty('--muestra', control.dataset.color);
  }
  function cambiar(evento) {
    marcarCambios();
    actualizarMuestra(evento.target);
    if (!automatico || !campos.has(evento.target.name)) return;
    // Invalidar ya la petición anterior: tampoco puede pintar durante el tiempo de espera.
    revision++;
    controlador?.abort();
    clearTimeout(temporizador);
    temporizador = setTimeout(actualizar, 220);
  }
  form.addEventListener('input', cambiar);
  form.addEventListener('change', cambiar);
  form.addEventListener('submit', evento => {
    if (automatico && evento.submitter?.name === 'accion' && evento.submitter.value === 'vista') {
      evento.preventDefault(); actualizar();
    } else {
      // Solo se suprime el aviso al enviar de verdad un guardado válido. Un error del servidor
      // vuelve al editor con data-sello-pendiente=true; ver una vista previa nunca marca guardado.
      enviando = true;
    }
  });
  // --- Ir a Avatar Studio y volver (D115) ---
  // «Crea uno en Avatar Studio» guarda el sello a medias en este navegador (sello-borrador.js) y sale sin
  // la pregunta del navegador. Al volver a este sello («← Volver a tu sello», «Atrás» o abriéndolo otra
  // vez antes de un día) se recupera una sola vez y queda como «cambios sin guardar». Sin sello-borrador.js,
  // o si el navegador no deja guardar, el enlace funciona como antes: el navegador pregunta.
  const Borrador = window.KME_SELLO_BORRADOR;
  const claveBorrador = Borrador && form.dataset.selloRuta ? Borrador.clave(form.dataset.selloCuenta ?? '', form.dataset.selloRuta) : null;
  const leerBorrador = () => { try { return JSON.parse(localStorage.getItem(claveBorrador) ?? 'null'); } catch { return null; } };
  const olvidarBorrador = () => { try { localStorage.removeItem(claveBorrador); } catch { /* nada que borrar */ } };
  const hayBorrador = () => claveBorrador !== null && leerBorrador() !== null;
  let saliendo = false;

  // El enlace lleva a Avatar Studio con la vuelta a este sello: allí sale «← Volver a tu sello».
  // Hay uno solo en la página (dentro del editor), así que se busca en el documento.
  const enlaceAvatar = document.querySelector('[data-sello-ir-avatar]');
  if (enlaceAvatar && form.dataset.selloRuta) enlaceAvatar.search = `?volver=${form.dataset.selloRuta}`;
  enlaceAvatar?.addEventListener('click', evento => {
    // Sin cambios no hay nada que perder. Con Ctrl, Mayúsculas… se abre en otra pestaña: este sello
    // sigue aquí, con su aviso al salir.
    if (!claveBorrador || !pendiente || evento.button !== 0 || evento.ctrlKey || evento.metaKey || evento.shiftKey || evento.altKey) return;
    try {
      localStorage.setItem(claveBorrador, JSON.stringify(Borrador.crear(new FormData(form), Date.now())));
      saliendo = true;
    } catch { /* sin borrador: el navegador pregunta, como siempre */ }
  });

  // Pone el borrador en el formulario, solo con valores que existen en él (nada inventado).
  function restaurarBorrador() {
    if (claveBorrador === null) return false;
    const borrador = leerBorrador();
    if (borrador === null) return false;
    olvidarBorrador(); // se recupera una sola vez
    if (!Borrador.vigente(borrador, Date.now())) return false;
    const valores = new Map(borrador.campos);
    for (const control of form.elements) {
      if (!Borrador.CAMPOS.includes(control.name) || control.type === 'hidden' || control.disabled) continue;
      const valor = valores.get(control.name);
      if (control.type === 'radio') {
        if (control.value === valor) { control.checked = true; actualizarMuestra(control); }
      } else if (control.type === 'checkbox') {
        control.checked = valor === control.value; // sin marcar, el navegador no la envía: no está en el borrador
      } else if (control.tagName === 'SELECT') {
        if ([...control.options].some(o => o.value === valor)) control.value = valor;
      } else if (valor !== undefined) {
        control.value = control.maxLength > 0 ? valor.slice(0, control.maxLength) : valor;
      }
    }
    form.dispatchEvent(new CustomEvent('kme:restaurado')); // las casillas de los adornos se vuelven a pintar
    return true;
  }
  function avisarRecuperado() {
    const aviso = document.querySelector('[data-sello-recuperado]');
    const selectorAvatar = form.querySelector('select[name="avatar"]');
    if (aviso) {
      aviso.textContent = selectorAvatar
        ? 'Hemos recuperado tu sello a medias. Ya puedes elegir tu avatar en «02 · Avatar».'
        : 'Hemos recuperado tu sello a medias.';
      aviso.hidden = false;
    }
    const seccion = selectorAvatar?.closest('details');
    if (seccion) seccion.open = true;
  }
  // «Atrás» puede enseñar la página que guardó el navegador, sin el avatar nuevo en la lista: si hay un
  // sello a medias guardado, se vuelve a pedir la página al servidor (y entonces se recupera).
  // Sin la API de rendimiento (navegadores antiguos), no se sabe: se sigue como una visita normal.
  const volviendoAtras = () => globalThis.performance?.getEntriesByType?.('navigation')?.[0]?.type === 'back_forward';
  function recargarParaRecuperar() {
    saliendo = true; // no es salir: es volver a pedir esta misma página
    location.reload();
  }

  window.addEventListener('beforeunload', evento => {
    if (!pendiente || enviando || saliendo) return;
    evento.preventDefault(); evento.returnValue = '';
  });
  window.addEventListener('pageshow', evento => {
    enviando = false; saliendo = false;
    if (evento?.persisted && hayBorrador()) return recargarParaRecuperar();
    marcarCambios();
  });
  if (volviendoAtras() && hayBorrador()) return recargarParaRecuperar();
  const recuperado = restaurarBorrador();
  marcarCambios();
  if (recuperado) { avisarRecuperado(); actualizar(); }
  // Se oculta al final: si no se ha podido instalar la mejora, el respaldo sigue disponible.
  if (botonVista) botonVista.hidden = true;
})();
