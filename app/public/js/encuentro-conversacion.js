// LA SALA de «Luces que nos unen» (D118), con JavaScript. Mejora progresiva: sin este script, los enlaces
// de la lista recargan la página con ?actuacion=, «Buscar» filtra en el servidor y el compositor se envía
// como un formulario. Con él:
// - elegir una actuación (en la lista o con «Ver esta actuación» en un mensaje) cambia SOLO tu reproductor,
//   sin recargar ni empezar a sonar: cada fan elige y reproduce a su ritmo. La elección va en la dirección
//   de la página (history.replaceState), para ti: no se guarda en ningún sitio ni la ven otros;
// - «Buscar grupo» filtra la lista al escribir (solo los grupos del catálogo, como el servidor);
// - el compositor dice sobre qué actuación es tu mensaje; si cambias de actuación con un mensaje a medias,
//   sigue siendo sobre la de antes y se pregunta si lo cambias (encuentro-destino.js);
// - publicar y borrar van por detrás; el muro se renueva (encuentro.js, «kme:renovar-muro») sin tocar el
//   reproductor ni lo que estás preparando. Las reacciones, con el script de Connect (connect.js).
// Este script no habla con el reproductor ni mide nada: solo cambia la dirección del marco cuando eliges.
// El servidor lo comprueba todo. Sin HTML del navegador: los textos van como texto.

import { buscarGrupos } from './encuentro-buscar.js';
import { decidirDestino } from './encuentro-destino.js';

const raiz = document.querySelector('[data-encuentro]');
const sala = raiz?.querySelector('[data-sala]');
if (sala) iniciar();

