// LA HOJA DE IMPRESIÓN (E0123): «Impresión libre en casa», en «Imprimir y llevar contigo».
// Imprime UNA creación, a su medida en centímetros, con el diálogo de impresión del navegador (window.print()):
// allí se elige la impresora (o «Guardar como PDF»), el papel, la orientación, la escala y la calidad. No se
// elige ni se busca ninguna impresora desde aquí.
// - En la misma página, sin abrir otra ventana (que el navegador podría bloquear): mientras se imprime, la
//   página se oculta (estilos @media print de imprimir.css: html.imprimiendo-hoja) y solo queda la hoja.
// - La imagen es el SVG de la creación (vectorial: sale nítida a cualquier medida), con su ancho y su alto en
//   centímetros. Se espera a que esté lista (decode) antes de abrir el diálogo; si no se puede preparar, se
//   lanza un error y quien llama lo dice (y propone descargar el PNG).
// - Durante la impresión, los márgenes de la página son 0 (así el navegador no añade fecha ni dirección) y la
//   hoja lleva su propio margen de 12 mm (en imprimir.css).
// - Al imprimir o cancelar («afterprint»), todo vuelve a estar como antes.

export async function imprimirHoja({ svg, anchoCm, altoCm }) {
  let hoja = document.querySelector('.hoja-impresion');
  if (!hoja) {
    hoja = document.createElement('div');
    hoja.className = 'hoja-impresion';
    hoja.setAttribute('aria-hidden', 'true');
    document.body.append(hoja);
  }
  const imagen = new Image();
  imagen.alt = '';
  imagen.style.width = `${anchoCm}cm`;
  imagen.style.height = `${altoCm}cm`;
  imagen.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  await imagen.decode(); // si la imagen no se puede preparar, error: no se abre un diálogo vacío
  hoja.replaceChildren(imagen);

  const pagina = document.createElement('style');
  pagina.textContent = '@page { size: auto; margin: 0; }';
  document.head.append(pagina);
  document.documentElement.classList.add('imprimiendo-hoja');
  const limpiar = () => {
    document.documentElement.classList.remove('imprimiendo-hoja');
    pagina.remove();
    hoja.replaceChildren();
  };
  window.addEventListener('afterprint', limpiar, { once: true });
  try {
    window.print();
  } catch (error) {
    window.removeEventListener('afterprint', limpiar);
    limpiar();
    throw error;
  }
}
