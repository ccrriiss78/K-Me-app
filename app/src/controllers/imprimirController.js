// CONTROLADOR de «Imprimir y llevar contigo» (D119): reúne la impresión de las creaciones de la cuenta.
// - La página: el avatar y el sello elegidos (?avatar=, ?sello=; solo los de la cuenta: un id de otra cuenta
//   o que no existe se ignora y se elige el primero propio), qué va en la photocard (?foto=), qué lleva el
//   diseño (?composicion=), sobre qué producto (?producto=) y, con los dos, cómo van (?disposicion=) y
//   cuál va primero (?orden=). Sin JavaScript, «Ver» vuelve a pintarla.
//   Desde E0123: el tamaño del diseño en cm (?tamano=) y los ppp del archivo (?ppp=); y la impresión libre
//   en casa: qué creación (?libre=), su ancho en cm (?ancho_libre=) y los ppp de su PNG (?ppp_libre=).
//   Todo se valida aquí (kme-productos.js): lo que no vale se cambia por lo de siempre, con su aviso.
//   Desde E0162, el apartado que se ve (?apartado=photocards|impresion-libre|otros-productos).
// - «/diseno/:tipo/:id» (JSON, para el script): el SVG de una creación PROPIA, dibujado aquí desde su
//   receta (el avatar de cuerpo entero, sin fondo; el sello, tal cual se guardó), su nombre y, del avatar,
//   su receta (para las photocards del editor). Lo de otra cuenta: 404, sin decir que existe.
// Nada se compra ni se envía: solo se preparan archivos.

import * as avatares from '../services/avatarService.js';
import * as sellos from '../services/selloService.js';
import { dibujarAvatar } from '../services/avatarCatalogo.js';
import {
  componerDiseno, vistaPrevia, medidasTexto, disposicionValida, PRODUCTOS, COMPOSICIONES, ORDENES, DISPOSICIONES,
  RESOLUCIONES, leerPpp, tamanoProducto, leerTamano, LIBRE, leerAnchoLibre, disenoLibre, medidasLibre, FORMATOS_PHOTOCARD,
} from '../../public/js/kme-productos.js';
import { renombrarIds } from '../../public/js/lupa-calculos.js';

const ESTILOS = ['/css/imprimir.css'];
// Los tres apartados (E0162). Los ids son los de siempre, para que sigan valiendo los enlaces con #.
const APARTADOS = [
  { id: 'photocards', nombre: 'Photocards', icono: 'tarjeta' },
  { id: 'impresion-libre', nombre: 'A tu medida', icono: 'impresora' },
  { id: 'otros-productos', nombre: 'Para productos', icono: 'camiseta' },
];
const NO_EXISTE = 'Esa creación no existe.';

// El SVG de un sello, con la misma vista parcial que el resto de la app.
function svgSello(res, dibujo) {
  return new Promise((ok, mal) => {
    res.app.render('_sello', { dibujo, ancho: null, clase: null }, (err, svg) => (err ? mal(err) : ok(svg.trim())));
  });
}
const svgAvatar = (receta) => dibujarAvatar(receta, { encuadre: 'cuerpo' });

// El id pedido, si es de la lista (propia); si no, el primero (el más reciente), o null.
const elegir = (lista, pedido) => (lista.find((f) => String(f.id) === pedido) ?? lista[0] ?? null);
const valido = (valor, opciones) => (typeof valor === 'string' && opciones.includes(valor) ? valor : null);

