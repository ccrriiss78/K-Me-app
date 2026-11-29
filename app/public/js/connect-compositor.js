// CONNECT · el compositor «Crear publicación» (D097, E0113; la dirección A+C).
// Mejora progresiva: sin JavaScript, el compositor (un <dialog> abierto) se ve en la página, debajo del
// iniciador, y «Crear publicación» es un enlace que lleva hasta él. Con este script:
// - el compositor empieza cerrado y «Crear publicación» lo abre como diálogo (showModal): el foco entra
//   en él, el muro queda inactivo detrás y Escape o «Cerrar» lo cierran; al cerrar, el foco vuelve a
//   «Crear publicación». Cerrar no borra nada: lo preparado sigue ahí al volver a abrir;
// - «Cancelar» pregunta antes de descartar lo preparado (si hay algo) y lo borra;
// - el borrador (tipo, iconos, emoción y diseño) se guarda en el navegador de esta cuenta
//   (localStorage, una comodidad: lo que cuenta es lo publicado, que guarda el servidor). Si recargas,
//   o si el servidor devuelve un error, se recupera; al publicar, se borra;
// - si la página llega con un error (por ejemplo, sin emoción), el compositor se abre solo.
// Solo cambia lo que se ve: el formulario se envía igual, y el servidor lo comprueba todo.

(() => {
  const dialogo = document.getElementById('compositor');
  const abrir = document.querySelector('[data-abrir-compositor]');
  if (!dialogo || !abrir || typeof dialogo.showModal !== 'function') return; // sin <dialog>: en la página
  const form = dialogo.querySelector('form');
  const cerrar = dialogo.querySelector('[data-cerrar-compositor]');
  const cancelar = dialogo.querySelector('[data-cancelar-compositor]');
  const clave = `kme-connect-borrador:${form.dataset.borrador ?? ''}`;
  const TIPO_POR_DEFECTO = form.querySelector('input[name="tipo_mensaje"][checked]')?.value ?? '';

  // El navegador puede no dejar guardar (modo privado, almacenamiento lleno): entonces, sin borrador.
  const guardar = (datos) => { try { localStorage.setItem(clave, JSON.stringify(datos)); } catch { /* sin borrador */ } };
  const leer = () => { try { return JSON.parse(localStorage.getItem(clave) ?? 'null'); } catch { return null; } };
  const olvidar = () => { try { localStorage.removeItem(clave); } catch { /* nada que borrar */ } };

  const iconos = () => [...form.querySelectorAll('select[name="iconos"]')];
  function estado() {
    return {
      tipo: form.querySelector('input[name="tipo_mensaje"]:checked')?.value ?? TIPO_POR_DEFECTO,
      iconos: iconos().map((s) => s.value),
      emocion: form.querySelector('input[name="emocion"]:checked')?.value ?? '',
      diseno: form.querySelector('select[name="diseno"]')?.value ?? '',
    };
  }
  const hayContenido = (e = estado()) => e.iconos.some(Boolean) || e.emocion !== '' || e.tipo !== TIPO_POR_DEFECTO || e.diseno !== '';

  // Pone un borrador en el formulario, solo con valores que existen en él (nada inventado).
  function restaurar(b) {
    if (!b || typeof b !== 'object') return;
    const marcar = (nombre, valor) => {
      const radio = [...form.querySelectorAll(`input[name="${nombre}"]`)].find((r) => r.value === valor);
      if (radio) radio.checked = true;
    };
    if (typeof b.tipo === 'string') marcar('tipo_mensaje', b.tipo);
    if (typeof b.emocion === 'string' && b.emocion) marcar('emocion', b.emocion);
    if (Array.isArray(b.iconos)) {
      iconos().forEach((s, n) => {
        const v = typeof b.iconos[n] === 'string' ? b.iconos[n] : '';
        s.value = [...s.options].some((o) => o.value === v) ? v : '';
      });
    }
    const diseno = form.querySelector('select[name="diseno"]');
    if (diseno && typeof b.diseno === 'string' && [...diseno.options].some((o) => o.value === b.diseno)) diseno.value = b.diseno;
    form.dispatchEvent(new CustomEvent('kme:restaurado')); // la paleta (connect-publicar.js) se vuelve a pintar
  }

  // Al publicar bien, el servidor vuelve al muro con ?publicada=1: el borrador ya no hace falta.
  const parametros = new URLSearchParams(location.search);
  if (parametros.get('publicada') === '1') olvidar();
  else restaurar(leer());

  dialogo.close(); // empieza cerrado; «Crear publicación» lo abre
  cerrar.hidden = false;
  cancelar.hidden = false;

  // Solo cuando el fan lo había abierto: el cierre de partida (arriba) también avisa con «close», y
  // entonces el foco no debe saltar a «Crear publicación» al cargar la página (E0113).
  let abierto = false;
  const mostrar = () => { abierto = true; dialogo.showModal(); };
  abrir.addEventListener('click', (e) => {
    e.preventDefault();
    mostrar();
  });
  cerrar.addEventListener('click', () => dialogo.close());
  // Escape cierra el diálogo (lo hace el navegador). Al cerrarse, de una forma u otra, el foco vuelve.
  dialogo.addEventListener('close', () => {
    if (!abierto) return;
    abierto = false;
    abrir.focus();
  });

  form.addEventListener('change', () => {
    const e = estado();
    if (hayContenido(e)) guardar(e); else olvidar();
  });

  cancelar.addEventListener('click', () => {
    if (hayContenido() && !window.confirm('¿Descartar lo que has preparado? Se borrará.')) return;
    form.reset(); // vuelve a lo de partida (y la paleta se vuelve a pintar)
    olvidar();
    dialogo.close();
  });

  // Si la página llega con un error del formulario (con JavaScript, los demás errores llegan en JSON), el
  // aviso pasa al principio del compositor, que se abre para corregirlo: detrás del diálogo no se leería.
  // (Un aviso del reto de Connect, aviso--reto, no es de este compositor: se queda donde está.)
  const error = document.querySelector('.connect > .aviso--error:not(.aviso--reto)');
  if (error) {
    dialogo.querySelector('.compositor__cuerpo').prepend(error);
    mostrar();
  } else if (location.hash === '#compositor') {
    mostrar();
  }
})();

// EL RETO DE CONNECT (E0115): su compositor se abre igual que el normal, con «Participar», encima del
// muro; Escape, «Cerrar» y «Ahora no» lo cierran y el foco vuelve a «Participar». Sin borrador. Si la
// página llega con él abierto («participar=1» o un error al participar), se abre como diálogo.
(() => {
  const dialogo = document.getElementById('compositor-reto');
  if (!dialogo || typeof dialogo.showModal !== 'function') return; // sin <dialog>: en la página
  const abrir = document.querySelector('[data-abrir-reto]');
  const estabaAbierto = dialogo.hasAttribute('open');
  dialogo.close();
  let abierto = false;
  const mostrar = () => { abierto = true; dialogo.showModal(); };
  for (const boton of dialogo.querySelectorAll('[data-cerrar-reto]')) {
    boton.hidden = false;
    boton.addEventListener('click', () => dialogo.close());
  }
  abrir?.addEventListener('click', (e) => { e.preventDefault(); mostrar(); });
  dialogo.addEventListener('close', () => {
    if (!abierto) return;
    abierto = false;
    abrir?.focus();
  });
  if (estabaAbierto) mostrar();
})();
