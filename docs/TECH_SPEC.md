# TECH_SPEC · K-ME

**Estado:** versión 2.09 · 02/12/2026 · Responde al pendiente T012 de `BITACORA_KME.md`. Revisada con la autora: acepta las propuestas de Q1 a Q6 y decide Q7 a Q10 con cambios (ver §6). El 18/11 decide Q11, el alcance del MVP (§5.1) y los nombres de los logos (§4.0). El 19/11 sustituye el círculo cromático por la paleta de la app (§2.5). El 21/11 separa el usuario privado del alias público y añade el registro por formulario (§1). Ese mismo día se incorporan las decisiones del editor de avatar trabajadas con ChatGPT en otra carpeta (§2.2, §2.6, §3.3), y se decide que «Mi ambiente» también usa solo la paleta (§2.6, Q14). El 22/11 decide qué lleva el sello (§4.1, D041), protege el alias frente a palabras ofensivas (§1, D042), aprueba el catálogo de hangul comprobado (§4.2, D043), y decide que la imagen de perfil pueda ser un avatar, un sello o los dos (D044) y que el sello se pueda imprimir y descargar (D045). El 22 y 23/11 amplía la paleta del sello con colores vivos (D046). El 23/11 elige de momento la composición A+C para sellos y exige coherencia del tratamiento visual entre pantallas (§2.7, D047). El 24/11 decide guardar la imagen de perfil como referencia, con dos claves foráneas (§4.3, D055), borrar varios o todos (§3.6, D058) y cómo va Avatar Studio dentro de la app (§3.6, D059). Ese mismo día aprueba los textos, los dibujos, la regla y el sitio de HANGUL LIVE 001, los Kpopis y «Mis tesoros» (§5.2, D066).

Este documento dice **qué se construye y cómo**. La bitácora dice qué ha pasado y por qué; `CLAUDE.md` dice cómo trabaja el agente.

Cada punto lleva una etiqueta:

- **[DECIDIDO]**: decisión de la autora ya registrada en la bitácora (se cita: D…, P…).
- **[PROPUESTA]**: propuesta razonada de este borrador. No vale como decisión hasta que la autora la confirme.
- **[PREGUNTA Qn]**: lo tiene que decidir la autora. Mientras siga abierta, el agente **no** la implementa.

---

## 1. Lo que ya existe (fase 1)

- **[DECIDIDO]** Stack: Node.js 22+, Express 5, EJS, PostgreSQL, JavaScript con módulos ES, MVC (D003, D011).
- Tablas `usuarios` (id, usuario, alias, hash Argon2id, creado_en y, desde D149, `recuperacion_hash`, `recuperacion_version` y `recuperacion_creado_en`; migración 017) y `sesiones` (sesiones de servidor).
- **[DECIDIDO D020]** Cada cuenta tiene un **usuario** privado, que solo sirve para entrar y nunca se muestra en la app, y un **alias** público, que es lo que ven los demás fans (cabecera, Mi K-ME, sello y muro). Los dos son únicos sin distinguir mayúsculas, tienen de 3 a 30 letras, números o `_`, y el alias tiene que ser distinto del usuario. Más adelante, la autora quiere que el alias se pueda cambiar y que lleve asignado el sello del fan cuando exista Sello Studio.
- **[DECIDIDO D042, 22/11]** El alias es público (cabecera, Connect y, si el fan quiere, su sello), así que al crear la cuenta se rechazan los alias con **palabras no permitidas**, también con variantes habituales: mayúsculas, guiones bajos y números en lugar de letras («1d10ta»). Mensaje: «Ese alias no está permitido. Elige otro.», como error del alias (conserva el usuario, D036). Lista corta en `app/src/catalogos/palabras-no-permitidas.js`, pendiente de que la revise la autora. Un filtro no detecta todos los insultos: si K-ME se publica, harán falta también revisión y denuncias. Las cuentas creadas antes no se revisan.
- Rutas: `GET /entrar`, `POST /entrar`, `GET /registro`, `POST /registro`, `GET /mi-kme` (privada), `POST /salir` y, desde D149, `GET`/`POST /recuperar`, `GET`/`POST /recuperar/acceso`, `GET /mi-cuenta` (privada), `POST /mi-cuenta/contrasena` y `POST /mi-cuenta/codigo` (privadas).
- Las cuentas se crean con el **formulario de registro** (D018–D022: sin correo; errores sin pistas; formularios vacíos tras un error; 10 intentos por IP cada hora; desde D149, al terminar, «Guarda tu código») o con la herramienta local `npm run crear-cuenta` (que también enseña el código una vez).
- **[DECIDIDO 02/12, D149; hecho en E0159] Acceso y recuperación sin correo.**
  - **Las cuatro pantallas de acceso** («Entrar en K-ME», «Crear tu cuenta», «Recuperar acceso» con su paso 2 y «Guarda tu código») comparten el diseño de «Entrar»: la foto del concierto con el velo, el logo original y el lema una sola vez, al pie (en el móvil, el velo lleva una sombra suave arriba para que los textos lleguen a AA sobre las luces).
    - **Medidas:** el logo, en el ordenador, a su tamaño natural de 279 × 400 (260 px de ancho en ventanas de 760 px de alto o menos), centrado con todo el bloque del formulario, del título al final (D150, E0160; en E0159 era de 240 y 220 px y se centraba solo con los campos), y de 85 px de alto en el móvil. El formulario, de unos 470 px en el ordenador (800 con el logo; antes 552 y 880), y los campos y botones, de 44 px en todas partes, con letra de 16 px (D151, E0160; antes, 48 px en el ordenador); el código de «Guarda tu código», a 1,05 rem, para que quepa en una línea en el ordenador. Ninguna ayuda por debajo de 0,8 rem.
    - **«Crear cuenta» con el ratón encima o con el foco del teclado (D152, E0160):** se vuelve blanco con el filo fucsia y aparecen a los lados las comillas del logo (las de la pestaña actual del menú), sobre la barra oscura. El sitio está reservado, así que no se mueve nada. La transición, solo sin `prefers-reduced-motion`. En una pantalla táctil, el botón sigue como estaba.
    - **Sin desplazar:** cada formulario se ve entero a 1280 × 720 y 1366 × 768, sin `overflow` oculto: con la letra grande, errores o el teclado del móvil, la página se desplaza.
  - **«Crear tu cuenta»:** Usuario y Alias público, Contraseña y Repetir contraseña, en dos parejas (una columna en el móvil); el aviso «Tu acceso, protegido» antes de «Crear cuenta»; y «¿Ya tienes cuenta? Entrar».
  - **«Entrar»:** el enlace «¿Has olvidado tu usuario o contraseña?»; «Crear cuenta» sigue como acción secundaria.
  - **El código de recuperación:**
    - Lo genera el servidor: 30 símbolos de un alfabeto sin letras que se confundan (150 bits), en 6 grupos de 5.
    - Se guarda solo su hash Argon2id, con los mismos parámetros que las contraseñas.
    - Se enseña una sola vez, en «Guarda tu código», con «Copiar código» (si el navegador no deja, lo selecciona y lo explica) y «Descargar» (un .txt hecho en el navegador). La página va sin caché y el código no va nunca en la URL, el almacenamiento del navegador ni los registros.
    - Al escribirlo, da igual que vaya en minúsculas, sin guiones o con O/I/L en lugar de 0/1.
    - Volver a enviar el registro no crea otra cuenta: avisa «Tu cuenta ya está creada…».
  - **Recuperar:**
    - **Paso 1:** el alias y el código. El error es siempre «El alias o el código no son válidos.», exista o no la cuenta, y con el mismo trabajo de cálculo. 10 fallos cada 15 minutos por IP.
    - **El permiso:** acertar renueva la sesión y da un permiso de 10 minutos, guardado solo en el servidor (la cuenta y la versión del código).
    - **Paso 2:** «Ver mi usuario» o una contraseña nueva, con confirmación.
    - **Gastar el código:** cualquiera de las dos lo gasta y da uno nuevo, de una sola vez, en una transacción que solo funciona si el código sigue siendo el mismo (si dos peticiones llegan a la vez, solo vale una). Un error del formulario no lo gasta.
    - **Con contraseña nueva:** se cierran todas las sesiones de la cuenta. No se entra solo: hay que entrar con el usuario y la contraseña.
  - **«Gestionar mi cuenta»** (`/mi-cuenta`, enlace discreto al final de Mi K-ME):
    - **Cambiar la contraseña:** la actual, la nueva y repetirla. Cierra las demás sesiones y renueva la de ahora.
    - **Generar un código nuevo:** pide la contraseña actual; el anterior deja de valer.
    - **Las cuentas de antes de D149** no tienen código: Mi K-ME lo avisa y aquí se configura. No hay recuperación hacia atrás para ellas.
    - 10 fallos cada 15 minutos por IP.
  - **Fuera del alcance:** correo; borrar cuentas por inactividad. El borrado voluntario de la cuenta queda pendiente de decidir (T093).
  - **Archivos:**
    - `recuperacionService`, `cuentaController` y `recuperacionController`;
    - `usuarioModel` (consumir y renovar el código, cambiar la contraseña);
    - `middleware/sinCache.js` y los límites `limiteRecuperar` y `limiteCuenta`;
    - las vistas `codigo-recuperacion`, `_codigo`, `recuperar`, `recuperar-acceso`, `mi-cuenta` y `mi-cuenta-codigo`;
    - `public/js/codigo-recuperacion.js` y `public/css/mi-cuenta.css`.
  - **Tests:** `recuperacion`, `recuperacion-codigo`, `recuperacion-limite`, `mi-cuenta` y `acceso-diseno`.
- **[DECIDIDO 30/11, D127; hecho en E0127] «Entrar en K-ME», pantalla definitiva** (referencia V2 de la autora). El formulario, la autenticación y las sesiones no cambian. Desde D149, «Crear cuenta» y la recuperación usan este mismo diseño, y el logo y los controles son más compactos (arriba).
  - **El fondo:** la foto del concierto, inventada, con la fan del sello, el público y la fan con el bolso, la photocard y el peluche. Va aparte de los controles, fija, con un velo blanquecino y rosado por CSS y un color de respaldo mientras carga.
  - **Las imágenes:** el PNG original (1536 × 1024, 1,9 MB) se guarda como fuente y no se sirve: desde E0128, en `app/assets/entrada/`, fuera de `public/`, para que el navegador no pueda pedirlo (la autora: «haz lo que me recomiendas»). Se sirven dos WebP: escritorio, 1536 × 1024 (246 KB); móvil, un recorte vertical de la izquierda de 768 × 1024 (120 KB), sin el bolso, que en una pantalla estrecha quedaría cortado o bajo los campos.
  - **La descarga:** una `<picture>` hace que solo se baje la variante que toca (escritorio desde 960 px de ancho; si no, móvil), con una semana de caché (`/img/entrada`), sin precargas ni base64.
  - **Encima, web de verdad:** el logo de siempre, a la izquierda y a 400 px de alto con su proporción; el título, en su fila; y, a la derecha, Usuario, Contraseña, «Mantener sesión abierta» y su ayuda (sobre un fondo oscuro translúcido, para que se lea siempre), «Entrar» (la acción principal) y la zona oscura «¿No tienes cuenta?» con «Crear cuenta» (la secundaria).
  - **El centrado del logo:** se centra con el bloque que va de «Usuario» a «Crear cuenta», sin contar el título ni los avisos, que van en su propia fila. Lo hace la rejilla, sin desplazamientos a mano.
  - **Anchos medianos:** el bloque se aparta a la izquierda lo justo para no tapar la photocard ni el peluche.
  - **El lema** «Sin fan no hay idol.», una sola vez, al pie, en su franja oscura, debajo de las cabezas de los fans. El pie compartido ya no dice «cuentas ficticias de prueba».
  - **En el móvil,** todo en una columna, con controles de 60 px.
  - Estilos en `public/css/entrada.css`, solo para esta página.

---

## 2. Principios comunes a Avatar Studio y Sello Studio

### 2.1 Un diseño se guarda como «receta», no como imagen

- **[PROPUESTA]** Un avatar o un sello se guarda como una **composición**: una lista de piezas del catálogo con sus colores y opciones, en una columna `JSONB`. La imagen se dibuja al mostrarla (SVG por capas).
- **Por qué:** así se cumple que los recursos gráficos estén separados de la lógica (prompt inicial, §5). Si se mejora el dibujo de una pieza, los diseños guardados siguen funcionando y se ven con la versión nueva.
- **[PROPUESTA]** El servidor **valida** cada composición antes de guardarla: cada pieza existe en el catálogo y es de la categoría correcta, y cada color existe en la paleta (§2.5). Nunca se guarda texto o SVG que llegue del navegador tal cual (seguridad: inyección de código en el dibujo).

### 2.2 Varios diseños por cuenta

