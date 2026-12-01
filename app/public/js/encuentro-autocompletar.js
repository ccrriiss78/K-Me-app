// Sugerencias dentro del catálogo local. No busca en YouTube ni guarda la elección.
// Se mejora la lista de enlaces del servidor; si no se prepara, continúa la búsqueda GET.
import { sugerenciasDeGrupos, moverSugerencia } from './encuentro-buscar.js';

export function iniciarAutocompletado({ buscador, enlaces, elegir }) {
  const campo = buscador?.querySelector('input[type="search"]');
  const panel = buscador?.querySelector('[data-panel-grupos]');
  const lista = panel?.querySelector('[data-actuaciones]');
  const todos = buscador?.querySelector('[data-ver-grupos]');
  const resultado = buscador?.querySelector('[data-buscar-resultado]');
  const pista = panel?.querySelector('[data-grupos-pista]');
  const vacio = panel?.querySelector('[data-sin-grupos]');
  if (!campo || !lista || !todos || !resultado || !pista || !vacio || !enlaces.length) return null;

  const grupos = enlaces.map(a => ({ id: a.dataset.actuacion, grupo: a.dataset.grupo,
    alias: (a.dataset.alias || '').split('|').filter(Boolean) }));
  const porId = new Map(enlaces.map(a => [a.dataset.actuacion, a]));
  let sugeridas = [], activa = -1;

  function cerrar() {
    panel.hidden = true;
    campo.setAttribute('aria-expanded', 'false');
    todos.setAttribute('aria-expanded', 'false');
    campo.removeAttribute('aria-activedescendant');
    activa = -1;
  }
  function resaltar(n) {
    activa = n;
    for (const a of enlaces) a.closest('li').toggleAttribute('data-activa', sugeridas[n]?.id === a.dataset.actuacion);
    if (n < 0) { campo.removeAttribute('aria-activedescendant'); return; }
    const opcion = porId.get(sugeridas[n].id).closest('li');
    campo.setAttribute('aria-activedescendant', opcion.id);
    // Solo se desplaza la lista: nunca la página ni el vídeo.
    const arriba = opcion.offsetTop - lista.offsetTop;
    if (arriba < lista.scrollTop) lista.scrollTop = arriba;
    else if (arriba + opcion.offsetHeight > lista.scrollTop + lista.clientHeight)
      lista.scrollTop = arriba + opcion.offsetHeight - lista.clientHeight;
  }
  function mostrar(todosLosGrupos = false) {
    sugeridas = sugerenciasDeGrupos(grupos, campo.value, { todos: todosLosGrupos });
    const ids = new Set(sugeridas.map(g => g.id));
    for (const a of enlaces) a.closest('li').hidden = !ids.has(a.dataset.actuacion);
    pista.textContent = todosLosGrupos ? `Los ${grupos.length} grupos del catálogo` : campo.value.trim() ? 'Coincidencias' : 'Explora el catálogo';
    vacio.hidden = sugeridas.length > 0;
    resultado.textContent = sugeridas.length ? `${sugeridas.length} ${sugeridas.length === 1 ? 'grupo disponible' : 'grupos disponibles'}`
      : `Ningún grupo coincide con «${campo.value.trim()}».`;
    panel.hidden = false;
    campo.setAttribute('aria-expanded', 'true');
    todos.setAttribute('aria-expanded', String(todosLosGrupos));
    lista.scrollTop = 0;
    resaltar(-1);
  }
  function actualizarElegida(id) {
    const elegido = porId.get(id);
    if (!elegido) return;
    for (const a of enlaces) a.closest('li').setAttribute('aria-selected', String(a === elegido));
    campo.value = elegido.dataset.grupo;
    buscador.querySelector('input[name="actuacion"]').value = id;
    cerrar();
  }

  lista.setAttribute('role', 'listbox');
  lista.setAttribute('aria-label', 'Grupos del catálogo');
  enlaces.forEach((a, i) => {
    const li = a.closest('li');
    li.id = `grupo-opcion-${i}`;
    li.setAttribute('role', 'option');
    li.setAttribute('aria-label', a.dataset.grupo);
    li.setAttribute('aria-selected', String(a.getAttribute('aria-current') === 'true'));
    a.tabIndex = -1;
  });
  campo.setAttribute('role', 'combobox');
  campo.setAttribute('aria-autocomplete', 'list');
  campo.setAttribute('aria-controls', lista.id);
  campo.setAttribute('aria-expanded', 'false');
  campo.setAttribute('spellcheck', 'false');
  pista.hidden = false;
  todos.hidden = false;
  buscador.querySelector('[data-buscar-enviar]').hidden = true;
  buscador.closest('.sala__elegir').setAttribute('data-autocompletado', '');
  buscador.closest('.sala__elegir').querySelector('#titulo-elegir')?.classList.add('solo-lectores');
  resultado.classList.add('solo-lectores');
  cerrar();

  campo.addEventListener('focus', () => mostrar());
  campo.addEventListener('click', () => { if (panel.hidden) mostrar(); });
  campo.addEventListener('input', () => mostrar());
  campo.addEventListener('keydown', evento => {
    if (evento.isComposing) return;
    if (evento.key === 'Escape') { evento.preventDefault(); cerrar(); }
    if (evento.key === 'Tab') cerrar();
    if (evento.key === 'ArrowDown' || evento.key === 'ArrowUp') {
      evento.preventDefault();
      if (panel.hidden) mostrar();
      resaltar(moverSugerencia(activa, evento.key === 'ArrowDown' ? 1 : -1, sugeridas.length));
    }
    if (evento.key === 'Enter') {
      evento.preventDefault();
      if (panel.hidden) mostrar();
      else if (sugeridas.length) elegir(sugeridas[Math.max(0, activa)].id);
    }
  });
  buscador.addEventListener('submit', evento => {
    evento.preventDefault();
    if (!panel.hidden && sugeridas.length) elegir(sugeridas[Math.max(0, activa)].id);
    else mostrar();
  });
  lista.addEventListener('pointerdown', evento => {
    if (evento.button === 0 && !evento.ctrlKey && !evento.metaKey && !evento.shiftKey && !evento.altKey)
      evento.preventDefault(); // el foco permanece en el combobox; el enlace lo atiende la sala
  });
  todos.addEventListener('click', () => {
    if (!panel.hidden && todos.getAttribute('aria-expanded') === 'true') { cerrar(); return; }
    campo.focus({ preventScroll: true });
    mostrar(true);
  });
  buscador.addEventListener('focusout', evento => { if (!buscador.contains(evento.relatedTarget)) cerrar(); });
  document.addEventListener('pointerdown', evento => { if (!buscador.contains(evento.target)) cerrar(); });
  return { actualizarElegida };
}
