// El encuentro «PRIMER ENCORE» (E0115), con JavaScript. Mejora progresiva: sin este script, los
// formularios se envían, la página se recarga y «Actualizar» trae lo nuevo. Con él:
// - cada 5 segundos, mientras la página está a la vista, pide lo compartido («/estado», JSON) y, si algo ha
//   cambiado, trae la página y pone en su sitio solo esas zonas (data-zona). Nunca dos peticiones a la vez;
//   se para al ocultar o salir de la página y sigue al volver;
// - si falla la red, deja lo último que llegó (no reinicia la energía) y lo dice;
// - tus apoyos y recoger el lightstick se envían por detrás, sin recargar: el aviso (role="status") dice
//   qué ha pasado y el símbolo nuevo da un pequeño salto (sin movimiento si así lo pides al sistema).
// El servidor decide todo (la energía, la meta, quién recoge): aquí solo se enseña lo que responde.
// Va en un archivo aparte por la política de seguridad de contenido (CSP).

import { zonasQueCambian, leerEstado } from './encuentro-estado.js';

const CADA = 5000;
const raiz = document.querySelector('[data-encuentro]');
if (raiz) iniciar(raiz);

function iniciar(raiz) {
  const ruta = raiz.dataset.encuentro;
  const avisoMio = document.getElementById('encuentro-aviso');
  const avisoRed = raiz.querySelector('[data-aviso-red]');
  let ultimo = leerEstado(raiz.dataset.estado);
  let temporizador = null;
  let parado = false;
  let fallando = false;
  let enviando = false;

  const ayuda = raiz.querySelector('[data-ayuda-actualizar]');
  if (ayuda) ayuda.textContent = 'Se actualiza sola cada 5 segundos mientras miras esta página. También puedes pulsar «Actualizar».';

  // Una sola cosa cada vez: las consultas y los envíos van en fila.
  let enMarcha = 0;
  let cola = Promise.resolve();
  function enCola(tarea) {
    enMarcha += 1;
    const hecha = cola.then(tarea).finally(() => { enMarcha -= 1; });
    cola = hecha.catch(() => {});
    return hecha;
  }

  // Escribe un aviso (o lo borra). Entra como un párrafo nuevo: así el lector de pantalla lo lee.
  function decir(zona, texto, tipo = 'ok') {
    if (!zona) return;
    zona.replaceChildren();
    if (!texto) return;
    const p = document.createElement('p');
    p.className = `aviso aviso--${tipo}`;
    p.textContent = texto;
    requestAnimationFrame(() => zona.append(p));
  }

  async function pedirJson(url, opciones = {}) {
    const respuesta = await fetch(url, {
      credentials: 'same-origin', cache: 'no-store', ...opciones, headers: { accept: 'application/json', ...opciones.headers },
    });
    let datos = null;
    try { datos = await respuesta.json(); } catch { /* no era JSON */ }
    if (!respuesta.ok || !datos) {
      const error = new Error(datos?.error ?? `HTTP ${respuesta.status}`);
      error.estado = respuesta.status;
      error.mensaje = datos?.error ?? null;
      throw error;
    }
    return datos;
  }

  // El foco: si estaba en una zona que se renueva, vuelve al mismo botón o enlace; si ya no está, al título.
  function recordarFoco(elemento) {
    if (elemento.matches('button[name][value]')) return `button[name="${CSS.escape(elemento.name)}"][value="${CSS.escape(elemento.value)}"]`;
    if (elemento.matches('a[href]')) return `a[href="${CSS.escape(elemento.getAttribute('href'))}"]`;
    return null;
  }
  function devolverFoco(zona, selector) {
    const destino = (selector && zona.querySelector(selector)) || zona.querySelector('h2');
    if (!destino) return;
    if (!destino.matches('a[href], button, input, select, textarea, [tabindex]')) destino.setAttribute('tabindex', '-1');
    destino.focus({ preventScroll: true });
  }

  // Trae la página (HTML del servidor, con los diseños ya dibujados) y cambia solo las zonas que han cambiado.
  async function renovar(zonas) {
    if (zonas.length === 0) return;
    const respuesta = await fetch(ruta, { credentials: 'same-origin', cache: 'no-store', headers: { accept: 'text/html' } });
    if (!respuesta.ok) throw new Error(`HTTP ${respuesta.status}`);
    const pagina = new DOMParser().parseFromString(await respuesta.text(), 'text/html');
    const nuevaRaiz = pagina.querySelector('[data-encuentro]');
    if (!nuevaRaiz) throw new Error('Respuesta sin el encuentro');
    for (const nombre of zonas) {
      const vieja = raiz.querySelector(`[data-zona="${nombre}"]`);
      const nueva = nuevaRaiz.querySelector(`[data-zona="${nombre}"]`);
      if (!vieja || !nueva) continue;
      const tenia = vieja.contains(document.activeElement);
      const selector = tenia ? recordarFoco(document.activeElement) : null;
      const puesta = document.importNode(nueva, true);
      vieja.replaceWith(puesta);
      if (tenia) devolverFoco(puesta, selector);
    }
    raiz.classList.toggle('encuentro--encendido', nuevaRaiz.classList.contains('encuentro--encendido'));
  }

  async function aplicar(estado) {
    await renovar(zonasQueCambian(ultimo, estado));
    ultimo = estado; // solo si la página ya lo enseña: si algo falla, la próxima vez se vuelve a intentar
  }

  function programar() {
    clearTimeout(temporizador);
    temporizador = null;
    if (parado || document.visibilityState !== 'visible') return;
    temporizador = setTimeout(consultar, CADA);
  }

  async function consultar() {
    temporizador = null;
    if (parado) return;
    if (enMarcha > 0) { programar(); return; }
    try {
      await enCola(async () => aplicar(await pedirJson(`${ruta}/estado`)));
      if (fallando) { fallando = false; decir(avisoRed, ''); }
    } catch (error) {
      if (error.estado === 401) {
        parado = true;
        decir(avisoRed, error.mensaje ?? 'Tu sesión ha caducado. Vuelve a entrar.', 'error');
        return;
      }
      if (!fallando) {
        fallando = true;
        decir(avisoRed, 'No hemos podido actualizar el encuentro. Ves lo último que llegó; lo volvemos a intentar en unos segundos.', 'error');
      }
    }
    programar();
  }

  // Un pequeño salto, una vez (el CSS solo lo anima si no se ha pedido menos movimiento).
  function saltar(elemento, clase) {
    if (!elemento) return;
    elemento.classList.remove(clase);
    void elemento.offsetWidth; // para que vuelva a empezar
    elemento.classList.add(clase);
    setTimeout(() => elemento.classList.remove(clase), 1200);
  }

  async function enviar(form, boton) {
    const datos = new URLSearchParams(new FormData(form));
    if (boton?.name) datos.set(boton.name, boton.value);
    return pedirJson(form.action, {
      method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: datos,
    });
  }

  raiz.addEventListener('submit', async (evento) => {
    const form = evento.target;
    if (!(form instanceof HTMLFormElement) || !form.matches('[data-aportar], [data-recoger]')) return;
    evento.preventDefault();
    const boton = evento.submitter ?? form.querySelector('button[type="submit"]');
    if (form.matches('[data-aportar]') && boton?.classList.contains('accion-encuentro--usada')) {
      decir(avisoMio, 'Ya diste este apoyo: cada uno cuenta una vez.');
      return;
    }
    if (enviando) return; // un envío cada vez
    enviando = true;
    const valor = boton?.value;
    try {
      await enCola(async () => {
        const respuesta = await enviar(form, boton);
        await aplicar(respuesta.estado);
        if (form.matches('[data-recoger]')) {
          decir(avisoMio, form.dataset.hecho ?? '¡Ya está en Mis tesoros!');
          return;
        }
        const hecho = boton?.querySelector('[data-hecho]')?.dataset.hecho ?? 'Apoyo dado';
        // Con el último de tus apoyos, el aviso dice también el reconocimiento (ya pintado por el servidor).
        const reconocimiento = respuesta.nueva && respuesta.estado.completo ? raiz.querySelector('.participacion__reconocimiento')?.textContent.trim() : '';
        decir(avisoMio, respuesta.nueva ? `${hecho}. ¡Gracias por tu apoyo!${reconocimiento ? ' ' + reconocimiento + '.' : ''}` : 'Ya diste este apoyo: cada uno cuenta una vez.');
        if (!respuesta.nueva) return;
        saltar(raiz.querySelector(`[data-zona="acciones"] button[value="${CSS.escape(valor)}"]`), 'accion-encuentro--salto');
        saltar([...raiz.querySelectorAll('.fan-encuentro--mio .fan-encuentro__simbolo')].at(-1), 'fan-encuentro__simbolo--nuevo');
      });
    } catch (error) {
      const porDefecto = error.estado === 403
        ? 'El formulario ha caducado. Recarga la página e inténtalo otra vez.'
        : 'No se ha podido enviar. Comprueba la conexión e inténtalo otra vez.';
      decir(avisoMio, error.mensaje ?? porDefecto, 'error');
    } finally {
      enviando = false;
    }
  });

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') { if (!temporizador) consultar(); } else { clearTimeout(temporizador); temporizador = null; }
  });
  window.addEventListener('pagehide', () => { clearTimeout(temporizador); temporizador = null; });
  window.addEventListener('pageshow', (evento) => { if (evento.persisted) consultar(); });

  // La página acaba de llegar con su estado: la primera consulta, dentro de 5 segundos (ya, si no se pudo leer).
  if (ultimo) programar(); else consultar();
}