- **[DECIDIDO 21/11, E0031; sustituye la selección de descargas de E0029]** La interfaz ofrece exactamente tres acciones de impresión: «Imprimir avatar» abre el diálogo del navegador para elegir papel y escala; «Photocard 55 × 85 mm» y «Photocard 54 × 86 mm» descargan directamente su PDF A4 a tamaño real con guías. Se retiran los botones de SVG, PNG y el selector intermedio. Mantener PDF al 100 % al imprimir. Vista de marco ampliada y espacio vacío del lienzo reducido, sin deformar el avatar.
- **[DECIDIDO 21/11, E0029]** Cristina aprueba dos tamaños de photocard: 55 × 85 mm como principal y 54 × 86 mm como alternativa. La vista de tarjeta debe conservar la proporción elegida sin estirar el personaje. La muestra autónoma permite PNG y PDF de tarjeta o A4 con guías de corte; imprimir el PDF al 100 %, sin ajustar a la página. El PNG aporta resolución, pero la medida física se conserva mediante PDF. Los marcos con cadenas son de presentación en pantalla y no se incluyen en esta impresión para introducir la tarjeta en un portaphotocard real. Integración con diseños guardados pendiente de Claude. Fuentes de medidas verificadas: [TXT, Weverse 55 × 85 mm](https://shop.weverse.io/es/shop/USD/artists/3/sales/31918) y [BTS BE, Weverse 54 × 86 mm](https://shop.weverse.io/en/shop/USD/artists/2/sales/71850); los dos ejemplos acreditan formatos distintos, no una medida universal.
- **[DECIDIDO 21/11, E0027–E0028]** Ofrecer varios marcos decorativos prediseñados seleccionables mediante miniaturas para presentar el avatar, inspirados en portaphotocards K-pop con cadenitas y pequeños colgantes (estrellas, auriculares y elementos similares). Cristina aprueba probar primero uno transparente y otro con charms, además de «Sin marco». Implementados como presentación temporal en la muestra autónoma; dibujos pendientes de aprobación visual. Guardado del marco por diseño e inclusión en impresión pendientes de concretar. La fabricación y el diseño 3D se dejan como posible evolución, fuera del trabajo actual.
- **[DECIDIDO 21/11, E0026; pendiente de implementar]** El usuario podrá reutilizar cualquiera de sus avatares guardados y elegir cualquiera de ellos para imprimirlo como photocard, aunque no sea su avatar activo. La impresión utilizará el diseño guardado seleccionado. Tamaño, contenido, reverso y formato de descarga quedan pendientes de aprobación; no se consideran decididos los ejemplos propuestos en la conversación.

- **[DECIDIDO]** Cada cuenta conserva varios avatares y varios sellos, y puede recuperarlos y seguir editándolos (D005).
- **[DECIDIDO]** Lo guardado se recupera desde otro navegador o dispositivo: vive en PostgreSQL, asociado a la cuenta (D004).
- Operaciones: crear, listar «mis diseños», abrir, guardar, renombrar, duplicar, eliminar (con confirmación) y, en avatares, **elegir el activo**.
- **[DECIDIDO Q1]** Límite de 20 avatares y 20 sellos por cuenta en la demo.
- **[DECIDIDO Q2]** Eliminar es definitivo, con confirmación clara.

### 2.3 Guardado y ediciones a la vez

- **[DECIDIDO]** «Recuperar la última sesión» = recuperar lo **confirmado como guardado**; no se prometen cambios que no llegaron al servidor (prompt inicial, §4).
- **[DECIDIDO Q3]** Guardado **manual** (botón «Guardar»), con aviso «Tienes cambios sin guardar» si intentas salir del editor.
- **[PROPUESTA]** Cada diseño tiene un número de `version`. Al guardar, el navegador envía la versión que abrió. Si en el servidor ya hay otra más nueva (por ejemplo, lo guardaste desde el móvil), **no se sobrescribe**: se avisa «Este diseño ha cambiado en otro dispositivo» y se ofrece *recargar* o *guardar como copia*. Cumple «nada se sobrescribe en silencio» (VP004).

### 2.4 Propiedad y seguridad

- **[DECIDIDO]** Comprobar autenticación y propiedad en el servidor (prompt inicial, §6).
- **[PROPUESTA]** Todas las consultas filtran por el usuario de la sesión: `WHERE id = $1 AND id_usuario = $2`. Si el diseño no es tuyo, la respuesta es **404** (no 403), para no revelar que existe.
- **[PROPUESTA]** Cada ruta nueva tiene un test que demuestra que **otra cuenta no puede ver, guardar, duplicar, activar ni eliminar** el diseño (VP006).

### 2.5 Colores

- **[DECIDIDO 28/11, D102; hecho en E0115] Paleta única de K-ME:** todos los sitios donde se elige color usan la misma paleta, la de Sello Studio (35 colores) con dos rojos más, **Carmín** (`#b5122e`) y **Rojo coral** (`#ff6f61`): 37 en total, en el mismo orden.
  - **Dónde:** la ropa, los accesorios y el gorro (Colección «K» incluida), Sello Studio y el acento de «Mi ambiente»; y también el pelo, los mechones, los ojos (en su gama «Iris · Paleta K-ME») y el maquillaje, **después de sus tonos naturales**.
  - **Lo que no cambia:** la piel (sus 18 tonos); los fondos y paneles de «Mi ambiente», que siguen claros para que el texto se lea (AA). Los colores de antes siguen valiendo.
  - **La fuente:** `COLORES` de `app/src/catalogos/sello.js`; el editor la repite en `kme.json` y en `kme-ambiente-visual.js` (su muestra se abre sin la app). `tests/paleta-unica.test.js` comprueba que coinciden.

- **[DECIDIDO 19/11]** Los colores se eligen **solo de la paleta que ofrece la app**: muestras de color en botones, nunca escribiendo códigos. **No habrá círculo cromático**, ni en el MVP ni después. Sustituye al círculo cromático (D007, P006) y a la decisión del 18/11 («paleta en el MVP, círculo después»); las decisiones antiguas se conservan en la bitácora.
- **Motivo de la autora:** así la paleta puede crecer, y algunos colores nuevos (por ejemplo, un color de ojos) se podrán **canjear por puntos o monedas** que consiga el fan.
- **[PROPUESTA]** Cada color de la paleta tiene un **nombre** (por ejemplo `rosa-01`) y los diseños guardan ese nombre, no el valor del color. Si se retoca un tono, se actualiza en todos los diseños, igual que las palabras en hangul (§4.2). Además, saber qué color es cada uno es lo que permite, más adelante, marcar cuáles se canjean.
- **[PROPUESTA]** La paleta es un archivo de datos revisable (`app/db/datos/paleta.json`) que una migración carga en una tabla `colores`: nombre, nombre visible («Rosa chicle»), valor del color, capas donde se puede usar y si está activo. El servidor rechaza cualquier color que no esté en la paleta.
- **[PROPUESTA]** En el MVP **todos los colores están disponibles para todos**. Canjear colores por puntos o monedas llega después del MVP, junto con los puntos y recompensas (§5). La tabla `colores` podrá recibir entonces un precio sin cambiar los diseños guardados.
- **[PREGUNTA Q12]** ¿Quién diseña la paleta y cómo se organiza? Propuesta: la paleta definitiva la diseña la autora (como las piezas, Q6). Mientras tanto, el agente usa una provisional con unos 12 colores generales y una lista aparte de unos 6 tonos de piel variados.

### 2.6 Aspecto de la interfaz: «Mi ambiente»

- **[DECIDIDO 21/11, D024; resuelve Q14]** «Mi ambiente» usa **solo la paleta de la app**, como los diseños (§2.5): muestras de color en botones, sin selector cromático libre ni círculo cromático. Sustituye al «selector cromático libre» que E0025 y E0029 dejaban pendiente. La autora lo decide «de momento»: si queda tiempo después del MVP, podrá revisarlo con una decisión nueva.

- **[DECIDIDO 21/11, E0029; implementado en la muestra]** Aplicación visual inmediata y botón «Listo» para cerrar, con explicación visible, cruz de cierre, Escape y clic fuera. «Listo» no indica guardado por cuenta. Paleta visible ampliada y diferenciada: 8 fondos, 10 acentos y 7 paneles. Texto principal, secundario, enlaces y botón de acento comprobados con contraste mínimo 4,5:1 en las 560 combinaciones. Selector cromático libre y persistencia siguen pendientes. *(Sustituido en parte por D024: no habrá selector cromático libre; la persistencia sigue pendiente.)*

- **[DECIDIDO 21/11, E0024]** La dirección visual inicial es un estudio creativo inspirado en photocards y diseño editorial K-pop, con blanco cálido, negro tinta y fucsia. Será la base común del resto de pantallas.
- **[DECIDIDO 02/12, D145, E0156; implementado]** **El editor de avatares empieza en «Rosa humo».** Valores iniciales de «Mi ambiente» (y de «Restaurar estilo K-ME»): fondo general `#D2B8BF` «Rosa humo», tarjetas y paneles `#FFFFFF` «Blanco» y acento `#E83475` «Fucsia K-ME»; el texto oscuro y el de acento se calculan como siempre (AA). Sin imágenes; la misma distribución, tamaños y opciones.
  - **Muestras:** «Rosa humo» se añade a los fondos (se conservan los 8 de antes); «Blanco» sustituye a «Marfil» (`#fffdf9`) en los paneles, y Marfil se sigue aceptando por compatibilidad, como los colores de la primera muestra. Al entrar salen marcadas con su nombre, nunca «Color anterior».
  - **Comportamiento:** sin cambios. Los cambios se aplican al instante y siguen siendo temporales (no se guardan por cuenta: la persistencia de arriba sigue pendiente); «Listo», la cruz, Escape y el clic fuera cierran, y el foco vuelve a «Mi ambiente».
  - **La página del editor:** la zona del título y los márgenes siguen el fondo elegido (`.contenido:has(> .avatar-studio-pagina)` con `var(--ui-background)`, en `avatar-studio.css`); la cabecera y el pie no cambian. La hoja del editor (`kme-muestras.css` y su copia generada) empieza con los mismos valores que el script, para que no se vea el fondo antiguo mientras carga.
  - **Lo que no cambia:** el dibujo del avatar (con su fondo, sobre la tarjeta clara del escenario), las photocards, el PDF, el PNG y la impresión, que tienen sus propios colores. Solo el editor: «Mis avatares» (D144) no cambia.
- **[DECIDIDO 21/11]** Una cuenta sin preferencias empieza con ese aspecto original. Si personaliza la interfaz, las siguientes sesiones recuperan su última configuración guardada; una modificación posterior sustituye a la anterior.
- **[DECIDIDO 21/11]** «Restaurar estilo K-ME» recupera la configuración original y esa restauración también se conserva para sesiones posteriores. No elimina avatares, sellos ni sus colores.
- **[DECIDIDO 21/11]** La personalización es por cuenta y debe mantenerse al cerrar sesión y volver a entrar. Siguiendo el guardado de datos importantes del proyecto, la implementación debe persistirla en la base de datos local de la app; no confundirla con un ajuste temporal del editor autónomo.
- **[PROPUESTA]** Controles de «Mi ambiente»: fondo general, color de acento y fondo de tarjetas/paneles. Se conserva el logotipo, la estructura y la legibilidad. Los elementos personalizables concretos requieren aprobación de Cristina.
- **[PROPUESTA]** Cambios con vista previa inmediata y guardado automático con confirmación visible; si falla, se avisa y no se presenta como guardado. Cargar las preferencias al entrar antes de mostrar la pantalla privada evita un salto de colores.
- **Pendiente de implementar:** antes del código, tests de cuenta sin preferencias, recuperación al volver a entrar, sustitución por el último cambio, restauración persistente y aislamiento entre cuentas. Esta sección documenta requisitos, no acredita guardado implementado.

### 2.7 Dirección artística (D040)

**[DECIDIDO 01/12/2026, D143; E0141] Fans centrado y cierre evidente:** el acceso Fans de la energía abre la lista en una ventana centrada, con Cerrar × siempre visible, Escape y clic en el fondo exterior. Al cerrar, el foco regresa al botón Fans actual. Abrir Fans cierra Detalles; este conserva su desplegable pequeño y añade cierre visible, Escape y clic fuera. La misma lista se actualiza con el servidor sin duplicarse ni cerrar la ventana. Sin JavaScript se conserva el desplegable nativo original. No cambia el significado de aportante ni las reglas de apoyos o recompensas.

**[DECIDIDO 01/12/2026, D140–D142; E0140] Selector e inventario común de iconos:** Elegir iconos incluye pequeños dibujos del catálogo en el fucsia exacto de las comillas, conservando el texto. Mensajes y reacciones ofrecen los mismos 59 dibujos en Connect y Luces que nos unen. Los quince tipos antiguos de reacción y todos los IDs de mensaje se conservan; los demás tipos de reacción usan el ID existente del mensaje. No cambia la base de datos ni los límites de composición/reacción. Las caritas conservan su dibujo completo. En la sala, Esta actuación abre la paleta con 16 iconos de emoción, música y apoyo, sin repetirlos en otros grupos; ocho reacciones prioritarias quedan directas y las restantes se abren en Más reacciones. Connect conserva sus accesos rápidos y el orden del compositor. Los catálogos largos de reacción se agrupan con nombres y desplazamiento interior limitado. La autora autoriza adaptar las dos expectativas antiguas de correspondencia del catálogo, conservando seguridad, IDs, límites y recuentos.

**[DECIDIDO 01/12/2026, D139; E0139] Etiquetas de mensaje y reacciones:** Tu mensaje y Reacciones se destacan con las comillas originales fucsias del logo, sin engrosarlas ni añadir halo. El grupo y la actuación quedan subordinados al título Tu mensaje, conservando su contexto. Reacciones aparece una vez antes de los botones de cada mensaje. El tratamiento elegido para la interacción reserva el cambio de color a los controles reales, con señal equivalente al recibir foco; los títulos son informativos. No se aumenta el tamaño ni se desplazan controles al pasar el ratón.

**[DECIDIDO 01/12/2026, D138; E0137] Dar apoyo desde la energía:** en Luces que nos unen, Dar apoyo abre los tres apoyos y Tu participación en una ventana, sin mantener ese bloque al pie. Se reutilizan sus formularios, estado y reglas; cerrar devuelve al acceso y Sigue en la conversación cierra y lleva al muro. Sin JavaScript se conserva el acceso al bloque original en la página. Primer Encore mantiene su disposición.

**[DECIDIDO 01/12/2026, D136–D137; E0136] Accesos sin repetir y fans junto a la energía:** Primer Encore se conserva en su tarjeta de la portada de Mi escenario. En «Luces que nos unen» se retiran el bloque inferior «Otros encuentros» y su repetición tras completar los apoyos; la vuelta a la portada sigue arriba. No cambia la pantalla de Primer Encore. La lista «Fans que han aportado» se abre mediante un botón con icono y etiqueta «Fans», junto a «Dar apoyo» en la barra de energía, y deja de ocupar un bloque al pie. Conserva diseños, alias, símbolos y la aclaración de que son aportantes, aunque no estén conectados ahora; mantiene su zona de actualización. En encuentros sin sala, la lista conserva su ubicación anterior. La autora autoriza adaptar únicamente la expectativa antigua de enlace repetido en encuentro-continuidad.test.js.

**[DECIDIDO 01/12/2026, D135; E0135] Detalles gráficos pequeños en la sala:** «Actualizar» lleva un icono estático de flechas circulares junto al texto. En la esquina superior derecha de la tarjeta del vídeo se reutilizan los auriculares del catálogo; en la de conversación, el lightstick. Se pintan discretamente en fucsia, con espacio reservado junto a los títulos, sin interceptar clics ni situarse sobre el reproductor. No cambian la organización de D134 ni las acciones de los botones.

**[DECIDIDO 01/12/2026, D134; E0134] Conversación integrada y energía visible en «Luces que nos unen».** Sustituye la colocación del compositor de D133; conserva su fondo, focos, búsqueda y catálogo. La autora señala la separación entre publicar y leer y aprueba agruparlos:

- En escritorio, buscador y energía compacta comparten la fila superior; vídeo y conversación ocupan la siguiente. La energía aparece antes del vídeo, una sola vez, con porcentaje, aportaciones/meta y «Dar apoyo» hacia la sección existente. La ayuda detallada se consulta en «Detalles». En móvil siguen en una columna, con energía antes del vídeo.
- El formulario para publicar está dentro del panel «Conversación de fans», fuera de la zona que se renueva con los mensajes. «Elegir iconos» despliega la paleta compartida; los iconos seleccionados y el contador permanecen visibles al cerrarla, junto a «Publicar». Escape cierra la paleta y devuelve el foco. Sin JavaScript se conservan los cinco desplegables y el envío del formulario.
- La conversación mantiene su desplazamiento interior y sus filtros. Se conservan el destino de cada mensaje, su confirmación al cambiar de actuación con iconos a medias, CSRF, límites y reacciones. La energía sigue aumentando únicamente con los apoyos actuales; los mensajes no otorgan energía, Kpopis ni premios nuevos. Primer Encore mantiene su distribución anterior.

**[DECIDIDO 01/12/2026, D133; E0133] «Luces que nos unen», sala A:** fondo fotográfico ficticio de concierto para representar la energía compartida entre fans, combinado con los mismos dos focos de Mi escenario. Tonos carbón/rosa y tarjetas blancas; el fondo sigue oscuro bajo el público. Se mantiene el título alineado con el contenido y el lema común centrado al pie (D131). La autora aprueba la maqueta y encarga incorporarla al proyecto. **[DECIDIDO 2/12 por la autora; hecho en E0155]** La lista de los 12 grupos (y sus sugerencias en el buscador), toda en mayúsculas, solo por estilo: el catálogo conserva el nombre de cada grupo («aespa», «Stray Kids»), que es el que leen los lectores de pantalla.

- Búsqueda autocompletable solo en los doce grupos actuales: sugerencias al escribir o enfocar, con ratón, flechas, Enter y Escape; acceso «Ver los 12 grupos». Las primeras seis sugerencias son tres grupos masculinos y tres femeninos; al explorar se conservan los doce, incluidos BTS, Stray Kids y ENHYPEN. La búsqueda GET y sus enlaces siguen disponibles sin JavaScript. No se contrata ningún servicio de búsqueda ni se incorpora búsqueda abierta en YouTube.
- En escritorio, vídeo y conversación comparten fila y terminan a la misma altura; los mensajes se desplazan dentro de su panel. «¿Qué te hace sentir esta actuación?» ocupa todo el ancho justo debajo, para eliminar el hueco lateral señalado por la autora. En móvil se conserva una columna. Se mantienen los campos, CSRF, filtros, avisos de destino del mensaje y reglas actuales de participación.
- Hoja específica `encuentro-sala.css`, solo en la sala con conversación. Fondo en dos WebP (escritorio desde 601 px y móvil hasta 600), con caché de siete días; el PNG aprobado se conserva fuera de public. Los focos se reutilizan desde los recursos de Mi escenario. Navegación, reproductor oficial y pie compartidos. El catálogo conserva sus doce vídeos e identificadores: ampliar vídeos o añadir reproducción encadenada queda fuera de este encargo.

**[DECIDIDO 01/12/2026, D132; E0132] Navegación y perfil estables:** las cinco pestañas conservan su posición al cambiar la activa, pasar el ratón o pulsarlas; las comillas y el halo usan espacio reservado constante y no invaden botones vecinos. Se mantienen materiales, iconos, comillas y foco de teclado. Se reserva el espacio del canal de scroll y, en Mi K-ME, los huecos de la lupa desde el primer pintado para que al prepararla no bajen el avatar ni el sello. La ayuda pendiente sigue oculta y fuera de la lectura accesible. El contenido de Mi K-ME se sube reduciendo el aire superior, sin cambiar la disposición ni el tamaño de las creaciones. Sustituye la elevación de las pestañas de D096 y actualiza el espaciado de D128 y el aire de D129.

**[DECIDIDO 01/12/2026, D131; E0131] Lema unificado en los pies:** todas las pantallas con pie utilizan «Sin fan no hay idol.» con las comillas de marca, texto blanco grande (28 px en escritorio y 24 en móvil), sin cursiva y sobre franja oscura de bordes degradados. El componente está en `_pie.ejs` y la presentación común en `estilos.css`; Mi escenario reutiliza ese pie. El acceso conserva su variante sobre la fotografía; Crear cuenta conserva el lema junto al logo sin repetirlo al pie. No cambia la composición ni las funciones de las pantallas.

- **[DECIDIDO 22/11, D040]** La autora encuentra el entorno demasiado sobrio. En su conversación con ChatGPT aprueba tres direcciones («y esto ok»):

  | Dirección | Dónde se usa |
  |---|---|
  | **Mi rincón fan** | Base del editor y de «Mi K-ME»: photocards superpuestas, etiquetas, cinta y pequeños trazos propios. |
  | **Mi escenario** | Eventos y entrega de premios: luz suave, ondas y el objeto como protagonista. |
  | **Mi álbum vivo** | «Mis tesoros»: bolsillos transparentes, recuerdos con fecha y páginas de colección. |

  Se combinan el rincón fan y el álbum, y el escenario se reserva para los eventos.
- **[DECIDIDO 22/11, D040]** Aprueba además:
  - un estuche de fan o un álbum abierto en lugar de una caja genérica de tesoros;
  - que el objeto y su historia sean los protagonistas;
  - profundidad suave: papeles superpuestos, sombra ligera y transparencias;
  - la firma visual de K-ME: rayitas fucsias, estrellas, subrayados gestuales y etiquetas;
  - respuestas breves al tocar (levantar un poco una photocard, iluminar un objeto, previsualizar cómo queda puesto), mostrando directamente el estado final si se pide reducir el movimiento;
  - un estado vacío cuidado.
- **[DECIDIDO 22/11, D040]** Se pueden **mezclar acabados reales y vectoriales, frescos y artísticos o sobrios**, con criterio: no todo tiene que ser vectorial. Se mantienen la paleta, el logo original y la legibilidad (contraste AA).
- **[DECIDIDO 23/11, D047]** Para sellos, la autora elige **de momento el mockup A+C, «Fuerza con orden»**: distribución y lectura de A (creación grande a la izquierda y edición agrupada a la derecha), con pinceladas, papel rasgado y trama editorial de A y C. El sello conserva el protagonismo; los controles quedan en superficies limpias. Este tratamiento debe ser **coherente en todas las pantallas**: familia tipográfica, navegación, botones, foco, contraste y recursos gráficos comunes, adaptando la intensidad a cada función. No convierte las otras composiciones concretas de los mockups en diseños aprobados ni cambia la paleta, los logos o el contenido del sello.
- **[DECIDIDO 23/11, D048]** Tras ver la implementación, la autora rechaza el collage detrás de los sellos porque dificulta distinguirlos. Miniaturas, vista previa y zona de marca del estado vacío quedan sobre una superficie limpia. La identidad se expresa en cabeceras, tipografía, subrayados, botones y detalles exteriores de las tarjetas. Este criterio corrige la colocación de recursos de D047; se mantienen su orden de lectura y la coherencia entre pantallas.
- **[DECIDIDO 23/11, D050]** La autora propone colocar el collage en el fondo general de Mis sellos, con tarjetas algo más pequeñas por encima. Se admite en los huecos y márgenes de la colección; las tarjetas son blancas y opacas y la vista previa del editor conserva su superficie limpia. Amplía D048 sin volver a decorar directamente el área de cada creación.
- **[DECIDIDO 24/11, D067] Dirección que explorar: collage editorial** de ilustración, fotografía y materiales táctiles.
  - **Avatares:** conservan su estilo ilustrado. Se añaden **como opciones** ojos de apariencia fotográfica, tejidos y fragmentos fotográficos en prendas y accesorios, sin quitar ninguna opción.
  - **Extensión:** se lleva con coherencia a la interfaz, los escenarios y las recompensas. Los materiales se usan de forma selectiva, y los controles y los textos quedan sobre superficies legibles (D048, D050).
  - **Logos:** los originales, con sus trazos exactos. La conexión con el collage se hace con sus soportes y aplicaciones.
  - **Referencias:** las imágenes exploratorias de ChatGPT orientan la dirección artística; no son piezas preparadas ni integradas.
  - **[DECIDIDO 24/11, E0075] Alcance antes de congelar:**
    - **Hecho:** una prueba pequeña en la interfaz, con materiales dibujados en código y sin fotos: el cartel de «Mi escenario» y HANGUL LIVE (grano de papel, cinta lavanda y borde rasgado) y las recompensas (el tesoro como foto de marco blanco con cinta fucsia; desde E0096, D082). Variables y bloques «Collage editorial» en `identidad.css` y `escenario.css`; grano en `public/img/collage/`.
    - **Opciones del avatar:** prendas, accesorios y ojos nuevos con detalle fotográfico, sin cambiar los actuales. Las piezas las prepara la autora con ChatGPT, con licencia clara y sin personas reales. Entran antes de congelar solo si llegan el jueves 26.
    - **[DECIDIDO 25/11, D069; hecho en E0079] Lote collage 01:**
      - **Piezas:** la falda con bolsillos de tela (tres ids, uno por cuerpo, como las demás prendas con piernas) y el lightstick de estudio (un id con `indicePorCuerpo`, `miniatura` propia y `zona: "mano"`).
      - **Texturas:** PNG incrustados en el SVG, de 20 KiB y 256 px por lado como mucho.
      - **Ids:** el renderizador antepone el id de cada dibujo a los ids «collage-…».
      - **Vista previa del sello:** la filtra `app/public/js/svg-seguro.js`, que admite solo esos PNG.
      - **Recorte del rostro:** deja fuera los accesorios de la mano.
      - **Detalles:** `editor-avatar/editor-avatar/propuestas-collage/lote-01/INTEGRADO.md`.
      - **[DECIDIDO 26/11, D083; hecho en E0098] Lightstick de estudio · encendido:**
        - **Qué es:** una pieza nueva, `collage-lightstick-estudio-encendido`, al lado del lightstick de siempre, que no cambia.
        - **Mismos datos que el de siempre:** colección, zona y ranura de la mano, colocación por cuerpo y miniatura.
        - **La luz:** fija, con dos degradados (núcleo y halo) y un reflejo, dentro del SVG.
        - **Precio:** gratis, sin canje.
        - **Detalles:** `propuestas-collage/lightstick-encendido/INTEGRADO.md`.
    - **[DECIDIDO 25/11, D070; hecho en E0080] Lotes collage 02 y 03:**
      - **Gorro de punto:** accesorio con su propio color, el campo nuevo `colorGorro` de la receta (paleta de la ropa, lavanda por defecto). Las recetas anteriores se completan solas.
      - **Top Destello:** el halter con lentejuelas, tres ids por cuerpo, con `ropa.colorArriba`.
      - **Sin canje:** no hay precio ni tienda. La disponibilidad provisional del top está pendiente.
      - **Detalles:** `propuestas-collage/lote-02/INTEGRADO.md`.
    - **[DECIDIDO 25/11, D072; hecho en E0081] Lote collage 04:** la Chaqueta Denim Collage. Son tres ids por cuerpo sobre la silueta de Denim Layer, que no cambia, con el color de arriba y el vaquero del lote 01. No hay canje, y su disponibilidad provisional está pendiente, como la del top.
    - **[DECIDIDO 25/11, D073; hecho en E0082] Lote collage 05, alternativa MVP:** la falda con botas de piel negras. Son tres ids por cuerpo de ropa inferior, con `ropa.colorAbajo`, y las botas cumplen las reglas del calzado (y ≤ 432, `data-parte="calzado"`). El selector de calzado independiente queda para después del 1/12, junto con D071.
    - **[DECIDIDO 25/11, D074; hecho en E0083] Colección «K» y canje de Kpopis** (supera D063 en el canje):
      - **La pestaña:** «Colección «K»» en K-ME Studio, resaltada y abierta al cargar. Las piezas especiales están solo ahí; las de canje que no son tuyas no se pueden poner (desde D107 se ven «por canjear»).
      - **El canje:** el botón «Canjear Kpopis» lleva a `GET /studio/coleccion-k`, con precio, vista previa (no gasta) y «Canjear» (`POST /studio/coleccion-k/canjear`, con CSRF). Es una transacción con la cuenta bloqueada, sin cobrar dos veces y sin saldo negativo.
      - **Datos:** migración 010 (gastos en `kpopis_movimientos` y `piezas_usuario`).
      - **Al guardar un avatar:** el servidor rechaza una pieza de canje que no es tuya (403).
      - **Piezas de canje:** el Top Destello y la Chaqueta Denim Collage, a 20 Kpopis (`src/catalogos/canje.js`).
      - **[DECIDIDO 28/11, D101; hecho en E0115] Dos canjes de 5 Kpopis** (entrega de ChatGPT): **Pin Mi Luz** (en el pecho) y **Pulsera Primera Fila** (en la muñeca), los primeros del catálogo, para probar un canje con lo que da un repaso. Su propia colección («collage-mi-luz»), fuera de Spotlight (que no tiene canje). Precio solo del servidor.
      - **[DECIDIDO, D101] Tras canjear:** «Ya es tuyo», «Ya es tuya» o «Ya son tuyos» según la pieza, y «Usar en Avatar Studio». **Si te falta saldo:** «¿Te faltan Kpopis?», con lo que la cuenta todavía puede ganar hoy (una clase nueva, 20 Kpopis; un repaso, 5 Kpopis, una vez al día por clase; si ya lo cobró todo, que mañana podrá repasar) y «Ir a Mi escenario». No promete lo que ya no se puede cobrar.
      - **[DECIDIDO 28/11, D103; hecho en E0115] Un color propio por accesorio de Colección «K»:** la receta gana `coloresAccesorio` (un color de la paleta única por pieza; vacío, se ve como siempre). Se cambia solo la zona principal (el fucsia de la tela, la estrella o la luz), al dibujar y sin tocar los archivos (`coloresPropios` en `kme.json`); las piezas que son una foto (el Pin y la Pulsera) se tiñen con un filtro solo en lo rosado. En el panel, «Color de *pieza*» por cada pieza puesta: pintar una no cambia las demás. El servidor valida la misma regla (`coloresAccesorioValidos`). El gorro sigue con su `colorGorro`.
      - **[DECIDIDO 29/11, D107; hecho en E0115, sin commit] Colección «K» con todas las piezas en el editor** (encargo de la autora, T068):
        - **Lo que no tienes, «por canjear»:** en su apartado (y en el de su colección, si tiene título), detrás de lo que puedes ponerte: una tarjeta con el dibujo a todo color (la ropa, en su color de muestra, el de la página de canje), el nombre y el precio. No es un botón: verla no la pone, y guardar una pieza que no es tuya sigue dando 403.
        - **Con saldo:** «Canjear», un enlace a esa pieza en la página de canje (`/studio/coleccion-k?volver=<tu avatar>#pieza-<familia>`), que llega a ella y la marca en fucsia; canjear se hace allí, como siempre. **Sin saldo:** «Te faltan *N* Kpopis» y «Cómo conseguir Kpopis» (a Mi escenario).
        - **Volver a tu avatar:** la página de canje recuerda de dónde vienes (`volver`, en la URL y en el formulario de canjear): «← Volver a tu avatar» y «Usar en Avatar Studio» te devuelven a él. Solo admite `/studio/avatares/nuevo` o `/studio/avatares/<número>` (`volverValido`); cualquier otra dirección se ignora.
        - **Datos:** la página del editor lleva `data-canje` (`datosParaEditor`: el saldo y, de cada familia bloqueada, nombre, precio y color de muestra); el editor recibe las opciones `canje`, `urlGanar` y `volver`. Los precios y las reglas del canje no cambian.
        - **Tests:** app `tests/coleccion-k-editor.test.js`; editor `tests/coleccion-k-pendientes.test.js` y, cambiada con permiso de la autora, la prueba 1 de `tests/coleccion-k.test.js`.
      - **Presentación:** un avatar nuevo empieza con el avatar de `src/catalogos/presentacion.js`. **[DECIDIDO 30/11, D125; hecho en E0123, sin commit]** Es la Base 01 del editor (moño, auriculares de estrella, camiseta con estrella y falda negra) con los ojos «Dulces» de iris realista, el guiño derecho y el iris en Azul eléctrico (#2457d6). Antes (E0083) llevaba el gorro de punto y la falda con botas. Desde el mismo día, esos ojos van en la Base 01 del catálogo (`kme.json`), así que «Restaurar base» lleva al mismo avatar, y la presentación es la Base 01 tal cual.
    - **[DECIDIDO 25/11, D075; hecho en E0086] Colección Encore:** seis familias especiales de canje, solo en Colección «K» (`collage-encore`). Notas de integración en `editor-avatar/editor-avatar/propuestas-collage/encore/INTEGRADO.md`.
      - **Ropa:** Chaqueta Cristal Stage y Falda Satén Encore, una por cuerpo, con los colores de la ropa.
      - **Accesorios** (sin color propio): Pendientes Cometa (ranura `orejas`), Brazalete Fanchant (`muneca`), Bolso Encore con Rizo (`bolso`, una sola pieza) y Lazo Satén Stage (en la ranura del `pin`, porque se pisan). Orden de capas: gorro, orejas, auriculares, gafas, pin, bolso, muñeca, mano.
      - **Variantes:** `indicePorRostro` (los pendientes, con una copia para el rostro ovalado) e `indiceSinPerfilIntegrado` (el brazalete sobre la camiseta integrada).
      - **Rostro:** el recorte del rostro solo lleva los accesorios de la cabeza.
      - **[PREGUNTA]** Los precios propuestos (25, 20, 10, 10, 30 y 10 Kpopis), sin confirmar.
      - **[DECIDIDO 25/11, D076]** El filtro de la vista previa del sello admite 16 imágenes por dibujo (lo más cargado del catálogo llega a 12); un test avisa si un lote nuevo lo supera.
      - **[PROPUESTA]** El lote 07 (iris fotográfico), guardado sin integrar.
    - **[DECIDIDO 25/11, D078] COLECCIÓN K · SPOTLIGHT** (el lote 06 de ChatGPT, que llegó como «Encore»; Encore queda para D075).
      - **Lema [DECIDIDO 25/11]:** «Brilla en tu propio escenario». Se ve en la pestaña «K», en un apartado propio, bajo el título «COLECCIÓN K · SPOTLIGHT» y antes de sus piezas (E0091). Título y lema van en `colecciones` del catálogo.
      - **[PROPUESTA, D077; en el probador desde E0088]** Sus piezas distintas de las de Encore, en Colección «K» sin canje ni precio: Chaqueta Cristal Spotlight, Falda Satén Spotlight, Pendientes Cometa Spotlight, Pulseras Fanchant (ranura `muneca`), Pines Fan Signal (ranura nueva `pecho`), Bolso Spotlight con photocard, Bolso Spotlight con photocard y Rizo (Rizo nunca suelto) y Lazo Satén Spotlight.
      - **Técnico:** colección `collage-spotlight`. Los ids y los archivos conservan `collage-k06-` (compatibilidad). `retitular` cambia al dibujar los títulos internos antiguos de sus SVG por el nombre visible.
      - **Miniaturas:** las faldas Encore y Spotlight enseñan solo la falda.
      - **Notas:** `propuestas-collage/spotlight/INTEGRADO.md`.
    - **[DECIDIDO 25/11, D071; hecho en E0084] Varios accesorios a la vez:** todos combinables, en un orden fijo de capas.
      - **Receta:** `accesorio` es el último elegido y `accesoriosExtra`, la lista de los demás (`[]` por defecto). Un avatar con uno solo se guarda igual que antes; no hace falta migración.
      - **Catálogo:** `ranurasAccesorio` fija el orden de dibujo (gorro, auriculares, gafas, pin, mano) y cada accesorio declara su `ranura`. Dos de la misma ranura no van a la vez: el nuevo sustituye al anterior. Un accesorio nuevo tiene que traer su ranura.
      - **Regla común:** `accesoriosExtraValidos` (`kme-receta.js`), para el editor y el servidor: ids distintos del catálogo, sin «ninguno» ni el principal, solo si hay principal, uno por ranura.
      - **En el editor:** cada accesorio se pone y se quita pulsándolo; «Sin accesorio» los quita todos.
      - **Rostro:** el recorte del rostro quita solo los accesorios de la mano.
  - **Notas técnicas:**
    - para imprimir y descargar, la fotografía tiene que ir dentro del SVG;
    - la vista previa del sello rechaza hoy `<image>`;
    - cada opción nueva del avatar pasa por el catálogo y por `kme-receta.js`.
- **Límites:**
  - es una dirección, no un diseño cerrado;
  - llevarla al resto de pantallas depende de que a la autora le guste el resultado concreto;
  - no aprueba cada forma de los lightsticks de las láminas, ni autoriza rehacer ahora todas las pantallas;
  - D036 y D037 (registro y logo de las páginas de entrada) siguen vigentes.
- **[PROPUESTA de ChatGPT, pendiente]** Revisión de coherencia entre la app y el editor (`editor-avatar/editor-avatar/propuestas-tesoros/REVISION_Y_PROPUESTA.md`, §1):
  - el fondo cálido del editor como base común;
  - una sola familia de botones;
  - un contorno de foco común;
  - textos sin género (por ejemplo, «Bienvenida» en «Mi K-ME»).
- **[PENDIENTE, T030] Contraste:**
  - El botón principal actual (blanco sobre el fucsia `#e83475`) da **4,05:1**, por debajo de AA para texto normal (4,5:1); Claude lo comprueba también y le sale 4,06:1.
  - Negro sobre ese fucsia da 5,18:1, y blanco sobre el fucsia oscuro `#b9235a`, 6,09:1.
  - El borde de los campos (`#e4dde0` sobre blanco) da 1,34:1.
  - D047 permite aplicar la familia de controles común: en E0063 se usan botones principales oscuros con texto blanco, pestañas fucsias con texto negro y bordes de campos `#6e737b`. Contrastes calculados: 17,40:1, 5,18:1 y 4,77:1, respectivamente. La revisión visual y de foco en navegador de esta versión sigue pendiente; los resultados anteriores describen la versión previa.
  - **[DECIDIDO 24/11, D053]** La autora elige texto **negro sobre el fucsia**, salvo que el diseño de la interfaz pida otra cosa. El arreglo de E0063 ya lo cumple; falta comprobarlo en el navegador.
- **[DECIDIDO 29/11, D110] Nueva fecha: la presentación es el jueves 3 de diciembre de 2026.** Las funcionalidades se cierran el martes 1; el miércoles 2, revisión completa, capturas de respaldo y ensayo. Sustituye la fecha de D054 (abajo, como historia).
- **[DECIDIDO 24/11, D054]** Plan hasta la presentación del **1 de diciembre de 2026**:
  - primero, la demo de principio a fin: cuenta, Avatar Studio, sello con su avatar, imagen de perfil, Connect con el diseño de cada fan e impresión;
  - retos, monedas, eventos y lightsticks, si da tiempo; si no, se presentan como ideas de futuro.
- **[PROPUESTA, P029]** Guion de la demo y plan B (`docs/GUION_DEMO.md`): el recorrido de unos 10 minutos y el plan B por niveles (capturas, el editor sin servidor, vídeo del ensayo). Las capturas las genera `privado/plan-b/capturas-plan-b.mjs`, fuera de Git, después de congelar. Pendiente de la autora.
- **[DECIDIDO 26/11, D082] Dirección visual de los tesoros y los recuerdos**, trabajada por la autora con ChatGPT y aprobada como referencia:
  - **Color y materiales:** blanco, negro y fucsia siguen uniendo la identidad. Los tesoros y los recuerdos pueden llevar lila, turquesa, dorado, plata, acabados irisados y purpurina localizada, según la experiencia de la que vienen.
  - **Sin niveles:** el color y los materiales no indican rarezas, niveles ni categorías superiores.
  - **Recuerdo, no compra:** se entiende como un recuerdo obtenido por participar, sin aspecto de tienda ni de entrada a un evento.
  - **Legibilidad:** los textos y los estados son HTML accesible y van sobre fondo limpio. El objeto es su SVG original.
  - **La maqueta de ChatGPT** es dirección artística, no un recurso.
  - **Primera aplicación, hecha en E0096 (Luz Hangul 001 en «Mis tesoros»):**
    - el SVG original, sobre un soporte de papel lila con grano, un brillo detrás del objeto, una cinta de plata irisada y purpurina alrededor;
    - el nombre, el origen, la fecha y «Conseguido» (solo en los tesoros de la cuenta), sobre blanco;
    - una cuadrícula de 220 px o más por columna, y la tarjeta en horizontal en el móvil.
    - Todo en CSS con el grano que ya existía; sustituye al marco blanco con cinta fucsia de E0075.
  - **Luz Hangul 001 encendida (E0097), con la referencia más reciente** (`privado/entrega-chatgpt-tesoros-luz/`, en el ordenador de la autora y fuera de Git):
    - **La luz:** fija, sin parpadeo, en capas de adorno colocadas con las medidas del dibujo (bola en 80, 70, radio 44; `tests/tesoros.test.js`). Detrás, un halo rosa y lila sobre el papel; dentro de la bola, blanco en el centro, rosa hacia el borde y un reflejo blanco curvo.
    - **Sin brillo:** ni el mango, ni la tarjeta, ni los textos.
    - **La tarjeta:** en horizontal (soporte a la izquierda, datos a la derecha), con esquina fucsia, esquina de lámina irisada rasgada y purpurina abajo.
    - **Los datos:** la clase en mayúsculas, el nombre, «Conseguido el» con la fecha en que se ganó (a petición de la autora) y «Origen:».
  - **[PENDIENTE de la autora, T054]** Dos texturas opcionales de ChatGPT, para un acabado más real de la purpurina y de la lámina irisada.

### 2.8 Tipografía común (D100)

- **[DECIDIDO 28/11, D100; hecho en E0114] Una sola familia** para navegación, textos, formularios, ayudas, estados y controles en toda K-ME, también en el editor de avatar: la de siempre de la app (la letra del sistema) con los respaldos del hangul (`--kme-fuente`). Sin fuentes nuevas ni servicios externos. Los controles heredan la letra de la página.
- **[DECIDIDO, D100] Una escala compartida**, del móvil al ordenador: título de página (de 2 a 3 rem, el mismo en todas las pantallas, también en los Studios), de sección, de tarjeta, texto, ayudas (0,85 rem), etiquetas (0,8 rem, el mínimo para texto de la interfaz) y botones (`--kme-t-…`). La app (`estilos.css`) y el editor (`kme-muestras.css`, que se abre también sin la app) repiten los mismos valores; un test lo comprueba. **[DECIDIDO 30/11, D127] Única excepción:** «Entrar en K-ME» en el ordenador, a 3,5 rem (56 px), como en su referencia aprobada (en el móvil, el tamaño común).
- **[DECIDIDO, D100] Botones especiales:** pueden variar el peso, la inclinación, las mayúsculas o un acento controlado, nunca la familia.
- **[DECIDIDO, D100] La letra manuscrita**, solo en los adornos del editor («muy tú.» y «Aquí se viene a crear.»): Segoe Print, Bradley Hand o, si no hay ninguna, la común; nunca Comic Sans ni `cursive`. «Empieza por aquí», que es una instrucción, va con la letra común. *Desde D128 (E0128), en la app el título «Hazlo muy tú.» va encima del editor, con la letra de todos los títulos; la muestra autónoma del editor conserva su manuscrita.*
- **[DECIDIDO 30/11, D128] Los títulos de las pantallas interiores**, con una sola regla (§5.2, junto a las pestañas).
- **[DECIDIDO, D100] Las creaciones no cambian:** el hangul y el alias de los sellos, el PDF de la photocard, el logo y los dibujos conservan su letra.
- **Letra grande:** con la letra al 200 % en el móvil (o en pantallas de menos de 352 px), consultas en `em` reordenan lo que no cabe (el alias de la cabecera, las publicaciones de Connect, el compositor, las pestañas de los Studios), para que ningún texto se corte ni se pise.
- **[DECIDIDO 29/11, D109; hecho en E0116, sin commit] Letra grande en Mi escenario, HANGUL LIVE, los encuentros y el editor:** el número del setlist, encima del título; la cabecera de Mi escenario crece (sin overflow oculto) y su título se parte antes que cortarse; menos relleno en tarjetas y carteles; las palabras largas (lecturas como «annyeonghaseyo», traducciones, opciones) se parten; en el editor, la estrella del título dentro de la pantalla y «Ver detalles» debajo del dibujo. **Cada ajuste, en la hoja de su componente** (el tamaño del número del setlist, en `escenario.css`; `ambiente-kme.css` solo le da el color) y **sin `!important`**. Tests en `tests/letra-grande.test.js`.

---

## 3. Avatar Studio

- **[DECIDIDO]** Avatares por capas, con expresiones y accesorios; varios diseños, editar, duplicar y elegir uno activo; eliminar con confirmación (prompt inicial, §3).

### 3.1 Capas

**[DECIDIDO Q4]** Capas del avatar, de atrás hacia delante:

| Orden | Capa | ¿Obligatoria? | ¿Color elegible? |
|---|---|---|---|
| 1 | Fondo | No | Sí |
| 2 | Cuerpo y tono de piel | Sí | Sí |
| 3 | Ropa | No | Sí |
| 4 | Cara (forma) | Sí | Sigue al tono de piel |
| 5 | Ojos | Sí | Sí (iris) |
| 6 | Boca | Sí | No |
| 7 | Pelo | No | Sí |
| 8 | Accesorios (gafas, lazos, lightstick…) | No, varios a la vez | Sí |

### 3.2 Expresiones

- **[DECIDIDO Q5]** Una expresión es la combinación de ojos y boca que eliges al diseñar: cada avatar guarda una. Más adelante se podrá ampliar a varias expresiones por avatar (útil para las «publicaciones emocionales» de Connect, P003) sin rehacer lo guardado. Como el usuario puede guardar varios avatares, ya puede tener uno por estado de ánimo.

### 3.3 Piezas gráficas

- **[DECIDIDO 21/11, E0031]** Cristina elige el brazo 01 («Cilindro corto») de la lámina de seis alternativas: forma corta, robusta y redondeada, sin separar dedos. Aplicado a las 12 prendas superiores de las tres tallas; rostro y resto del personaje no se sustituyen por los de la lámina. Pulseras y anillos son posibilidades comentadas, no nuevos accesorios aprobados para implementar en esta sesión.

- **[DECIDIDO 21/11, E0030]** Cuerpos chibi con cabeza proporcionalmente grande, formas suaves y expresivas, evitando el aspecto geométrico rígido. Cristina solicita revisar también la ropa para adaptarla. Primera revisión implementada en los 24 SVG de cuerpos y prendas utilizados por el catálogo: hombros, brazos, caderas, bajos y calzado redondeados; parte inferior más compacta. Se conservan las tres tallas, las uniones y los colores independientes. La referencia aportada orienta la naturalidad y proporciones; no se copia. Dibujo concreto pendiente de aprobación visual.

- **[DECIDIDO Q6]** Las piezas finales las diseña la autora. Mientras tanto, el agente usa **piezas provisionales sencillas** (formas geométricas en SVG) para construir y probar todo; se sustituyen por las definitivas sin tocar los diseños guardados (gracias a §2.1).
- **[PROPUESTA]** Las piezas son archivos SVG en `app/public/img/piezas/<capa>/`, y el catálogo (id, capa, archivo, si admite color) está en una tabla `piezas` cargada por una migración. Tamaño común del lienzo: 512 × 512.

### 3.4 Avatar del perfil y avatar de cada publicación (resuelve la discrepancia T006)

La bitácora recogía dos ideas que chocaban: F02 decía que al cambiar el avatar se actualizara en tus publicaciones; F01 proponía conservar las publicaciones antiguas tal como eran.

**[DECIDIDO Q7]** Se distinguen dos cosas:

- **Avatar del perfil** (el «activo»): es tu identidad en la interfaz de la app (cabecera, «Mi K-ME», tu perfil). Siempre se ve el actual.
- **Avatar de la publicación**: al publicar, el usuario elige qué diseño acompaña a esa publicación. Puede ser cualquiera de sus avatares o sellos guardados, o uno que crea en ese momento. Si no elige nada, se usa el avatar del perfil.
- Cuando el usuario **elige** un diseño para una publicación, se guarda **una copia** en la publicación: si después edita o elimina ese diseño, la publicación no cambia.

**[DECIDIDO Q11, 18/11]** Si **no elige** nada, la publicación guarda una **copia del avatar del perfil que tenía en ese momento**, y esa copia ya no cambia (opción B). Si mañana cambias el avatar del perfil, las publicaciones antiguas siguen como estaban. Así, toda publicación guarda siempre su propia copia del diseño, lo haya elegido el fan o no.

Palabras de la autora: «la publicación mostrará el diseño de avatar que quiera el usuario en ese momento (podrá crear uno en ese mismo instante si no es complejo de hacer así programáticamente, o seleccionar uno de los que tenga creados anteriormente); en el caso de que no seleccione ninguno se mostrará por defecto el que tenga seleccionado para su perfil en esa sesión».

**[PROPUESTA]** «Crear uno en ese mismo instante» solo si no complica mucho: por ejemplo, un botón «Crear un avatar nuevo» que abre Avatar Studio y, al guardar, vuelve a la publicación con ese diseño elegido. Si no cabe en el MVP, se deja para después.

### 3.5 Base de datos (propuesta)

```sql
-- 003_piezas.sql
CREATE TABLE piezas (
  id            TEXT PRIMARY KEY,            -- 'pelo-corto-01'
  capa          TEXT NOT NULL,               -- 'pelo'
  archivo       TEXT NOT NULL,               -- 'piezas/pelo/pelo-corto-01.svg'
  admite_color  BOOLEAN NOT NULL DEFAULT true,
  activa        BOOLEAN NOT NULL DEFAULT true -- retirar una pieza sin romper diseños
);

-- 004_avatares.sql
CREATE TABLE avatares (
  id             BIGSERIAL PRIMARY KEY,
  id_usuario     BIGINT NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  nombre         VARCHAR(40) NOT NULL,
  composicion    JSONB NOT NULL,
  version        INTEGER NOT NULL DEFAULT 1,
  creado_en      TIMESTAMPTZ NOT NULL DEFAULT now(),
  actualizado_en TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX avatares_usuario ON avatares (id_usuario);
ALTER TABLE usuarios ADD COLUMN id_avatar_activo BIGINT REFERENCES avatares(id) ON DELETE SET NULL;
```

Ejemplo de `composicion`:

```json
{
  "cuerpo":     { "pieza": "cuerpo-01", "color": "piel-03" },
  "ojos":       { "pieza": "ojos-redondos-02", "color": "azul-02" },
  "boca":       { "pieza": "boca-sonrisa-01" },
  "pelo":       { "pieza": "pelo-corto-01", "color": "rosa-01" },
  "accesorios": [ { "pieza": "lazo-01", "color": "blanco" } ]
}
```

### 3.6 Rutas (propuesta, todas privadas y con CSRF en los POST)

| Método y ruta | Qué hace |
|---|---|
| `GET /studio/avatares` | Mis avatares, con el activo marcado |
| `GET /studio/avatares/nuevo` | Editor vacío |
| `POST /studio/avatares` | Crea uno nuevo y abre su editor |
| `GET /studio/avatares/:id` | Abre el editor con ese avatar |
| `POST /studio/avatares/:id` | Guarda (comprueba `version`) |
| `POST /studio/avatares/:id/duplicar` | Crea una copia «Copia de …» |
| `POST /studio/avatares/:id/activar` | Lo elige como avatar activo |
| `GET /studio/avatares/:id/eliminar` | Pide confirmación |
| `POST /studio/avatares/:id/eliminar` | Elimina (si era el activo, la cuenta se queda sin activo) |

**[HECHO 23/11, D052, E0067] Así ha quedado en el servidor (contrato v1 con ChatGPT):**
- **Tabla `avatares`** (migración `006_avatares.sql`, nueva): `id`, `id_usuario`, `nombre` (de 1 a 40 caracteres), `composicion` (la receta, JSONB), `version`, `creado_en` y `actualizado_en`. La imagen de perfil (D044) va en otra migración, la 007 (D055, §4.3). No hay `…/activar`: se usa `POST /perfil/avatar`.
- **Receta:** el objeto del editor (claves de `editor-avatar/editor-avatar/datos/kme.json` → `porDefecto`), como mucho 8 KB. El servidor la completa con `normalizarAvatar` del editor y la **valida** campo a campo:
  - las piezas, con el catálogo;
  - los colores, en hexadecimal y del catálogo;
  - las otras 7 opciones (grosores, acabado y mechones del pelo, fondo y dos campos antiguos de maquillaje), con la lista exacta de `js/kme-receta.js` (`valoresPermitidos`), la única fuente de verdad del editor y del servidor (24/11, T037). Antes se usaba un formato provisional que aceptaba valores inventados.

  No sustituye a la tabla de piezas de §3.5: el catálogo es el del editor.
- **Páginas:** `GET /studio/avatares` («Mis avatares»), `GET /studio/avatares/nuevo` y `GET /studio/avatares/:id`. El editor lo monta `app/public/js/avatar-studio.js` en `#avatar-studio`.
- **[DECIDIDO 30/11, D123; hecho en E0123, sin commit; falta la revisión de la autora, T077] «Mis avatares» con el diseño aprobado** (las referencias de la autora, `h-avatar-principal` y `h-avatar-gestion`):
  - **Cabecera:** la fotografía `material-unificado.png`, copiada tal cual a `app/public/img/mis-avatares/` (una sola escena, como fondo de CSS), con «AVATAR STUDIO · TU IDENTIDAD FAN», «Mis avatares» y «Tu estilo. Tus versiones. Muy tú.» sobre su zona despejada.
  - **Un avatar cada vez,** grande y entero, sobre fondo limpio, sin miniaturas. Lo elige el servidor (`?avatar=<id>`, solo de la cuenta; si no, el más reciente). Se cambia con el selector por nombre o con «anterior» y «siguiente», con su posición («2 de 3»): con JavaScript, sin recargar (se trae la misma página y se cambian sus zonas, así todas las acciones llegan con el id nuevo); sin JavaScript, con «Ver» y enlaces. Con uno solo, sin selector ni flechas; sin ninguno, el estado vacío. Mirar un avatar no cambia el del perfil.
  - **Nombre y acciones:** «Nombre del avatar» con las ideas «Look de concierto», «Día de comeback», «Mi luz» y «A mi manera» (solo rellenan el campo) y «Guardar nombre»; «Abrir avatar», «Usar en mi perfil» o «En tu perfil», «Imprimir y llevar contigo», «Duplicar» (enseña la copia) y «Borrar», plegado, con su confirmación.
  - **Cambiar el nombre:** `POST /studio/avatares/:id/nombre` (sesión, CSRF, `nombre` y `version`; formulario o JSON) cambia **solo el nombre** (de 1 a 40 caracteres), sube la versión y no toca la receta, la fecha (el avatar no cambia de sitio) ni el alias. El mismo nombre no es un cambio. Con una versión antigua, 409: no pisa el cambio, enseña el nombre actual y conserva lo escrito. Un nombre sin guardar se avisa, y se pregunta antes de cambiar de avatar o de salir.
  - **«Gestionar colección»:** un `<dialog>` nativo (modal, con el foco dentro, Escape, «Cancelar» y «×»; el foco vuelve al botón), con los nombres y sus casillas (ninguna marcada, sin dibujos), «En tu perfil» en el del perfil, el recuento, «Borrar los seleccionados» (desactivado sin selección) y «Borrar todos». Lleva a la confirmación de siempre (D058): elegir no borra. Sin JavaScript se ve abierto al final de la página.
  - Estilos en `public/css/mis-avatares.css`; script en `public/js/mis-avatares.js`.
- **[DECIDIDO 1/12, D144; hecho en E0152; falta la revisión de la autora, T087] «Mis avatares» en su funda de photocard** (encargo de la autora con la referencia «I» de ChatGPT, `avatar-studio-entrega-claude-01dic`, fuera del proyecto; sustituye la cabecera con fotografía de D123, que se guarda sin usar):
  - **Fuera,** el vestuario K-pop entregado (chaqueta, auriculares, lazos, bolso), con un velo que baja su contraste. **La funda,** de PVC transparente con el borde fino y sellado (nueve cortes: el centro transparente y el ancho fijo) y una anilla pequeña con estrella. **Dentro,** solo el fondo limpio carbón/burdeos/rosa. La decoración no recibe clics ni tapa textos; nada se sale de lado.
  - **Recursos:** ocho WebP tal cual en `public/img/mis-avatares/ambiente-photocard/` (cuatro para el ordenador, desde 761 px, y cuatro para el móvil; solo se descargan los del ancho), con 7 días de caché; los PNG originales, en `app/assets/mis-avatares/`.
  - **Título y lema,** en blanco dentro de la funda (excepción de esta pantalla a D128). **Barra** en dos cápsulas: elegir avatar, flechas y contador; «Gestionar colección» y «Crear un avatar».
  - **El avatar,** grande y entero a la izquierda, en una tarjeta de altura natural: unos 480 px con altura de sobra (un 20 % más que antes) y, en portátiles, según la altura de la ventana (entre 320 y 440 px), para ver «Abrir avatar» y buena parte del avatar sin bajar.
  - **El panel,** con un solo título visible, «Tu avatar»: «Abrir avatar» primero (con el lápiz), el nombre con sus ideas y «Guardar nombre», «Usar en mi perfil» o «En tu perfil», «Imprimir y llevar contigo», «Duplicar» y «Borrar» plegado; sin «Tu versión fan», «Nombre y acciones» ni «Con este avatar» visibles.
  - **Móvil:** una columna, la decoración más sencilla, el selector compacto (su etiqueta, para los lectores de pantalla) y «Gestionar» y «Crear» en una fila.
  - Las funciones, rutas, campos, ids, versiones, límite de 20, perfil, impresión, duplicar, borrar y la gestión no cambian. Tests en `tests/mis-avatares-funda.test.js`.
- **[HECHO 24/11, T037, E0071; falta revisarlo en el navegador, T040] El editor dentro de la app:**
  - es el editor aprobado entero (el marcado de `kme-muestras.html` y sus módulos de `/editor/js/`), con «Mi ambiente» (D059);
  - se le añaden el nombre («Mi avatar» por defecto, D059) y «Guardar»;
  - si otro dispositivo lo guardó antes, no se sobrescribe y se ofrece «Guardar como copia»;
  - al llegar al límite de 20, se eligen allí mismo los avatares que se borran (D058);
  - el navegador pregunta antes de salir con cambios sin guardar;
  - el marco no se guarda de momento (D059);
  - los estilos aprobados se usan en una copia generada y limitada al editor (`scripts/css-para-app.mjs` → `/editor/css/kme-muestras-app.css`).
- **[HECHO 24/11, D058, E0071] Borrar varios o todos:** `POST /studio/avatares/borrar` y `POST /studio/sellos/borrar`, con `ids` y `confirmar`.
  - Sin confirmar, enseñan una página con el número y los nombres.
  - En JSON (el editor), siempre con `confirmar: true`; responden `{ borrados }`.
  - Solo se borra lo de la propia cuenta.
- **Rutas JSON** (`Accept` o cuerpo JSON, con `_csrf` en el cuerpo):
  - listar y leer;
  - `POST /studio/avatares` (201);
  - `POST /studio/avatares/:id` con `version` (200, o 409 con la versión del servidor, sin sobrescribir);
  - `…/duplicar` (201) y `…/eliminar` (200; también por formulario, que vuelve a «Mis avatares»).

  Errores como `{ error }`: 400, 401 sin sesión, 403 sin CSRF, 404 si es de otra cuenta, 409 en el límite de 20 y 413.
- **El editor se sirve desde su carpeta:** solo `/editor/js`, `/editor/css`, `/editor/datos`, `/editor/assets` y `/editor/vendor`.
- **Dibujo en Node:** `services/avatarCatalogo.js` usa `Catalogo` y `svgDelAvatar` del editor, sin fondo y con ids únicos. Con encuadre, usa el recorte y las capas de `ENCUADRES` (§4.1).
- **Tests:** `tests/avatar-receta.test.js` y `tests/avatares.test.js`.

---

## 4. Sello Studio

- **[DECIDIDO]** Crear y conservar varios sellos, recuperarlos y seguir editándolos (prompt inicial, §3).
- **[DECIDIDO]** Separar el **logo de K-ME** (la marca) del **sello personal** que diseña cada fan. El usuario nunca edita la marca: crea su propio sello con la misma estructura.

### 4.0 Los logos de K-ME (aclaración de la autora, 16/11/2026; nombres corregidos el 18/11/2026)

En la entrega de marca, los archivos de Connect se llamaban «general» y eso confundía. **[DECIDIDO 18/11]** Se han renombrado a «connect» en la carpeta descomprimida, actualizando sus referencias internas (LEEME, `COMPROBAR-LOGOS.html`, `integracion-web.html`, `site.webmanifest`). El zip `K-ME-logos-revisados-v1.1.zip` conserva los nombres de la entrega original.

| Logo | Cómo es | Archivos originales (en `K-ME-logos-revisados-v1.1/`) | En la app (`app/public/img/`) | Uso |
|---|---|---|---|---|
| **Logo general de K-ME** | Rectángulo vertical de esquinas redondeadas con «K», carita y «ME» | `02-sello-Studio/K-ME-Studio.*`, `03-web/K-ME-Studio.*`, `icono-Studio-*.png`, `favicon-Studio.ico` | `logo-kme.svg`, `favicon-kme.ico` | La marca de K-ME, la cabecera de toda la app y la **estructura de los sellos personales** |
| **Logo de K-ME Connect** | El mismo rectángulo dentro de un círculo con trazos rosas | `01-logo-connect/K-ME-connect.*`, `03-web/K-ME-connect.*`, `icono-connect-*.png`, `favicon-connect.ico` | `logo-connect.svg`, cuando existan páginas de Connect | La parte social: muro, publicaciones, retos… |

- Esto completa la decisión D012 de la bitácora y resuelve T014: la cabecera y el favicon de la app usan el logo general.
- En la app, cada gráfico de marca se copia con un nombre claro (`logo-…`, `favicon-…`) y solo cuando una página lo usa.
- **[DECIDIDO]** Nada de hangul inventado: solo palabras de un catálogo comprobado (P008).

### 4.1 Cómo es un sello personal

**[DECIDIDO 22/11, D041; amplía Q8 y sustituye en parte Q9 y las zonas propuestas en v1.1]** Contenido del sello (hecho en E0057):

- **Tres composiciones:** solo una **palabra en hangul**; palabra + **su avatar**; o solo su avatar. Nunca vacío: si no lleva palabra ni avatar, no se guarda («El sello necesita una palabra o un avatar.»). Es **una** palabra del catálogo comprobado (§4.2), no dos.
- **Alias opcional:** en cualquier composición, el fan muestra u oculta su **alias público**. Nunca el usuario privado (D020).
- **Sin texto libre dentro del sello:** no hay nombre personal ni ningún otro texto escrito por el fan. El servidor ignora cualquier campo de texto que llegue.
- **Ayuda fuera del sello:** la lectura y el significado de la palabra se muestran en el editor, junto al sello, nunca dentro.
- **Marco:** el del logo general, rectángulo vertical de esquinas redondeadas con su proporción (88,5 × 126,8; en la app, 354 × 507) y su grosor de borde. No se cambia.
- **Colores** del marco, el fondo, el hangul, el alias y cada adorno, con **muestras** de la paleta del sello (§2.5): primero los tres del logo original (Negro K-ME `#000000`, Blanco K-ME `#FFFFFF` y Fucsia K-ME `#E83475`, el mismo tono que el «Fucsia» del editor) y después los otros 23 colores de la ropa del editor de avatar, con sus nombres. Son 26; el fan nunca escribe códigos. El sello empieza con los colores del logo. **(D046, 22 y 23/11)** Entre los del logo y los de la ropa van 9 colores vivos:
  - rojo `#e2231a` y amarillo `#ffd000`;
  - de los acentos de «Mi ambiente»: verde, naranja (allí, «Mandarina»), amarillo pop, lima, turquesa, azul eléctrico y orquídea.

  En total, **35**.
- **Avisos de contraste:** si el marco, la palabra, el alias o un adorno se distinguen poco del fondo, el editor lo avisa (umbrales: 2:1 para el marco, 3:1 para la palabra y los adornos, 4,5:1 para el alias). Avisa, pero deja guardar.
- **Adornos:** hasta 3, cada uno de su color, en una franja propia: acompañan sin tapar la palabra ni el avatar. Reutilizan los 9 dibujos de las reacciones de Connect, en una lista aparte. La autora aprobó añadir estrella, nota musical y rayitas del logo «de momento». **Hecho:** ChatGPT los dibujó en `app/public/img/sello/motivos/` (E0058) y están en el catálogo (E0060): 12 adornos. Su dibujo concreto está pendiente de la aprobación visual de la autora.
- **Avatar, dos encuadres del mismo avatar guardado:** **solo rostro** (cara, pelo y accesorios de la cabeza) y **cuerpo entero** (con ropa y accesorios). Se elige entre los avatares guardados de la propia cuenta y se dibuja sin deformarlo, con sus colores. Recortes del lienzo del editor (400 × 480), **medidos por ChatGPT** con todo el catálogo del editor (E0058, V066) y en el catálogo desde E0060:
  - rostro: `25 -5 350 370`, y solo las capas de la cabeza (pelo, cabeza, maquillaje, ojos, cejas, boca y accesorio), para que con el pelo largo no se vea la ropa;
  - cuerpo entero: `25 -5 350 450`, con todas las capas.

  Los dos dejan al menos 8 de margen sobre lo más lejos que llega el dibujo, centrados en x = 200. No cortan nada, pero el avatar sale algo pequeño (V071): pendiente de la aprobación visual de la autora, con la propuesta P025 de ajustar el recorte a cada avatar. *Recortes anteriores (E0057), sustituidos porque cortaban el pelo largo y los bordes: cuerpo `60 0 280 450` y rostro `55 8 290 300`. El recorte «solo la cabeza» del editor (`60 40 280 280`) cortaba el pelo por arriba.*
- **Distribución automática:** el sello se reparte de arriba abajo como el logo (la «K», la carita y «ME»): la zona principal, la franja de adornos y el alias. Lo que no está deja su sitio a la zona principal.
  - Solo palabra: el hangul llena la zona principal, en fila o en columna (una sílaba debajo de otra), lo que lo haga más grande.
  - Solo avatar: el avatar llena la zona principal.
  - Palabra + avatar: la palabra va arriba, en fila, y el avatar debajo. Una palabra corta ocupa menos alto y deja más sitio al avatar; una larga ocupa todo el ancho y conserva un tamaño legible.
  - Siempre hay margen dentro del marco, nada se solapa, el avatar no se deforma y nada queda diminuto: el hangul mide al menos 56 de 354 de ancho, y el avatar, al menos el 45 % del alto interior.
  - El control «Más palabra ↔ Más avatar» fue una **propuesta de ChatGPT**, sin aprobar: no está hecho.
- **[PENDIENTE] Avatar en el sello:** Avatar Studio todavía no guarda avatares en la app (falta la tabla `avatares`, §3.5). Hasta entonces, el editor dice «Todavía no tienes avatares guardados» y el servidor rechaza cualquier avatar. El sello nunca usa un avatar de muestra. La estructura está preparada:
  - la receta guarda una **copia** del avatar elegido (`origen`, `encuadre`, `copia`), así que editar o borrar después el avatar original no cambia ni rompe el sello;
  - al volver a guardar, «el avatar que ya lleva este sello» conserva esa copia.

  Falta: (1) la tabla y el guardado de avatares por cuenta; (2) dibujar un avatar en el servidor a partir de su receta. *Corrección de E0058:* el dibujador del editor (`Catalogo` y `svgDelAvatar`, en `editor-avatar/editor-avatar/js/`) **sí funciona en Node** si se precarga el catálogo desde el disco; solo `cargarCatalogo` y el PNG necesitan el navegador. Dentro del sello se dibuja con `conFondo: false` y con ids únicos. La receta del avatar se valida en el servidor, porque `normalizarAvatar` no valida. (3) Los recortes ya están medidos (ver arriba).

**[DECIDIDO Q8, 16/11]** El sello personal toma la **estructura del logo general de K-ME** (§4.0): el mismo **rectángulo vertical de esquinas redondeadas**. La forma del marco no se cambia. El usuario personaliza lo que lleva dentro *(lista original; desde D041, sin nombre personal y con una sola palabra, avatar opcional y alias opcional)*:

- **palabras en hangul** elegidas del catálogo (§4.2);
- **su nombre** *(sustituido por D041: no hay nombre personal)*;
- **motivos decorativos** elegidos de un catálogo de la app;
- **los colores** que quiera para cada elemento.

**[PROPUESTA de v1.1, sustituida por la distribución automática de D041]** Zonas del sello, imitando cómo está construido el logo (arriba la «K», en medio la carita y abajo «ME»):

| Zona | En el logo | En el sello personal |
|---|---|---|
| Arriba | La «K» grande | 1 o 2 palabras del catálogo, **en hangul** |
| Centro | La carita con las mejillas «//» | Motivos decorativos del catálogo (corazón, estrellas, lightstick, mejillas…), hasta 3 |
| Abajo | «ME» | El alias público o el nombre personal (ver Q9); nunca el usuario con el que se entra (D020) |
| Marco y fondo | Borde negro, interior blanco | Colores elegibles para el borde, el fondo y cada elemento |

**[PROPUESTA]** Los motivos decorativos son piezas SVG de un catálogo, como las del avatar (§3.3): las diseña la autora y, mientras tanto, se usan provisionales. Más adelante se podría añadir la opción de poner uno de tus avatares en el centro. *(D041: el avatar ya forma parte del contenido del sello, con dos encuadres.)*

**[DECIDIDO Q9, 16/11; sustituido en parte por D041 el 22/11]** Además del alias (el alias público, D020), el sello puede llevar un **nombre personal**. Aparte de ese nombre, no hay más texto libre: las palabras salen del catálogo. *Desde D041: no hay nombre personal; solo el alias, que se muestra u oculta.*

**[PROPUESTA, sin efecto desde D041: ya no hay nombre personal]** Límites del nombre personal, porque es el único texto que escribe el usuario y se verá cuando comparta el sello:

- de 2 a 15 caracteres, solo letras (incluidas tildes y ñ), espacios y guion;
- se escapa siempre al dibujarlo (nunca se interpreta como código);
- una lista corta de palabras no permitidas (insultos);
- aviso en el editor: «Pon tu nombre o un apodo, sin apellidos».

El nombre se muestra **tal como lo escribe el usuario** (en letras latinas). No se traduce ni se transcribe automáticamente al hangul: una transcripción automática de nombres puede salir mal, y solo se muestra hangul comprobado.

**[DECIDIDO 02/12, D148; hecho en E0158] «Mis sellos» definitivo y el botón «Imprimir y llevar contigo»** (la autora, con ChatGPT; entrega `sellos-entrega-claude-02dic`, fuera del proyecto). La misma colección y el mismo orden; sin cambios de funciones.
- **Fondo:** rosa humo hacia carbón/burdeos con el fragmento del bolso y un sello de K-ME en su funda de photocard, anclado abajo con su proporción (no se estira con muchas filas); una franja reservada bajo la última fila (170 px; 160 en el móvil) deja la funda entera con 0, 1, 4, 8 o 20 sellos. Una sola imagen por ancho (`public/img/mis-sellos/ambiente/`, la del móvil hasta 600 px), 7 días de caché y color de respaldo `#503440`. El PNG original, en `app/assets/mis-sellos/`. Sustituye al collage y al lavanda de antes.
- **Presentación:** el título en blanco; la franja de la frase, más compacta; el contador y el borrado, más juntos; en cada tarjeta, nombres y acciones centrados (la casilla de «Elegir para borrar», a la izquierda); cuatro columnas a lo ancho, dos en la tableta, una en el móvil (un solo sello no se estira). «Borrar todos», secundario de peligro (fondo claro, borde y texto granates), con su confirmación de siempre.
- **«Imprimir y llevar contigo»:** en los sellos, el mismo botón secundario que en «Mis avatares» (fondo blanco, tinta, el icono de impresora con corazón entero a 18 px, 44 px de alto, rosa suave al pasar el ratón, sin moverse). Su HTML, su destino y su nombre accesible no cambian. Los enlaces «Más formas de imprimir…» de los editores y la página `/studio/imprimir` tampoco.
- **Archivos y tests:** `mis-sellos.css` (solo la lista), `selloController`, `app.js` (caché), y fuera de `ambiente-kme.css` e `identidad.css` lo que reponía el ambiente anterior; tests en `tests/mis-sellos-ambiente.test.js`.

**[DECIDIDO 29/11, D119; hecho en E0119, sin commit] «Imprimir y llevar contigo»** (`/studio/imprimir`): la impresión de las creaciones, reunida, desde «Mis avatares» y «Mis sellos» (cada creación lleva su enlace y llega elegida). Se elige cualquier avatar y cualquier sello de la cuenta (el servidor lo comprueba). Dos apartados:

- **Photocards** («Imprime tu avatar o tu sello en formato tarjeta para llevarlo en tu portaphotocard, junto a tus idols»): las opciones de siempre, **sin cambios**, con las mismas funciones y el mismo resultado (comprobado byte a byte): del avatar, «Imprimir avatar» (tamaño libre) y las photocards PDF de 55 × 85 y 54 × 86 mm; del sello, «Imprimir», «Photocard 55 × 85 mm (PDF)» y «Descargar PNG». El sello no gana los tamaños del avatar. Las de Avatar Studio y Sello Studio siguen donde estaban.
- **Diseños para otros productos** («Prepara tu avatar, tu sello o ambos para imprimirlos en una camiseta, una tote bag o una taza»): solo avatar, solo sello o los dos. **[DECIDIDO 29/11, D121; hecho en E0120] Con los dos, siempre uno al lado del otro,** con la misma altura y sobre la misma línea de base horizontal; la separación depende del producto (camiseta, 16 % de la altura; tote bag, 12 %; taza, 40 %), y se elige cuál va primero (el avatar, por defecto, o el sello). *Sustituye la composición vertical de camiseta y tote bag de D119.* **[DECIDIDO 29/11, D122; hecho en E0121] Otra opción: uno encima del otro** («Con los dos, ¿cómo van?»: «Uno al lado del otro», por defecto, o «Uno encima del otro»), con el mismo ancho y centrados en el mismo eje, la separación según el producto (camiseta, 12 % del ancho; tote bag, 10 %) y eligiendo cuál va arriba. **Solo si el soporte lo permite:** en la taza no (unos 7,6 cm de alto): allí siempre uno al lado del otro, y la página lo explica. La pregunta del orden dice «¿Cuál va a la izquierda?» o «¿Cuál va arriba?»; el nombre del archivo, «…-avatar-sobre-sello-…» o «…-sello-sobre-avatar-…». Un **ejemplo orientativo** sobre el producto (SVG propio) y el **PNG del diseño**: desde el dibujo original (vectorial), entero, centrado, sin deformar, con margen, fondo transparente (el del sello se conserva), sin el producto ni la interfaz, a 300 ppp (camiseta, 3000 px en el lado largo; tote bag, 2700; taza, 900 de alto), con sus píxeles y centímetros a la vista y un nombre de archivo comprensible. Si el diseño lleva texturas de foto pequeñas que se agrandan más de 2 veces, la página lo avisa. «Descarga tu diseño y consulta con tu imprenta el tamaño y el formato que necesita.»
- **Nada se compra:** sin pagos, carrito, pedidos ni envíos (la compra integrada es una propuesta de «TÚ DECIDES», D120).

**[DECIDIDO 30/11, D124; hecho en E0123, sin commit] Tres destinos, con tamaño y resolución** (encargo de la autora del 30/11). Arriba, tres enlaces a los apartados; cada uno dice su destino:
- **A · Para tu portaphotocard — Photocards:** las de siempre, con sus medidas y sus píxeles a 300 ppp como información (55 × 85 mm · 650 × 1004 px; 54 × 86 mm · 638 × 1016 px) y «Imprime los PDF al 100 %, sin ajustar a la página». **Corregido:** «Imprimir avatar» abre de verdad el diálogo de impresión. Antes solo abría el dibujo en otra pestaña: esperaba el aviso `load` de esa pestaña después de `document.open()`, y en Chrome no llega nunca. Ahora se imprime cuando el documento y sus imágenes están listos, y al imprimir o cancelar la pestaña se cierra. Si el navegador bloquea la ventana, lo dice y propone el PDF. El PNG del sello lleva ya en el archivo sus 300 ppp (antes solo lo decía el mensaje).
- **B · En tu impresora — Impresión libre en casa:** una creación (avatar o sello), al **ancho en cm** que se escriba (de 2 a 18 cm, hasta 25 cm de alto, para un folio con márgenes; 10 por defecto), con la **proporción bloqueada** (el alto sale solo). «Imprimir» abre el **diálogo de impresión del navegador** (`window.print()`, en la misma página, sin ventanas nuevas) con una hoja que solo lleva la creación, a esa medida en cm, con márgenes de página a 0 y uno propio de 12 mm. La impresora, el papel, la orientación, la escala y la calidad se eligen en el diálogo; la ayuda pide imprimir al 100 %. «Descargar PNG», a **300 ppp (por defecto) o 150**, con los píxeles a la vista antes de descargar (píxeles = cm / 2,54 × ppp). La resolución es la del archivo, no la de la impresora.
- **C · Para una imprenta — Diseños para otros productos:** lo de siempre (D119, D121, D122) y, además, el **tamaño del diseño en cm** (el lado largo; en la taza, el alto) y la **resolución del archivo** (300 o 150 ppp). Se parte de los valores de siempre: 3000 px (25,4 cm), 2700 px (22,9 cm) y 900 px de alto (7,6 cm), a 300 ppp. Límites: camiseta, de 5 a 40 cm; tote bag, de 5 a 38; taza, de 3 a 10. Cambian la escala, nunca la composición. Al cambiar de producto, el tamaño vuelve al de partida. «Más ppp no mejoran una textura de foto pequeña». Mientras se recompone, no se descarga nada, y nunca un diseño anterior.
- **El PNG:** su resolución (`pHYs`) se añade si falta y se cambia en su sitio si es otra (nunca dos), con su CRC; los píxeles no se tocan (`public/js/png-ppp.js`).
- **Desde los editores:** Avatar Studio y Sello Studio, con una creación guardada, enlazan a esta página con ella elegida («Más formas de imprimir…», con lo último que se guardó).

**[DECIDIDO 02/12, D154; hecho en E0162, sin commit] Más sencilla** (encargo de la autora del 2/12). Sustituye la presentación de D124, con las mismas funciones:
- **Tres accesos** con icono y nombre, en una fila: **Photocards** (tarjeta), **A tu medida** (impresora; el apartado B) y **Para productos** (camiseta; el C). Se ve solo el elegido (el fucsia lo destaca); de entrada, Photocards, salvo `?apartado=` o un enlace con `#impresion-libre` o `#otros-productos`. Al cambiar, lo elegido en cada apartado se conserva.
- **Menos texto y recuadros:** una sola introducción («Prepara tus creaciones para imprimirlas donde quieras.»); solo los selectores de creación que necesita lo elegido; disposición y orden, solo con los dos juntos. Las medidas de los botones y las explicaciones largas, en «Detalles del archivo» y «Cómo imprimir»; a la vista, las medidas finales, los errores, los estados y «al 100 %».
- **Desde los editores:** el botón principal «Imprimir y llevar contigo →», con el icono de impresora, y debajo «Photocards, a tu medida y productos. Usa la última versión guardada.». En Avatar Studio, a la vista sin abrir «Imprimir y descargar»; en Sello Studio, junto a sus botones de impresión. Sin guardar, explica que hay que guardar la creación (no la guarda ni descarta nada).

**[DECIDIDO 29/11, D115–D117; hecho en E0117, sin commit] Ayudas del editor del sello** (las tres, a petición de la autora):

- **Ir a Avatar Studio y volver (D115):** sin avatares, «Crea uno en Avatar Studio» lleva al editor de avatares con la vuelta a este sello (`?volver=/studio/sellos/nuevo` o `/studio/sellos/<id>`; Avatar Studio solo acepta esas dos formas). Allí, «← Volver a tu sello»; al guardar el avatar, «Ya puedes volver a tu sello.». El sello a medias se guarda **en el navegador** (`localStorage`, una comodidad: lo que cuenta es lo guardado en la cuenta), de esa cuenta y de ese sello, con solo los campos del sello, durante un día y para recuperarlo una vez. Por eso el enlace ya no provoca la pregunta del navegador «¿Salir del sitio?». Al volver (con el enlace, con «Atrás» o abriendo otra vez ese sello), se recupera como «cambios sin guardar», con «Hemos recuperado tu sello a medias» y el avatar nuevo en la lista.
- **«Sello guardado» y «Usar en mi perfil» (D116):** al guardar, el editor vuelve justo al bloque «Sello guardado en «Mis sellos».», junto al botón, con «Usar en mi perfil» (el mismo `POST /perfil/sello`, que lleva a Mi K-ME) o «En tu perfil», y «Ver «Mis sellos»». Se esconde mientras haya cambios sin guardar, porque lo que se pone en el perfil es lo guardado.
- **Adornos con su dibujo y su nombre (D117):** con JavaScript, cada lista de adornos se cambia por un desplegable como el de los colores, con una casilla por adorno: primero su dibujo y al lado su nombre. Se envía lo mismo (`motivo1`…`motivo3`). Sin JavaScript, la lista de siempre.

### 4.2 Catálogo de palabras en hangul

**[DECIDIDO Q10]** Es una lista corta de palabras **propuesta por la autora**, preparada con ayuda de IA y **comprobada** para que la traducción sea correcta.

**[DECIDIDO 22/11, D043; hecho en E0057]** Catálogo de **36 palabras** en `app/src/catalogos/hangul.js`, en cuatro grupos: emociones y sentimientos, música y escenario, idols y fans, y símbolos. La autora aprueba la lista en español que propone el asistente y pide: «usa solo lo que esté bien comprobado como correcto». Por eso solo entra una palabra con **su propia entrada** en un diccionario del Instituto Nacional de la Lengua Coreana (NIKL):
- **B**, el Diccionario Básico de Coreano, con traducción al español (https://krdict.korean.go.kr/spa), que da el significado en español: 32 palabras.
- **U**, Urimalsaem, el diccionario abierto (https://opendict.korean.go.kr), para palabras de fans como 설렘, 응원법 (fanchant), 포카 (photocard) y 팬심: 4 palabras. Da la definición en coreano, y el significado en español es una traducción del asistente, señalada en el archivo.

Cada palabra lleva su hangul, la lectura con la romanización oficial (a partir de la pronunciación del diccionario), su significado, la entrada (con el número de homónimo si lo hay), el enlace comprobado el 22/11/2026 y «validada por la autora». Si una palabra tiene otro significado (팬 también es «sartén»), lleva un aviso.

Quedan **fuera**:
- 응원봉 (lightstick), que no está en ningún diccionario;
- 화이팅, porque la forma oficial es 파이팅, que sí está;
- 사랑해, 고마워 y 보고 싶어, porque son formas conjugadas sin entrada propia.

Una persona que hable coreano no lo ha revisado todavía. El catálogo es un **archivo, no una tabla** (elección A de la autora, como en Connect): el sello guarda solo el id de la palabra. Si un día se quiere añadir palabras desde una pantalla de la app, se pasa a una tabla sin perder nada. Tests en `app/tests/catalogo-hangul.test.js`.

**[PROPUESTA]** Cómo comprobar cada palabra. La IA ayuda a preparar la lista, pero **no basta como única fuente**, porque se puede equivocar con seguridad:

1. La autora elige la palabra en español (por ejemplo, «amistad»).
2. La IA propone el hangul (우정), la romanización (ujeong) y una explicación de uso.
3. Se contrasta en un diccionario de referencia, como el diccionario coreano-español de Naver o el del Instituto Nacional de la Lengua Coreana, y si es posible con una persona que hable coreano.
4. Solo si coinciden, la palabra entra en el catálogo, con la fuente anotada.

**[PROPUESTA, sustituida por D043: el catálogo es `app/src/catalogos/hangul.js`, sin tabla]** El catálogo es un archivo de datos revisable (`app/db/datos/palabras_hangul.json`) que una migración carga en la base de datos. El agente **nunca** añade ni cambia palabras por su cuenta *(esto sigue vigente)*.

### 4.3 Base de datos y rutas, explicado

**Tabla `sellos`.** Es como un cajón donde se guardan los sellos de todos los usuarios. Cada fila es un sello y tiene las mismas columnas que un avatar: quién es su dueño (`id_usuario`), su nombre («Mi sello de verano»), su receta (`composicion`: qué imagen, qué nombre, qué palabras y qué colores) y su número de `version`. La diferencia es que no hay «sello activo»: el avatar activo existe porque es tu cara en la app, y los sellos son creaciones que usas cuando quieras.

**Tabla `palabras_hangul`.** Es el catálogo: una fila por palabra comprobada.

| Columna | Ejemplo | Para qué |
|---|---|---|
| `id` | `amistad` | Identificador; es lo que guarda el sello |
| `hangul` | 우정 | Lo que se dibuja en el sello |
| `romanizacion` | ujeong | Para que el fan sepa leerla |
| `significado` | amistad | Lo que ve el usuario al elegir |
| `fuente` | Diccionario Naver, 2026-11-20 | Dónde se comprobó |
| `validada_por` / `validada_en` | autora / 2026-11-20 | Quién la dio por buena y cuándo |

El sello **no** guarda el hangul copiado, sino el `id` de la palabra. Así, si se corrige una palabra del catálogo, se corrige en todos los sellos.

**Rutas.** Son las direcciones que el navegador pide al servidor. Funcionan igual que las de los avatares (§3.6), cambiando `avatares` por `sellos`: `GET /studio/sellos` (mis sellos), `GET /studio/sellos/nuevo`, `POST /studio/sellos` (crear), `GET /studio/sellos/:id` (abrir), `POST /studio/sellos/:id` (guardar), `…/duplicar` y `…/eliminar`. No hay `…/activar`, porque no hay sello activo. *(D044 cambia esto: el sello podrá ser la imagen de perfil; ver más abajo.)*

**[HECHO 22/11, E0057] Así ha quedado (D041):**

- **Tabla `sellos`** (migración `005_sellos.sql`, tabla nueva que no cambia datos existentes): `id`, `id_usuario` (la cuenta; si se borra la cuenta, se borran sus sellos), `nombre` (de 1 a 40 caracteres, para encontrarlo en «Mis sellos»; **no** se dibuja en el sello), `composicion` (la receta, JSONB), `version`, `creado_en` y `actualizado_en`.
- **Receta** (`composicion`), solo con ids de los catálogos `src/catalogos/sello.js` y `hangul.js`:

  ```json
  {
    "borde": "negro",
    "fondo": "blanco",
    "palabra": { "id": "amistad", "color": "fucsia" },
    "avatar": null,
    "alias": { "visible": true, "color": "negro" },
    "motivos": [{ "id": "corazon", "color": "fucsia" }],
    "distribucion": "automatica"
  }
  ```

  Con avatar, `"avatar": { "origen": "<id del avatar>", "encuadre": "rostro" | "cuerpo", "copia": { …receta del avatar… } }`. La receta no copia el texto del alias: se dibuja con el alias actual de la cuenta (ver Q13).
- **Rutas:** las siete de arriba, más `GET /studio/sellos/vista-previa`, que devuelve solo el dibujo del sello con lo elegido, sin guardar, para un script que lo actualice sin recargar. Ese script va en `app/public/js/`, zona de ChatGPT, y está **pendiente**. Sin JavaScript, el botón «Ver cómo queda» (`accion=vista`) vuelve a pintar el editor con lo elegido, sin guardar. **Hecho (E0058–E0060):**
  - si se pide JSON, la ruta responde `{ svg, avisos, ayuda }`, o `{ error }` con 400 (Claude, test 19b);
  - `app/public/js/sello.js` (ChatGPT) actualiza el sello, los avisos y la ayuda sin recargar, avisa de los cambios sin guardar y oculta «Ver cómo queda». Si no le llega JSON (por ejemplo, con la sesión caducada), envía el formulario normal. Comprobado en Edge (V071).
- **Reglas** (`services/selloService.js`):
  - el servidor valida cada id antes de guardar;
  - si la versión no es la que se abrió, responde 409 «Este sello ha cambiado en otro dispositivo…» y ofrece «Guardar como copia» o volver a abrirlo;
  - límite de 20 sellos por cuenta (409), contado con la cuenta bloqueada para que dos pestañas no lo superen;
  - el sello de otra cuenta da 404;
  - tras un error, el editor conserva lo elegido.
- **Dibujo:**
  - `services/selloDibujo.js` reparte el espacio y calcula los avisos de contraste;
  - `views/_sello.ejs` pinta el SVG, con el alias y los textos escapados.
  - Fuente del hangul: la del sistema (Malgun Gothic en Windows, Apple SD Gothic Neo en Apple, Noto Sans KR). No se ha añadido ninguna fuente web.
- **Tests:**
  - `tests/sello-dibujo.test.js`: la distribución, con todas las combinaciones, y los avisos;
  - `tests/sello-receta.test.js`: la receta y la copia del avatar;
  - `tests/sellos.test.js`: las pantallas, incluida la prueba de «otra cuenta no puede».

**[DECIDIDO 22/11, D044; pendiente de implementar]** El fan elige su **imagen de perfil**: un avatar, un sello o los dos. Se verá en la cabecera, en «Mi K-ME» y junto a sus publicaciones de Connect. Sustituye a «no hay sello activo». Cada publicación guardará su copia del diseño (Q7, Q11).

**[DECIDIDO 24/11, D055; HECHO en el servidor, E0069]** La imagen de perfil se guarda como **referencia**, no como copia: el perfil enseña siempre la versión actual.
- **Datos:** dos columnas en `usuarios`, `id_avatar_perfil` e `id_sello_perfil` (migración `007_perfil.sql`), con clave foránea, que pueden ir vacías y con `ON DELETE SET NULL`: si se borra ese avatar o ese sello, el perfil se queda sin él.
- **Propiedad:** la consulta que elige comprueba que el avatar o el sello son de la cuenta; si no, 404 («Ese avatar no existe.» / «Ese sello no existe.»).
- **Rutas:** `POST /perfil/avatar` (campo `avatar`) y `POST /perfil/sello` (campo `sello`), con sesión y CSRF. El id elige; vacío, quita. Las dos vuelven a «Mi K-ME».
- **Dónde se ve (24/11, a propuesta del asistente):**
  - cabecera: la cara del avatar o, si solo hay sello, el sello; sin imagen de perfil, queda como antes; **[DECIDIDO 24/11, D068]** desde E0077, una zona propia de foto de perfil, en un marco como el del logo, que lleva a «Tu imagen de perfil» en Mi K-ME; sin imagen, el marco vacío con la inicial del alias, que invita a elegirla;
  - «Mi K-ME»: los dos, con «Quitar»;
  - «Mis avatares» y «Mis sellos»: «Usar en mi perfil», y «En tu perfil» en el elegido.
- El tamaño y el sitio son diseño (ChatGPT): se pueden cambiar sin tocar el servidor. Tests en `tests/perfil.test.js`.

**[DECIDIDO 22/11, D045; hecho en E0074]** El sello se podrá **imprimir**, a tamaño photocard 55 × 85 mm como el avatar, y **descargar** en PDF y en PNG. Para el PDF se copiará a la app el generador del editor (`kme-impresion.js`), sin tocar la carpeta de ChatGPT.

- **Dónde:** en el editor del sello, debajo de la vista previa, con lo que se ve en ella (aunque no esté guardado). Necesita JavaScript; sin él, un aviso.
- **La tarjeta:** el sello entero (lienzo 354 × 507), centrado en 55 × 85 mm con un margen, sin recortar ni estirar, sobre el fondo de la photocard del avatar.
- **«Imprimir»:** al imprimir, la página solo enseña la tarjeta, a su tamaño real (`@media print`), sin abrir otra ventana.
- **PDF:** hoja A4 con la tarjeta centrada, guías de corte y «Imprimir al 100 %», con la copia de `crearPdfPhotocard` (un test comprueba que da los mismos bytes que el original).
- **PNG:** la tarjeta a 300 ppp (650 × 1004 píxeles).
- **Archivos:** `public/js/kme-photocard.js` (sin navegador, con tests) y `public/js/sello-impresion.js`; tests en `tests/sello-impresion.test.js`.

---

## 5. Orden de construcción propuesto

Cada paso es un encargo de `/nueva-funcionalidad`, con plan, tests en rojo, revisor y entrada en la bitácora.

1. **Piezas y Avatar Studio mínimo:** catálogo con piezas provisionales; crear, guardar, listar, abrir, renombrar y eliminar; propiedad y conflictos de versión, con tests.
2. **Avatar activo y duplicar:** el avatar activo aparece en «Mi K-ME» y en la cabecera.
3. **Paleta definitiva de la autora** (T009): sustituye a la provisional; los diseños guardados no cambian (§2.5).
4. **Sello Studio**: marco del logo general, motivos decorativos del catálogo, nombre personal y colores.
5. **Palabras en hangul en el sello**, en cuanto el catálogo esté comprobado. La autora puede ir preparando la lista en paralelo a los pasos 1 a 4.
6. Después: Connect (muro y publicaciones), con el avatar o sello de cada publicación (§3.4) y la respuesta a Q11.

**Fuera de este documento** (fases posteriores): retos, puntos y recompensas, sonido, despliegue y las ideas de §5.2. Connect mínimo sí entra en el MVP (§5.1, D038). El registro por formulario ya está hecho (§1).

### 5.1 Alcance del MVP (decidido por la autora el 18/11/2026)

- **[DECIDIDO]** Fechas: del **18/11 al 26/11/2026**. La autora dedica de 4 a 6 horas al día.
- **[DECIDIDO]** Todo **en local**, en el ordenador de la autora: nada publicado en internet ni en servicios externos.
- **[DECIDIDO]** Registro por formulario en la web: se construye antes de empezar el plan. Hecho el 21/11, sin correo (§1, D018–D022).
- **[DECIDIDO]** Entran: **Avatar Studio** (§3), **Sello Studio** (§4) y **Connect mínimo**.
- **[DECIDIDO]** Connect mínimo:
  - un muro con las publicaciones de los fans;
  - una publicación es **un diseño** (avatar o sello, guardado como copia según Q7 y Q11) y **una emoción elegida de una lista cerrada**, **sin texto libre**;
  - **reacciones** con iconos de una lista (corazón, lightstick…);
  - **retos**: sus reglas se especifican con la autora cuando se trabaje en ellos. Hasta entonces, el agente **no** las inventa.
- **[DECIDIDO 19/11]** Colores: solo la paleta de la app, sin círculo cromático (§2.5). En el MVP todos los colores están disponibles; canjearlos por puntos llega después.
- **[DECIDIDO]** Hangul: la autora prepara y comprueba el catálogo en paralelo (§4.2). El sello funciona sin palabras hasta que el catálogo esté cargado. *(22/11, D043: catálogo de 36 palabras comprobadas, hecho.)*
- **[HECHO 22/11, D041, E0057] Sello Studio:**
  - «Mis sellos» y el editor, con la palabra en hangul, el alias opcional, los adornos y las muestras de color;
  - la distribución automática y los avisos de contraste;
  - guardar con versión, duplicar, borrar y el límite de 20.

  Pendiente:
  - ~~el avatar dentro del sello~~ (hecho el 24/11, T034, E0068: el editor ofrece los avatares guardados de la cuenta y el sello dibuja su copia con el encuadre);
  - la aprobación visual de la autora del diseño de ChatGPT, los 3 adornos nuevos y el tamaño del avatar (hechos en E0058–E0060);
  - ~~la imagen de perfil (D044)~~ (parte de servidor hecha el 24/11, D055, E0069; falta su diseño);
  - imprimir y descargar (D045).
- **[DECIDIDO]** Forma de trabajar: «rápido pero seguro». El agente puede escribir bloques grandes sin pedir permiso en cada paso, pero se mantienen los tests de seguridad y de «otra cuenta no puede», `npm test` en verde y un resumen explicado al final de cada día.
- **[DECIDIDO 22/11, D038; resuelve la pregunta de las emociones y reacciones]** La autora encarga al asistente las listas y el diseño gráfico de Connect, «como versión definitiva pero con posibilidad de cambiar cualquier aspecto»:
  - **14 emociones y 15 reacciones**: las nueve originales (corazón, aplauso, lightstick, mini corazón, brillas, fuego, fanchant, corona y flores) y seis añadidas el 23/11 (D049: llorar, emoción, tristeza, abrazo, risa y sorpresa), en `app/src/catalogos/connect.js`. En la base de datos se guarda el id; textos y dibujos se cambian sin migración. Los identificadores anteriores se conservan.
  - **[DECIDIDO 23/11, D049]** Accesos rápidos para las reacciones habituales y **«+ Más reacciones»**, desplegable con el resto y sus nombres visibles. Elección inicial de presentación de ChatGPT: cinco accesos (corazón, aplauso, lightstick, mini corazón y fuego); diez adicionales en el desplegable. Se mantienen totales, reacciones propias, límite de diez pulsaciones por tipo y funcionamiento sin JavaScript. El resumen muestra el total de las adicionales. Con JS, Escape cierra y devuelve el foco; pulsar fuera también cierra. La autora autoriza expresamente a ChatGPT esta ampliación del catálogo y sus pruebas, como excepción al reparto habitual de AGENTS.md.
  - **Cada pulsación suma una reacción.** Dar muchas es una forma de darle más fuerza; el tope es de 10 de cada tipo por persona y publicación, y se cambia en el catálogo (`MAX_REACCIONES_POR_TIPO`).
  - **Las reacciones se quitan aparte**, nunca volviendo a pulsar: «Quitar la última» o «Quitar todas las mías». Nunca se tocan las de otra cuenta.
  - **Reaccionar y quitar no recargan el muro** (D039, 22/11): un script pide los números nuevos en JSON. Sin JavaScript, todo funciona recargando.
  - **Borrar una publicación:** solo la tuya, con confirmación. Si es de otra cuenta, la respuesta es 404.
  - **Dibujos:** las caritas de las emociones usan el marco y las rayitas del logo (`public/img/connect/emociones/`). Los iconos de las reacciones son de una sola tinta y el botón los pinta de su color (`public/img/connect/reacciones/`). Colores y tamaños, en variables `--connect-…` de `estilos.css`.
  - **Organización:** en el ordenador, el muro a la izquierda y «Publicar» en un panel a la derecha que se queda fijo al bajar; en el móvil, las emociones en una fila que se desliza. Así el muro se ve nada más entrar.
  - ~~Mientras Avatar Studio no guarde diseños, cada publicación muestra una photocard con la inicial del alias.~~ **[DECIDIDO 24/11, D060; hecho en E0072]** Al publicar se elige «¿Con qué diseño?»:
    - las opciones son «Mi imagen de perfil» (por defecto), uno de tus avatares o uno de tus sellos;
    - la columna `diseno` guarda una **copia** (`tipo`, `origen`, `copia`): editar o borrar después el original no cambia la publicación;
    - sin elegir, se copia el avatar del perfil; si no hay, el sello del perfil; si no hay ninguno, el muro enseña la inicial;
    - en la photocard del muro va la cara del avatar o el sello entero;
    - un avatar o sello de otra cuenta, o un valor raro, da 404 «Ese diseño no existe. Elige otro.» y no se publica nada;
    - si no hay diseños, el enlace «Crea uno en Avatar Studio». Crear un avatar en el momento de publicar queda fuera del MVP.
  - **[DECIDIDO 24/11, D061; hecho en E0072] Mensaje con iconos**, opcional y sin texto libre:
    - de 1 a 5 iconos de una lista cerrada, en el orden elegido, que se pueden repetir; se guarda en la columna `iconos` (migración 008, con un tope de 5 también en la base de datos);
    - la lista (`ICONOS_MENSAJE` en `src/catalogos/connect.js`) tiene 14 caritas de emociones, 15 reacciones y 9 iconos del universo K-pop: 7 dibujados nuevos en `public/img/connect/mensaje/`, más la estrella y la nota del sello;
    - **[DECIDIDO 27/11, D088; hecho en E0103]** y, desde E0103, 21 iconos más en cuatro grupos (Gestos, Celebrar, Planes y Símbolos), pensados a partir de frases reales de fans, de una tinta y 24 × 24 (`tests/connect-iconos-nuevos.test.js`): 59 en total;
    - un icono inventado o más de 5 dan 400 «Elige hasta 5 iconos de la lista.»;
    - sin JavaScript se compone con 5 desplegables; con JavaScript, con una paleta (`public/js/connect-publicar.js`) que rellena esos mismos desplegables.
    - **[DECIDIDO 27/11, D084; hecho en E0099] Tipo de mensaje:**
      - **Qué es:** al añadir iconos se elige de una lista cerrada (`TIPOS_MENSAJE`): Mensaje, Reto, Pregunta, Ánimo o Recomendación. Sin elegir, Mensaje.
      - **Dónde se guarda:** columna `tipo_mensaje` (migración 012). Sin iconos es `NULL`.
      - **En el muro:** sale delante de los iconos, en una etiqueta, y da nombre a la lista para los lectores de pantalla. Las publicaciones de antes se ven como «Mensaje».
      - **Error:** un tipo inventado da 400 «Elige qué es tu mensaje de la lista.».
      - **«Reto» es solo una etiqueta** del mensaje: no crea participantes, plazos ni premios (revisado en E0107). No es lo mismo que los retos de «Mi escenario».
  - **[PROPUESTA 28/11, P033; sin implementar] Publicar sin emoción obligatoria y un compositor más cómodo** (la autora, con la revisión de ChatGPT `entrega-chatgpt-lupa-connect-v1/REVISION_CONNECT_SOLO_LECTURA.md`). Hoy la emoción es obligatoria en tres sitios: `required` en cada radio, la primera comprobación de `publicar` (`EMOCION_NO_VALIDA`) y la columna `emocion` `NOT NULL` (migración 004). Lo que se propone, y lo que cambiaría, está en la bitácora (P033). Espera la decisión de la autora.
  - **[DECIDIDO 28/11, D097; sin implementar] Dirección visual A+C de Connect** («Tu voz, tu identidad», `entrega-chatgpt-connect-AC-v1/`): muro en una columna con el avatar completo de cada publicación, iniciador «Crear publicación» que abre el compositor (no una columna fija), emoción opcional y reacciones compactas. Plan en tres fases (bitácora E0111): visual; avatar de cuerpo entero; emoción opcional con la migración 013.
  - **[DECIDIDO 28/11, D098; hecho en E0113, sin commit] Connect A+C sin tocar la base de datos:**
    - **Cabecera e iniciador:** «Connect», el lema «Aquí el fan tiene voz» y el iniciador (el mini diseño del perfil, «¿Qué quieres compartir hoy?» y «Crear publicación»). Sin columna lateral fija.
    - **Compositor:** un `<dialog>`; sin JavaScript, abierto en la página; con JavaScript (`connect-compositor.js`), se abre encima, con el foco dentro y el muro inactivo; Escape y «Cerrar» guardan lo preparado y devuelven el foco; «Cancelar» pregunta antes de descartar; el borrador se guarda en el navegador (`localStorage`, por cuenta) y se borra al publicar; un error del formulario aparece dentro, y el compositor se abre solo. Por dentro: qué es; el mensaje con iconos, con la paleta en pestañas por grupo, «n de 5» y «× Quitar»; **cómo te sientes, obligatorio** (camino A); el diseño; la ayuda; «Cancelar» y «Publicar» al pie; el cuerpo es la única zona que se desplaza.
    - **Muro:** una columna, con un filtro por tipo de mensaje (`?tipo=`; «Todo» y los cinco tipos en plural), 30 publicaciones por página y «Ver más» (`?antes=<id>`); en cada tarjeta, el avatar de **cuerpo entero** de la copia guardada (150 px), con la lupa, o el sello entero, o la inicial; primero el mensaje y después la emoción, como etiqueta secundaria.
    - **Estilos y tests:** `connect-ac.css`; tests en `tests/connect-ac.test.js`.
  - **[DECIDIDO 28/11, D105; hecho en E0115, sin commit] El reto de Connect «Tu concierto en tres iconos»** (entrega de ChatGPT `entrega-chatgpt-actividades-lightsticks-v1/`). Sustituye la elección de tipo de D084 y el filtro por tipo de D098:
    - **Catálogo:** `RETO_CONNECT` en `src/catalogos/connect.js` (3 iconos, 5 Kpopis, abierto).
    - **En el muro:** una tarjeta con «Participar», que abre su propio compositor (`#compositor-reto`, un `<dialog>` como el otro): **exactamente 3 iconos** de la lista, la emoción (obligatoria) y el diseño. Ya participaste: «Completado» y «Ver mi participación».
    - **Datos:** migración 013, `connect_retos_participaciones` (una fila por cuenta y reto; `id_publicacion` se vacía si se borra la publicación). Participar es una transacción: la publicación (tipo «reto»), la constancia y los **5 Kpopis una sola vez** (clave `connect-reto:<id>`), también si después se borra.
    - **Ruta:** `POST /connect/retos/:id/participar` (sesión y CSRF). Errores: el reto no existe (404), cerrado, emoción o iconos no válidos, ya participaste (400).
    - **El compositor normal** ya no elige tipo (lo nuevo es «Mensaje»; lo publicado antes conserva su etiqueta). **El filtro del muro:** «Todo» y «Retos del fan» (`?tipo=reto`, las publicaciones unidas a un reto).
    - **Tests:** `tests/connect-reto.test.js`.
  - **[DECIDIDO 02/12, D146; hecho en E0157] Connect definitivo: ambiente rosa ahumado, granate y carbón y Hangul Live en una franja** (la autora, con ChatGPT; entrega `connect-entrega-claude-02dic`, fuera del proyecto; referencias REFERENCIA-DESKTOP y -ESTRECHA). Sin cambios de funciones ni de base de datos.
    - **Orden, en una columna de 860 px:** el título «Connect» y «Aquí el fan tiene voz» (en blanco, con la raya fucsia de siempre; sin centrar), la franja de Hangul Live, el iniciador, el reto, «Lo último de los fans» con sus filtros y publicaciones, y el pie de marca, una vez.
    - **El fondo:** un degradado de rosa ahumado a granate que termina en el carbón del pie (`#272226`), con la fotografía entregada arriba (personas inventadas, en los márgenes), con su proporción y desvanecida; nunca se estira con un muro largo ni se repite. Una sola imagen por ancho: `public/img/connect/ambiente/connect-fondo-desktop.webp` desde 761 px y `…-mobile.webp` (recorte vertical) hasta 760 px; 7 días de caché. El PNG original, en `app/assets/connect/` (no se sirve). Decorativa: sin clics y fuera del orden de lectura.
    - **[DECIDIDO 02/12/2026, D156; E0165] La foto del encuentro de fans y el emblema:** el fondo pasa a ser la foto aprobada por la autora (chicos y chicas compartiendo photocards, conversando y abrazándose, con velo rosa humo, malva y granate y el centro tranquilo): `connect-encuentro-desktop.webp` (la foto entera) desde 761 px y `connect-encuentro-mobile.webp` (la mitad derecha, el abrazo) hasta 760 px, sin apagarla más en el móvil. Junto a «Connect», a su derecha, el emblema de K-ME Connect como en Mi escenario (la clase común `.emblema-connect`: base circular blanca y SVG original; 72/50 px, 52/36 en el móvil), con «Aquí el fan tiene voz» debajo. Solo adorno. Si con la letra muy grande no caben juntos, el emblema baja a su fila en vez de partir el título.
    - **Hangul Live:** una franja blanca y fina (unos 70 px en el ordenador, sin altura fija) bajo el título, alineada con las tarjetas: el libro fucsia, «Hangul Live», «Aprende coreano a tu ritmo.» y «Entrar →». Toda la franja es un único enlace a `/connect/hangul`; «Entrar» es un `span` con la clase `.boton` (negro, texto blanco y filo fucsia, como «Crear publicación» y «Participar»), sin nada pulsable dentro. En el móvil, el texto en dos líneas. Sustituye al acceso pequeño de D130. Se descartó la tarjeta a la derecha del título.
    - **Acabados:** fuera el lavanda, los círculos y el recorte de concierto con cinta (también su bloque de `ambiente-kme.css`, que lo reponía); las sombras de tinta rosa y carbón; el avatar de cada publicación sobre papel rosa suave; las tarjetas, blancas y opacas. Sobre el fondo oscuro, el anillo del foco común va en blanco (filtros, franja, «Volver a lo último» y «Ver más»); «Ver más» es un botón blanco. Detrás del título y el lema, un velo granate suave (no está en la referencia: sin él, el blanco no llega a AA sobre las luces claras de la foto a 1024 px y en el móvil).
    - **Archivos y tests:** `connect.ejs`, `connect-ac.css`, `app.js` (caché) y `ambiente-kme.css`; tests en `tests/connect-ambiente.test.js` (y `escenario-portada`, cambiado con permiso).
  - **[PROPUESTA, P036]** La emoción opcional de verdad, con una migración nueva (la 013 es la del reto), después del 1/12.
  - Los retos: el primero, HANGUL LIVE 001, ya tiene reglas (D062, §5.2). Los demás se especifican con la autora.

### 5.2 Ideas de la autora para después del MVP (22/11/2026)

**[DECIDIDO 01/12/2026, D130; E0130] Mi escenario V8 y Hangul desde Connect.** Sustituye la ubicación del setlist de D099 y el acceso de D066, conservando las reglas de las clases y los encuentros descritas abajo:

- `GET /escenario`: portada privada con dos tarjetas alineadas, música primero («Luces que nos unen», «Ver grupos y vídeos», hacia `/escenario/encuentros/luces-que-nos-unen-001`) y «Primer Encore» después («Entrar al encuentro», hacia su ruta existente). Sin listar clases ni duplicar el reproductor, el muro o la energía de las salas.
- Fondo decorativo carbón/rosa: focos arriba y público suave al pie con tres lightsticks, sin repetir siluetas; lema con las comillas de marca bajo las cabezas. Fotografías ficticias aprobadas en seis WebP (desktop desde 601 px y mobile hasta 600); originales PNG fuera de public. Tarjetas blancas 2fr/1fr, ancho máximo 1120 px, 24 px entre columnas; una columna hasta 800 px. Título en el flujo y alineado, con la separación V8 aprobada. Hoja específica `escenario-portada.css`; no se cambia el diseño de las otras pantallas.
- **[DECIDIDO 02/12/2026, D155; E0164] Propuesta B de la portada:** la foto de «Luces que nos unen» es el público con las manos en corazón (un WebP por dispositivo: la foto entera en el ordenador y el corazón centrado hasta 600 px; misma posición y altura) y, a la derecha del título, el emblema original de K-ME Connect (`logo-connect.svg`, copia byte a byte de `01-logo-connect/K-ME-connect.svg`) sobre su propia base circular blanca, solo de adorno. El fondo, Primer Encore y la sala interior no cambian.
- `GET /connect/hangul`, privada: las tres clases actuales, su progreso y la destacada en curso dentro de la propia lista. Acceso secundario «Aprende coreano · Hangul Live» en Connect (desde D146, la franja de Hangul Live bajo el título, §5.1). Sin sexta pestaña ni bloque adicional de «Retomar».
- **[DECIDIDO 02/12/2026, D157; E0167] El fondo de Hangul Live:** la lista de clases, cada miniclase y sus preguntas llevan el fondo editorial vino con detalles de estudio (cuaderno, cinta, lápiz y funda de photocard en los bordes; el centro libre bajo las tarjetas): la foto entera desde 761 px y su mitad derecha hasta 760 px, con 7 días de caché. El título, las vueltas, el lema y «Tus clases», en blanco; en el móvil, un velo granate suave detrás del título para que el lema llegue a AA. Las tarjetas, los textos y las funciones no cambian. Sustituye al fondo lavanda, que solo veían estas páginas.
- **[DECIDIDO 02/12/2026, D158; E0169] Avisos con sonido:** dos sonidos CC0 de Freesound, servidos por la app (`public/sonidos/`; originales y créditos en `app/assets/sonidos/`). Dos preferencias independientes, **desactivadas al empezar**, en «Gestionar mi cuenta»: «Sonidos de logros y luces» y «Sonidos de reacciones recibidas»; se guardan en el dispositivo, separadas por cuenta (sin migración). Activarlas no hace sonar nada.
  - **A · Meta colectiva conseguida** («Luces que nos unen» y «Primer Encore»): al ver el paso de «no conseguida» a «conseguida» (una consulta o el propio apoyo), una sola vez por meta y cuenta: un halo rosa cálido con un brillo blanco, suave, y la barra conserva su acabado iluminado. Nunca al cargar una meta ya conseguida.
  - **B · Reacciones nuevas de otras personas** en el contenido propio (Connect: publicaciones y participaciones en retos; «Luces»: mensajes). Se distinguen por el número de cada reacción (solo crece), con una marca de partida al cargar la página: lo propio, lo retirado, lo antiguo y lo repetido no avisan. Realce de sus reacciones (sin mover nada), contadores del servidor y, como mucho, un sonido cada 8 s. Connect consulta cada 15 s con la página a la vista; «Luces», con su consulta de 5 s.
  - **Siempre** un aviso en pantalla (también para el lector de pantalla), con o sin sonido. Sin sonido con la pestaña oculta (lo que llega entonces no suena al volver) ni tras pulsar dentro del vídeo de «Luces» (D111 no cambia: sin la API de YouTube, se silencia hasta salir de la página); nunca dos a la vez ni guardados para después. Con «menos movimiento», los efectos quietos. Sin notificaciones push.
- **[DECIDIDO 02/12/2026, D159; E0169] «Mi cuenta» en la cabecera:** un enlace «⚙ Mi cuenta» a «Gestionar mi cuenta» debajo de «Hola, alias» (a su lado en pantallas muy estrechas o con la letra muy grande), en todas las páginas con sesión; la cabecera no cambia de tamaño. El enlace del final de Mi K-ME se conserva.
- Las direcciones `/escenario/:reto` y `/escenario/:reto/preguntas/:numero` siguen funcionando; regresan a la lista de Hangul y marcan Connect como única pestaña activa. Mi escenario y sus encuentros siguen marcando Mi escenario. Las ayudas de Kpopis conducen a la lista de Hangul. IDs, datos, reglas y recompensas no cambian.
- La composición de Mi K-ME, el login, la votación, el catálogo de vídeos y las reglas de participación de las salas se conservan. Pruebas existentes de ubicación/enlaces/títulos adaptadas con autorización de la autora; seguridad y recompensas se mantienen.

**Actualización del 24/11 (E0072): lo que entra antes de congelar el código.** La autora pide el máximo funcional posible para el 1/12, conservando el recorrido principal, las pruebas y la coherencia visual (D040, D057), sin descartar de entrada las ampliaciones. La congelación sigue siendo el sábado 28 por la noche (D054).

- **[DECIDIDO, D062] HANGUL LIVE 001, «Tu voz. Nuestra luz», primer reto (miniclase).** Combina cultura fan y coreano cotidiano, en «Mi escenario» (D040).
  - **Contenido:** 안녕하세요, 고마워요 y 파이팅. Solo 파이팅 tiene entrada propia en el diccionario del NIKL. Las otras dos se aceptan solo para la miniclase, con la fuente de su palabra base (안녕하다, 고맙다), la explicación de que son la forma educada y la marca «pendiente de revisar por una persona que hable coreano». El catálogo del sello no cambia (D043). **[DECIDIDO 29/11, D112]** Esa marca es un recordatorio interno (un comentario del catálogo y la bitácora): **no se enseña en la app**. **[DECIDIDO 29/11, D113]** En las tarjetas de las expresiones (las tres clases), el hangul va en blanco sobre una franja **#BD426F**, el fucsia de las comillas del logo (#E83475) con menos saturación (contraste 5,0:1); las opciones de las preguntas, sin franja (`tests/hangul-franja.test.js`). **[DECIDIDO 29/11, D114]** Al pie de cada pregunta (no en el final), «Salir a Mi escenario» y «Tus aciertos se guardan: al volver, sigues donde lo dejaste.» (`tests/escenario-salir.test.js`).
  - **Cómo funciona:**
    - primero enseña las 3 expresiones, con su hangul, su lectura y su significado;
    - después, 3 preguntas de elegir entre las 3 expresiones, con las opciones solo en hangul y lectura;
    - tras cada respuesta, acierte o falle, la traducción y por qué se usa;
    - se puede repetir sin límite, y el progreso es individual, guardado en la cuenta.
  - **Recompensa:** solo la primera vez que se aciertan las 3, y nunca dos veces: 20 Kpopis y «Luz Hangul 001».
  - **Fuera:** micrófono, audio generado y vídeo.
  - **Textos:** los exactos se aprueban antes de programarlos.
- **[DECIDIDO 27/11, D086; hecho en E0101] HANGUL LIVE 002 y 003**, detrás de la 001, que no cambia:
  - **002 · Lo que sentimos:** 사랑, 행복 y 미소. **003 · Nuestro escenario:** 무대, 최애 y 컴백. Son palabras del catálogo del sello (D043), con entrada propia en el Diccionario Básico de Coreano (comprobadas otra vez el 27/11); un test vigila que sigan siendo esas.
  - **Recompensa:** 20 Kpopis la primera vez que se completa cada una, sin tesoro.
  - **Navegación:** el botón «K» (la K con las comillas fucsias; se ilumina al pasar el ratón o con el foco, y con «reducir movimiento» solo cambia de color) para «Siguiente pregunta», «Siguiente clase» y «Terminar la clase». «← Clase anterior» para repasar. Todas las clases están abiertas.
  - **[DECIDIDO 27/11, D087 (antes P032); hecho en E0102] Repasar:**
    - repetir una clase ya completada da 5 Kpopis (`REPASO`), como mucho una vez al día por clase (día de Madrid);
    - clave `repaso:<clase>:<día>` en `kpopis_movimientos`, sin migración;
    - la recompensa de la clase sigue siendo solo para la primera vez.
- **[DECIDIDO 28/11, D099; hecho en E0114] «Mi escenario» como «Setlist del fan»** (la propuesta B que eligió la autora):
  - **Las clases, como los temas de un setlist:** una lista ordenada, con el número (01, 02, 03) en el cartel negro, junto al título y el lema.
  - **La clase EN CURSO** destaca con el borde fucsia, la etiqueta «EN CURSO» (en el texto, «En curso»; las mayúsculas son de estilo), el progreso en texto («2 de 3 preguntas acertadas») y «Seguir», más grande.
  - **Cuál es** (la autora, E0114): la que tiene preguntas a medias; si hay varias, la última que se tocó (`actualizado_en`, que ya existía); si no hay ninguna a medias, no se destaca ninguna. Sin migración.
  - **Las demás** siguen disponibles, sin candados ni atenuación: las otras a medias dicen su progreso y «Seguir»; las nuevas, «Sin empezar» y «Empezar»; las completadas, «Completado el…» y «Repetir».
- **[DECIDIDO, D063] Kpopis:**
  - nombre «Kpopi» y «Kpopis», de momento, con un icono propio de moneda;
  - saldo y movimientos por cuenta, calculados solo en el servidor; cada recompensa única tiene una clave que la base de datos no deja repetir;
  - antes de congelar el código, solo da Kpopis HANGUL LIVE; el canje, después;
  - los objetos de evento no se compran.
- **[DECIDIDO, D064] «Luz Hangul 001» y «Mis tesoros» mínimo:**
  - el asistente dibuja el lightstick para que la autora lo revise;
  - «Mis tesoros» («Mi álbum vivo») enseña el objeto ganado, su origen y la fecha;
  - ponérselo al avatar sigue pendiente (T029).
- **[DECIDIDO 24/11, D066; hecho en E0073] Cómo queda construido:**
  - **Textos y dibujos:** los aprobados por la autora, en `src/catalogos/hangul-live.js` y `recompensas.js`; se pueden cambiar allí sin tocar la base de datos.
  - **Regla a:** cada pregunta se repite hasta acertar; la miniclase se completa al acertar las 3, en cualquier orden. Al completarla, la ronda se vacía para poder repetirla.
  - **Sitio:** «Mi escenario» en el menú; el saldo en la cabecera (en el móvil, el icono y el número); «Mis tesoros» y «Mis Kpopis» en «Mi K-ME».
  - **Rutas (todas privadas):** `GET /escenario`, `GET /escenario/:reto` y `GET`/`POST /escenario/:reto/preguntas/:numero` (con CSRF). Responder pinta el resultado en la misma página.
  - **Base de datos (migración 009):**
    - `retos_progreso`: cuenta, reto, `aciertos` de la ronda y `completado_en` de la primera vez;
    - `kpopis_movimientos`: el saldo es su suma; `UNIQUE (id_usuario, clave)` impide cobrar dos veces;
    - `tesoros_usuario`: cada tesoro, una vez por cuenta.
  - **Recompensa:** el acierto que completa la ronda y la entrega van en una transacción.
  - **Tests:** `tests/escenario.test.js`.
- **[PROPUESTA, P026]** Calendario y tabla del plan ampliado (bitácora). Si HANGUL LIVE, los Kpopis o «Mis tesoros» no están en verde el viernes 27 por la noche, se quedan fuera enteros, sin pantallas que aparenten funcionar.
- **[PROPUESTA, P027]** Animaciones de MY STAGE:
  - solo K-ME Bounce (el SVG entero, respetando «reducir movimiento»), si sobra tiempo;
  - Annyeong y Fighting! necesitan un avatar articulado.
- **[PROPUESTA, P028]** Encuentro previo mínimo, después de la presentación: una barra común para varias cuentas, que se actualiza cada pocos segundos, con meta y objeto para quien participó. Distinto de una escena local.
- **[DECIDIDO 28/11, D106; hecho en E0115, sin commit] El encuentro «PRIMER ENCORE · Sin fan no hay idol»**, piloto de P019 y P028 **sin vídeo, audio, chat, ranking ni cámara** (entrega de ChatGPT `entrega-chatgpt-actividades-lightsticks-v1/`):
  - **Catálogo:** `src/catalogos/encuentros.js`: un encuentro (`primer-encore-001`), meta de **6 aportaciones**, abierto, tres acciones («Un aplauso», «Un corazón», «Arriba esa luz») y el premio, el tesoro `lightstick-primer-encore` («Primer Encore», en `recompensas.js`; el WebP de la entrega, tal cual, en `public/img/lightsticks/`). Nunca se canjea.
  - **Reglas (las decide el servidor):** cada acción, **una vez por cuenta y encuentro** (repetir no suma); energía = mínimo(100, aportaciones ÷ meta × 100), y se puede seguir aportando; al llegar a la meta, quien aportó al menos una vez **recoge una vez** el lightstick; quien llega tarde, también; mirar sin aportar no da premio; cerrado, no se aporta, pero lo ganado se recoge. **Sin Kpopis.**
  - **Datos:** migración 014, `encuentro_aportaciones` (clave primaria cuenta, encuentro y acción). El premio va en `tesoros_usuario`, con el encuentro como origen; recoger es una transacción que vuelve a comprobar la meta.
  - **Rutas:** `GET /escenario/encuentros/:id` (la página), `GET …/estado` (JSON, sin dibujos ni usuarios privados), `POST …/aportar` y `POST …/recoger` (sesión y CSRF; con JSON, responden el estado). Sin JavaScript, vuelven a la página con un aviso del catálogo.
  - **Dónde se ve:** en Mi escenario, una entrada como de concierto **después del setlist** («Entrar al encuentro», con la energía); la página, con «Nuestra energía fandom» (barra con `role="progressbar"` y el número en el texto), «Tu apoyo», el premio («¡Lo hemos encendido juntos!», «Recoger mi lightstick», «Guardado en Mis tesoros») y «Fans que han aportado» (diseño de perfil, alias y símbolos; nunca un número de conectados).
  - **Actualización:** `public/js/encuentro.js` pregunta cada 5 s con la página a la vista, nunca dos veces a la vez; si algo cambia, trae la página y cambia solo esas zonas. Sin red, conserva lo último y avisa. Sin JavaScript, «Actualizar».
  - **Tests:** `tests/encuentro.test.js` y `tests/encuentro-script.test.js`.
  - **[DECIDIDO 02/12, D147; hecho en E0158] La versión definitiva** (la autora, con ChatGPT; entrega `primer-encore-entrega-claude-02dic`, fuera del proyecto). Sin cambios de reglas, datos ni base de datos; los estados son los reales.
    - **Fondo:** el público con sus dos focos (`img/mi-escenario/publico-*.webp`, los que ya existían; una sola imagen por ancho, desde 761 px la del ordenador) hacia el carbón del pie. Decorativo, sin clics.
    - **Arriba:** «← Volver a Mi escenario» (18 px, 700, subrayado, 44 px de zona, foco en blanco; también en «Luces que nos unen»), «ENCUENTRO DE FANS» y el título en blanco, con un velo granate suave detrás (no está en la referencia: sin él, sobre el haz del foco izquierdo, el blanco no llegaba a AA a 1024 y 1366 px ni la vuelta de Luces en el móvil; también en Luces). El cartel con el lema no se ve (repite el del pie); su marcado sigue.
    - **La energía en su panel:** «Actualizar», con el icono de flechas, junto a su título (fuera de la zona que renueva el script: no salta ni pierde el foco; sin JavaScript, recarga); «N % · n de m aportaciones» (la cuenta real, aunque pase de la meta), los fans que han aportado y «Meta conseguida…» o «Faltan…».
    - **Un panel compartido:** «Tu apoyo» («Puedes dar cada apoyo una vez.», los tres botones y «Tus apoyos: n de 3»; con los tres, el reconocimiento), el lightstick original sin soporte negro ni cinta (con un halo suave; «Recoger mi lightstick», negro con filo fucsia, solo cuando toca) y «Fans que han aportado», centrado respecto a sus recuadros compactos, que pasan de línea sin estirarse. Cada parte sigue siendo su zona (`acciones`, `premio`, `fans`).
    - **Retirados:** la regla larga sobre el fondo, «Sin coste…», «Quienes han dado algún apoyo…», «Otros encuentros», «Otra ocasión de participar» y la meta y el tesoro repetidos en «Tu participación».
    - **En «Luces que nos unen»:** la vuelta y, en vez del bloque de frases sobre el fondo, la regla breve dentro de «Tu apoyo» (la meta, en su energía). Sus demás avisos, su sala y sus ventanas no cambian.
    - **Archivos y tests:** `encuentro.ejs`, `encuentro-encore.css` (solo Primer Encore), `escenario.css` (la vuelta y la regla) y `encuentroController`; tests en `tests/encuentro-encore.test.js` (y 7 pruebas cambiadas con permiso).
- **[DECIDIDO 29/11, D108; hecho en E0116, sin commit] Continuidad de los encuentros Encore:**
  - **Primer Encore, tal cual:** id, aportaciones, tesoros y reglas (también quien llega tarde). Nunca se borra ni se reinicia nada; los encuentros futuros se añaden a mano, con un id nuevo (un id usado no se vacía ni cambia de sentido).
  - **Segundo encuentro, «Luces que nos unen»** (`luces-que-nos-unen-001`): lema «Cada fan aporta su luz»; texto «Un aplauso, un corazón y una luz en alto. Cada apoyo cuenta para encender juntos este encuentro»; los mismos tres apoyos y símbolos, meta de 6, aportaciones aparte; para cualquier cuenta; **sin premio ni Kpopis** (recoger: 400 «Este encuentro no tiene nada que recoger.»). Sin migración.
  - **«Tu participación»,** en cada encuentro: «Tus apoyos: n de 3», «Meta colectiva: en curso / alcanzada» y, si hay premio, el estado del tesoro (se recoge al llegar a la meta / listo para recoger / guardado en Mis tesoros). Con los tres apoyos: «Tu luz ya forma parte de este Encore. Puedes volver para ver cómo crece nuestra energía» (en «Luces que nos unen», «…de este encuentro…») y «Otra ocasión de participar». Abajo, «Otros encuentros». La lista de fans es de quienes aportaron, no de quien está conectado.
  - **Mi escenario:** «Encuentros de fans», después del setlist, con las dos entradas (nombre, energía y acceso; Primer Encore primero).
  - **Tests:** `tests/encuentro-continuidad.test.js`.
- **[DECIDIDO 29/11, D111; hecho en E0116, sin commit] El vídeo de «Luces que nos unen»** (retoma P021, solo aquí; Primer Encore sin vídeo):
  - **Qué:** una actuación grabada de un canal oficial, elegida por la autora y comprobada para insertarse: https://youtu.be/2UitQkvkNqI, «[#2026MAMA] LNGSHOT X MODYSSEY X TUIDE - ‘NEW STAR WARS’», del canal oficial Mnet K-POP (`video: { id, titulo, canal }` en el catálogo; bajo el reproductor, «Del canal oficial Mnet K-POP»).
  - **Cómo (condiciones de YouTube leídas el 29/11):** el reproductor oficial, un iframe sencillo (sin la API: ni se controla ni se escucha), en modo de privacidad mejorada (`youtube-nocookie.com`, `rel=0`, `playsinline=1`), sin reproducción automática; entero, sin nada encima y de al menos 200 × 200 px; con «Ver en YouTube». La CSP se abre a YouTube (`frame-src`) solo en esa respuesta; el iframe pide el Referer con `strict-origin-when-cross-origin` (la app envía «sin Referer» en todas sus páginas).
  - **Independencia:** disponible desde el principio; verlo no da apoyos, Kpopis ni tesoros, y no se mide; cada fan lo ve a su ritmo (no es un directo); fuera de las zonas que se renuevan cada 5 s. El encuentro funciona aunque YouTube no cargue.
  - **Código y tests:** `services/videoEncuentro.js`; `tests/encuentro-video.test.js`.
  - *Desde D118 (abajo), el vídeo fijo se sustituye por 12 actuaciones a elegir, y bajo el reproductor ya no va el texto «Del canal oficial… Verlo no cuenta como apoyo» (la autora no lo quiere si no es obligatorio, y las condiciones de YouTube no lo piden).*
- **[DECIDIDO 29/11, D118; hecho en E0118, sin commit] «Luces que nos unen» ampliado: elegir actuaciones, mensajes de iconos y reacciones** (encargo de la autora; Primer Encore no cambia):
  - **Catálogo** (`src/catalogos/actuaciones.js`): 12 grupos, 6 masculinos y 6 femeninos (BTS, Stray Kids y ENHYPEN, obligatorios), un vídeo por grupo de un canal oficial del grupo o su agencia, comprobado con oEmbed y reproducido en Chrome. Ids estables: un id usado nunca cambia de vídeo ni se borra (los mensajes lo guardan). Se edita a mano: sin búsqueda abierta en YouTube, Data API ni panel de administración.
  - **Elegir:** «Buscar grupo» (solo los 12 grupos, sin distinguir mayúsculas; reconoce TXT y TOMORROW X TOGETHER), la lista de actuaciones y **un** reproductor, el de la elección de cada fan (`?actuacion=`; no se guarda ni lo ven otros). Con JavaScript, elegir cambia solo ese reproductor, sin recargar ni empezar a sonar. Sin anunciar directo ni sincronización: cada fan reproduce a su ritmo. Debajo, el título, «Ver en YouTube» y «Condiciones de YouTube» (las Políticas para desarrolladores de YouTube piden enlazar sus condiciones).
  - **Mensajes:** «¿Qué te hace sentir esta actuación?», de 1 a 5 iconos del catálogo de Connect, sin texto libre, con «Tu mensaje será sobre: grupo · actuación». El mensaje guarda su encuentro y su actuación de cuando se publicó. Si cambias de actuación con un mensaje a medias, sigue siendo sobre la de antes y se pregunta si lo cambias. Se publican solo en K-ME (no en YouTube).
  - **Muro:** «Esta actuación» o «Todo el encuentro» (los 40 más recientes); cada mensaje, con la imagen de perfil, el alias, la actuación, los iconos, «Ver esta actuación» (elige ese vídeo solo para quien pulsa, sin que suene) y las reacciones de Connect, con sus reglas (hasta 10 de cada tipo por persona; quitar la última o todas las tuyas). Borrar, solo lo propio. Se renueva solo cada 5 s sin tocar el reproductor ni el mensaje que estás preparando.
  - **Límites:** por cuenta y encuentro, un mensaje cada 10 s (doble clic, ráfagas) y 20 por hora (saturación); 429 con su mensaje.
  - **Luz fandom y continuidad:** «N fans han aportado su luz» (fans distintos con aportaciones; nunca gente conectada). Los tres apoyos siguen, como participación secundaria, después de la conversación; con la meta o tus tres apoyos, «Sigue en la conversación». Aportaciones, metas y tesoros, intactos.
  - **Sin recompensas:** reproducir, ver, cambiar de actuación, publicar o reaccionar no dan Kpopis, tesoros, apoyos ni energía (condiciones de YouTube: no premiar ver vídeos ni participar en torno a ellos).
  - **Datos:** migración `015_encuentro_mensajes.sql` (tablas nuevas `encuentro_mensajes` y `encuentro_mensaje_reacciones`). Las reglas de las reacciones, compartidas con Connect en `models/reaccionesModel.js`.
  - **Para una publicación real (fuera de la presentación local):** las condiciones de YouTube piden además una política de privacidad que remita a la de Google y, para la Unión Europea, el consentimiento de su política (T075).
  - **Tests:** `tests/encuentro-actuaciones.test.js` y `tests/encuentro-conversacion.test.js`.
- **Siguen abiertos:** qué se canjea y a qué precio, los intercambios y las reglas del encuentro previo.

**[PROPUESTA]** Recogidas para no perderlas; nada de esto está decidido ni se construye en el MVP (bitácora, P014–P018). *(24/11: lo que ya se ha concretado está justo arriba.)*

- **Monedas** que se ganan reaccionando, publicando, creando retos o participando en eventos. Servirían para conseguir objetos, pero nunca los exclusivos de un evento.
- **Eventos de distintos tipos:** conciertos, encuentros para intercambiar accesorios u otros que se ocurran. Cada tipo tendrá sus reglas. En un **concierto**:
  - un vídeo integrado en un escenario de K-ME, con los avatares actuales de los fans que asisten;
  - sus reacciones continuadas (por ejemplo, muchos aplausos) suben una barra de **energía K-poper**;
  - al llegar al 100 %, cada asistente gana el **lightstick propio de ese evento**, distinto del de cualquier otro evento.
  
  Para el vídeo hay que revisar las condiciones de YouTube, que no permiten ocultar ni tapar su reproductor. Además, el MVP es solo en local.
- **Objeto propio de cada evento** (en un concierto, su lightstick): se guarda como accesorio del avatar, con la fecha en que se ganó. Está siempre disponible una vez ganado y **nunca se puede comprar con monedas**. En el editor tendrá su apartado propio, «Mis tesoros» (T029). ChatGPT preparó el 22/11 tres láminas en `editor-avatar/editor-avatar/propuestas-tesoros/`, pendientes de que la autora apruebe el diseño concreto. No está implementado.
- **Intercambios en Connect** de lightsticks, accesorios o ropa entre fans. Falta decidir qué pasa con la fecha de un lightstick que cambia de dueño.
  - **[PROPUESTA, P030, 25/11]** MVP de Intercambios de piezas de canje de Colección «K»: una por otra, sin chat, con ofertas voluntarias y solicitudes que se aceptan, se rechazan o se cancelan. Modelo, reglas y calendario en `docs/PROPUESTA_INTERCAMBIOS.md`. E0091: la autora confirma las reglas 1 a 7. **[DECIDIDO, D079]** Se construye el jueves 26 por la tarde, si lo demás está terminado, con TDD y un interruptor; el viernes la autora decide si se queda (T051).
  - **[DECIDIDO 25/11, D080; hecho en E0093] «K-ME · TÚ DECIDES»:** D079 queda anulada. Los intercambios no se construyen antes del 1/12; se presentan como una de tres propuestas futuras que votan los fans, en «Mi K-ME» (la primera pantalla tras entrar). Desde D129 (1/12), los textos y el comportamiento de la votación, más claros (abajo, en «Mi K-ME» definitiva):
    - **Las tres propuestas:** K-ME EXCHANGE (P030), MY STAGE (P027) y FAN EVENTS (P015 y P016), con su etiqueta «Propuesta futura».
    - **Votar:** un voto por cuenta en `votos_tu_decides` (migración 011), que se cambia con «¡Esta es mi favorita!» y nunca se suma.
    - **[DECIDIDO 27/11, E0099] Sin recargar:** con JavaScript (`public/js/tu-decides.js`), el voto se envía pidiendo JSON y el servidor devuelve el bloque ya actualizado (`{ html }`, la misma vista parcial). La página no se recarga ni se mueve. Sin JavaScript, se recarga como antes.
    - **Resultados:** los porcentajes reales tras votar, sin nombres.
    - **Seguridad:** sesión, CSRF y SQL parametrizado; solo se aceptan las tres propuestas.
    - **Iconos:** los de ChatGPT, integrados en E0094 (T052): `public/img/tu-decides/`, decorativos, con tests de seguridad.
    - **[DECIDIDO 29/11, D120; hecho en E0119, sin commit] Las tres activas, desde el 29/11:** K-ME EXCHANGE, MY STAGE y **K-ME PRINT · Compra integrada** (`kme-print`, un id nuevo): «Encarga productos con tu avatar y tu sello desde K-ME y recíbelos en casa», con la nota de que imprimir photocards y descargar diseños ya se puede (D119) y que lo que se vota es encargarlos y recibirlos desde K-ME. Icono propio (una impresora con una tarjeta y un corazón). **FAN EVENTS se retira** de las activas (los encuentros ya existen en Mi escenario); no se dan por terminadas otras ampliaciones de eventos, y su historia se conserva. MY STAGE sigue siendo futura (crear actuaciones con el avatar no es elegir vídeos). **Votos:** la migración 016 guarda los de FAN EVENTS, tal cual, en `votos_tu_decides_retirados` (nunca pasan a otra propuesta) y los saca de `votos_tu_decides`, que solo admite las tres activas; no cuentan en el total ni en los porcentajes. Quien votó FAN EVENTS lee que ya no está («los encuentros de fans ya están en Mi escenario») y puede elegir otra. Un voto activo por cuenta, con y sin JavaScript.
    - **[DECIDIDO 30/11, E0125; precisión de D120] Texto de K-ME PRINT:** se conserva «Encarga productos con tu avatar y tu sello desde K-ME y recíbelos en casa» y se elimina la aclaración adicional sobre imprimir y descargar. No cambian la propuesta, su id ni los votos.
    - **[DECIDIDO 26/11, D081; hecho en E0095; sustituido por D085]** Portada de «Mi K-ME» de la propuesta P031 de ChatGPT (`docs/propuestas/tu-decides-01/`): identidad y votación en dos columnas en el ordenador (desde 1152 px); identidad compacta encima en el móvil.
    - **[DECIDIDO 27/11, D085; hecho en E0100] «Mi K-ME» como «Mi espacio»** (opción C de ChatGPT, `entrega-chatgpt-mi-kme-opciones/`):
      - **Orden:** primero lo propio (la imagen de perfil grande, con el alias y la fecha de alta; Mis tesoros; Mis Kpopis; y «Tu sello de perfil» si hay avatar y sello) y después «TÚ DECIDES». *Distribución sustituida por D090 (abajo).*
      - **En el ordenador** (desde 880 px), la imagen a la izquierda (2/5) y lo demás a la derecha (3/5). **En el móvil**, uno debajo de otro. *Sustituido por D090.*
      - **Sin recuadros vacíos:** con solo sello, el sello ocupa la imagen de perfil. *Sigue con D090: nunca una tarjeta vacía.*
      - **[DECIDIDO 27/11, D090; hecho en E0106, sin commit] Distribución: variante A «Accesos en fila»** (la autora la elige frente a la B, «demasiado apretada»). De arriba abajo, también en el código:
        - **la identidad:** el título «Mi K-ME»; debajo, el alias, una sola vez, sobre el fondo, sin tarjeta ni cápsula; y la fecha de alta, pequeña y discreta («Cuenta creada el 27/11/2026», solo el día, hora de Madrid). Sin la franja de datos ni el saludo que repetía el alias;
        - **la imagen de perfil:** «Mi avatar de perfil» y «Mi sello de perfil», cada uno en su tarjeta, juntos (uno al lado del otro desde 600 px), con el nombre y «Quitar» a la misma altura. Con una sola imagen, su tarjeta a lo ancho; sin imagen, la invitación. El título «Tu imagen de perfil» sigue siendo el destino del enlace de la cabecera (solo para lectores de pantalla cuando hay imagen);
        - **Mis tesoros y Mis Kpopis,** uno al lado del otro desde 880 px, con la misma altura; *desde D092 (28/11, E0108), primero Mis Kpopis y después Mis tesoros, también en el móvil; la entrada «K-ME LIVE · RECUERDO» no se mueve y queda en la esquina de Mis tesoros;*
        - **los cuatro accesos** (Mi escenario, Avatar Studio, Sello Studio, Connect), en una fila centrada desde 960 px, en dos columnas desde 480 px y en una en el móvil; columnas con ancho máximo, separación generosa, todos con la misma altura y los textos en líneas parejas; *quitados en D091 (abajo): sus destinos ya están en la navegación de arriba;*
        - **«TÚ DECIDES»,** al final.
        - **Tests:** `tests/mi-kme-espacio.test.js` (los cuatro casos y las columnas).
      - **[DECIDIDO 30/11, D126; E0124] Bienvenida de Mi K-ME sin reorganizar:** se conserva la distribución, los tamaños del avatar y sello, las tarjetas de Kpopis/tesoros, movimientos y votación. La fotografía inventada en color (`public/img/fans/mi-kme-fans-color.png`) ocupa la misma franja decorativa; `cover` y las alturas vigentes se mantienen. El alias se muestra en la cabecera compartida y se retira su repetición del cuerpo, junto a «Cuenta creada el…». No se aplica el lema gigante ni la reorganización de las exploraciones A/B. Tests adaptados con permiso; nuevo `mi-kme-presentacion.test.js`. Desde D129, la franja ya no se pinta (su foto se guarda).
      - **[DECIDIDO 1/12, D129; hecho en E0129] «Mi K-ME» definitiva: la versión H con perfil y el estado vacío I**, aprobados por la autora con ChatGPT (entrega `entrega-claude-mi-kme-definitiva-H`, fuera del proyecto). Las capturas fijan la composición; los datos (avatar, sello, alias, saldos, tesoros) son los de cada cuenta.
        - **El fondo:** la fotografía de fans de la entrega, decorativa (fondo de CSS, nunca `<img>`), en dos WebP tal cual en `public/img/mi-kme-personal/` (con su huella): el del móvil hasta 600 px y el del ordenador desde 601 (consultas que no se solapan: solo se descarga uno), con 7 días de caché. Suavizada por CSS (`contrast(.88) saturate(.92)`), desvanecida y continuada con un degradado hasta el carbón `#272226`. El PNG original, en `app/assets/mi-kme-personal/` (fuera de `public/`). Sin la franja de fans, los adornos ni los fondos lila de la prueba D (sus archivos se guardan). Tarjetas blancas; el pie oscuro solo aquí, con el lema una vez.
        - **El título:** el común (D128), en el flujo, alineado con el contenido, a 28 px de las tarjetas (24 en el móvil) y con aire encima para la foto (excepción de Mi K-ME al aire común). Por debajo de 1440 px, un halo rosa claro alrededor de las letras, porque allí cae sobre la chaqueta vaquera (contraste AA). **[DECIDIDO 2/12 por la autora; hecho en E0154]** Para que el avatar y el sello se vean enteros al cargar en su portátil (unos 1510 × 730 px útiles): el título, a 24 px de la navegación (con sus 28 px hasta las tarjetas); el contenido, de 980 px como mucho (las tarjetas ya no tapan los fragmentos del fondo); menos aire dentro de las tarjetas del perfil; y, solo en ventanas bajas (hasta 820 px de alto), el avatar ajustado a la altura útil con su proporción (entre 260 y 320 px de ancho). El avatar y el sello, centrados en su tarjeta; el hueco de «Ver detalles», como estaba.
        - **[DECIDIDO 2/12, D153; hecho en E0161] El saludo:** justo debajo del título, alineado a la izquierda y como una línea discreta antes de lo propio, sin tarjeta ni franja.
          - **El texto:** 안녕! (con su exclamación, en el fucsia exacto de las comillas del logo) y ¡Hola! (en negro), en la misma línea, sin punto entre ellos.
          - **Las comillas:** las originales del logo, solo alrededor de ¡Hola! (los mismos archivos que la pestaña actual del menú), pequeñas.
          - **El contraste:** letra grande en negrita, con un contorno claro fino y nítido, en vez de resplandor.
          - **La bienvenida:** ya no dice «Tu espacio empieza contigo»; conserva su frase y su botón.
          - **El aire:** del título al saludo, 8 px; del saludo a las tarjetas, 20 px (18 en el móvil). En ventanas bajas, el avatar y el sello se ajustan a la altura para seguir enteros al cargar.
          - **No cambian:** el alias ni la cabecera.
        - **Sin imagen de perfil (I):** «Tu espacio empieza contigo». Si la cuenta no tiene avatares: «Crea tu primer avatar y dale tu estilo.», «Crear mi primer avatar» (`/studio/avatares/nuevo`) y «Al guardarlo, podrás elegir «Usar en mi perfil».». Si ya tiene: «Elige uno de tus avatares para tu perfil.», «Elegir mi avatar» (`/studio/avatares`) y «Pulsa «Usar en mi perfil» en el avatar que elijas.». Lo decide el servidor con los avatares de la cuenta de la sesión. Nada se elige solo. Con solo avatar o solo sello, su tarjeta, como antes.
        - **Mis Kpopis:** la moneda con el saldo y «Canjear Kpopis», centrados; el título, las explicaciones y los movimientos, a la izquierda. **[DECIDIDO 1/12 por la autora; hecho por ChatGPT, anotado en E0150]** Sin la ayuda «Ropa y accesorios de Colección «K».» bajo el botón (repetía la nota de arriba); en el ordenador, la tarjeta (tan alta como «Mis tesoros») reparte el alto: el título arriba y el resto centrado en lo que sobra, con los movimientos separados por una línea fina; sin alturas fijas (en el móvil, todo seguido). **[DECIDIDO 1/12 por la autora; hecho en E0151]** Para aprovechar el blanco que quedaba (unos 200 px con dos tesoros), el saldo es más grande (moneda de 56 px; número de 1,9 a 2,5 rem según el ancho, que se parte si no cabe) y la frase «Se ganan en…», a tamaño de texto, centrada y en dos líneas iguales; el título y los movimientos, a la izquierda. **[DECIDIDO 2/12 por la autora; hecho en E0153]** El bloque del saldo, la frase y «Canjear Kpopis», centrado en el hueco entre el título y la línea de «Movimientos» (el mismo aire encima y debajo); los movimientos, al final de la tarjeta.
        - **La votación:** un voto por cuenta, también al repetirlo o con varios envíos a la vez; elegir una tarjeta prepara el voto y «Guardar mi voto» lo guarda; la ayuda «Elige qué funcionalidad quieres primero. Puedes cambiar tu voto cuando quieras.»; «¡Voto guardado!» junto al botón; si la tarjeta marcada no es la guardada, «Sin guardar: pulsa «Guardar mi voto».»; al volver con «Atrás», la tarjeta marcada es la guardada; «Resultados de todos los fans: N votos.». Los porcentajes los calcula siempre el servidor. Sin votos ponderados, varios favoritos, porcentajes personales ni botones de «100 %».
        - **Archivos y tests:** `public/css/mi-kme-personal.css`, `mi-kme.ejs`, `_tu-decides.ejs`, `public/js/tu-decides.js`; `tests/mi-kme-personal.test.js` y `tests/tu-decides-un-voto.test.js`.
      - **[DECIDIDO 28/11, D091; hecho en E0107, sin commit] Sin los cuatro accesos y con la lupa del avatar.** La autora: «Sigue la muestra de la lupa para el botón «Ver detalles», la ayuda y la salida visible «Salir de lupa»»; «elimina los cuatro accesos duplicados, conservando la navegación superior». Referencias: `entrega-chatgpt-lupa-connect-v1/` (fuera de Git; sus imágenes tienen detalles antiguos y mandan las correcciones de su LEEME).
        - **Distribución:** la identidad, la imagen de perfil, Mis tesoros y Mis Kpopis y, justo después, «TÚ DECIDES», con la misma separación entre los grupos (1,75rem). Los estilos de material de los cuatro enlaces (`kme-material--escenario`, `--tela`, `--papel` y `--nota`) se guardan sin usar en `mi-kme-luz.css`, por decisión de la autora.
        - **La lupa: opcional y solo para mirar.** No cambia la receta, el guardado, la impresión, el perfil ni el muro; no envía nada al servidor. Solo en el avatar de «Mi K-ME»: ni el sello ni otras pantallas.
        - **Reposo:** en la tarjeta del avatar, arriba a la derecha del papel lila y sin tapar el dibujo, el botón «Ver detalles» (icono de lupa y texto) y, debajo del avatar, la ayuda «Activa la lupa para explorar tu avatar». Pasar el ratón sin activarla no hace nada.
        - **Abierta:** el panel «Lupa activa · 2,5×», con «Salir de lupa» y el visor. En el ordenador va al lado del avatar (a la derecha si cabe, si no a la izquierda), dentro de la pantalla y sin taparlo; en el móvil, debajo, a lo ancho. Un marco fucsia señala en el avatar la zona ampliada.
        - **Manejo:** ratón por el avatar; arrastre de un dedo (o del ratón) dentro del visor, el único sitio que se queda los gestos (`touch-action: none`); un toque en el avatar lleva la lupa a ese punto; con el teclado, en el visor, las flechas e Inicio (vuelve a la cara). Se cierra con «Salir de lupa», Escape o «Ver detalles» otra vez, y el foco vuelve a «Ver detalles». Sin animaciones.
        - **Cómo está hecha:** el visor enseña una copia del mismo SVG del avatar (con sus texturas originales), con otro `viewBox`. La copia renombra sus ids y todas sus referencias (`-lupa`) para no repetir los del original; se crea al abrir y se quita al cerrar. Las coordenadas del puntero pasan al dibujo con los márgenes reales («meet») y la zona nunca sale del dibujo. Sin JavaScript (o sin avatar), no hay lupa: todo empieza oculto.
        - **Archivos:** `public/js/lupa-calculos.js` (cálculos, probados en Node), `public/js/lupa-avatar.js` (el navegador, un módulo aparte por la CSP) y el bloque «Lupa del avatar» de `identidad.css`.
        - **Texturas que limitan el aumento** (miden menos que lo que se ve a 2,5× en «Mi K-ME»): el gorro de punto (128 px para unos 440) y el top de lentejuelas (256 para 320). En pantallas de doble densidad, también las de la falda y la chaqueta de satén y cristal, el bolso con rizo y el lightstick. La lupa no inventa detalle: esas texturas se ven más suaves.
        - **Tests:** `tests/lupa-calculos.test.js` y `tests/mi-kme-lupa.test.js`.
      - **[DECIDIDO 28/11, D094; hecho en E0109, sin commit] La lupa también en Colección «K»:** un «Ver detalles» bajo cada vista previa del catálogo, una ayuda para toda la lista («Pulsa «Ver detalles» para explorar cada prenda o accesorio con la lupa.») y un panel por artículo (ids con la familia). El marcado común está en `views/_lupa.ejs`; `lupa-avatar.js` prepara todas las lupas de la página y deja abierta una cada vez. Solo para mirar: el canje, los precios y la disponibilidad no cambian. Tests en `tests/coleccion-k-lupa.test.js`.
      - **[DECIDIDO 28/11, D093; hecho en E0109, sin commit] «Canjear Kpopis»** en «Mis Kpopis», después de «Se ganan en Mi escenario…»: un enlace con aspecto de botón dorado (los amarillos de la moneda Kpopi, texto negro, el icono de la moneda) a `/studio/coleccion-k`, con la ayuda «Ropa y accesorios de Colección «K».». Con el ratón se ilumina y sube 1 px; con movimiento reducido, solo se ilumina. Tests en `tests/mi-kme-canje.test.js`.
      - **[PROPUESTA 28/11, P034]** Con muchos tesoros: los tres últimos en «Mi K-ME» y un álbum propio con todos (bitácora).
      - **[PROPUESTA 28/11, P035; elegida en E0110: D095 y D096]** Pestañas del menú con material e icono, y más sitio para los fans: muestras en `privado/muestras-fans-e0109/`.
      - **[DECIDIDO 28/11, D095; hecho en E0110, sin commit] La franja de fans:** entre la identidad y las tarjetas de la imagen de perfil (dentro de «Mi espacio», después de los adornos), que la pisan un poco por abajo; borde rasgado arriba y abajo y una cinta fucsia; decorativa (`aria-hidden`, sin pulsaciones). En el ordenador, de 220 a 300 px de alto; en el móvil, 190. Sustituye a la tira pequeña del margen y su cinta (ocultas por CSS). **Fotos:** en el móvil, el público de la foto en blanco y negro de T056 (`public/img/fans/franja-publico.webp`, 793 × 700, 53 KB, recortada y comprimida por el asistente); **desde 601 px (E0112), la foto de muchos fans de ChatGPT** (`public/img/fans/franja-fans.webp`, 2240 × 600, 45,7 KB, tal cual; T059), con `cover`, sin estirarla. Test en `tests/mi-kme-fans-ordenador.test.js`. Estilos en el bloque «La franja de fans» de `identidad.css`; tests en `tests/mi-kme-fans.test.js`.
      - **[DECIDIDO 28/11, D096; hecho en E0110, sin commit] Pestañas con material e icono, en todas las páginas:** Mi K-ME blanco, Avatar Studio tela con costura fucsia, Sello Studio papel, Connect pastilla blanca y Mi escenario negro con canto irisado; la página actual, con la esquina doblada en fucsia (*desde D128, comillas y halo; abajo*). Iconos propios de una tinta (`public/img/menu/`), como máscara. El marcado del menú no cambia: todo por CSS, por el `href` (*desde D128, cada enlace dentro de su `<span class="menu__pestana">`*). Hasta 1240 px el menú va en su propia fila; en el móvil, en dos. Con el ratón suben 1 px (quietas con movimiento reducido). **El alias antes de la imagen de perfil** desde 601 px (en el móvil, como estaba). Bloque «Pestañas con material» al final de `identidad.css`; tests en `tests/cabecera-pestanas.test.js`.
      - **[DECIDIDO 30/11, D128; hecho en E0128] La pestaña de la página actual** (referencia de la autora con los botones reales, `mi-kme-botones-reales-indicador-propuesto`): los cinco botones conservan su material, su icono, su forma y sus adornos; la actual lleva, a los dos lados, **las comillas fucsias del logo** (sus trazos tal cual, recortados en `public/img/menu/comilla-izquierda.svg` y `comilla-derecha.svg`) y **un halo rosa por fuera del botón**, en degradado y con el borde suavizado. Sustituye a la esquina doblada. Sin textos ni ticks, quieto; el foco del teclado, con el anillo oscuro (distinto del halo). Lo gobierna `aria-current="page"`; se dibuja en el `<span>` de cada pestaña, sin tocar los `::before` y `::after` del botón. Más separación entre pestañas y entre las filas de la cabecera.
        - **Qué pestaña:** una sola función, `seccionDeRuta` (`services/navegacion.js`), así que nunca hay dos. Colección «K» marca Avatar Studio; «Imprimir y llevar contigo», Sello Studio si se abre con un sello (y sin avatar) y, si no, Avatar Studio (la autora: «Avatar Studio; Imprimir, según»).
        - Tests en `tests/pestana-actual.test.js` (y `cabecera-pestanas`, cambiado con su permiso).
      - **[DECIDIDO 30/11, D128; hecho en E0128] Los títulos de las pantallas interiores** (la autora: «Todos encima»): debajo de la navegación y antes del contenido o de la foto de cabecera, sobre el fondo de la página (nunca sobre una foto, un cartel o una tarjeta), alineados a la izquierda con lo que tienen debajo y con el mismo aire por encima y por debajo.
        - **Su bloque** (`<header class="titulo-pantalla">`): los enlaces de vuelta, el antetítulo y el h1, en ese orden; en Mi K-ME, el h1 solo. Encima de una tarjeta, con su mismo ancho.
        - **Una sola regla** para todos los h1 interiores (letra, tamaño de la escala, color, la raya fucsia de Mi K-ME y el aire, `--kme-aire-titulo`), sin coordenadas ni alturas fijas. Una sola raya: sin el subrayado de «avatares», las «//» de Sello Studio ni la segunda raya de las cabeceras de los Studios; las comillas de «K» se quedan (son el nombre).
        - **Lo que se queda debajo:** la foto de Mis avatares y la de Mi escenario, con su lema; el cartel negro de las clases y los encuentros, con su lema (ya no forma parte del título); la cabecera de Mis sellos, del editor del sello y de Imprimir, con su frase; la hoja de Colección «K», con la frase que presenta el catálogo; el editor de avatar, por dentro igual (sin la presentación de la muestra).
        - «Entrar» y «Crear cuenta» conservan su composición. Bloque «TÍTULOS DE PANTALLA» al final de `identidad.css`; tests en `tests/titulos-pantalla.test.js`.
      - **Cabecera:**
        - el logo, a 80 px de alto (64 en el móvil);
        - la imagen de perfil, a su misma altura, con la misma proporción: la cara del avatar con su encuadre de rostro, o el sello entero;
        - en el móvil, el alias se parte en líneas para que todo quepa en la fila del logo.
      - **Tests:** `tests/mi-kme-espacio.test.js`.
    - **[PRUEBA 27/11, D089; hecha en E0104, sin commit; sustituida en «Mi K-ME» por D129, 1/12] Propuesta D «Tu luz, tu historia», solo en «Mi K-ME»** (desde D129, su hoja, sus fotos y sus materiales se guardan sin usar):
      - fondo de concierto suave;
      - collage en los márgenes y una entrada de recuerdo, que no reciben pulsaciones y desaparecen en el móvil;
      - resplandor fijo detrás del avatar y tarjetas opacas;
      - «Quitar» pequeño.
      - **Hoja propia:** `public/css/mi-kme-luz.css`.
      - **Sin tocar:** la cabecera, el logo y las funciones.
      - **[27/11, E0105, sin commit] Con los recursos de ChatGPT (T056):** 8 WebP locales en `public/img/mi-kme-luz/`, solo como fondos de CSS:
        - el ambiente de concierto arriba (en el móvil, su variante ligera), desvanecido antes de su público, y la franja del público al pie: el público sale una vez;
        - la tira de público en blanco y negro y el papel rasgado, con su propio borde, por detrás de las tarjetas;
        - la cinta (papel de fibras con veladura fucsia) y la entrada (negro con fibras, muescas y canto irisado), por delante, sin tapar texto;
        - los controles de la página con material: votar (principal), «Quitar…» (secundario) y los cuatro destinos (Mi escenario, entrada con canto irisado; Avatar Studio, tela con costura; Sello Studio, papel y tinta; Connect, nota; *los cuatro destinos se quitaron en D091 y sus materiales se guardan sin usar*). Con el ratón se elevan; al pulsar, se hunden; con movimiento reducido, quietos; el foco, el de toda la app.
      - **Pendiente:** la decisión de la autora antes de llevarla a otras pantallas.
    - **[PROPUESTA, P031]** Navegación deslizable en el móvil: espera la elección de la autora.
- **Objetos distintos para cada fan**, para que no haya avatares iguales y den ganas de intercambiar.

**Evolución de la idea de eventos (22/11, conversación de la autora con ChatGPT; bitácora P019–P022).** La idea de arriba, con la energía durante el concierto, se conserva como historia. La autora la precisa: quiere premiar la emoción conjunta de los fans, no las visualizaciones de YouTube. Nada de esto está decidido para construir.

- **[PROPUESTA elegida para explorar, P019] Encuentro previo.** Antes de los vídeos, los fans se reúnen con sus avatares y muestran su ilusión con reacciones de K-ME. Palabras de la autora: «puede hacerse el recuento de reacciones en el previo a la visualización del/los vídeos, como muestra de la emoción previa de los fans en el evento».
  - La barra representa la participación colectiva; no mide sentimientos.
  - Al llegar a una meta colectiva se concede el lightstick del evento, antes de los vídeos. Después, quien quiera ve los vídeos con su lightstick ya ganado.
  - Sin reglas: fórmula, duración, límites, quién recibe el premio y condiciones de asistencia están por decidir.
  - *Salvaguardas que propone ChatGPT, sin aprobar:*
    - el premio ya concedido se mantiene aunque el fan no vea el vídeo, se vaya antes o YouTube falle;
    - ni el premio ni la barra usan minutos vistos, inicio o final de reproducción ni interacciones con YouTube;
    - llegar a la meta no bloquea ni desbloquea el acceso a un vídeo;
    - las reglas del muro (tope de 10 y quitar reacciones, D038 y D039) no se trasladan por defecto al encuentro.
  - *Cumplimiento:* las políticas de YouTube prohíben dar incentivos por interactuar, directa o indirectamente, con su contenido. Separar las reacciones de la reproducción es una propuesta de producto que habrá que revisar con el diseño final. No es una aprobación de YouTube ni una forma de esquivar sus normas.
- **[PROPUESTA, P020] Lightstick con juegos de luces.** Usar en el mismo concierto el lightstick ganado, con luces según la música.
  - *Límite técnico:* la API del reproductor (IFrame Player API) da el tiempo y el estado de reproducción, no el audio ni el ritmo.
  - *Sugerencia de ChatGPT, sin aprobar:* una coreografía de luces propia, con cambios suaves en momentos fijados de cada canción, situada con el tiempo del reproductor. Habría que prever pausas, saltos, cambios de vídeo, velocidad y cargas antes de prometer que va sincronizada.
  - Unas luces locales (cada fan con su vídeo) no son lo mismo que un concierto sincronizado entre todos: eso necesitaría servidor y una arquitectura de evento sin decidir.
  - *Criterios:*
    - no capturar, descargar ni analizar el audio de YouTube;
    - luces y avatares en zonas propias, sin tapar el reproductor ni sus controles;
    - poder apagar los efectos, respetar «reducir movimiento» y evitar destellos rápidos;
    - solo colores de la paleta;
    - las luces no dan premios nuevos.
- **[PROPUESTA, P021] Música y vídeos de YouTube en los eventos.** Con el reproductor oficial integrado (iframe o IFrame Player API), como han hecho compañeros de la autora, cumpliendo sus condiciones y con vídeos que permitan la inserción.
  - El reproductor queda visible y entero, con sus controles, su atribución y sus anuncios.
  - Avatares y marcos van fuera de él, y nunca se oculta para usar solo el audio.
  - La Data API sirve para buscar datos, no para reproducir.
  - La configuración de seguridad (CSP, Referer y privacidad) será trabajo de servidor de Claude cuando se decida. Hoy el MVP es solo en local (D014).
  - Sin implementar ni probar.
- **[PROPUESTA, P022] Cámara y álbum de recuerdos.** En un evento, hacer una «foto» con zoom y desplazamiento del encuadre, y guardarla en un álbum.
  - Un encuadre 2D no exige avatares en 3D. Ver otros ángulos sí exigiría una escena preparada para ello, y un vídeo grabado no tiene ángulos nuevos.
  - El reproductor de YouTube no permite sacar fotogramas. La foto recogería la escena de K-ME (avatares, objetos y escenario) y, en el sitio del vídeo, un cartel del evento o una referencia al momento. Nunca se captura la pantalla del usuario.
  - *Sugerencias de ChatGPT, sin aprobar:*
    - el recorrido encuadrar → hacer la foto → revisar → guardar o repetir;
    - evento, fecha y hora en cada foto;
    - un apartado «Mis recuerdos» con «Mis tesoros» (objetos) y «Mi álbum» (fotos). El nombre no está aprobado.
- **Fuentes que consultó ChatGPT el 22/11** (hay que revisar su versión vigente al desarrollar):
  - [IFrame Player API](https://developers.google.com/youtube/iframe_api_reference) y [parámetros del reproductor](https://developers.google.com/youtube/player_parameters);
  - [políticas para desarrolladores](https://developers.google.com/youtube/terms/developer-policies) (III.F.3, incentivos) y su [guía](https://developers.google.com/youtube/terms/developer-policies-guide);
  - [funcionalidad mínima requerida](https://developers.google.com/youtube/terms/required-minimum-functionality);
  - [ayuda de YouTube sobre insertar vídeos](https://support.google.com/youtube/answer/171780?hl=es);
  - en MDN, la [política del mismo origen](https://developer.mozilla.org/en-US/docs/Web/Security/Defenses/Same-origin_policy) y las [imágenes con CORS](https://developer.mozilla.org/en-US/docs/Web/HTML/How_to/CORS_enabled_image).
- **Preguntas abiertas** (revisión de ChatGPT, apartado D):
  - ¿Los objetos de evento se quedan siempre con quien los ganó, y solo se intercambian otros accesorios? Así P016 y P017 no chocarían.
  - ¿La colección es de la cuenta, o cada avatar guarda lo que lleva puesto?
  - ¿Cuántos objetos de mano a la vez?
  - ¿Todos los asistentes reciben el mismo diseño, o hay variantes?
  - ¿Qué fecha cuenta como «ganado»?
  - Reglas de la energía: ¿colectiva o individual?, ¿qué cuenta?, ¿qué pasa si no se llega a la meta?
  - Reglas de los retos.
  - Monedas: nombre, acciones, importes y catálogo. «Poppys» no está confirmado como nombre.
  - Q13 y las paletas definitivas (Q12).

---

## 6. Decisiones y preguntas

| # | Tema | Decisión (16/11/2026) |
|---|---|---|
| Q1 | Límite de diseños | 20 avatares y 20 sellos por cuenta |
| Q2 | Eliminar | Definitivo, con confirmación |
| Q3 | Guardado | Manual, con aviso de cambios sin guardar |
| Q4 | Capas del avatar | Tabla de §3.1 |
| Q5 | Expresión | Ojos y boca elegidos al diseñar, una por avatar |
| Q6 | Piezas gráficas | Las diseña la autora; provisionales mientras tanto |
| Q7 | Avatar en publicaciones | Avatar del perfil en la interfaz; en cada publicación, el diseño que se elija (copia), y si no se elige, el del perfil (§3.4) |
| Q8 | Sello | Estructura del logo general de K-ME (rectángulo redondeado); dentro, hangul del catálogo, nombre, motivos decorativos del catálogo y colores a elección (§4.1). **(22/11, D041)** Dentro: una palabra en hangul, el avatar de la cuenta (rostro o cuerpo entero) o los dos, nunca vacío; hasta 3 adornos; colores de la paleta del sello; distribución automática |
| Q9 | Texto en el sello | Alias (público, D020) o nombre personal con límites; el resto, palabras del catálogo. **(22/11, D041, sustituye lo anterior)** Solo el alias público, que se muestra u oculta; sin nombre personal ni otro texto libre |
| Q10 | Hangul | Lista corta de la autora, preparada con IA y comprobada en diccionario (§4.2). **(22/11, D043)** Hecho: 36 palabras con entrada en los diccionarios del NIKL; catálogo en archivo |
| Q11 | Publicación sin diseño elegido | (18/11) B: copia del avatar del perfil del momento de publicar, que ya no cambia (§3.4) |
| — | Alcance del MVP | (18/11) Avatar Studio, Sello Studio y Connect mínimo, del 18/11 al 26/11, en local (§5.1) |
| — | Logos | (18/11) La app usa el logo general (Studio); los archivos de Connect se renombran de «general» a «connect» (§4.0) |
| — | Colores | (19/11) Solo la paleta de la app, sin círculo cromático. Motivo: colores nuevos canjeables por puntos o monedas (§2.5) |
| **Q12** | **Paleta** | **Abierta:** ¿la diseña la autora, con una provisional de unos 12 colores y 6 tonos de piel mientras tanto? (§2.5). *(22/11) El sello ya tiene su paleta, la de D041: los 3 colores del logo y los 24 de la ropa del editor. Q12 sigue abierta para la paleta general.* |
| — | Cuentas | (21/11) Usuario privado para entrar y alias público; registro por formulario sin correo (§1, D018–D022) |
| **Q13** | **Alias en Connect** | **Abierta, para cuando se construya Connect:** como el alias se podrá cambiar, ¿una publicación muestra el alias que tenía el fan al publicar o el actual? *(22/11) El sello guarda solo si el alias se ve, y lo dibuja con el alias actual; al copiar un sello en una publicación (D044) habrá que decidirlo.* |
| Q14 | Color en «Mi ambiente» | (21/11) Solo la paleta de la app, sin selector libre ni círculo cromático, «de momento»: la autora podrá revisarlo después del MVP si hay tiempo (§2.6, D024) |
| — | Alias | (22/11, D042) Al crear la cuenta se rechazan los alias con palabras no permitidas, también con variantes (§1) |
| — | Imagen de perfil | (22/11, D044) Un avatar, un sello o los dos; pendiente de implementar (§4.3) |
| — | Imprimir el sello | (22/11, D045) Photocard 55 × 85 mm, PDF y PNG; hecho en E0074 (§4.3) |
| — | Paleta del sello | (22 y 23/11, D046) Más 9 colores vivos: rojo, amarillo y 7 de «Mi ambiente»; 35 en total (§4.1) |
| — | Diseño de cada publicación | (24/11, D060) Desarrolla Q7 y Q11: copia del perfil (avatar; si no, sello; si no, inicial) o de un avatar o sello elegido; en el muro, la cara del avatar (§5.1) |
| — | Mensaje con iconos | (24/11, D061) De 1 a 5 iconos de una lista cerrada (emociones, reacciones y universo K-pop), sin texto libre (§5.1) |
| — | Retos y monedas | (24/11, D062–D064) HANGUL LIVE 001 como primer reto; «Kpopi» y «Kpopis»; «Luz Hangul 001» en «Mis tesoros» (§5.2) |
| — | HANGUL LIVE: regla y sitio | (24/11, D066) Textos y dibujos aprobados; cada pregunta, hasta acertar (regla a); «Mi escenario» en el menú, el saldo en la cabecera y «Mis tesoros» en «Mi K-ME» (§5.2) |
| — | Ayudas del editor del sello | (29/11, D115–D117) Ir a Avatar Studio y volver sin perder el sello; «Sello guardado» con «Usar en mi perfil»; adornos con su dibujo y su nombre (§4.1) |
| — | Imprimir y llevar contigo | (29/11, D119) Photocards de siempre reunidas y diseños en PNG para camiseta, tote bag y taza, sin comprar nada (§4.1) |
| — | TÚ DECIDES, nuevas activas | (29/11, D120) EXCHANGE, MY STAGE y K-ME PRINT · Compra integrada; FAN EVENTS retirada, con sus votos guardados aparte (§5.2) |
| — | «Luces que nos unen» ampliado | (29/11, D118) 12 actuaciones a elegir, un reproductor por fan, mensajes de iconos sobre cada actuación y reacciones de Connect; sin recompensas (§5.2) |
| — | Continuidad de Encore | (29/11, D108, D111) «Luces que nos unen», sin premio; «Tu participación» con tres estados; el vídeo de YouTube de la autora, sin premio ni medición (§5.2) |
| — | Fecha de la presentación | (29/11, D110) Jueves 3/12/2026; funcionalidades cerradas el martes 1/12 |
| — | Colección «K» con todas las piezas | (29/11, D107) En el editor, lo que no tienes se ve «por canjear», a todo color, con su precio y «Canjear» (o cuántos Kpopis faltan); no se puede poner ni guardar (§2.7) |
| — | Reto de Connect y encuentro | (28–29/11, D105, D106) «Tu concierto en tres iconos» (3 iconos, 5 Kpopis una vez) y «PRIMER ENCORE» (meta de 6 entre todos, el lightstick Primer Encore como tesoro, sin Kpopis) (§5.1, §5.2) |

---

## 7. Cambios en este documento

Este documento **se puede cambiar** cuando la app avance. Cada cambio se hace así:

1. Se cambia aquí y se sube la versión (versión 2, 3…).
2. Se anota en `BITACORA_KME.md` como decisión nueva que **sustituye** a la anterior, con el motivo, sin borrar la antigua.
3. Si ya hay datos guardados con la forma antigua, el cambio lleva su migración, para no estropear lo que los usuarios ya crearon.

| Versión | Fecha | Cambio |
|---|---|---|
| 1 | 16/11/2026 | Primera versión: Avatar Studio y Sello Studio, revisada con la autora |
| 1.1 | 16/11/2026 | Aclaración de los logos (§4.0) y zonas del sello personal con motivos decorativos (§4.1) |
| 1.2 | 18/11/2026 | Q11 decidida (B); alcance y fechas del MVP (§5.1); solo paleta fija en el MVP (§2.5); logos renombrados y usados en la app (§4.0, resuelve T014) |
| 1.3 | 19/11/2026 | Sin círculo cromático: los colores salen solo de la paleta de la app y se guardan por su nombre (§2.5, §3.5); paso 3 del orden de construcción y §5.1 actualizados; nueva pregunta Q12 |
| 1.4 | 21/11/2026 | Usuario privado y alias público (§1, D020); registro por formulario hecho (§1, §5, §5.1); el sello usa el alias público, nunca el usuario (§4.1, Q9); nueva pregunta Q13. Migración `003_usuario_y_alias.sql` |
| 1.5 | 21/11/2026 | Unión con el trabajo del editor de avatar hecho con ChatGPT en la carpeta `k-me - copia` (bitácora E0015–E0031): impresión, photocards y marcos (§2.2), «Mi ambiente» (§2.6, nueva), brazo y cuerpos (§3.3). Nueva pregunta Q14 |
| 1.6 | 21/11/2026 | Q14 decidida: «Mi ambiente» usa solo la paleta de la app, de momento (§2.6, D024) |
| 1.7 | 22/11/2026 | Connect mínimo construido (§5.1, D038): emociones y reacciones en un catálogo, reacciones que se suman varias veces y se quitan aparte. Nuevo §5.2 con las ideas de la autora para después del MVP (monedas, eventos, lightsticks de evento, intercambios). |
| 1.8 | 22/11/2026 | Nuevo §2.7: dirección artística aprobada (D040) y contraste pendiente (T030). §5.2: evolución de los eventos con ChatGPT (encuentro previo, luces, YouTube, cámara y álbum; P019–P022), salvaguardas, límites, fuentes y preguntas abiertas. §5 corregido: Connect mínimo sí entra en el MVP. |
| 1.9 | 22/11/2026 | Sello Studio construido (§4.1, §4.3, §5.1; D041): palabra, avatar o los dos, alias opcional, sin nombre personal (sustituye en parte Q9), colores del logo más los 24 del editor, adornos, dos encuadres del avatar, distribución automática y avisos de contraste. Catálogo de 36 palabras en hangul comprobadas (§4.2, D043). Alias sin palabras no permitidas (§1, D042). Imagen de perfil (D044) e impresión del sello (D045), decididas y pendientes. Migración `005_sellos.sql` (tabla nueva). |
| 1.10 | 23/11/2026 | Sello (§4.1, §4.3, §5.1): 9 colores vivos (D046, 35 en total); adornos estrella, nota y rayitas de ChatGPT; recortes del avatar medidos por ChatGPT, con el rostro solo con las capas de la cabeza; vista previa en JSON y script sin recargar. Corrección: el dibujador del avatar sí funciona en Node. Nueva propuesta P025 (encuadre ajustado a cada avatar), en la bitácora. |
| 1.11 | 23/11/2026 | D047 (§2.7): la autora elige de momento el mockup A+C para sellos, conservando el orden y la lectura de A y mezclando recursos gráficos y artísticos de A y C. Tratamiento coherente entre todas las pantallas; paleta y logo conservados. Se registra el arreglo de contraste de los controles comunes y la revisión visual pendiente. |
| 1.12 | 23/11/2026 | D048 (§2.7): sin collage detrás de las creaciones; identidad en cabeceras, controles y detalles exteriores. Corrige la colocación de recursos de D047 tras la revisión de la autora. |
| 1.13 | 23/11/2026 | D049 (§5.1): seis reacciones nuevas y «Más reacciones» en Connect; autorización concreta de catálogo y tests a ChatGPT. D050 (§2.7): collage en el fondo general de la colección, con tarjetas más compactas, blancas y opacas; el dibujo conserva una superficie limpia. |
| 1.14 | 23/11/2026 | §3.6: Avatar Studio en el servidor, según el contrato v1 con ChatGPT (D052): tabla `avatares` (migración 006), receta validada con el catálogo del editor, páginas y rutas JSON, versión con 409, límite de 20, editor servido desde su carpeta y dibujo en Node. Falta el cliente de ChatGPT y `kme-receta.js` (T037). |
| 1.15 | 24/11/2026 | §4.3: imagen de perfil (D044) guardada como referencia con dos claves foráneas en `usuarios` (D055, migración 007): rutas `POST /perfil/avatar` y `POST /perfil/sello`, la cara del avatar (o el sello) en la cabecera y los dos en «Mi K-ME». §3.6 y §5.1: el avatar ya va dentro del sello (T034). |
| 1.16 | 24/11/2026 | §3.6: el editor aprobado dentro de la app, con nombre, «Guardar», conflicto y límite (T037, D059); validación de la receta con `kme-receta.js`; borrar varios o todos (D058). |
| 1.17 | 24/11/2026 | §5.1: Connect con el diseño de cada fan (D060) y el mensaje con iconos (D061), migración 008. §5.2: lo que entra antes de congelar el código (D062–D064) y las propuestas P026–P028. §6: tres filas nuevas. |
| 1.18 | 24/11/2026 | §5.2: cómo queda construido HANGUL LIVE 001 con los Kpopis y «Mis tesoros» (D066): regla a, sitio, rutas y migración 009. §6: una fila nueva. |
| 1.19 | 24/11/2026 | §4.3 y §6: imprimir y descargar el sello (D045), hecho: dónde, la tarjeta, «Imprimir», PDF y PNG. §2.7: dirección de collage editorial que explorar (D067), con su pregunta de alcance. |
| 1.20 | 24/11/2026 | §2.7: alcance de D067 antes de congelar (prueba de collage en código, hecha) y cómo se añadirán las opciones fotográficas del avatar. |
| 1.21 | 24/11/2026 | §4.3: zona propia de foto de perfil en la cabecera, en un marco como el del logo, con la inicial si no hay imagen (D068). |
| 1.22 | 25/11/2026 | §2.7: lote collage 01 integrado (D069): falda con bolsillos de tela, lightstick de estudio, texturas incrustadas, ids únicos y filtro de la vista previa del sello. |
| 1.23 | 25/11/2026 | §2.7: lotes 02 y 03 (D070): gorro de punto con `colorGorro` y Top Destello. Pregunta D071: varios accesorios a la vez. |
| 1.24 | 25/11/2026 | §2.7: lote collage 04 (D072), Chaqueta Denim Collage. |
| 1.25 | 25/11/2026 | §2.7: lote collage 05 (D073), falda con botas de piel; el selector de calzado, después del 1/12. |
| 1.26 | 25/11/2026 | §2.7: Colección «K» y canje de Kpopis (D074): pestaña, catálogo, rutas, migración 010, propiedad al guardar y avatar de presentación. |
| 1.27 | 25/11/2026 | §2.7: varios accesorios a la vez (D071), de pregunta a decidido y hecho: `accesoriosExtra`, ranuras y regla común. |
| 1.28 | 25/11/2026 | §2: propuesta P029, guion de la demo y plan B. |
| 1.29 | 25/11/2026 | §2.7: Colección Encore (D075), con sus ranuras y variantes; preguntas abiertas sobre los precios y el límite de imágenes del sello. |
| 1.30 | 25/11/2026 | §2.7: el filtro del sello admite 16 imágenes (D076). |
| 1.31 | 25/11/2026 | §2.7: lote 06 de Encore como propuestas en el probador (D077), con la ranura `pecho`. |
| 1.32 | 25/11/2026 | §2.7: el lote 06 pasa a llamarse COLECCIÓN K · SPOTLIGHT (D078), con su lema propuesto; ids y archivos sin cambios. |
| 1.33 | 25/11/2026 | §2.7: el lema de Spotlight, solo apuntado. §5.2: propuesta P030, MVP de Intercambios. |
| 1.34 | 25/11/2026 | §2.7: el lema de Spotlight, visible en «K» bajo su título (E0091). §5.2: reglas de P030 confirmadas por la autora; construirlo, pendiente. |
| 1.35 | 25/11/2026 | §5.2: los intercambios se construyen el jueves 26 por la tarde (D079). |
| 1.36 | 25/11/2026 | §5.2: «K-ME · TÚ DECIDES» (D080), votación de futuras experiencias en «Mi K-ME»; D079 anulada. |
| 1.37 | 26/11/2026 | §5.2: iconos de «TÚ DECIDES» integrados (T052); P031, propuesta de redistribuir «Mi K-ME», sin confirmar. |
| 1.38 | 26/11/2026 | §5.2: la portada de «Mi K-ME» de P031 (D081), hecha; la navegación deslizable sigue como propuesta. |
| 1.39 | 26/11/2026 | §2.7: dirección visual de los tesoros y los recuerdos (D082), con su primera aplicación en Luz Hangul 001; texturas opcionales pendientes (T054). |
| 1.40 | 26/11/2026 | §2.7: Luz Hangul 001 encendida, con la referencia más reciente (E0097). |
| 1.41 | 26/11/2026 | §2.7: «Conseguido el» con la fecha en que se ganó el tesoro. |
| 1.42 | 26/11/2026 | §2.7: el lightstick de estudio encendido, opción nueva del editor (D083). |
| 1.43 | 27/11/2026 | §5.2: votar en «TÚ DECIDES» sin recargar la página (E0099). |
| 1.44 | 27/11/2026 | §5.1: tipo del mensaje de Connect (D084), migración 012. |
| 1.45 | 27/11/2026 | §5.2: «Mi K-ME» como «Mi espacio» (D085), en lugar de la portada de D081; logo de 80 px e imagen de perfil de la cabecera a su altura. |
| 1.46 | 27/11/2026 | §5.2: HANGUL LIVE 002 y 003 (D086), con el botón «K» y «Clase anterior»; P032 (Kpopis por repasar), propuesta. |
| 1.47 | 27/11/2026 | §5.2: 5 Kpopis por repasar una clase, una vez al día (D087, antes P032). |
| 1.48 | 27/11/2026 | §5.1: 21 iconos nuevos para el mensaje de Connect, en cuatro grupos (D088). |
| 1.49 | 27/11/2026 | §5.2: prueba de la propuesta D «Tu luz, tu historia» en «Mi K-ME» (D089); recursos pendientes (T056). |
| 1.50 | 27/11/2026 | §5.2: la propuesta D, con las fotos y los materiales de ChatGPT (T056) y los controles de «Mi K-ME» con material (E0105). |
| 1.51 | 27/11/2026 | §5.2: distribución de «Mi K-ME», variante A «Accesos en fila» (D090): identidad bajo el título, avatar y sello juntos, tesoros y Kpopis en fila, los cuatro accesos en fila y «TÚ DECIDES» al final. |
| 1.52 | 28/11/2026 | §5.2: «Mi K-ME» sin los cuatro accesos y con la lupa del avatar (D091): «Ver detalles», su ayuda, el panel con «Salir de lupa», ratón, dedo, teclado y Escape; solo para mirar. La propuesta para Connect (emoción opcional y compositor), en la bitácora como P033, sin implementar. |
| 1.53 | 28/11/2026 | §5.2: en «Mi K-ME», primero Mis Kpopis y después Mis tesoros (D092). |
| 1.54 | 28/11/2026 | §5.2: «Canjear Kpopis» (D093) y la lupa en Colección «K» (D094); propuestas P034 (tesoros) y P035 (pestañas y fans). |
| 1.55 | 28/11/2026 | §5.2: la franja de fans en «Mi K-ME» (D095, con foto provisional) y las pestañas con material, con el alias antes de la imagen de perfil (D096). |
| 1.56 | 28/11/2026 | §5.1: dirección visual A+C de Connect elegida (D097), sin implementar; plan en la bitácora (E0111). |
| 1.57 | 28/11/2026 | §5.2: la foto de muchos fans en la franja de «Mi K-ME», desde 601 px (T059). |
| 1.58 | 28/11/2026 | §5.1: Connect A+C sin tocar la base de datos (D098): iniciador y compositor, muro en una columna con el avatar de cuerpo entero y la lupa, filtro por tipo y «Ver más»; la emoción, obligatoria. P036, la emoción opcional, después del 1/12. |
| 1.59 | 28/11/2026 | §5.2: «Mi escenario» como «Setlist del fan» (D099). §2.8 nuevo: la tipografía común de toda K-ME (D100). |
| 1.60 | 28/11/2026 | §2.5: la paleta única de K-ME, con Carmín y Rojo coral (D102). §5.2: los dos canjes de 5 Kpopis y la ayuda de saldo (D101), y un color propio por accesorio de Colección «K» (D103). |
| 1.61 | 29/11/2026 | §5.1: el reto de Connect «Tu concierto en tres iconos» (D105, migración 013), que sustituye la elección de tipo y el filtro por tipo; P036 tendrá otra migración. §5.2: el encuentro «PRIMER ENCORE» (D106, migración 014), piloto de P028 sin vídeo. §6: una fila nueva. |
| 1.62 | 29/11/2026 | §2.7: Colección «K» con todas las piezas en el editor (D107): lo que no tienes, «por canjear», con su precio, «Canjear» o lo que falta, y vuelta a tu avatar desde la página de canje. §6: una fila nueva. |
| 1.63 | 29/11/2026 | §1 (plan): la presentación, el jueves 3/12 (D110). §2.8: letra grande en Mi escenario, HANGUL LIVE, los encuentros y el editor (D109). §5.2: continuidad de Encore con «Luces que nos unen» (D108) y su vídeo de YouTube, preparado a falta del enlace (D111). §6: dos filas nuevas. |
| 1.64 | 29/11/2026 | §5.2: el vídeo de «Luces que nos unen», hecho, con el enlace de la autora (Mnet K-POP) (D111). |
| 1.65 | 29/11/2026 | §5.2: el aviso de revisión de HANGUL LIVE 001 es un recordatorio interno y no se enseña en la app (D112). |
| 1.66 | 29/11/2026 | §5.2: la franja del hangul en las expresiones de HANGUL LIVE, #BD426F con el hangul en blanco (D113). |
| 1.67 | 29/11/2026 | §5.2: «Salir a Mi escenario» al pie de cada pregunta de HANGUL LIVE, con la nota de que los aciertos se guardan (D114). |
| 1.68 | 29/11/2026 | §4.1: ayudas del editor del sello: ir a Avatar Studio y volver sin perder el sello (D115), «Sello guardado» con «Usar en mi perfil» junto al botón (D116) y los adornos con su dibujo y su nombre (D117). §6: una fila nueva. |
| 1.69 | 29/11/2026 | §5.2: «Luces que nos unen» ampliado (D118): 12 actuaciones con «Buscar grupo», un reproductor por fan, mensajes de iconos sobre cada actuación, el muro con dos vistas y las reacciones de Connect, límites de publicación, «N fans han aportado su luz» y sin recompensas; el texto bajo el vídeo de D111, retirado. §6: una fila nueva. |
| 1.70 | 29/11/2026 | §4.1: «Imprimir y llevar contigo» (D119): las photocards de siempre, reunidas, y diseños en PNG para camiseta, tote bag y taza. §5.2: «TÚ DECIDES» con K-ME PRINT · Compra integrada y sin FAN EVENTS, con sus votos guardados aparte (D120). §6: dos filas nuevas. |
| 1.71 | 29/11/2026 | §4.1: con los dos, siempre uno al lado del otro, misma altura y misma línea de base, separación según el producto y orden a elegir (D121, sustituye la composición vertical de D119). |
| 1.72 | 29/11/2026 | §4.1: con los dos, también uno encima del otro (mismo ancho, mismo eje, cuál va arriba), solo si el soporte lo permite; en la taza, siempre al lado (D122). |
| 1.73 | 30/11/2026 | §3.6: «Mis avatares» con el diseño aprobado: la foto de la cabecera, un avatar cada vez, el nombre con ideas (ruta que cambia solo el nombre, con versión) y «Gestionar colección» en un diálogo (D123). §4.1: la impresión en tres destinos (photocards, impresión libre en casa y para una imprenta), con tamaño en cm y resolución del archivo; «Imprimir avatar» abre el diálogo de verdad; el dato de resolución del PNG, corregido (D124). |
| 1.74 | 30/11/2026 | §2.7: un avatar nuevo empieza con la Base 01 del editor y los ojos «Dulces», guiño derecho, en Azul eléctrico; ya no con el gorro y la falda con botas (D125). |
| 1.75 | 30/11/2026 | §2.7: la Base 01 del catálogo lleva esos ojos: «Restaurar base» lleva al mismo avatar, y la presentación es la Base 01 tal cual (D125, ampliado). |
| 1.76 | 30/11/2026 | §5.2: Mi K-ME conserva su organización y tamaños, integra la foto de fans en color en la franja existente y deja el alias en la cabecera, sin fecha de creación en el cuerpo (D126, E0124). |
| 1.77 | 30/11/2026 | §5.2: K-ME PRINT conserva la descripción del encargo y entrega a domicilio; se retira la nota sobre impresión y descarga por redundante (E0125). |
| 1.78 | 30/11/2026 | §1: «Entrar en K-ME» definitiva: foto del concierto con dos variantes WebP (escritorio y móvil), logo centrado con «Usuario → Crear cuenta», registro como botón secundario y lema al pie; sin el aviso de cuentas ficticias (D127). §2.8: el título de esta pantalla, única excepción a la escala (56 px en el ordenador). |
| 1.79 | 30/11/2026 | §1: el PNG original de «Entrar», en `app/assets/entrada/` (fuera de `public/`). §5.2: la pestaña actual, con las comillas del logo y un halo (D128), y qué pestaña marca cada ruta; los títulos de las pantallas interiores, encima y con una sola regla (D128). §2.8: «Hazlo muy tú.», en la app, con la letra de los títulos. |
| 1.80 | 01/12/2026 | §5.2: «Mi K-ME» definitiva (D129): la foto de fans en dos WebP (uno por dispositivo) y el PNG fuera de `public/`, sin la prueba D ni la franja; el título con su aire (y su halo por debajo de 1440 px); la bienvenida «Tu espacio empieza contigo» con sus dos casos; Mis Kpopis centrado; la votación, un voto por cuenta y con textos más claros. |
| 1.81 | 01/12/2026 | §5.2: Mi escenario V8 y acceso a Hangul desde Connect (D130), conservando cinco pestañas, rutas de preguntas, progreso y premios. WebP por dispositivo, público y lema al pie, enlaces de Kpopis coherentes. |
| 1.82 | 01/12/2026 | §2.7: lema de marca unificado en los pies (D131), con texto grande, comillas y franja degradada; Crear cuenta conserva su lema junto al logo sin repetirlo. |
| 1.83 | 01/12/2026 | §2.7: navegación y perfil sin saltos (D132), halo separado de las pestañas vecinas y contenido de Mi K-ME más arriba, conservando distribución y tamaños. |
| 1.84–1.91 | 01/12/2026 | Cambios de ChatGPT durante el traspaso (sala de «Luces que nos unen», Primer Encore, apoyos, etiquetas, iconos compartidos y Fans; D133–D143): sus filas no se escribieron aquí. El detalle, en la bitácora (E0133–E0142, R0144–R0153). Anotado en E0150. |
| 1.92 | 01/12/2026 | §5.2: Mis Kpopis sin la ayuda repetida bajo «Canjear Kpopis» y con el alto de la tarjeta repartido (decisión de la autora; E0150). |
| 1.93 | 01/12/2026 | §5.2: Mis Kpopis con el saldo y la frase más grandes y la frase centrada (decisión de la autora; E0151). |
| 1.94 | 02/12/2026 | §3.6: «Mis avatares» en su funda de photocard (D144): vestuario fuera, funda de PVC con anilla, fondo limpio dentro, avatar a 480 px (según la altura en portátiles) en una tarjeta de altura natural y el panel «Tu avatar» con «Abrir avatar» primero. |
| 1.95 | 02/12/2026 | §5.2: Mis Kpopis con el bloque del saldo, la frase y el botón centrado entre el título y la línea de «Movimientos», que van al final (decisión de la autora; E0153). |
| 1.96 | 02/12/2026 | §5.2: Mi K-ME en portátiles: el título más arriba, el contenido de 980 px, menos aire en las tarjetas del perfil y, en ventanas bajas, el avatar ajustado a la altura: el avatar y el sello, enteros al cargar (decisión de la autora; E0154). |
| 1.97 | 02/12/2026 | §5.2: «Luces que nos unen»: los 12 grupos, en mayúsculas por estilo (decisión de la autora; E0155). |
| 1.98 | 02/12/2026 | §2.6: el editor de avatares empieza en «Rosa humo» con paneles blancos y el fucsia de siempre; «Rosa humo» y «Blanco» entran en las muestras; la zona del título y los márgenes siguen el fondo elegido (D145, E0156). |
| 1.99 | 02/12/2026 | §5.1: Connect definitivo, con el ambiente rosa ahumado, granate y carbón (una foto por ancho) y Hangul Live en una franja bajo el título; sin cambios de funciones (D146, E0157). §5.2: el acceso a Hangul, la franja. |
| 2.00 | 02/12/2026 | §5.1: Primer Encore definitivo (energía con «Actualizar», un panel con apoyos, lightstick y fans; sin «Otros encuentros» ni frases repetidas) y la vuelta «← Volver a Mi escenario» en los dos encuentros, con la regla breve de Luces en «Tu apoyo» (D147, E0158). §4: «Mis sellos» definitivo y el botón «Imprimir y llevar contigo» igual en sellos y avatares (D148, E0158). |
| 2.01 | 02/12/2026 | §1: acceso y recuperación sin correo (D149, E0159). Las cuatro pantallas de acceso comparten el diseño de «Entrar», más compactas. Hay un código de recuperación (solo el hash; se enseña una vez, con Copiar y Descargar). Se puede recuperar el usuario o la contraseña con el alias y el código, que se gasta y se renueva, con límites y errores sin pistas. «Gestionar mi cuenta» permite cambiar la contraseña y generar un código nuevo. Sin correo ni borrado por inactividad. |
| 2.02 | 02/12/2026 | §1: en las pantallas de acceso, el logo, a su tamaño natural (279 × 400; 260 px de ancho en ventanas bajas) y centrado con todo el bloque del formulario, del título al final (D150, E0160); el formulario, más estrecho (unos 470 px), y los campos y botones, de 44 px (D151, E0160); «Crear cuenta», con las comillas del logo al pasar el ratón o con el foco (D152, E0160). |
| 2.03 | 02/12/2026 | §5.2: «Mi K-ME» con el saludo 안녕! ¡Hola! bajo el título (las comillas del logo alrededor de ¡Hola!), sin «Tu espacio empieza contigo» en la bienvenida y con la primera vista reajustada (D153, E0161). |
| 2.04 | 02/12/2026 | §4.1: «Imprimir y llevar contigo», más sencilla: tres accesos con icono (Photocards, A tu medida, Para productos) que enseñan solo su apartado, una introducción, lo largo plegado y el botón «Imprimir y llevar contigo →» en los dos editores (D154, E0162). |
| 2.05 | 02/12/2026 | §5.2: portada de «Mi escenario» con la propuesta B: la foto del corazón en «Luces que nos unen» y el emblema de K-ME Connect junto al título, sobre una base blanca (D155, E0164). |
| 2.06 | 02/12/2026 | §5.1: Connect con la foto del encuentro de fans (photocards, conversación y abrazos) y el emblema de K-ME Connect junto al título, con el mismo acabado común que en Mi escenario (D156, E0165). |
| 2.07 | 02/12/2026 | §5.2: Hangul Live (la lista de clases, cada miniclase y sus preguntas) con el fondo editorial vino con detalles de estudio, el título en blanco y, en el móvil, un velo suave detrás del título (D157, E0167). |
| 2.08 | 02/12/2026 | §5.2: avisos con sonido (D158, E0169): la meta colectiva conseguida y las reacciones nuevas de otras personas en el contenido propio, con dos preferencias independientes y desactivadas en «Gestionar mi cuenta», siempre con aviso visual, sin sonido con la pestaña oculta ni tras tocar el vídeo. |
| 2.09 | 02/12/2026 | §5.2: «Mi cuenta» en la cabecera, debajo del saludo (D159, E0169). |
