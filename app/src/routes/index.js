// RUTAS: relacionan cada URL con su controlador y los middleware que la protegen.

import express, { Router } from 'express';
import { mostrarEntrar, procesarEntrar, cerrarSesion } from '../controllers/authController.js';
import { mostrarRegistro, procesarRegistro } from '../controllers/registroController.js';
import { mostrarMiKme } from '../controllers/miKmeController.js';
import {
  mostrarMuro, publicar, reaccionar, quitarReacciones, eliminarPublicacion, participarReto, recibidas as recibidasConnect,
} from '../controllers/connectController.js';
import {
  mostrarSellos, nuevoSello, crearSello, abrirSello, guardarSello, duplicarSello, eliminarSello, vistaPrevia, borrarSellos,
} from '../controllers/selloController.js';
import {
  mostrarAvatares, nuevoAvatar, abrirAvatar, crearAvatar, guardarAvatar, duplicarAvatar, eliminarAvatar, erroresJsonAvatar,
  borrarAvatares, renombrarAvatar,
} from '../controllers/avatarController.js';
import { elegirAvatarPerfil, elegirSelloPerfil } from '../controllers/perfilController.js';
import { votar as votarTuDecides } from '../controllers/tuDecidesController.js';
import { mostrarCatalogo as mostrarCatalogoCanje, canjear as canjearPieza } from '../controllers/canjeController.js';
import {
  mostrarEscenario, mostrarHangul, mostrarReto, mostrarPregunta, responderPregunta,
} from '../controllers/escenarioController.js';
import {
  mostrarEncuentro, estadoEncuentro, aportarEncuentro, recogerPremio,
  publicarMensaje, reaccionarMensaje, quitarReaccionesMensaje, eliminarMensaje,
} from '../controllers/encuentroController.js';
import { mostrarImprimir, disenoCreacion } from '../controllers/imprimirController.js';
import { requiereSesion, requiereSesionOJson } from '../middleware/requiereSesion.js';
import { comprobarCsrf } from '../middleware/csrf.js';
import { limiteIntentosLogin, limiteRegistro, limiteRecuperar, limiteCuenta } from '../middleware/limiteIntentos.js';
import { mostrarRecuperar, procesarRecuperar, mostrarAccesoRecuperado, completarRecuperacion } from '../controllers/recuperacionController.js';
import { mostrarCuenta, cambiarContrasena, nuevoCodigo } from '../controllers/cuentaController.js';

export const rutas = Router();

rutas.get('/', (req, res) => res.redirect(req.session.usuarioId ? '/mi-kme' : '/entrar'));

rutas.get('/entrar', mostrarEntrar);
rutas.post('/entrar', limiteIntentosLogin, comprobarCsrf, procesarEntrar);

// Registro por formulario (T016). El límite va antes del CSRF: cuenta todos los intentos (D019).
rutas.get('/registro', mostrarRegistro);
rutas.post('/registro', limiteRegistro, comprobarCsrf, procesarRegistro);

// Recuperar el acceso sin correo (D149): alias público + código. El límite (10 fallos cada 15 minutos) va
// antes del CSRF. El paso 2 solo funciona con el permiso que deja el paso 1 en la sesión.
rutas.get('/recuperar', mostrarRecuperar);
rutas.post('/recuperar', limiteRecuperar, comprobarCsrf, procesarRecuperar);
rutas.get('/recuperar/acceso', mostrarAccesoRecuperado);
rutas.post('/recuperar/acceso', comprobarCsrf, completarRecuperacion);

// Gestionar mi cuenta (D149): cambiar la contraseña y generar un código nuevo, con la contraseña actual.
rutas.get('/mi-cuenta', requiereSesion, mostrarCuenta);
rutas.post('/mi-cuenta/contrasena', requiereSesion, limiteCuenta, comprobarCsrf, cambiarContrasena);
rutas.post('/mi-cuenta/codigo', requiereSesion, limiteCuenta, comprobarCsrf, nuevoCodigo);

rutas.post('/salir', comprobarCsrf, cerrarSesion);

rutas.get('/mi-kme', requiereSesion, mostrarMiKme);
// Imagen de perfil (D044, D055): el id de un avatar o de un sello propio, o vacío para quitarlo.
rutas.post('/perfil/avatar', requiereSesion, comprobarCsrf, elegirAvatarPerfil);
rutas.post('/perfil/sello', requiereSesion, comprobarCsrf, elegirSelloPerfil);
// «K-ME · TÚ DECIDES» (D080): votar una propuesta futura desde «Mi K-ME». Un voto por cuenta.
rutas.post('/tu-decides', requiereSesion, comprobarCsrf, votarTuDecides);

// Connect mínimo (D038): el muro de los fans. Todo privado; cada POST, con CSRF.
rutas.get('/connect', requiereSesion, mostrarMuro);
rutas.get('/connect/hangul', requiereSesion, mostrarHangul);
rutas.get('/connect/recibidas', requiereSesionOJson, recibidasConnect); // los avisos de reacciones (D158), JSON
rutas.post('/connect/publicaciones', requiereSesion, comprobarCsrf, publicar);
rutas.post('/connect/publicaciones/:id/reacciones', requiereSesion, comprobarCsrf, reaccionar);
rutas.post('/connect/publicaciones/:id/reacciones/quitar', requiereSesion, comprobarCsrf, quitarReacciones);
rutas.post('/connect/publicaciones/:id/eliminar', requiereSesion, comprobarCsrf, eliminarPublicacion);
// El reto de Connect (E0115): participar publica y da su recompensa una sola vez.
rutas.post('/connect/retos/:id/participar', requiereSesion, comprobarCsrf, participarReto);

