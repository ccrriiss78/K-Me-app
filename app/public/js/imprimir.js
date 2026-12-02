// «IMPRIMIR Y LLEVAR CONTIGO» (D119; tres apartados desde E0123), con JavaScript. Mejora progresiva: sin este
// script, los accesos son enlaces y «Ver» vuelve a pintar la página con lo elegido (el servidor dibuja y
// calcula), pero no se imprime ni se descarga. Con él (desde E0162, los tres accesos cambian el apartado que
// se ve sin recargar, y A, B y C son Photocards, A tu medida y Para productos):
// - A. PHOTOCARDS: las MISMAS funciones de siempre. Las del avatar, montarImpresion del módulo del editor
//   (/editor/js/kme-impresion.js: «Imprimir avatar» y las photocards PDF de 55 × 85 y 54 × 86 mm), con el
//   avatar elegido. Las del sello, sello-impresion.js (se carga aparte), que lee el dibujo de
//   [data-sello-dibujo] y el nombre de #nombre: aquí se cambian al elegir otro sello. Mientras llega la
//   creación nueva, sus botones se desactivan: nunca se imprime la anterior.
// - B. A TU MEDIDA: la creación elegida, al ancho que se escriba (el alto sale solo). «Imprimir»
//   abre el diálogo de impresión del navegador con la hoja a esa medida (imprimir-hoja.js); «Descargar PNG»,
//   el archivo a esos centímetros y ppp, con su dato de resolución.
// - C. PARA PRODUCTOS: al cambiar de creación, composición, producto, disposición, orden, tamaño o
//   resolución, se recompone el ejemplo sin recargar (kme-productos.js). «Descargar PNG» dibuja el DISEÑO
//   (no el ejemplo) desde el SVG de las creaciones, con el fondo transparente y su resolución. Mientras se
//   recompone, no se puede descargar; y si la elección cambia mientras se prepara el archivo, no se guarda.
//   Si el diseño lleva texturas de foto pequeñas que se agrandan mucho, lo avisa.
// Lo elegido va en la dirección de la página (history.replaceState). Los dibujos llegan del servidor
// («/studio/imprimir/diseno/:tipo/:id», solo creaciones propias) y se insertan como SVG, sin HTML.

import { cargarCatalogo } from '/editor/js/catalogo.js';
import { montarImpresion } from '/editor/js/kme-impresion.js';
import {
  componerDiseno, vistaPrevia, medidasTexto, nombreDiseno, pngConPpp, ampliacion, AMPLIACION_MAXIMA, PRODUCTOS,
  leerPpp, tamanoProducto, leerTamano, leerAnchoLibre, disenoLibre, medidasLibre, nombreLibre,
} from './kme-productos.js';
import { imprimirHoja } from './imprimir-hoja.js';
import { renombrarIds } from './lupa-calculos.js';

const raiz = document.querySelector('[data-imprimir]');
if (raiz) iniciar().catch((error) => console.error(error));

// Un SVG (texto del servidor) como nodo de la página, leído como XML: nada se interpreta como HTML.
function aNodo(svg) {
  const doc = new DOMParser().parseFromString(svg, 'image/svg+xml');
  if (doc.querySelector('parsererror')) throw new Error('Dibujo no válido');
  return document.importNode(doc.documentElement, true);
}

// El PNG de un SVG a su tamaño en píxeles, con el fondo transparente y el dato de resolución.
async function pngDe(svg, anchoPx, altoPx, ppp) {
  const imagen = new Image();
  imagen.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  await imagen.decode();
  const lienzo = document.createElement('canvas');
  lienzo.width = anchoPx;
  lienzo.height = altoPx;
  const ctx = lienzo.getContext('2d');
  if (!ctx) throw new Error('No hay lienzo disponible');
  ctx.drawImage(imagen, 0, 0, anchoPx, altoPx); // sin pintar fondo: transparente
  const blob = await new Promise((ok, mal) => lienzo.toBlob((b) => (b ? ok(b) : mal(new Error('No se pudo preparar el archivo'))), 'image/png'));
  return new Blob([pngConPpp(new Uint8Array(await blob.arrayBuffer()), ppp)], { type: 'image/png' });
}