function iniciar() {
  const enlaces = [...sala.querySelectorAll('[data-actuaciones] a[data-actuacion]')];
  const porId = new Map(enlaces.map((a) => [a.dataset.actuacion, a]));
  const marco = sala.querySelector('.video-encuentro iframe');
  const tituloVideo = sala.querySelector('[data-titulo-video]');
  const encabezadoVideo = document.getElementById('titulo-video');
  const enlaceVer = sala.querySelector('[data-enlaces-video] a');
  const estadoSala = sala.querySelector('[data-sala-estado]');
  const buscador = sala.querySelector('[data-buscar-grupo]');
  const campoBuscar = buscador?.querySelector('input[type="search"]');
  const resultado = buscador?.querySelector('[data-buscar-resultado]');
  const form = sala.querySelector('[data-compositor-encuentro]');
  const destinoCampo = form?.querySelector('[data-destino]');
  const destinoNombre = form?.querySelector('[data-destino-nombre]');
  const pregunta = form?.querySelector('[data-destino-pregunta]');
  const preguntaTexto = pregunta?.querySelector('[data-destino-texto]');
  const preguntaBoton = pregunta?.querySelector('[data-destino-cambiar]');
  const estadoCompositor = form?.querySelector('[data-compositor-estado]');
  if (!marco || !form || !destinoCampo || !enlaces.length) return;

  let actual = enlaces.find((a) => a.getAttribute('aria-current') === 'true')?.dataset.actuacion ?? enlaces[0].dataset.actuacion;
  let enviando = false;
  const nombreDe = (id) => porId.get(id)?.dataset.nombre ?? '';
  const conIconos = () => [...form.querySelectorAll('select[name="iconos"]')].some((s) => s.value);
  const pocoMovimiento = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Un aviso como párrafo nuevo (así lo vuelve a leer el lector de pantalla).
  function decir(zona, texto, tipo = 'ok') {
    if (!zona) return;
    zona.replaceChildren();
    if (!texto) return;
    const p = document.createElement('p');
    p.className = `aviso aviso--${tipo}`;
    p.textContent = texto;
    requestAnimationFrame(() => zona.append(p));
  }
  function anunciar(texto) {
    if (!estadoSala) return;
    estadoSala.textContent = '';
    requestAnimationFrame(() => { estadoSala.textContent = texto; });
  }

  // La vista del muro y la dirección: ?actuacion= y, si es «Todo el encuentro», ?muro=todo.
  const vista = () => (new URLSearchParams(location.search).get('muro') === 'todo' ? 'todo' : 'actuacion');
  function direccion(muro = vista()) {
    const p = new URLSearchParams({ actuacion: actual });
    if (muro === 'todo') p.set('muro', 'todo');
    return `${location.pathname}?${p}`;
  }
  const renovarMuro = () => raiz.dispatchEvent(new CustomEvent('kme:renovar-muro'));

  // --- Sobre qué es tu mensaje ---
  function ponerDestino(id) {
    destinoCampo.value = id;
    destinoNombre.textContent = nombreDe(id);
  }
  function preguntarDestino(si) {
    pregunta.hidden = !si;
    if (!si) return;
    preguntaTexto.textContent = `Tu mensaje sigue siendo sobre ${nombreDe(destinoCampo.value)}.`;
    preguntaBoton.textContent = `Que sea sobre ${nombreDe(actual)}`;
  }
  preguntaBoton?.addEventListener('click', () => {
    ponerDestino(actual);
    preguntarDestino(false);
    decir(estadoCompositor, `Ahora tu mensaje es sobre ${nombreDe(actual)}.`);
  });
  // Si vacías el mensaje, vuelve a ser sobre lo que estás viendo.
  form.addEventListener('change', () => {
    if (!conIconos() && destinoCampo.value !== actual) { ponerDestino(actual); preguntarDestino(false); }
  });

  // --- Elegir una actuación: solo tu reproductor ---
  function elegir(id, { llevarAlVideo = false } = {}) {
    const enlace = porId.get(id);
    if (!enlace) return false;
    if (id !== actual) {
      actual = id;
      marco.src = enlace.dataset.embed; // la dirección que pintó el servidor; empieza parado
      marco.title = `Vídeo de YouTube: ${enlace.dataset.nombre}`;
      tituloVideo.textContent = enlace.dataset.nombre;
      if (enlaceVer) enlaceVer.href = enlace.dataset.enlace;
      for (const a of enlaces) {
        if (a === enlace) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
      }
      history.replaceState(null, '', direccion());
      const d = decidirDestino({ destino: destinoCampo.value, nueva: id, conIconos: conIconos() });
      ponerDestino(d.destino);
      preguntarDestino(d.preguntar);
      anunciar(`Has elegido ${enlace.dataset.nombre}. Pulsa reproducir en el vídeo cuando quieras.`);
      if (vista() === 'actuacion') renovarMuro();
    }
    if (llevarAlVideo) {
      document.getElementById('reproductor')?.scrollIntoView({ block: 'start', behavior: pocoMovimiento() ? 'auto' : 'smooth' });
      encabezadoVideo?.focus({ preventScroll: true });
    }
    return true;
  }

  sala.querySelector('[data-actuaciones]').addEventListener('click', (evento) => {
    const enlace = evento.target.closest('a[data-actuacion]');
    if (!enlace || evento.button !== 0 || evento.ctrlKey || evento.metaKey || evento.shiftKey || evento.altKey) return;
    evento.preventDefault();
    elegir(enlace.dataset.actuacion);
  });

  // En el muro (que se renueva): «Ver esta actuación», los filtros y borrar.
  raiz.addEventListener('click', (evento) => {
    if (evento.button !== 0 || evento.ctrlKey || evento.metaKey || evento.shiftKey || evento.altKey) return;
    const ver = evento.target.closest('a[data-ver-actuacion]');
    if (ver && elegir(ver.dataset.verActuacion, { llevarAlVideo: true })) { evento.preventDefault(); return; }
    const filtro = evento.target.closest('a.filtro-muro');
    if (filtro) {
      evento.preventDefault();
      const muro = new URL(filtro.href).searchParams.get('muro') === 'todo' ? 'todo' : 'actuacion';
      history.replaceState(null, '', direccion(muro));
      renovarMuro();
      anunciar(muro === 'todo' ? 'Ves los mensajes de todo el encuentro.' : `Ves los mensajes sobre ${nombreDe(actual)}.`);
    }
  });

  // --- Buscar grupo, al escribir ---
  const grupos = enlaces.map((a) => ({ id: a.dataset.actuacion, grupo: a.dataset.grupo, alias: (a.dataset.alias || '').split('|').filter(Boolean) }));
  function filtrar() {
    const texto = campoBuscar.value;
    const encontrados = new Set(buscarGrupos(grupos, texto).map((g) => g.id));
    for (const a of enlaces) a.closest('li').hidden = !encontrados.has(a.dataset.actuacion);
    resultado.textContent = !texto.trim() ? ''
      : encontrados.size ? `${encontrados.size} ${encontrados.size === 1 ? 'actuación' : 'actuaciones'}`
      : `Ningún grupo coincide con «${texto.trim()}».`;
  }
  if (campoBuscar && resultado) {
    campoBuscar.addEventListener('input', filtrar);
    buscador.addEventListener('submit', (evento) => { evento.preventDefault(); filtrar(); });
    filtrar();
  }

  // --- Publicar y borrar, por detrás ---
  async function enviar(formulario) {
    const respuesta = await fetch(formulario.action, {
      method: 'POST', credentials: 'same-origin',
      headers: { accept: 'application/json', 'content-type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams(new FormData(formulario)),
    });
    let datos = null;
    try { datos = await respuesta.json(); } catch { /* sin JSON */ }
    if (!respuesta.ok) {
      const error = new Error(datos?.error ?? `HTTP ${respuesta.status}`);
      error.mensaje = datos?.error ?? (respuesta.status === 403 ? 'El formulario ha caducado. Recarga la página e inténtalo otra vez.' : null);
      throw error;
    }
    return datos;
  }

  form.addEventListener('submit', async (evento) => {
    evento.preventDefault();
    if (enviando) return;
    if (!conIconos()) { decir(estadoCompositor, 'Elige entre 1 y 5 iconos de la lista.', 'error'); return; }
    enviando = true;
    const sobre = nombreDe(destinoCampo.value);
    try {
      await enviar(form);
      // Vacía el mensaje (la paleta de Connect se vuelve a pintar) y vuelve a lo que estás viendo.
      form.querySelectorAll('select[name="iconos"]').forEach((s) => { s.value = ''; });
      form.dispatchEvent(new CustomEvent('kme:restaurado'));
      ponerDestino(actual);
      preguntarDestino(false);
      decir(estadoCompositor, `Tu mensaje sobre ${sobre} ya está en la conversación.`);
      renovarMuro();
    } catch (error) {
      decir(estadoCompositor, error.mensaje ?? 'No se ha podido publicar. Comprueba la conexión e inténtalo otra vez.', 'error');
    } finally {
      enviando = false;
    }
  });

  raiz.addEventListener('submit', async (evento) => {
    const borrar = evento.target.closest('form[data-borrar-mensaje]');
    if (!borrar) return;
    evento.preventDefault();
    try {
      await enviar(borrar);
      anunciar('Mensaje borrado.');
      document.getElementById('titulo-conversacion')?.setAttribute('tabindex', '-1');
      document.getElementById('titulo-conversacion')?.focus({ preventScroll: true });
      renovarMuro();
    } catch (error) {
      anunciar(error.mensaje ?? 'No se ha podido borrar. Inténtalo otra vez.');
    }
  });
}