// Mi escenario (D062): los retos, de momento la miniclase HANGUL LIVE 001. Todo privado; responder,
// con CSRF. El servidor decide si se acierta y entrega la recompensa (una sola vez).
rutas.get('/escenario', requiereSesion, mostrarEscenario);
// Los encuentros (E0115): «PRIMER ENCORE». Van antes que «:reto». «estado», aportar y recoger también
// responden JSON (public/js/encuentro.js): sin sesión, 401 en JSON.
rutas.get('/escenario/encuentros/:id', requiereSesion, mostrarEncuentro);
rutas.get('/escenario/encuentros/:id/estado', requiereSesionOJson, estadoEncuentro);
rutas.post('/escenario/encuentros/:id/aportar', requiereSesionOJson, comprobarCsrf, aportarEncuentro);
rutas.post('/escenario/encuentros/:id/recoger', requiereSesionOJson, comprobarCsrf, recogerPremio);
// La conversación de «Luces que nos unen» (D118): mensajes de iconos sobre una actuación y sus reacciones.
rutas.post('/escenario/encuentros/:id/mensajes', requiereSesionOJson, comprobarCsrf, publicarMensaje);
rutas.post('/escenario/encuentros/:id/mensajes/:idMensaje/reacciones', requiereSesionOJson, comprobarCsrf, reaccionarMensaje);
rutas.post('/escenario/encuentros/:id/mensajes/:idMensaje/reacciones/quitar', requiereSesionOJson, comprobarCsrf, quitarReaccionesMensaje);
rutas.post('/escenario/encuentros/:id/mensajes/:idMensaje/eliminar', requiereSesionOJson, comprobarCsrf, eliminarMensaje);
rutas.get('/escenario/:reto', requiereSesion, mostrarReto);
rutas.get('/escenario/:reto/preguntas/:numero', requiereSesion, mostrarPregunta);
rutas.post('/escenario/:reto/preguntas/:numero', requiereSesion, comprobarCsrf, responderPregunta);

// Sello Studio (D041): los sellos personales de cada cuenta. Todo privado; cada POST, con CSRF.
// «vista-previa» y «nuevo» van antes que «:id» para que no se lean como un id.
// «Imprimir y llevar contigo» (D119): photocards y diseños para otros productos, de las creaciones propias.
rutas.get('/studio/imprimir', requiereSesion, mostrarImprimir);
rutas.get('/studio/imprimir/diseno/:tipo/:id', requiereSesionOJson, disenoCreacion);
rutas.get('/studio/sellos', requiereSesion, mostrarSellos);
rutas.get('/studio/sellos/nuevo', requiereSesion, nuevoSello);
rutas.get('/studio/sellos/vista-previa', requiereSesion, vistaPrevia);
rutas.post('/studio/sellos', requiereSesion, comprobarCsrf, crearSello);
rutas.post('/studio/sellos/borrar', requiereSesion, comprobarCsrf, borrarSellos); // varios o todos (D058)
rutas.get('/studio/sellos/:id', requiereSesion, abrirSello);
rutas.post('/studio/sellos/:id', requiereSesion, comprobarCsrf, guardarSello);
rutas.post('/studio/sellos/:id/duplicar', requiereSesion, comprobarCsrf, duplicarSello);
rutas.post('/studio/sellos/:id/eliminar', requiereSesion, comprobarCsrf, eliminarSello);

// Colección «K» (E0083): catálogo de canje de Kpopis. Privado; canjear, con CSRF.
rutas.get('/studio/coleccion-k', requiereSesion, mostrarCatalogoCanje);
rutas.post('/studio/coleccion-k/canjear', requiereSesion, comprobarCsrf, canjearPieza);

// Avatar Studio (contrato v1 con ChatGPT): páginas y rutas JSON para el script del editor.
// Sin sesión, las peticiones JSON reciben 401 en JSON. Los POST leen JSON (hasta 16 kB; la receta,
// como mucho 8 kB) antes del CSRF, que va en el cuerpo («_csrf»). «nuevo» va antes que «:id».
const leerJson = express.json({ limit: '16kb' });
rutas.get('/studio/avatares', requiereSesionOJson, mostrarAvatares);
rutas.get('/studio/avatares/nuevo', requiereSesion, nuevoAvatar);
rutas.post('/studio/avatares', requiereSesionOJson, leerJson, comprobarCsrf, crearAvatar);
rutas.post('/studio/avatares/borrar', requiereSesionOJson, leerJson, comprobarCsrf, borrarAvatares); // varios o todos (D058)
rutas.get('/studio/avatares/:id', requiereSesionOJson, abrirAvatar);
rutas.post('/studio/avatares/:id', requiereSesionOJson, leerJson, comprobarCsrf, guardarAvatar);
rutas.post('/studio/avatares/:id/nombre', requiereSesionOJson, leerJson, comprobarCsrf, renombrarAvatar); // solo el nombre (E0123)
rutas.post('/studio/avatares/:id/duplicar', requiereSesionOJson, leerJson, comprobarCsrf, duplicarAvatar);
rutas.post('/studio/avatares/:id/eliminar', requiereSesionOJson, leerJson, comprobarCsrf, eliminarAvatar);
rutas.use('/studio/avatares', erroresJsonAvatar);

// Pequeña ruta de salud para comprobar que el servidor responde (no requiere sesión).
rutas.get('/salud', (req, res) => res.json({ ok: true, app: 'k-me', fase: 1 }));