function guardar(blob, nombre) {
  const url = URL.createObjectURL(blob);
  const enlace = document.createElement('a');
  enlace.href = url;
  enlace.download = nombre;
  document.body.append(enlace);
  enlace.click();
  enlace.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}

// Un mensaje en una zona role="status" (se vacía antes, para que se lea aunque se repita).
function decirEn(zona, texto) {
  if (!zona) return;
  zona.textContent = '';
  requestAnimationFrame(() => { zona.textContent = texto; });
}

async function iniciar() {
  const form = raiz.querySelector('[data-imprimir-eleccion]');
  const elegidos = { avatar: form.querySelector('[data-elegir="avatar"]'), sello: form.querySelector('[data-elegir="sello"]') };
  const bloques = { avatar: raiz.querySelector('[data-foto-opciones="avatar"]'), sello: raiz.querySelector('[data-foto-opciones="sello"]') };
  const valor = (nombre) => form.querySelector(`input[name="${nombre}"]:checked`)?.value ?? null;
  const campo = (nombre) => form.querySelector(`input[name="${nombre}"]`);

  // Con JavaScript, todo se aplica al elegir: «Ver» sobra.
  for (const ver of form.querySelectorAll('[data-ver]')) ver.closest('p').hidden = true;
  form.addEventListener('submit', (evento) => evento.preventDefault());
  const recordar = () => history.replaceState(null, '', `${location.pathname}?${new URLSearchParams(new FormData(form))}`);

  // --- Los tres accesos (E0162): se ve solo el apartado elegido; lo demás del formulario no cambia, así que
  // lo elegido en cada apartado se conserva. Un enlace con #photocards, #impresion-libre o #otros-productos
  // abre ese apartado. Debajo, solo los selectores de las creaciones que necesita lo elegido.
  const campoApartado = form.querySelector('[data-apartado-elegido]');
  const accesos = [...raiz.querySelectorAll('.imprimir-acceso[data-apartado]')];
  const apartados = new Map(accesos.map((a) => [a.dataset.apartado, document.getElementById(a.dataset.apartado)]));
  function creacionesVisibles() {
    const apartado = campoApartado.value;
    const composicion = valor('composicion');
    const necesarias = apartado === 'photocards' ? [valor('foto')]
      : apartado === 'impresion-libre' ? [valor('libre')]
        : composicion === 'ambos' ? ['avatar', 'sello'] : [composicion];
    for (const fila of raiz.querySelectorAll('[data-creacion]')) fila.hidden = !necesarias.includes(fila.dataset.creacion);
  }
  function mostrarApartado(id) {
    if (!apartados.has(id)) return;
    campoApartado.value = id;
    for (const [clave, seccion] of apartados) if (seccion) seccion.hidden = clave !== id;
    for (const a of accesos) {
      if (a.dataset.apartado === id) a.setAttribute('aria-current', 'true');
      else a.removeAttribute('aria-current');
    }
    creacionesVisibles();
  }
  for (const a of accesos) {
    a.addEventListener('click', (evento) => {
      evento.preventDefault(); // el foco se queda en el acceso pulsado
      mostrarApartado(a.dataset.apartado);
      recordar();
    });
  }
  if (apartados.has(location.hash.slice(1))) { mostrarApartado(location.hash.slice(1)); recordar(); }

  // Los dibujos de las creaciones elegidas (una petición por creación).
  const datos = new Map();
  async function creacion(tipo) {
    const lista = elegidos[tipo];
    if (!lista) return null;
    const clave = `${tipo}:${lista.value}`;
    if (!datos.has(clave)) {
      datos.set(clave, fetch(`/studio/imprimir/diseno/${tipo}/${encodeURIComponent(lista.value)}`, {
        credentials: 'same-origin', headers: { accept: 'application/json' },
      }).then((r) => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.json(); }));
    }
    try {
      return await datos.get(clave);
    } catch (error) {
      datos.delete(clave);
      throw error;
    }
  }

  // --- A. Photocards ---
  const botonesAvatar = ['imprimir-avatar', 'imprimir-55x85', 'imprimir-54x86'].map((id) => document.getElementById(id)).filter(Boolean);
  const botonesSello = [...raiz.querySelectorAll('[data-sello-impresion] button')];
  const activar = (botones, si) => { for (const b of botones) b.disabled = !si; };
  const vistaAvatar = { estado: { avatar: null } };
  if (botonesAvatar.length && elegidos.avatar) {
    activar(botonesAvatar, false);
    const [catalogo, avatar] = await Promise.all([cargarCatalogo('/editor/datos/kme.json'), creacion('avatar')]);
    vistaAvatar.estado.avatar = avatar.receta;
    montarImpresion(document, catalogo, vistaAvatar);
    activar(botonesAvatar, true);
  }
  function mostrarFoto() {
    const foto = valor('foto');
    for (const [tipo, bloque] of Object.entries(bloques)) if (bloque) bloque.hidden = tipo !== foto;
  }
  async function cambiarAvatar() {
    activar(botonesAvatar, false); // hasta que llega el nuevo, nada de imprimir el anterior
    const avatar = await creacion('avatar');
    raiz.querySelector('[data-dibujo-avatar]')?.replaceChildren(aNodo(avatar.svg));
    vistaAvatar.estado.avatar = avatar.receta;
    activar(botonesAvatar, true);
  }
  async function cambiarSello() {
    activar(botonesSello, false);
    const sello = await creacion('sello');
    raiz.querySelector('[data-sello-dibujo]')?.replaceChildren(aNodo(sello.svg));
    const nombre = document.getElementById('nombre');
    if (nombre) nombre.value = sello.nombre;
    activar(botonesSello, true);
  }

  // --- B. A tu medida ---
  const libre = {
    dibujo: raiz.querySelector('[data-libre-dibujo]'),
    medidas: raiz.querySelector('[data-medidas-libre]'),
    error: raiz.querySelector('[data-error-libre]'),
    estado: raiz.querySelector('[data-estado-libre]'),
    imprimir: raiz.querySelector('[data-imprimir-libre]'),
    descargar: raiz.querySelector('[data-descargar-libre]'),
  };
  let revisionLibre = 0;
  let actualLibre = null; // { diseno, nombre }: lo que se imprime o se descarga
  async function pintarLibre() {
    if (!libre.medidas) return;
    const numero = ++revisionLibre;
    actualLibre = null;
    activar([libre.imprimir, libre.descargar], false);
    const tipo = valor('libre');
    const elegida = tipo ? await creacion(tipo) : null;
    if (numero !== revisionLibre || !elegida) return;
    const diseno = disenoLibre({ svg: elegida.svg, anchoCm: leerAnchoLibre(campo('ancho_libre')?.value), ppp: valor('ppp_libre'), tipo });
    if (!diseno) return;
    libre.dibujo?.replaceChildren(aNodo(renombrarIds(elegida.svg, 'libre')));
    libre.medidas.textContent = medidasLibre(diseno);
    libre.error.hidden = !diseno.error;
    libre.error.textContent = diseno.error ?? '';
    actualLibre = { diseno, nombre: nombreLibre({ tipo, nombre: elegida.nombre, cm: diseno.cm, ppp: diseno.ppp }) };
    // Con un ancho que no vale, no se imprime ni se descarga (se haría a otra medida de la escrita).
    activar([libre.imprimir, libre.descargar], !diseno.error);
  }
  libre.imprimir?.addEventListener('click', async () => {
    if (!actualLibre) return;
    const { diseno } = actualLibre;
    decirEn(libre.estado, 'Abriendo el diálogo de impresión…');
    try {
      await imprimirHoja({ svg: diseno.svg, anchoCm: diseno.anchoCm, altoCm: diseno.altoCm });
      decirEn(libre.estado, `Diálogo de impresión cerrado. La hoja iba a ${medidasLibre(diseno).split(' · ')[0]}: si no ha salido a esa medida, revisa que la escala sea del 100 %.`);
    } catch (error) {
      console.error(error);
      decirEn(libre.estado, 'No se ha podido preparar la hoja para imprimir. Vuelve a intentarlo o descarga el PNG.');
    }
  });
  libre.descargar?.addEventListener('click', async () => {
    if (!actualLibre) return;
    const numero = revisionLibre;
    const { diseno, nombre } = actualLibre;
    activar([libre.descargar], false);
    decirEn(libre.estado, 'Preparando tu PNG…');
    try {
      const png = await pngDe(diseno.svg, diseno.anchoPx, diseno.altoPx, diseno.ppp);
      if (numero !== revisionLibre) { decirEn(libre.estado, 'Has cambiado la elección mientras se preparaba: vuelve a descargarlo.'); return; }
      guardar(png, nombre);
      decirEn(libre.estado, `PNG preparado: ${nombre} · ${medidasLibre(diseno)}.`);
    } catch (error) {
      console.error(error);
      decirEn(libre.estado, 'No se ha podido preparar el PNG. Inténtalo de nuevo.');
    } finally {
      if (numero === revisionLibre && actualLibre && !actualLibre.diseno.error) activar([libre.descargar], true);
    }
  });

  // --- C. Para productos ---
  const figura = raiz.querySelector('[data-vista-producto]');
  const medidas = raiz.querySelector('[data-medidas]');
  const botonDescargar = raiz.querySelector('[data-descargar-diseno]');
  const estado = raiz.querySelector('[data-estado-diseno]');
  const avisoTexturas = raiz.querySelector('[data-aviso-texturas]');
  const tamano = {
    campo: campo('tamano'),
    etiqueta: raiz.querySelector('[data-tamano-etiqueta]'),
    ayuda: raiz.querySelector('[data-tamano-ayuda]'),
    error: raiz.querySelector('[data-tamano-error]'),
  };
  let revision = 0;
  let actual = null; // el diseño que se ve, para descargarlo

  // Píxeles del archivo por cada unidad del dibujo donde está «imagen»: el producto de las escalas de los
  // <svg> que la contienen (cada uno, su ancho entre el ancho de su viewBox; el de fuera, en píxeles). Las
  // texturas van en mosaicos (<pattern>), sin tamaño propio en pantalla: por eso se calcula y no se mide.
  function pixelesPorUnidad(imagen) {
    let escala = 1;
    for (let n = imagen.parentElement; n; n = n.parentElement) {
      if (n.localName !== 'svg') continue;
      const caja = (n.getAttribute('viewBox') ?? '').trim().split(/[\s,]+/).map(Number);
      const ancho = Number.parseFloat(n.getAttribute('width'));
      if (caja[2] > 0 && ancho > 0) escala *= ancho / caja[2];
    }
    return escala;
  }
  async function comprobarTexturas(diseno, numero) {
    if (!avisoTexturas) return;
    const nodo = aNodo(diseno.svg);
    let peor = 1;
    for (const imagen of nodo.querySelectorAll('image')) {
      const href = imagen.getAttribute('href') ?? imagen.getAttributeNS('http://www.w3.org/1999/xlink', 'href');
      const ancho = Number.parseFloat(imagen.getAttribute('width'));
      if (!href || !(ancho > 0)) continue;
      const muestra = new Image();
      muestra.src = href;
      await muestra.decode().catch(() => {});
      peor = Math.max(peor, ampliacion(muestra.naturalWidth, ancho * pixelesPorUnidad(imagen)));
    }
    if (numero !== revision) return;
    avisoTexturas.hidden = peor <= AMPLIACION_MAXIMA;
    avisoTexturas.textContent = avisoTexturas.hidden ? ''
      : `Tu diseño lleva texturas de foto pequeñas, que aquí se agrandan hasta ${Math.round(peor)} veces: impreso a este tamaño pueden verse borrosas. Más ppp no lo arreglan: consúltalo con tu imprenta o imprímelo más pequeño.`;
  }

  // Al cambiar de producto, el tamaño vuelve al de partida de ese producto (cada uno mide una cosa).
  function ajustarTamano({ reiniciar }) {
    const t = tamanoProducto(valor('producto'));
    if (!t || !tamano.campo) return;
    const coma = (n) => String(n).replace('.', ',');
    tamano.campo.min = String(t.cmMin);
    tamano.campo.max = String(t.cmMax);
    if (reiniciar) tamano.campo.value = String(t.cmPorDefecto);
    if (tamano.etiqueta) tamano.etiqueta.textContent = `${t.medida === 'alto' ? 'Alto' : 'Lado largo'} del diseño (cm)`;
    if (tamano.ayuda) tamano.ayuda.textContent = `De ${coma(t.cmMin)} a ${coma(t.cmMax)} cm. Para empezar, ${coma(t.cmPorDefecto)} cm (${t.pxPorDefecto} px a 300 ppp).`;
  }

  async function pintarProducto() {
    if (!figura) return;
    const numero = ++revision;
    actual = null; // mientras se recompone, no se descarga nada (ni el diseño anterior)
    if (botonDescargar) botonDescargar.disabled = true;
    const composicion = valor('composicion');
    const producto = valor('producto');
    const orden = valor('orden') ?? 'avatar'; // con los dos, cuál va primero
    const disposicion = valor('disposicion') ?? 'fila'; // con los dos, al lado o encima
    const pedido = leerTamano({ producto, cm: tamano.campo?.value });
    const ppp = leerPpp(valor('ppp'));
    const [avatar, sello] = await Promise.all([creacion('avatar'), creacion('sello')]);
    if (numero !== revision) return;
    const diseno = componerDiseno({ avatar: avatar?.svg ?? null, sello: sello?.svg ?? null, composicion, producto, orden, disposicion, cm: pedido.cm, ppp });
    if (!diseno) return;
    figura.querySelector('svg')?.replaceWith(aNodo(vistaPrevia({ diseno, producto })));
    medidas.textContent = medidasTexto(diseno);
    if (tamano.error) {
      tamano.error.hidden = !pedido.error;
      tamano.error.textContent = pedido.error ?? '';
    }
    const juntos = orden === 'sello' ? [sello?.nombre, avatar?.nombre] : [avatar?.nombre, sello?.nombre];
    const nombres = { avatar: [avatar?.nombre], sello: [sello?.nombre], ambos: juntos }[composicion];
    actual = { diseno, nombre: nombreDiseno({ producto, composicion, orden, disposicion: diseno.disposicion, nombres }) };
    // Con un tamaño que no vale, no se descarga (sería de otra medida de la escrita).
    if (botonDescargar) botonDescargar.disabled = Boolean(pedido.error);
    comprobarTexturas(diseno, numero).catch((error) => console.error(error));
  }

  let descargando = false;
  botonDescargar?.addEventListener('click', async () => {
    if (descargando || !actual) return;
    descargando = true;
    botonDescargar.disabled = true;
    const numero = revision;
    const { diseno, nombre } = actual;
    decirEn(estado, 'Preparando tu diseño…');
    try {
      const png = await pngDe(diseno.svg, diseno.anchoPx, diseno.altoPx, diseno.ppp);
      if (numero !== revision) { decirEn(estado, 'Has cambiado el diseño mientras se preparaba: vuelve a descargarlo.'); return; }
      guardar(png, nombre);
      decirEn(estado, `PNG preparado: ${nombre} · ${medidasTexto(diseno)}.`);
    } catch (error) {
      console.error(error);
      decirEn(estado, 'No se pudo preparar el diseño. Inténtalo de nuevo.');
    } finally {
      descargando = false;
      if (numero === revision && actual) botonDescargar.disabled = Boolean(tamano.error && !tamano.error.hidden);
    }
  });

  // Con los dos: «al lado» o «encima» (encima, solo si el producto lo permite: si no, se pasa a «al lado»
  // y se dice por qué) y cuál va primero; la pregunta del orden dice si es a la izquierda o arriba. Con uno
  // solo, no cuentan ni se ven. Lo mismo que pinta el servidor.
  function ajustarDisposicion() {
    const juntos = valor('composicion') === 'ambos';
    for (const grupo of form.querySelectorAll('[data-disposicion], [data-orden]')) grupo.hidden = !juntos;
    const producto = PRODUCTOS.find((p) => p.id === valor('producto'));
    const admite = producto?.huecoColumna != null;
    const radios = [...form.querySelectorAll('input[name="disposicion"]')];
    for (const radio of radios) {
      radio.disabled = !juntos || (radio.value === 'columna' && !admite);
      if (radio.value === 'columna' && !admite && radio.checked) radios.find((r) => r.value === 'fila').checked = true;
      radio.closest('label')?.classList.toggle('imprimir-opcion--falta', radio.disabled);
    }
    for (const radio of form.querySelectorAll('input[name="orden"]')) {
      radio.disabled = !juntos;
      radio.closest('label')?.classList.toggle('imprimir-opcion--falta', radio.disabled);
    }
    const disposicion = valor('disposicion') ?? 'fila';
    const sinColumna = form.querySelector('[data-sin-columna]');
    if (sinColumna && producto) {
      sinColumna.hidden = admite;
      sinColumna.textContent = `En la ${producto.nombre.toLowerCase()} no caben uno encima del otro: van uno al lado del otro.`;
    }
    const pregunta = form.querySelector('[data-orden-pregunta]');
    if (pregunta) pregunta.textContent = disposicion === 'columna' ? '¿Cuál va arriba?' : '¿Cuál va a la izquierda?';
  }

  // --- Al elegir ---
  const DE_LIBRE = ['libre', 'ancho_libre', 'ppp_libre'];
  const DE_PRODUCTO = ['composicion', 'producto', 'disposicion', 'orden', 'tamano', 'ppp'];
  async function alCambiar(cambio) {
    try {
      if (cambio.name === 'producto') ajustarTamano({ reiniciar: true });
      if (['composicion', 'producto', 'disposicion'].includes(cambio.name)) ajustarDisposicion();
      recordar();
      const deCreacion = cambio === elegidos.avatar || cambio === elegidos.sello;
      if (cambio === elegidos.avatar) await cambiarAvatar();
      if (cambio === elegidos.sello) await cambiarSello();
      if (cambio.name === 'foto') mostrarFoto();
      if (['foto', 'libre', 'composicion'].includes(cambio.name)) creacionesVisibles();
      if (deCreacion || DE_LIBRE.includes(cambio.name)) await pintarLibre();
      if (deCreacion || DE_PRODUCTO.includes(cambio.name)) await pintarProducto();
    } catch (error) {
      console.error(error);
      decirEn(estado, 'No se ha podido cargar tu creación. Recarga la página e inténtalo otra vez.');
    }
  }
  // Los números, al escribir; lo demás, al elegir.
  form.addEventListener('input', (evento) => { if (evento.target.type === 'number') alCambiar(evento.target); });
  form.addEventListener('change', (evento) => { if (evento.target.type !== 'number') alCambiar(evento.target); });

  ajustarTamano({ reiniciar: false });
  await Promise.all([pintarLibre(), pintarProducto()]);
}
