// Construye la aplicación Express. Separado de server.js para poder usarla en las pruebas.

import express from 'express';
import helmet from 'helmet';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { cargarEnv } from './config/env.js';
import { crearMiddlewareSesion } from './middleware/sesion.js';
import { tokenCsrf } from './middleware/csrf.js';
import { cargarPerfil } from './middleware/perfil.js';
import { cargarKpopis } from './middleware/kpopis.js';
import { seccionDeRuta } from './services/navegacion.js';
import { rutas } from './routes/index.js';

const raiz = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');

export function crearApp() {
  const config = cargarEnv();
  const app = express();

  app.set('view engine', 'ejs');
  app.set('views', path.join(raiz, 'src', 'views'));
  app.set('trust proxy', false); // cambiar en despliegue detrás de un proxy

  // Cabeceras de seguridad (CSP, nosniff, etc.). En local sin HTTPS no se fuerza
  // "upgrade-insecure-requests"; en despliegue con HTTPS (COOKIE_SECURE=true) sí.
  app.use(helmet({
    contentSecurityPolicy: {
      directives: {
        ...helmet.contentSecurityPolicy.getDefaultDirectives(),
        ...(config.cookieSecure ? {} : { 'upgrade-insecure-requests': null }),
      },
    },
  }));
  app.use(express.urlencoded({ extended: false, limit: '10kb' }));
  // El fondo de «Entrar en K-ME» (E0127): fotos que casi nunca cambian. Una semana de caché; después, el
  // navegador vuelve a preguntar (ETag) y solo la baja de nuevo si ha cambiado.
  app.use('/img/entrada', express.static(path.join(raiz, 'public', 'img', 'entrada'), { index: false, maxAge: '7d' }));
  // El fondo de «Mi K-ME» (E0129, D129), con la misma regla.
  app.use('/img/mi-kme-personal', express.static(path.join(raiz, 'public', 'img', 'mi-kme-personal'), { index: false, maxAge: '7d' }));
  app.use('/img/mi-escenario', express.static(path.join(raiz, 'public', 'img', 'mi-escenario'), { index: false, maxAge: '7d' }));
  app.use('/img/encuentro-sala', express.static(path.join(raiz, 'public', 'img', 'encuentro-sala'), { index: false, maxAge: '7d' }));
  // La funda de photocard de «Mis avatares» (E0152, D144), con la misma regla.
  app.use('/img/mis-avatares/ambiente-photocard', express.static(path.join(raiz, 'public', 'img', 'mis-avatares', 'ambiente-photocard'), { index: false, maxAge: '7d' }));
  // El fondo de Connect (E0157, D146), con la misma regla.
  app.use('/img/connect/ambiente', express.static(path.join(raiz, 'public', 'img', 'connect', 'ambiente'), { index: false, maxAge: '7d' }));
  // Los sonidos de los avisos (E0169, D158), con la misma regla: los WAV originales, fuera de public/.
  app.use('/sonidos', express.static(path.join(raiz, 'public', 'sonidos'), { index: false, maxAge: '7d' }));
  // El fondo de Hangul Live (E0167, D157), con la misma regla.
  app.use('/img/hangul', express.static(path.join(raiz, 'public', 'img', 'hangul'), { index: false, maxAge: '7d' }));
  // El fondo de «Mis sellos» (E0158, D148), con la misma regla.
  app.use('/img/mis-sellos/ambiente', express.static(path.join(raiz, 'public', 'img', 'mis-sellos', 'ambiente'), { index: false, maxAge: '7d' }));
  app.use(express.static(path.join(raiz, 'public'), { index: false }));
  // El editor de avatar (zona de ChatGPT) se sirve desde su propia carpeta, sin copiarlo, para que
  // Avatar Studio lo use dentro de la app (contrato v1). Solo estas cinco subcarpetas: nada de
  // propuestas, tests, scripts ni páginas de revisión.
  const carpetaEditor = path.join(raiz, '..', 'editor-avatar', 'editor-avatar');
  for (const sub of ['js', 'css', 'datos', 'assets', 'vendor']) {
    app.use(`/editor/${sub}`, express.static(path.join(carpetaEditor, sub), { index: false, dotfiles: 'ignore', redirect: false }));
  }

  app.use(crearMiddlewareSesion(config));
  app.use(tokenCsrf);
  // Alias de quien tiene la sesión abierta, para la cabecera. Se llama aliasSesion (no alias)
  // para que no lo tape el alias escrito en el formulario de /entrar (T017).
  // rutaActual: la página en la que estás. seccionActual: la pestaña del menú que la señala (una sola;
  // E0128, D128), calculada en services/navegacion.js.
  app.use((req, res, next) => {
    res.locals.aliasSesion = req.session.alias ?? null;
    res.locals.rutaActual = req.path;
    res.locals.seccionActual = seccionDeRuta(req.path, req.query);
    next();
  });
  // Imagen de perfil de quien tiene la sesión, para la cabecera y las listas (D044, D055).
  app.use(cargarPerfil);
  // Saldo de Kpopis de quien tiene la sesión, para la cabecera (D063).
  app.use(cargarKpopis);

  app.use(rutas);

  app.use((req, res) => res.status(404).render('error', { titulo: 'No encontrado', mensaje: 'Esa página no existe.' }));
  // eslint-disable-next-line no-unused-vars
  app.use((err, req, res, next) => {
    console.error('[error]', err);
    res.status(500).render('error', { titulo: 'Error', mensaje: 'Ha ocurrido un error en el servidor.' });
  });

  return { app, config };
}
