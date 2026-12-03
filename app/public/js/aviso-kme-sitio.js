// EL AVISO EN PANTALLA DE K-ME (D158; dónde se ve, E0170): un solo párrafo role="status" para la página, que lee
// también el lector de pantalla. Lo usa avisos-kme.js. Las dependencias (documento, temporizadores, fotogramas)
// llegan de fuera para poder probarlo en Node (tests/aviso-dialogo.test.js).
//
// Dónde va: un diálogo modal nativo (showModal, como «Tu apoyo» en «Luces que nos unen») está en la capa
// superior del navegador, por encima de cualquier z-index, y deja inerte el resto de la página: un aviso en
// <body> quedaría tapado y sin leerse. Por eso el aviso va DENTRO del diálogo modal abierto (arriba del todo,
// en su flujo: identidad.css) o, si no hay ninguno, en <body>, como siempre.
// Si el diálogo se abre o se cierra con un aviso a la vista, «recolocar» lo lleva al sitio visible con el mismo
// texto y el tiempo que le quedaba: no se vuelve a escribir y, mientras se mueve, aria-live="off" evita que el
// lector lo anuncie otra vez. Aquí no hay sonido: mover el aviso nunca suena.
export function crearAvisoEnPantalla({
  documento, programar = setTimeout, cancelar = clearTimeout, fotograma = requestAnimationFrame, duracion = 6000,
}) {
  const region = documento.createElement('p');
  region.className = 'aviso-kme';
  region.setAttribute('role', 'status');
  documento.body.append(region);
  let temporizador = null;
  let visible = false;

  // El sitio donde se ve: el diálogo modal abierto o, si no hay, la página.
  function colocar() {
    const dialogo = documento.querySelector('dialog:modal');
    const destino = dialogo ?? documento.body;
    if (region.parentNode === destino) return;
    region.setAttribute('aria-live', 'off');
    if (dialogo) destino.prepend(region); else destino.append(region);
    region.classList.toggle('aviso-kme--en-dialogo', Boolean(dialogo));
    fotograma(() => region.removeAttribute('aria-live'));
  }

  function ocultar() {
    temporizador = null;
    visible = false;
    region.classList.remove('aviso-kme--visible');
  }

  function avisar(texto) {
    colocar();
    cancelar(temporizador);
    region.textContent = '';
    // El texto entra en otro fotograma (así el lector de pantalla lo vuelve a leer); los 6 segundos cuentan
    // desde que se ve: si el navegador tarda en pintar, el aviso no se queda puesto para siempre.
    fotograma(() => {
      region.textContent = texto;
      region.classList.add('aviso-kme--visible');
      visible = true;
      cancelar(temporizador);
      temporizador = programar(ocultar, duracion);
    });
  }

  // Al abrir o cerrar un diálogo: solo si hay un aviso a la vista, y sin tocar su texto ni su tiempo.
  function recolocar() {
    if (visible) colocar();
  }

  return { avisar, recolocar, region };
}
