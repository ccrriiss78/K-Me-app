// SELLO STUDIO · los adornos con su dibujo y su nombre (D117).
// Mejora progresiva. Sin JavaScript, cada adorno es una lista del navegador (<select>), que solo enseña
// texto. Con este script, cada lista se cambia por un desplegable como el de los colores:
// - cerrado, el adorno elegido: su dibujo y su nombre («Adorno 1: Corazón»);
// - abierto, una casilla por adorno: primero su dibujo y al lado su nombre, para ver cómo es antes de
//   ponerlo. «Sin adorno», con un hueco vacío.
// Las casillas son botones de opción con el mismo nombre que la lista (motivo1, motivo2, motivo3): el
// formulario envía lo mismo, y sello.js (vista previa, cambios sin guardar, sello a medias) funciona
// igual. Con el teclado: Tab llega al grupo y las flechas cambian de adorno. El servidor lo comprueba
// todo, como siempre. Los dibujos salen del catálogo: el data-icono de cada opción.
(() => {
  'use strict';
  const form = document.querySelector('[data-sello-editor]');
  if (!form) return;

  function nodo(etiqueta, clase, texto) {
    const n = document.createElement(etiqueta);
    if (clase) n.className = clase;
    if (texto) n.textContent = texto; // siempre como texto
    return n;
  }
  function dibujo(icono, clase) {
    const caja = nodo('span', clase);
    caja.setAttribute('aria-hidden', 'true'); // el nombre va al lado: el dibujo es decorativo
    if (icono) {
      const img = nodo('img');
      img.src = icono; img.alt = ''; img.width = 32; img.height = 32; img.decoding = 'async';
      caja.append(img);
    } else {
      caja.classList.add(`${clase}--vacio`); // «Sin adorno»
    }
    return caja;
  }

  function convertir(lista) {
    const opciones = [...lista.options];
    // Si a algún adorno le falta su dibujo, se queda la lista de siempre: nunca una casilla sin dibujo.
    if (!opciones.length || opciones.some(o => o.value && !o.dataset.icono)) return;
    const etiqueta = lista.id ? form.querySelector(`label[for="${CSS.escape(lista.id)}"]`) : null;
    const titulo = etiqueta?.textContent.trim() || 'Adorno';

    const desplegable = nodo('details', 'muestras adornos');
    const resumen = nodo('summary');
    const elegido = nodo('strong');
    const textoResumen = nodo('span');
    textoResumen.append(`${titulo}: `, elegido);
    let actual = dibujo('', 'adornos__actual');
    resumen.append(actual, textoResumen);

    const grupo = nodo('fieldset', 'adornos__lista');
    grupo.append(nodo('legend', 'solo-lectores', titulo));
    for (const opcion of opciones) {
      const casilla = nodo('label', 'adorno-opcion');
      const radio = nodo('input');
      radio.type = 'radio';
      radio.name = lista.name;
      radio.value = opcion.value;
      radio.checked = opcion.selected; // lo elegido ahora (también si el navegador lo ha recordado)
      radio.dataset.icono = opcion.dataset.icono ?? '';
      radio.dataset.nombre = opcion.textContent.trim();
      casilla.append(radio, dibujo(radio.dataset.icono, 'adorno-opcion__dibujo'), nodo('span', 'adorno-opcion__nombre', radio.dataset.nombre));
      grupo.append(casilla);
    }
    desplegable.append(resumen, grupo);

    // Arriba, siempre el adorno marcado.
    function pintar() {
      const marcado = grupo.querySelector('input:checked') ?? grupo.querySelector('input');
      if (!marcado) return;
      elegido.textContent = marcado.dataset.nombre;
      const nuevo = dibujo(marcado.dataset.icono, 'adornos__actual');
      actual.replaceWith(nuevo);
      actual = nuevo;
    }
    grupo.addEventListener('change', pintar);
    form.addEventListener('kme:restaurado', pintar); // sello.js ha recuperado el sello a medias
    window.addEventListener('pageshow', pintar); // «Atrás»: el navegador puede devolver otra casilla marcada

    etiqueta?.remove();
    lista.replaceWith(desplegable);
    pintar();
  }

  for (const lista of form.querySelectorAll('select[name^="motivo"]')) convertir(lista);
})();
