// SELLO STUDIO · el sello a medias, mientras vas a Avatar Studio a crear un avatar (D115).
// Funciones sin página (se prueban en Node: tests/sello-ir-avatar.test.js); las usa sello.js.
// - clave: un borrador por cuenta y por sello («nuevo» o el número del sello guardado);
// - crear: solo los campos del sello (nada del token, la versión ni otros datos) y la hora;
// - vigente: bien formado y de menos de un día; si no, no se recupera.
// El borrador es una comodidad, en el navegador (localStorage): lo que cuenta es lo que se guarda en la
// cuenta al pulsar «Guardar sello». Script clásico (como svg-seguro.js): deja window.KME_SELLO_BORRADOR.
(function (ventana) {
  'use strict';
  const PREFIJO = 'kme-sello-borrador:';
  const UN_DIA = 24 * 60 * 60 * 1000;
  const LARGO = 80; // ningún valor del formulario del sello es tan largo (el nombre, 40 como mucho)
  const CAMPOS = Object.freeze(['palabra', 'color_palabra', 'avatar', 'encuadre', 'mostrar_alias', 'color_alias',
    'borde', 'fondo', 'motivo1', 'motivo2', 'motivo3', 'color_motivo1', 'color_motivo2', 'color_motivo3', 'nombre']);

  const clave = (cuenta, ruta) => `${PREFIJO}${cuenta}:${ruta}`;

  function crear(entradas, ahora) {
    const campos = [];
    for (const [nombre, valor] of entradas) {
      if (CAMPOS.includes(nombre) && typeof valor === 'string') campos.push([nombre, valor.slice(0, LARGO)]);
    }
    return { fecha: ahora, campos };
  }

  function vigente(borrador, ahora) {
    if (!borrador || typeof borrador !== 'object' || !Number.isFinite(borrador.fecha) || !Array.isArray(borrador.campos)) return false;
    const edad = ahora - borrador.fecha;
    if (edad < 0 || edad > UN_DIA) return false;
    return borrador.campos.every((c) => Array.isArray(c) && c.length === 2 && CAMPOS.includes(c[0]) && typeof c[1] === 'string');
  }

  ventana.KME_SELLO_BORRADOR = Object.freeze({ clave, crear, vigente, CAMPOS });
})(window);