export async function mostrarImprimir(req, res, next) {
  try {
    const idUsuario = req.session.usuarioId;
    const [listaAvatares, listaSellos] = await Promise.all([
      avatares.verAvatares(idUsuario),
      sellos.verSellos({ idUsuario, alias: req.session.alias }),
    ]);
    const q = req.query;
    const avatar = elegir(listaAvatares, q.avatar);
    const sello = elegir(listaSellos, q.sello);
    // Desde una creación concreta (Mis avatares o Mis sellos), esa va primero.
    const desdeSello = typeof q.sello === 'string' && q.avatar === undefined && sello && String(sello.id) === q.sello;
    const hay = { avatar: Boolean(avatar), sello: Boolean(sello) };

    const foto = valido(q.foto, ['avatar', 'sello'].filter((t) => hay[t]))
      ?? (desdeSello ? 'sello' : hay.avatar ? 'avatar' : hay.sello ? 'sello' : null);
    const posibles = COMPOSICIONES.filter((c) => c.necesita.every((t) => hay[t])).map((c) => c.id);
    const composicion = valido(q.composicion, posibles)
      ?? (desdeSello && hay.sello ? 'sello' : q.avatar !== undefined && hay.avatar && q.sello === undefined ? 'avatar' : posibles.at(-1) ?? null);
    const producto = valido(q.producto, PRODUCTOS.map((p) => p.id)) ?? 'camiseta';
    // Con los dos, cuál va primero (?orden=avatar|sello); por defecto, el avatar.
    const orden = valido(q.orden, ORDENES.map((o) => o.id)) ?? 'avatar';
    // Con los dos, cómo van (?disposicion=fila|columna): uno encima del otro solo si el producto lo
    // permite; si no, o por defecto, uno al lado del otro.
    const datosProducto = PRODUCTOS.find((p) => p.id === producto);
    const disposicion = disposicionValida({ composicion: 'ambos', producto, disposicion: q.disposicion });

    const svgs = {
      avatar: avatar ? svgAvatar(avatar.composicion) : null,
      sello: sello ? await svgSello(res, sello.dibujo) : null,
    };
    // C (E0123), «Para productos»: el tamaño (cm del lado largo o, en la taza, del alto) y la resolución del archivo.
    const tamano = leerTamano({ producto, cm: q.tamano });
    const ppp = leerPpp(q.ppp);
    const diseno = composicion ? componerDiseno({ ...svgs, composicion, producto, orden, disposicion, cm: tamano.cm, ppp }) : null;
    const infoTamano = tamanoProducto(producto);

    // B (E0123), «A tu medida»: qué creación, su ancho en cm (el alto sale solo) y los ppp del PNG.
    const libre = valido(q.libre, ['avatar', 'sello'].filter((t) => hay[t])) ?? (foto === 'sello' ? 'sello' : hay.avatar ? 'avatar' : hay.sello ? 'sello' : null);
    const disenoDeLibre = libre ? disenoLibre({ svg: svgs[libre], anchoCm: leerAnchoLibre(q.ancho_libre), ppp: q.ppp_libre, tipo: libre }) : null;

    // E0162: el apartado que se ve (?apartado=; de entrada, Photocards), las creaciones que necesita y los
    // enlaces de los tres accesos, que conservan lo elegido (sin JavaScript, cambiar de apartado es ir a otro).
    const apartado = valido(q.apartado, APARTADOS.map((a) => a.id)) ?? 'photocards';
    const necesarias = new Set(apartado === 'photocards' ? [foto]
      : apartado === 'impresion-libre' ? [libre]
        : composicion === 'ambos' ? ['avatar', 'sello'] : [composicion]);
    const accesos = APARTADOS.map((a) => {
      const pedido = new URLSearchParams();
      for (const [clave, v] of Object.entries(q)) if (clave !== 'apartado' && typeof v === 'string') pedido.set(clave, v);
      pedido.set('apartado', a.id);
      return { ...a, href: `/studio/imprimir?${pedido}`, elegido: a.id === apartado };
    });
    res.render('imprimir', {
      apartado, accesos, necesarias,
      titulo: 'Imprimir y llevar contigo', estilosExtra: ESTILOS,
      avatares: listaAvatares.map((f) => ({ id: String(f.id), nombre: f.nombre })),
      sellos: listaSellos.map((f) => ({ id: String(f.id), nombre: f.nombre })),
      avatar: avatar ? { id: String(avatar.id), nombre: avatar.nombre, svg: svgs.avatar } : null,
      sello: sello ? { id: String(sello.id), nombre: sello.nombre, svg: svgs.sello } : null,
      foto, composicion, producto, orden, productos: PRODUCTOS, composiciones: COMPOSICIONES, ordenes: ORDENES, hay,
      disposicion, disposiciones: DISPOSICIONES, admiteColumna: datosProducto.huecoColumna != null, nombreProducto: datosProducto.nombre,
      vista: diseno ? vistaPrevia({ diseno, producto }) : null,
      medidas: diseno ? medidasTexto(diseno) : null,
      // A: los formatos fijos, para decir su medida y sus píxeles.
      formatos: FORMATOS_PHOTOCARD,
      // B
      libre, limitesLibre: LIBRE, resoluciones: RESOLUCIONES,
      anchoLibre: disenoDeLibre?.anchoCm ?? LIBRE.anchoPorDefecto,
      pppLibre: disenoDeLibre?.ppp ?? leerPpp(q.ppp_libre),
      medidasLibre: disenoDeLibre ? medidasLibre(disenoDeLibre) : null,
      errorLibre: disenoDeLibre?.error ?? null,
      // Con ids propios: la misma creación sale también en las photocards.
      dibujoLibre: libre ? renombrarIds(svgs[libre], 'libre') : null,
      // C
      tamano: infoTamano, tamanoValor: tamano.cm ?? infoTamano.cmPorDefecto, tamanoError: tamano.error, ppp,
    });
  } catch (err) {
    next(err);
  }
}

export async function disenoCreacion(req, res, next) {
  const idUsuario = req.session.usuarioId;
  try {
    if (req.params.tipo === 'avatar') {
      const fila = await avatares.abrir({ idUsuario, idAvatar: req.params.id });
      return res.json({ tipo: 'avatar', id: String(fila.id), nombre: fila.nombre, svg: svgAvatar(fila.composicion), receta: fila.composicion });
    }
    if (req.params.tipo === 'sello') {
      const fila = await sellos.abrir({ idUsuario, idSello: req.params.id });
      return res.json({ tipo: 'sello', id: String(fila.id), nombre: fila.nombre, svg: await svgSello(res, sellos.dibujar(fila.composicion, req.session.alias)) });
    }
    return res.status(404).json({ error: NO_EXISTE });
  } catch (err) {
    if (err.codigo === 'NO_EXISTE') return res.status(404).json({ error: NO_EXISTE });
    next(err);
  }
}
