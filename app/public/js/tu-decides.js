// «K-ME · TÚ DECIDES» (D080): votar sin recargar la página (E0098).
//
// La autora lo pidió porque, al votar, la página se recargaba y saltaba hasta la votación.
// Mejora progresiva: sin este script, el formulario se envía, la página se recarga y todo funciona
// igual. Con el script, el voto se envía por detrás pidiendo JSON, y el servidor devuelve el bloque
// de la votación ya actualizado (la confirmación, la tarjeta elegida y los porcentajes), que sustituye
// al de ahora sin mover la página. Si algo sale mal, se envía el formulario de la forma normal y el
// servidor responde con su página.
// Desde D129 (E0129), para que elegir y guardar no se confundan:
// - si la tarjeta marcada no es la del voto guardado (data-voto-guardado del formulario), el aviso de
//   junto al botón lo dice: «Sin guardar: pulsa «Guardar mi voto».»;
// - al volver a la página con «Atrás», el navegador la recupera tal como se dejó (con una tarjeta elegida
//   sin guardar): el formulario vuelve a lo que pintó el servidor, el voto guardado;
// - un envío cada vez, aunque lleguen dos seguidos.
// Los porcentajes y el total los calcula siempre el servidor: aquí nunca se calculan.
// Va en un archivo aparte (no dentro de la vista) por la política de seguridad de contenido (CSP).

(() => {
  const seccion = document.getElementById('tu-decides');
  if (!seccion) return;
  const SIN_GUARDAR = 'Sin guardar: pulsa «Guardar mi voto».';
  let enviando = false;

  const formulario = () => seccion.querySelector('.tu-decides__formulario');

  // Pone el bloque nuevo dentro de la sección (la sección se queda, y con ella estos escuchadores).
  function pintar(html) {
    const plantilla = document.createElement('template');
    plantilla.innerHTML = html;
    const nueva = plantilla.content.getElementById('tu-decides');
    if (!nueva) throw new Error('Respuesta sin el bloque');
    // El aviso entra vacío y se escribe después: así el lector de pantalla lo lee.
    const aviso = nueva.querySelector('.tu-decides__aviso');
    const textoAviso = aviso?.textContent ?? '';
    if (aviso) aviso.textContent = '';
    seccion.replaceChildren(...nueva.childNodes);
    if (aviso) requestAnimationFrame(() => { aviso.textContent = textoAviso; });
    // El foco vuelve al botón que se acaba de pulsar, sin desplazar la página.
    seccion.querySelector('.tu-decides__formulario button[type="submit"]')?.focus({ preventScroll: true });
  }

  // El aviso de junto al botón: «¡Voto guardado!» (lo pinta el servidor al guardar) o, si se elige otra
  // tarjeta, «Sin guardar…». Uno cada vez. Sin texto, se quita.
  function avisar(texto) {
    const form = formulario();
    if (!form) return;
    let aviso = form.querySelector('.tu-decides__aviso');
    if (!texto) { aviso?.remove(); return; }
    if (!aviso) {
      aviso = document.createElement('p');
      aviso.className = 'tu-decides__aviso';
      aviso.setAttribute('role', 'status');
      form.querySelector('button[type="submit"]')?.before(aviso);
    }
    aviso.classList.add('tu-decides__aviso--sin-guardar');
    if (aviso.textContent === texto) return;
    aviso.textContent = '';
    requestAnimationFrame(() => { aviso.textContent = texto; });
  }

  // Al elegir una tarjeta: si no es la del voto guardado, se avisa de que falta guardarla; si se vuelve a
  // la guardada, el aviso se quita.
  seccion.addEventListener('change', (evento) => {
    const radio = evento.target;
    if (!(radio instanceof HTMLInputElement) || radio.name !== 'propuesta') return;
    const guardado = formulario()?.dataset.votoGuardado ?? '';
    if (radio.checked && radio.value !== guardado) avisar(SIN_GUARDAR);
    else if (formulario()?.querySelector('.tu-decides__aviso--sin-guardar')) avisar('');
  });

  // Al volver a la página con «Atrás» (persisted: el navegador la saca de su memoria tal como estaba), la
  // tarjeta marcada vuelve a ser la del voto guardado: reset() devuelve el formulario a lo que pintó el
  // servidor. (Al recargar no hace falta: el formulario no se autocompleta.)
  window.addEventListener('pageshow', (evento) => {
    if (!evento.persisted) return;
    const form = formulario();
    if (!form) return;
    form.reset();
    form.querySelector('.tu-decides__aviso--sin-guardar')?.remove();
  });

  seccion.addEventListener('submit', async (evento) => {
    const form = evento.target;
    if (!(form instanceof HTMLFormElement) || !form.classList.contains('tu-decides__formulario')) return;
    evento.preventDefault();
    if (enviando) return;
    enviando = true;
    const boton = form.querySelector('button[type="submit"]');
    if (boton) boton.disabled = true; // un voto cada vez
    try {
      const respuesta = await fetch(form.action, {
        method: 'POST',
        headers: { accept: 'application/json', 'content-type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams(new FormData(form)),
        credentials: 'same-origin',
      });
      if (!respuesta.ok) throw new Error(`HTTP ${respuesta.status}`);
      pintar((await respuesta.json()).html);
    } catch {
      // Algo ha fallado (también si la sesión ha caducado): se envía de la forma normal.
      if (boton) boton.disabled = false;
      form.submit();
    } finally {
      enviando = false;
    }
  });
})();
