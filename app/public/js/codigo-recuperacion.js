// «Guarda tu código» (D149, E0159): Copiar y Descargar el código de recuperación que se acaba de generar.
// - Copiar: con el portapapeles del navegador; avisa «Código copiado.». Si no se puede (sin permiso, sin
//   portapapeles), selecciona el código para copiarlo con Ctrl+C (o mantener pulsado en el móvil) y lo dice.
// - Descargar: un archivo de texto con el alias, el código y cómo usarlo, generado aquí mismo (no se pide nada
//   al servidor: el código no se guarda en claro en ningún sitio).
// Nada se guarda en el navegador (ni en su almacenamiento ni en la URL). Sin JavaScript, los botones siguen
// ocultos y el código se puede seleccionar a mano.

const valor = document.getElementById('codigo-valor');
const estado = document.querySelector('[data-codigo-estado]');
const copiar = document.querySelector('[data-copiar]');
const descargar = document.querySelector('[data-descargar]');

function decir(texto) {
  if (!estado) return;
  estado.textContent = '';
  requestAnimationFrame(() => { estado.textContent = texto; });
}

function seleccionarCodigo() {
  const rango = document.createRange();
  rango.selectNodeContents(valor);
  const seleccion = window.getSelection();
  seleccion.removeAllRanges();
  seleccion.addRange(rango);
}

if (valor && copiar) {
  copiar.hidden = false;
  copiar.addEventListener('click', async () => {
    const codigo = valor.textContent.trim();
    try {
      if (!navigator.clipboard?.writeText) throw new Error('sin portapapeles');
      await navigator.clipboard.writeText(codigo);
      decir('Código copiado.');
    } catch {
      seleccionarCodigo();
      decir('No se ha podido copiar solo: el código está seleccionado; cópialo con Ctrl+C (o mantén pulsado en el móvil).');
    }
  });
}

if (valor && descargar) {
  descargar.hidden = false;
  descargar.addEventListener('click', () => {
    const codigo = valor.textContent.trim();
    const alias = descargar.dataset.alias || '';
    const lineas = [
      'K-ME · Código de recuperación',
      '',
      alias ? `Alias público: ${alias}` : '',
      `Código: ${codigo}`,
      '',
      'Si olvidas tu usuario o tu contraseña, entra en «¿Has olvidado tu usuario o contraseña?» y escribe tu alias y este código.',
      'Guárdalo en un lugar seguro. Si pierdes la contraseña y este código, no podremos recuperar tu cuenta.',
      'Si generas otro código en «Gestionar mi cuenta», este deja de funcionar.',
    ].filter((linea, i, todas) => linea !== '' || todas[i - 1] !== '');
    const archivo = new Blob([lineas.join('\r\n') + '\r\n'], { type: 'text/plain;charset=utf-8' });
    const enlace = document.createElement('a');
    enlace.href = URL.createObjectURL(archivo);
    enlace.download = 'k-me-codigo-de-recuperacion.txt';
    document.body.append(enlace);
    enlace.click();
    enlace.remove();
    setTimeout(() => URL.revokeObjectURL(enlace.href), 1000);
    decir('Archivo descargado: k-me-codigo-de-recuperacion.txt.');
  });
}
