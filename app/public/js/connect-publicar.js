// CONNECT · componer el mensaje con iconos (E0072; desde D097, E0113, con la paleta por grupos).
// Mejora progresiva: sin JavaScript, el mensaje se compone con los 5 desplegables «Icono 1…5» del
// formulario. Con JavaScript, esos desplegables se esconden y se usa una paleta con los dibujos:
// el script solo cambia el valor de los desplegables, que son los que se envían. Así el servidor
// recibe lo mismo en los dos casos y lo comprueba igual. Sin scripts en línea (CSP).
// Desde D097 (la dirección A+C):
// - la paleta va por grupos, en pestañas (Emociones, Reacciones, Universo K-pop…): se ve un grupo
//   cada vez, sin barra de desplazamiento propia; con las flechas se cambia de pestaña;
// - el mensaje elegido, grande, con «× Quitar» en cada icono y el contador «n de 5»;
// - cada cambio avisa al formulario (evento «change»), para que connect-compositor.js guarde el
//   borrador; y si el formulario se reinicia o se restaura un borrador, la paleta se vuelve a pintar.

// Desde E0115, la paleta se monta en cada grupo de iconos de la página: el compositor normal (hasta 5)
// y el del reto de Connect (exactamente 3). El máximo es el número de desplegables de cada uno;
// «data-prefijo» separa sus ids y «data-sufijo» completa el contador («0 de 3 iconos»).
(() => {
function montar(grupo) {
  const contenedor = grupo?.querySelector('[data-mensaje-desplegables]');
  const desplegables = grupo ? [...grupo.querySelectorAll('select[name="iconos"]')] : [];
  if (!contenedor || !desplegables.length) return;
  const formulario = grupo.closest('form');
  const prefijo = grupo.dataset.prefijo ? `${grupo.dataset.prefijo}-` : '';
  const sufijo = grupo.dataset.sufijo ?? '';
  // Con la paleta, los desplegables están escondidos: «required» lo comprueba el servidor (con el aviso).
  desplegables.forEach((s) => s.removeAttribute('required'));

  const maximo = desplegables.length;
  // Los iconos se leen del primer desplegable, con sus grupos.
  const grupos = [...desplegables[0].querySelectorAll('optgroup')].map((og, n) => ({
    n,
    texto: og.label,
    iconos: [...og.querySelectorAll('option')].map((o) => ({ id: o.value, texto: o.textContent, icono: o.dataset.icono })),
  }));
  const porId = new Map(grupos.flatMap((g) => g.iconos.map((i) => [i.id, i])));
  const leerElegidos = () => desplegables.map((s) => s.value).filter((v) => porId.has(v));
  let elegidos = leerElegidos();

  function crear(etiqueta, atributos = {}, texto = '') {
    const nodo = document.createElement(etiqueta);
    for (const [k, v] of Object.entries(atributos)) nodo.setAttribute(k, v);
    if (texto) nodo.textContent = texto;
    return nodo;
  }
  const dibujo = (i, tam = 28) => crear('img', { src: i.icono, alt: '', width: String(tam), height: String(tam) });

  const contador = crear('p', { class: 'mensaje__contador', 'aria-hidden': 'true' });
  const borrador = crear('ol', { class: 'mensaje-iconos mensaje-iconos--borrador', 'aria-label': 'Tu mensaje' });
  const vacio = crear('p', { class: 'nota mensaje__vacio' }, 'Todavía no has elegido ningún icono. Toca uno para añadirlo; en tu mensaje, «Quitar» lo retira.');
  const aviso = crear('p', { class: 'solo-lectores', 'aria-live': 'polite' });

  // La paleta, por grupos en pestañas (patrón de pestañas: una lista de pestañas y un panel por grupo).
  const paleta = crear('div', { class: 'mensaje__paleta' });
  const pestanas = crear('div', { class: 'mensaje__pestanas', role: 'tablist', 'aria-label': 'Grupos de iconos' });
  const paneles = [];
  for (const g of grupos) {
    const pestana = crear('button', { type: 'button', class: 'mensaje__pestana', role: 'tab', id: `${prefijo}grupo-iconos-${g.n}`, 'aria-controls': `${prefijo}panel-iconos-${g.n}`, 'aria-selected': String(g.n === 0), tabindex: g.n === 0 ? '0' : '-1' }, g.texto);
    pestanas.append(pestana);
    const panel = crear('div', { class: 'mensaje__iconos', role: 'tabpanel', id: `${prefijo}panel-iconos-${g.n}`, 'aria-labelledby': `${prefijo}grupo-iconos-${g.n}` });
    if (g.n !== 0) panel.hidden = true;
    for (const i of g.iconos) {
      const boton = crear('button', { type: 'button', class: 'mensaje__icono', 'data-id': i.id, 'aria-label': `Añadir: ${i.texto}`, title: i.texto });
      boton.append(dibujo(i));
      panel.append(boton);
    }
    paneles.push(panel);
  }
  paleta.append(pestanas, ...paneles);

  function elegirGrupo(n, enfocar = false) {
    pestanas.querySelectorAll('[role="tab"]').forEach((p, k) => {
      p.setAttribute('aria-selected', String(k === n));
      p.tabIndex = k === n ? 0 : -1;
      if (k === n && enfocar) p.focus();
    });
    paneles.forEach((panel, k) => { panel.hidden = k !== n; });
  }
  pestanas.addEventListener('click', (e) => {
    const p = e.target.closest('[role="tab"]');
    if (p) elegirGrupo([...pestanas.children].indexOf(p));
  });
  pestanas.addEventListener('keydown', (e) => {
    const actual = [...pestanas.children].findIndex((p) => p.getAttribute('aria-selected') === 'true');
    const destino = { ArrowRight: actual + 1, ArrowLeft: actual - 1, Home: 0, End: grupos.length - 1 }[e.key];
    if (destino === undefined) return;
    e.preventDefault();
    elegirGrupo((destino + grupos.length) % grupos.length, true);
  });

  function pintar({ avisar = true } = {}) {
    desplegables.forEach((s, n) => { s.value = elegidos[n] ?? ''; });
    borrador.replaceChildren(...elegidos.map((id, n) => {
      const i = porId.get(id);
      const boton = crear('button', { type: 'button', class: 'mensaje__elegido', 'data-posicion': String(n), 'aria-label': `Quitar el icono ${n + 1}: ${i.texto}`, title: `Quitar: ${i.texto}` });
      boton.append(dibujo(i, 44), crear('span', { class: 'mensaje__quitar', 'aria-hidden': 'true' }, '× Quitar'));
      const li = crear('li');
      li.append(boton);
      return li;
    }));
    contador.textContent = `${elegidos.length} de ${maximo}${sufijo}`;
    borrador.hidden = !elegidos.length;
    vacio.hidden = elegidos.length > 0;
    const lleno = elegidos.length >= maximo;
    // aria-disabled y no disabled: el botón con el foco no lo pierde al llenarse el mensaje.
    paleta.querySelectorAll('.mensaje__icono').forEach((b) => b.setAttribute('aria-disabled', String(lleno)));
    // Para el borrador (connect-compositor.js): el formulario ha cambiado.
    if (avisar && formulario) formulario.dispatchEvent(new Event('change', { bubbles: true }));
  }

  paleta.addEventListener('click', (evento) => {
    const boton = evento.target.closest('.mensaje__icono');
    if (!boton) return;
    if (elegidos.length >= maximo) {
      aviso.textContent = `Ya tienes ${maximo} iconos. Quita uno de tu mensaje para cambiarlo.`;
      return;
    }
    elegidos.push(boton.dataset.id);
    pintar();
    aviso.textContent = `Añadido: ${porId.get(boton.dataset.id).texto}. Llevas ${elegidos.length} de ${maximo}.`;
  });

  borrador.addEventListener('click', (evento) => {
    const boton = evento.target.closest('.mensaje__elegido');
    if (!boton) return;
    const posicion = Number(boton.dataset.posicion);
    const [quitado] = elegidos.splice(posicion, 1);
    pintar();
    aviso.textContent = `Quitado: ${porId.get(quitado).texto}. Llevas ${elegidos.length} de ${maximo}.`;
    // El foco pasa al icono que ocupa ese sitio, al anterior o, si no queda ninguno, a la paleta.
    const siguiente = borrador.querySelectorAll('.mensaje__elegido')[Math.min(posicion, elegidos.length - 1)];
    (siguiente ?? paleta.querySelector('.mensaje__icono:not([hidden])') ?? pestanas.querySelector('[aria-selected="true"]'))?.focus();
  });

  // Si el formulario se reinicia («Cancelar») o se restaura un borrador, se vuelve a leer lo elegido.
  const releer = () => { elegidos = leerElegidos(); pintar({ avisar: false }); };
  formulario?.addEventListener('reset', () => setTimeout(releer));
  formulario?.addEventListener('kme:restaurado', releer);

  contenedor.hidden = true;
  contenedor.after(contador, vacio, borrador, paleta, aviso);
  pintar({ avisar: false });
}

document.querySelectorAll('[data-mensaje]').forEach(montar);
})();
