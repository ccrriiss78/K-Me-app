// El encuentro «PRIMER ENCORE» (E0115), con JavaScript. Mejora progresiva: sin este script, los
// formularios se envían, la página se recarga y «Actualizar» trae lo nuevo. Con él:
// - cada 5 segundos, mientras la página está a la vista, pide lo compartido («/estado», JSON) y, si algo ha
//   cambiado, trae la página y pone en su sitio solo esas zonas (data-zona). Nunca dos peticiones a la vez;
//   se para al ocultar o salir de la página y sigue al volver;
// - si falla la red, deja lo último que llegó (no reinicia la energía) y lo dice;
// - tus apoyos y recoger el lightstick se envían por detrás, sin recargar: el aviso (role="status") dice
//   qué ha pasado y el símbolo nuevo da un pequeño salto (sin movimiento si así lo pides al sistema).
// - los avisos (D158, avisos-kme.js): al VER llegar la meta, un halo una sola vez (y su sonido, si lo has
//   activado); en «Luces», las reacciones nuevas de otras personas a tus mensajes, con su realce.
// El servidor decide todo (la energía, la meta, quién recoge): aquí solo se enseña lo que responde.
// Va en un archivo aparte por la política de seguridad de contenido (CSP).

import { zonasQueCambian, leerEstado } from './encuentro-estado.js';
import { crearAvisos } from './avisos-kme.js';
import { reaccionesNuevas } from './avisos-calculos.js';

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
  // Los avisos (D158). La marca de las reacciones recibidas sale del estado con el que llega la página: lo
  // de antes de cargar no avisa.
  const avisos = crearAvisos({ cuenta: raiz.dataset.cuenta ?? '' });
  let vistoRecibidas = typeof ultimo?.recibidas?.ultima === 'number' ? ultimo.recibidas.ultima : null;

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

  // Lo que tiene dentro una zona se busca por el elemento con id que lo contiene (en el muro, cada mensaje):
  // así, el botón «Corazón» de un mensaje no se confunde con el del mensaje de al lado.
  function ambitoDe(elemento, zona) {
    const dueno = elemento.parentElement?.closest('[id]');
    return dueno && zona.contains(dueno) ? `#${CSS.escape(dueno.id)} ` : '';
  }
  // El foco: si estaba en una zona que se renueva, vuelve al mismo botón, enlace o desplegable; si ya no
  // está, al título.
  function recordarFoco(elemento, zona) {
    const ambito = ambitoDe(elemento, zona);
    let selector = null;
    if (elemento.matches('button[name][value]')) selector = `${ambito}button[name="${CSS.escape(elemento.name)}"][value="${CSS.escape(elemento.value)}"]`;
    else if (elemento.matches('a[href]')) selector = `${ambito}a[href="${CSS.escape(elemento.getAttribute('href'))}"]`;
    else if (elemento.matches('summary, button')) selector = `${ambito}${elemento.localName}`;
    if (!selector) return null;
    return { selector, n: [...zona.querySelectorAll(selector)].indexOf(elemento) };
  }
  function devolverFoco(zona, recuerdo) {
    const destino = (recuerdo && zona.querySelectorAll(recuerdo.selector)[Math.max(0, recuerdo.n)]) || zona.querySelector('h2');
    if (!destino) return;
    if (!destino.matches('a[href], button, input, select, textarea, summary, [tabindex]')) destino.setAttribute('tabindex', '-1');
    destino.focus({ preventScroll: true });
  }
  // Los desplegables abiertos (más reacciones, tus reacciones, borrar) siguen abiertos tras renovar.
  function recordarAbiertos(zona) {
    return [...zona.querySelectorAll('details[open]')].map((d) => {
      const selector = `${ambitoDe(d, zona)}details`;
      return { selector, n: [...zona.querySelectorAll(selector)].indexOf(d) };
    });
  }
  function reabrir(zona, abiertos) {
    for (const { selector, n } of abiertos) {
      const d = zona.querySelectorAll(selector)[n];
      if (d) d.open = true;
    }
  }

  // Trae la página (HTML del servidor, con los diseños ya dibujados) y cambia solo las zonas que han cambiado.
  // La página se pide con la dirección de ahora (D118: ?actuacion= y ?muro=, que elige cada fan).
  async function renovar(zonas) {
    if (zonas.length === 0) return;
    const respuesta = await fetch(location.pathname + location.search, { credentials: 'same-origin', cache: 'no-store', headers: { accept: 'text/html' } });
    if (!respuesta.ok) throw new Error(`HTTP ${respuesta.status}`);
    const pagina = new DOMParser().parseFromString(await respuesta.text(), 'text/html');
    const nuevaRaiz = pagina.querySelector('[data-encuentro]');
    if (!nuevaRaiz) throw new Error('Respuesta sin el encuentro');
    for (const nombre of zonas) {
      const vieja = raiz.querySelector(`[data-zona="${nombre}"]`);
      const nueva = nuevaRaiz.querySelector(`[data-zona="${nombre}"]`);
      if (!vieja || !nueva) continue;
      const tenia = vieja.contains(document.activeElement);
      const recuerdo = tenia ? recordarFoco(document.activeElement, vieja) : null;
      const abiertos = recordarAbiertos(vieja);
      const puesta = document.importNode(nueva, true);
      vieja.replaceWith(puesta);
      reabrir(puesta, abiertos);
      if (tenia) devolverFoco(puesta, recuerdo);
    }
    raiz.classList.toggle('encuentro--encendido', nuevaRaiz.classList.contains('encuentro--encendido'));
  }

  async function aplicar(estado) {
    const antes = ultimo;
    await renovar(zonasQueCambian(ultimo, estado));
    ultimo = estado; // solo si la página ya lo enseña: si algo falla, la próxima vez se vuelve a intentar
    avisar(antes, estado);
  }

  // Los avisos, con la página ya renovada (el muro con sus números nuevos).
  function avisar(antes, estado) {
    avisos.celebrarMeta({ idMeta: ruta, raiz, antes, ahora: estado });
    if (!estado.recibidas) return;
    const { ids, visto } = reaccionesNuevas(vistoRecibidas, estado.recibidas);
    vistoRecibidas = visto;
    if (ids.length === 0) return;
    const elementos = ids.map((id) => raiz.querySelector(`#mensaje-${CSS.escape(id)} form.reacciones`)).filter(Boolean);
    avisos.reaccionesRecibidas(elementos, ids.length === 1 ? 'Nuevas reacciones en tu mensaje.' : 'Nuevas reacciones en tus mensajes.');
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
    const inicio = avisos.inicioConsulta();
    try {
      await enCola(async () => aplicar(await pedirJson(`${ruta}/estado`)));
      avisos.revisado(inicio);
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
    const inicio = avisos.inicioConsulta();
    try {
      await enCola(async () => {
        const respuesta = await enviar(form, boton);
        avisos.revisado(inicio); // tu propia pulsación: la página está a la vista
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

  // La conversación (encuentro-conversacion.js) pide renovar el muro al publicar, borrar, cambiar de
  // actuación o de vista: en la misma fila que las consultas, sin tocar el reproductor ni el compositor.
  raiz.addEventListener('kme:renovar-muro', () => {
    enCola(() => renovar(['muro'])).catch(() => decir(avisoRed, 'No hemos podido actualizar la conversación. Lo volvemos a intentar en unos segundos.', 'error'));
  });

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') { if (!temporizador) consultar(); } else { clearTimeout(temporizador); temporizador = null; }
  });
  window.addEventListener('pagehide', () => { clearTimeout(temporizador); temporizador = null; });
  window.addEventListener('pageshow', (evento) => { if (evento.persisted) consultar(); });

  // La página acaba de llegar con su estado: la primera consulta, dentro de 5 segundos (ya, si no se pudo leer).
  if (ultimo) programar(); else consultar();
}
