# Guía de la prueba en el navegador · viernes 27/11/2026

Una sola lista, en el orden de la demo, con todo lo que falta revisar en tu navegador (T024, T030, T036, T039, T040, T041, T043, T044, T045, T046, T047, T048, T049, T053 y T055). Todo está probado con tests y en Chrome sin ventana por el asistente, **pero no por ti**: esta prueba es la que cuenta.

- ★ = sale en la demo del 1/12. Si vas justa de tiempo, haz primero lo marcado.
- Si algo falla: haz una captura, apunta el número del paso y sigue. Al final me pasas la lista.
- Unas 2 horas en total.

## 0. Preparar

- [ ] En PowerShell, desde `app/`: `$env:PORT = '3001'; npm run dev` → abre http://localhost:3001
- [ ] Usa una cuenta **nueva** y ficticia, creada en «Crear cuenta» (por ejemplo, el usuario `prueba_viernes` y el alias `fan_viernes`).
- **Para el móvil:** el móvil no ve `localhost`. En el ordenador, pulsa F12, luego el icono del móvil (Ctrl+Mayús+M) y elige 390 px de ancho.

## 1. Entrar y crear la cuenta (T036)

- [ ] ★ Crear cuenta con un alias que lleve una palabra no permitida → el aviso del alias, y el usuario se conserva.
- [ ] ★ Crear la cuenta bien → entras en «Mi K-ME», con tu alias en la cabecera.
- [ ] Revisa la lista de palabras no permitidas: `app/src/catalogos/palabras-no-permitidas.js`.
- [ ] En «Entrar» y «Crear cuenta», ya no está la raya fucsia suelta encima de la tarjeta (E0098).

## 2. Mi escenario · HANGUL LIVE 001 (T043)

- [ ] ★ «Mi escenario» → HANGUL LIVE 001 → lee la miniclase.
- [ ] ★ Falla una pregunta a propósito → te deja volver a probar (sin perder nada).
- [ ] ★ Acierta las 3 → el aviso en magenta, **20 Kpopis** en la cabecera y «Luz Hangul 001» en «Mis tesoros» (Mi K-ME).
- [ ] ★ En «Mi K-ME», la tarjeta de Luz Hangul 001 en «Mis tesoros» (D082, E0097), en horizontal. A la izquierda, el lightstick encendido: bola blanca y rosa, con un reflejo curvo y un halo rosa sobre el papel lila; esquina fucsia, esquina de lámina irisada y purpurina abajo. A la derecha, sobre blanco: «LIGHTSTICK», el nombre, «Conseguido el» con la fecha de hoy y el origen. Mírala en el ordenador y en el móvil (390 px).
- [ ] Repítela entera → «Por repasar hoy, has ganado 5 Kpopis» (D087), sin volver a dar el tesoro. Repítela otra vez el mismo día → ya no da más («vuelve mañana»). En Mis Kpopis sale «Repaso de HANGUL LIVE 001».
- [ ] ★ **HANGUL LIVE 002 y 003 (D086):** al acertar, la «K» con comillas fucsias lleva a la siguiente pregunta; pasa el ratón por encima y llega con Tab: se ilumina. Al terminar la 001, «Siguiente clase: HANGUL LIVE 002». Completa la 002 (사랑, 행복, 미소) y la 003 (무대, 최애, 컴백): **+20 Kpopis** cada una, la primera vez; repetirlas no da más. «← Clase anterior» te lleva a repasar. En la 003, «Terminar la clase» vuelve a «Mi escenario».
- [ ] **Decide:** ¿te gustan los textos, los dibujos y el sitio de cada cosa? ¿Y los materiales del tesoro? ¿Pedimos a ChatGPT las texturas de purpurina y lámina irisada (T054)?

## 3. Colección «K» y canje (T046)

- [ ] ★ Avatar Studio → «Nuevo avatar»: se abre la pestaña **Colección «K»**, negra con sombra fucsia, y el avatar de presentación con el gorro y la falda con botas.
- [ ] ★ Botón amarillo «Canjear Kpopis» → el catálogo con el Top Destello y la Chaqueta, a 20 Kpopis, cada una con su vista previa.
- [ ] ★ «Canjear» el Top Destello → «¡Canjeado! Ya tienes Top Destello.», «Tienes 0 Kpopis» y «Ya es tuya».
- [ ] «Canjear» la chaqueta sin saldo → «No tienes Kpopis suficientes: te faltan 20.»
- [ ] ★ Vuelve al editor → el top sale en la pestaña «K»; la chaqueta, no.
- [ ] «Mi K-ME» → «Mis Kpopis»: «−20 Kpopis · Canje: Top Destello».
- [ ] **Decide:** los precios y las próximas piezas de canje.

## 3b. Colección Encore (T048)

- [ ] ★ En el catálogo de canje salen las seis piezas de Encore, con su precio propuesto y su vista previa. Con 10 Kpopis, canjea los pendientes o el lazo.
- [ ] Para probar las seis sin gastar: pídeme que se las dé a tu cuenta de prueba, como en los tests.
- [ ] ★ En «K»: la chaqueta y la falda de tu cuerpo, y los cuatro accesorios. Póntelos todos a la vez.
- [ ] Cambia de cuerpo («Cuerpo») y de rostro («Cara»): la ropa cambia de variante; los pendientes cuelgan de la oreja también con el rostro ovalado; el brazalete va en la muñeca.
- [ ] El lazo y el pin: al poner uno se quita el otro.
- [ ] Guarda, vuelve a abrir, haz un sello «Cuerpo entero» y descarga la photocard en PDF.
- [ ] Haz un sello «Cuerpo entero» con un avatar muy cargado (las seis piezas de Encore y más accesorios): la vista previa se actualiza (el límite ya es de 16 imágenes).
- [ ] **Decide:** los precios y los ojos del lote 07.
- [ ] **COLECCIÓN K · SPOTLIGHT (T049), propuestas sin canje:** en «K», baja hasta su apartado: el título, el lema «Brilla en tu propio escenario» y debajo sus piezas (las que llevan «Spotlight» en el nombre, las Pulseras Fanchant y los Pines Fan Signal). Combínalas con los tres cuerpos y rostros; las pulseras, con camiseta y con chaqueta. Al pasar el ratón por una miniatura, el nombre que sale también dice Spotlight. **Decide** cuáles se quedan, sus precios, y si Rizo necesita más contraste.

## 4. Avatar Studio (T040, T044, T045, T047)

- [ ] ★ **Varios accesorios (T047):** en «K», pon el gorro; en «Accesorios», pon los auriculares y las gafas → se ven los tres a la vez, el gorro debajo.
- [ ] ★ Pulsa otra vez las gafas → se quitan y el resto sigue puesto. «Sin accesorio» los quita todos. «Deshacer» los recupera.
- [ ] Añade el pin y el lightstick (en «K») → los cinco a la vez.
- [ ] Cambia el color del gorro (en «K», debajo de los accesorios).
- [ ] Prueba el lightstick, la falda con bolsillos y la falda con botas con los tres cuerpos («Cuerpo»).
- [ ] ★ **Lightstick encendido (T055):** en «K», al lado del de siempre, «Lightstick de estudio · encendido». Elígelo con los tres cuerpos y con alguna chaqueta, y con el gorro y las gafas. Al elegir uno, el otro se quita. Guarda, vuelve a abrir, haz un sello «Cuerpo entero» y descarga la photocard: tiene que salir encendido. **Decide:** ¿se nota bastante la luz a tamaño pequeño?
- [ ] ★ Ponle nombre y «Guardar» → sale en «Mis avatares». Ábrelo otra vez: está igual, con sus accesorios.
- [ ] «Mi ambiente»: cambia el color.
- [ ] ★ «Imprimir avatar» y las dos photocards en PDF.
- [ ] Cambia algo y sal sin guardar → te avisa.
- [ ] Abre el mismo avatar en dos pestañas y guarda en las dos → la segunda te ofrece «Guardar como copia».
- [ ] En «Mis avatares»: «Borrar los seleccionados» y «Borrar todos» (crea antes 2 o 3 de prueba).
- [ ] (Opcional, es largo) el límite de 20 avatares, con el borrado allí mismo.
- [ ] **Decide:** los moños que asoman bajo el gorro (T045); el pin fucsia sobre el gorro fucsia, que apenas se distingue; los cruces del lightstick con brazos y prendas (T044, con ChatGPT).

## 5. Imagen de perfil (T039)

- [ ] ★ En «Mis avatares», «Usar en mi perfil» → la cara sale en la cabecera, en el marco con forma de logo.
- [ ] En «Mi K-ME», «Tu imagen de perfil»: se ve y se puede quitar.

## 6. Sello Studio (T036, T044, T024)

- [ ] ★ Crea un sello con una palabra en hangul, tu avatar («Cuerpo entero») y hasta 3 adornos → «Guardar».
- [ ] ★ «Imprimir», «Photocard 55 × 85 mm (PDF)» y «Descargar PNG».
- [ ] Imprime la photocard en papel al **100 %** y mídela: tiene que dar 55 × 85 mm.

## 7. Connect (T041; desde E0113, la dirección A+C, T061)

- [ ] ★ **El muro A+C (D097):** «Connect» con «Aquí el fan tiene voz», tu mini imagen, «¿Qué quieres compartir hoy?» y «Crear publicación». El muro, en una columna; cada publicación, con el avatar de cuerpo entero (o el sello, o la inicial), el tipo como un trazo rosa, los iconos grandes y la emoción a la derecha.
- [ ] ★ **El compositor:** pulsa «Crear publicación» → se abre encima. Elige qué es, añade iconos con las pestañas (Emociones, Reacciones, Universo K-pop…), quita uno con «× Quitar» («n de 5»), elige cómo te sientes (sigue siendo obligatorio) y publica. Prueba también: Escape o «Cerrar» (lo preparado se queda), recargar la página (se recupera) y «Cancelar» (pregunta antes de borrarlo). Con el teclado: Tab y Enter.
- [ ] ★ Publica sin elegir diseño → sale tu avatar de perfil de cuerpo entero (con sus accesorios). Pulsa «Ver detalles» debajo: la lupa, como en «Mi K-ME».
- [ ] Publica con un avatar concreto y con un sello concreto.
- [ ] Edita o borra ese avatar → la publicación no cambia (es una copia).
- [ ] Mensaje con iconos: elige, quita, y comprueba que no deja más de 5.
- [ ] ★ **Los 21 iconos nuevos (D088):** en las pestañas Gestos, Celebrar, Planes y Símbolos. Escribe alguna frase de verdad, por ejemplo «¡Mañana es el cumple de mi bias!» con calendario, tarta y corazón con los dedos. **Decide:** ¿se entienden todos? ¿Cambiarías alguno?
- [ ] ★ **Tipo de mensaje (D084):** en el compositor, «¿Qué es?» (por ejemplo, Reto). En el muro, delante de los iconos, sale «RETO». Sin elegir, «MENSAJE». Sin iconos, no sale nada.
- [ ] ★ **El filtro y «Ver más»:** pulsa «Retos»: solo los retos. Con más de 30 publicaciones, «Ver más publicaciones» al final y «Volver a lo último».
- [ ] **Capturas:** `privado/capturas-connect-e0113/` (fuera de Git).
- [ ] Reacciona, quita «la última» y «todas las mías»; borra una publicación tuya.
- [ ] **Decide:** ¿te gustan los 7 iconos nuevos y el tamaño de la photocard?

## 8. En el móvil (390 px, con F12)

- [ ] ★ Cabecera y menú: «Hola, …», el saldo y el menú en dos filas, sin salirse.
- [ ] ★ Editor: la tarjeta del avatar queda **debajo** de «Guardar», sin taparlo (arreglado hoy, E0084).
- [ ] ★ Pestaña «K», «Accesorios» y el catálogo de canje: se leen bien y se pulsan sin esfuerzo.
- [ ] Mi escenario y Connect.
- [ ] Con la ventana a unos 900 px de ancho (F12, 900): el menú baja a su propia fila y «Hola, …» no se parte (arreglado hoy, E0096).

## 8b. K-ME · TÚ DECIDES (T053)

- [ ] ★ Al entrar, «Mi K-ME» con la variante A (D090, E0106) y sin los cuatro accesos (D091, E0107). De arriba abajo: el título, tu alias debajo (sin tarjeta) y, pequeña, «Cuenta creada el …»; «Mi avatar de perfil» y «Mi sello de perfil», uno al lado del otro; Mis Kpopis y Mis tesoros, también juntos (D092: primero Kpopis; la entrada «K-ME LIVE · RECUERDO», en la esquina de Mis tesoros); y al final «¿Qué viene después?». El alias sale una sola vez en la página (y en la cabecera, «Hola, …»). Los cuatro sitios siguen en la navegación de arriba.
- [ ] Haz la ventana más estrecha: en el móvil, todo uno debajo de otro.
- [ ] ★ **La lupa del avatar (D091, T057).** Necesitas un avatar en tu perfil.
  - **En reposo:** arriba a la derecha del avatar, «Ver detalles» con su lupa, y debajo del avatar, «Activa la lupa para explorar tu avatar». Pasar el ratón por el avatar no hace nada.
  - **Con el ratón:** pulsa «Ver detalles». Al lado del avatar sale «Lupa activa · 2,5×»; mueve el ratón por el avatar: el visor enseña esa zona ampliada y un marco fucsia la señala. El panel no tapa el avatar.
  - **Con el teclado:** Tab hasta «Ver detalles» y Enter. Las flechas mueven la zona; Inicio vuelve a la cara; Escape la cierra y el foco vuelve a «Ver detalles».
  - **En el móvil:** toca «Ver detalles». El panel sale debajo del avatar; arrastra la imagen del visor con un dedo. Fuera del visor, la página se desplaza como siempre. «Salir de lupa» la cierra.
  - **Con un avatar cargado** (gorro, chaqueta o lightstick de las colecciones): las texturas se ven, algo más suaves en el gorro de punto y el top de lentejuelas, que no tienen más detalle.
  - **Capturas para comparar:** `privado/capturas-lupa-e0107/` (fuera de Git).
- [ ] ★ **«Canjear Kpopis» (D093, T058):** en Mis Kpopis, el botón dorado con la moneda y, debajo, «Ropa y accesorios de Colección «K».». Pasa el ratón (se ilumina y sube un poco) y llega con Tab (contorno negro). Al pulsarlo, el catálogo de Colección «K».
- [ ] ★ **La lupa en Colección «K» (D094, T058):** «Ver detalles» bajo cada vista previa. Abre uno y después otro: solo queda abierto el último. Ratón, dedo, flechas y Escape, como en «Mi K-ME». Canjear sigue igual.
- [ ] ★ **Pestañas y franja de fans (D095, D096):**
  - arriba, las pestañas con su icono y su material, en todas las páginas; la página en la que estás lleva la esquina fucsia (también Mi escenario, la negra). Pasa el ratón (suben un poco) y usa Tab (contorno negro). Estrecha la ventana: por debajo de 1240 px el menú baja a su propia fila; en el móvil, dos filas;
  - en el ordenador, «Hola, alias» y después tu imagen de perfil; en el móvil, como antes;
  - en «Mi K-ME», la franja de público entre tu alias y las tarjetas, que la pisan un poco: en el ordenador, la foto de muchos fans con lightsticks (T059); en el móvil, el recorte del público (A2).
  - **Capturas:** `privado/capturas-e0110/` (fuera de Git).
- [ ] Los cuatro casos: sin imagen de perfil (con la cuenta nueva: la invitación), solo avatar, avatar y sello, y solo sello (la tarjeta que hay, a lo ancho, nunca una vacía). Prueba también con el zoom del navegador al 200 %.
- [ ] ★ La cabecera: el logo más grande, y tu cara o tu sello a su misma altura, junto a «Hola, …». En el móvil, todo en una fila.
- [ ] ★ **Prueba de la propuesta D «Tu luz, tu historia» (D089):**
  - **Qué mirar (con las fotos y materiales de ChatGPT, E0105):**
    - arriba, la foto del concierto con sus focos; abajo del todo, el público (una sola vez);
    - con la ventana ancha (1280 px o más), la foto del público en blanco y negro a la izquierda, con cinta fucsia, y el papel rasgado arriba a la derecha;
    - la entrada «K-ME LIVE · RECUERDO», negra, con muescas y el canto irisado;
    - el resplandor detrás de tu avatar;
    - las tarjetas blancas;
    - «Quitar» pequeño;
    - los botones con material: «¡Esta es mi favorita!», negro con filo fucsia (los cuatro accesos con material se quitaron en D091).
  - **Pasa el ratón** por los botones: suben un poco. **Usa Tab:** cada uno lleva el contorno negro de siempre.
  - **En el móvil,** sin collage, con la foto más ligera y el público al pie.
  - **Comprueba que todo se pulsa igual,** también donde hay adornos, y que votar no mueve la página.
  - **Capturas para comparar:** `privado/capturas-tu-luz-e0105/` (fuera de Git), con la maqueta, el antes y el ahora; con la variante A (D090), `privado/capturas-mi-kme-e0106/`.
  - **Decide:** ¿te gusta así? ¿La llevamos a las demás pantallas? ¿Los botones con material, también fuera de «Mi K-ME»?
- [ ] ★ Elige una tarjeta y pulsa «¡Esta es mi favorita!»: «¡Voto guardado!», tu tarjeta en fucsia con ✓ y los porcentajes. La página **no se recarga ni se mueve** (arreglado hoy, E0099); prueba también con la ventana a unos 900 px y en el móvil (390 px).
- [ ] Elige otra y vuelve a pulsar: cambia tu voto (no se suma). Sal y vuelve a entrar: sigue la tuya.
- [ ] Vota con otra cuenta (la de prueba) y mira cómo cambian los porcentajes.
- [ ] Con el teclado: Tab hasta las tarjetas, flechas para cambiar, Enter en el botón.
- [ ] En el móvil (F12, 390 px): las tarjetas, una debajo de otra, y el botón a lo ancho.
- [ ] Los iconos de ChatGPT, a la izquierda de «Propuesta futura» en cada tarjeta: se distinguen bien, también en la tarjeta elegida (rosa).
- [ ] **Decide:** si te gustan los iconos y la portada nueva (si no, se vuelve a la anterior).

## 8c. Setlist de «Mi escenario» y tipografía común (T062, desde E0114)

- [ ] **Setlist:** con una cuenta nueva, en «Mi escenario» las tres clases van numeradas (01, 02, 03), todas con «Sin empezar» y «Empezar», y ninguna destacada.
- [ ] Acierta una pregunta de la 001 y vuelve: la 001 tiene el borde fucsia, «EN CURSO», «1 de 3 preguntas acertadas» y «Seguir →» grande.
- [ ] Acierta una de la 002 y vuelve: ahora la destacada es la 002 (la última que tocaste); la 001 sigue diciendo su progreso y «Seguir», sin borde.
- [ ] Ninguna clase parece bloqueada: nada gris, sin candados; todas se abren.
- [ ] **Tipografía:** recorre Entrar, Mi K-ME, Mi escenario, Colección «K», Avatar Studio, Sello Studio y Connect: el título de cada página tiene el mismo tamaño; las ayudas y las etiquetas, también.
- [ ] En Avatar Studio, la letra es la misma que en el resto de la app; solo «muy tú.» y «Aquí se viene a crear.» son manuscritas. «Empieza por aquí» va con la letra normal.
- [ ] Los sellos guardados y su hangul se ven igual que antes.
- [ ] **Letra grande:** en el ordenador, Ctrl y + hasta el 200 %; en el móvil, la letra del sistema al máximo. Ningún texto se corta ni se pisa; si algo no cabe, baja de línea.
- [x] **Decidido con las capturas** (E0114): te gustan los títulos con el mismo tamaño, también los de los Studios, más pequeños. Confírmalo al verlo en el navegador.

## 8d. Canje de 5 Kpopis, paleta única y color de cada accesorio (T063, desde E0115)

- [ ] **Canje:** con una cuenta sin Kpopis, Colección «K» empieza por Pin Mi Luz y Pulsera Primera Fila (5 Kpopis) y dice «¿Te faltan Kpopis?» con lo que puedes ganar hoy y «Ir a Mi escenario».
- [ ] Completa una clase (20 Kpopis) y canjea el Pin: el saldo baja 5, sale «Ya es tuyo» y «Usar en Avatar Studio». La Pulsera dice «Ya es tuya»; los Pendientes, «Ya son tuyos».
- [ ] En Avatar Studio, pestaña «K»: ponte el Pin y la Pulsera (se llevan juntos). Mira la pulsera en la muñeca con los tres cuerpos.
- [ ] **Colores:** con el Pin y un lazo puestos, sale «Color de Pin Mi Luz» y «Color de Lazo…» por separado. Pinta uno: el otro no cambia. Guarda, sal y vuelve: siguen igual.
- [ ] **Paleta única:** el mismo juego de colores (con Carmín y Rojo coral) en la ropa, el gorro, el pelo, los ojos («Iris · Paleta K-ME»), el maquillaje, Sello Studio y el acento de «Mi ambiente».
- [ ] **Editor:** ya no pone «Vista al instante»; «Ver detalles» no tapa el número de la photocard en el móvil. Si ves algo pisado, haz una captura (T064).

## 8e. Reto de Connect y «PRIMER ENCORE» (T066, desde E0115)

Necesitas **dos cuentas de prueba** abiertas a la vez: una en una ventana normal y otra en una ventana privada (Ctrl + Mayús + N en Chrome). Llámalas A y B.

- [ ] **Reto (A):** en Connect, la tarjeta «RETO DEL FAN · Tu concierto en tres iconos». «Participar» abre su ventana: elige 3 iconos (no deja un cuarto), cómo te sientes y el diseño, y «Publicar mi participación». Ves «¡Participación publicada! Has ganado 5 Kpopis.», la cabecera suma 5 y la tarjeta dice «Completado».
- [ ] **Reto (B):** en «Retos del fan» del muro ves la publicación de A. Crear una publicación normal ya no pregunta el tipo.
- [ ] **Entrada:** en Mi escenario, después de las clases, la entrada «PRIMER ENCORE» con la energía. «Entrar al encuentro».
- [ ] **Apoyos (A):** pulsa «Un aplauso»: sale «Aplauso dado. ¡Gracias por tu apoyo!», el botón dice «Ya lo diste» y apareces en «Fans que han aportado» con «(tú)». La página no se recarga. Púlsalo otra vez: «Ya diste este apoyo» y la cuenta no sube.
- [ ] **La otra cuenta lo ve sola (B):** con la página de B abierta, sin tocar nada, en unos 5 segundos aparece A en los fans y sube la energía.
- [ ] **Teclado (B):** llega con Tab a «Un corazón» y pulsa Enter.
- [ ] **La meta:** entre A y B, los 3 apoyos de cada una (6 aportaciones): las dos ven «¡Lo hemos encendido juntos!» y «Recoger mi lightstick».
- [ ] **Recoger (A):** «Recoger mi lightstick» → «Guardado en Mis tesoros». En Mi K-ME, el tesoro «Primer Encore» con «Origen: PRIMER ENCORE». El encuentro no da Kpopis.
- [ ] **En el móvil (390 px):** la entrada y la página se leen sin cortes. Con la letra grande, mira también Mi escenario y HANGUL LIVE 001: ahí hay textos que se parten o se salen (T067).
- [ ] Ojo: las aportaciones son compartidas y se guardan. Si ya probaste con otras cuentas, la meta puede estar alcanzada desde el principio.

## 8f. Colección «K» con todas las piezas en el editor (T069, desde E0115)

- [ ] **Sin Kpopis:** con una cuenta nueva, abre Avatar Studio. En la pestaña «K» ves también lo que no tienes, con el borde de puntos dorado: el dibujo en color (nada gris), el nombre, el precio, «Te faltan … Kpopis» y «Cómo conseguir Kpopis» (lleva a Mi escenario).
- [ ] **Verla no la pone:** pulsa el dibujo de una pieza por canjear: el avatar no cambia.
- [ ] **Con Kpopis** (completa una clase): las piezas que te llegan dicen «Canjear». Púlsalo en el Pin Mi Luz: llegas a la página de canje, justo en el pin, marcado en fucsia, con «← Volver a tu avatar» arriba.
- [ ] Canjéalo y pulsa «Usar en Avatar Studio»: vuelves al editor y el pin ya se puede poner, con su «Color de Pin Mi Luz». Ya no sale por canjear.
- [ ] Prueba lo mismo con un avatar guardado: «Volver a tu avatar» te devuelve a ese avatar, no a uno nuevo. Si tenías cambios sin guardar, el editor te avisa antes de salir.
- [ ] **En el móvil (390 px):** las tarjetas se leen enteras.

## 8g. Continuidad de Encore y letra grande (T070, desde E0116)

Otra vez con **dos cuentas** (A en una ventana normal, B en una privada).

- [ ] **Mi escenario:** después de las clases, «Encuentros de fans» con dos entradas: PRIMER ENCORE (con su lightstick) y «Luces que nos unen» (con sus tres apoyos en amarillo y sin premio).
- [ ] **«Luces que nos unen» (A):** da los tres apoyos. En «Tu participación»: «Tus apoyos: 3 de 3», «Meta colectiva: en curso» y el mensaje «Tu luz ya forma parte de este encuentro. Puedes volver para ver cómo crece nuestra energía», con «Otra ocasión de participar: PRIMER ENCORE». No hay nada que recoger.
- [ ] **(B)** da sus tres apoyos: las dos veis «Meta colectiva: alcanzada» (A, sin recargar, en unos segundos).
- [ ] **Primer Encore:** lo de Luces no cuenta aquí (A empieza con «0 de 3»). Con los tres apoyos de cada una: «Lightstick Primer Encore: listo para recoger»; al recogerlo, «guardado en Mis tesoros». Abajo, «Otros encuentros».
- [ ] **Volver:** sal y vuelve a entrar en los dos encuentros: tus apoyos siguen ahí y repetir uno no suma.
- [ ] **Letra grande:** en el móvil, con la letra al máximo (en Chrome, Ajustes › Aspecto › Tamaño de fuente: muy grande), mira Mi escenario (el número de cada clase va encima del título y «Mi escenario» se lee entero), HANGUL LIVE 001 y una pregunta, el editor («Hazlo muy tú.» y «Ver detalles» debajo del avatar) y los encuentros: nada cortado ni que obligue a desplazarse a los lados.
- [ ] **La muestra autónoma** (`editor-avatar/editor-avatar/KME_ABRIR_MUESTRA.html`, con doble clic): la pestaña «K» lleva su marca.
- [ ] **Vídeo** (en «Luces que nos unen»; Primer Encore no tiene): el reproductor de YouTube con «‘NEW STAR WARS’» de Mnet K-POP, que no arranca solo; «Del canal oficial Mnet K-POP» y «Ver en YouTube» debajo. Dale a reproducir y, mientras suena, da un apoyo (y que la otra cuenta dé otro): el vídeo no se corta. Verlo no da Kpopis ni apoyos. En el móvil, el reproductor se ve entero.

## 8h. Sello Studio: ir a Avatar Studio y volver, «Usar en mi perfil» y adornos (T073, desde E0117)

Con una cuenta **sin avatares** (crea una nueva en «Crear cuenta»).

- [ ] **Ir y volver:** en «Nuevo sello», cambia algo (un color, el nombre). Abre «02 · Avatar» y pulsa «Crea uno en Avatar Studio»: va a Avatar Studio **sin** la ventana «¿Salir del sitio?». Arriba, «← Volver a tu sello».
- [ ] **Guarda el avatar:** el mensaje dice «Avatar guardado en tu cuenta. Ya puedes volver a tu sello.». Pulsa «← Volver a tu sello»: tu sello está como lo dejaste, con «Hemos recuperado tu sello a medias. Ya puedes elegir tu avatar en «02 · Avatar».», «02 · Avatar» abierto y tu avatar nuevo en la lista.
- [ ] **Con «Atrás»** (otra cuenta sin avatares): lo mismo, pero volviendo con la flecha del navegador: también recupera el sello y el avatar nuevo sale en la lista.
- [ ] **Guardar el sello:** al pulsar «Guardar sello», la página vuelve justo ahí, con «✓ Sello guardado en «Mis sellos».», «Usar en mi perfil» y «Ver «Mis sellos»». Si cambias algo, el bloque se esconde hasta que guardes. «Usar en mi perfil» te lleva a Mi K-ME con el sello en tu perfil; al volver a guardarlo, dice «En tu perfil».
- [ ] **Adornos:** en «Detalles», cada adorno es un desplegable como el de los colores: cerrado, «Adorno 1: Corazón» con su dibujo; abierto, una casilla por adorno con su dibujo y su nombre. Elegir otro cambia la vista previa. Con el teclado: Tab llega a las casillas y las flechas cambian de adorno.
- [ ] **En el móvil:** las casillas de los adornos van en dos columnas (en una con la letra al máximo) y el bloque «Sello guardado» se lee entero.

## 8i. «Luces que nos unen»: actuaciones, mensajes y reacciones (T074, desde E0118)

Abre la app con **http://localhost:3000** (no con 127.0.0.1: así, YouTube no deja reproducir algunos vídeos). Con **dos cuentas** (A en una ventana normal, B en una privada), en Mi escenario › «Luces que nos unen».

- [ ] **Elegir:** arriba, «Buscar grupo» y las 12 actuaciones. Escribe «txt» y luego «tomorrow»: queda solo TOMORROW X TOGETHER (TXT). Borra y pulsa otra (por ejemplo, TWICE): cambia el vídeo sin recargar la página y **no empieza a sonar** hasta que pulsas reproducir. B sigue con el suyo.
- [ ] **Debajo del vídeo:** solo el título, «Ver en YouTube» y «Condiciones de YouTube».
- [ ] **Los 12 grupos, en mayúsculas (desde E0155):** al desplegarlos (y en las sugerencias al escribir), todos igual, también STRAY KIDS y AESPA.
- [ ] **Escribir (A):** en «¿Qué te hace sentir esta actuación?», «Tu mensaje será sobre: TWICE · TT». Elige dos o tres iconos y, **antes de publicar**, pulsa otra actuación: el mensaje sigue siendo sobre TWICE y aparece «Que sea sobre…» para cambiarlo. Publica: «Tu mensaje sobre TWICE · TT ya está en la conversación.» y el vídeo no se ha cortado.
- [ ] **La conversación:** en «Todo el encuentro», el mensaje con tu imagen de perfil, tu alias, «Sobre TWICE · TT», los iconos y «Ver esta actuación». En «Esta actuación», solo los de la que estás viendo.
- [ ] **B:** con un icono elegido en su compositor (sin publicar), espera unos segundos: le llega el mensaje de A sin recargar, y su icono y su vídeo siguen ahí. Reacciona con un corazón: A lo ve en unos segundos. «Ver esta actuación» le pone a B el vídeo de TWICE, parado.
- [ ] **Borrar:** B no tiene «Borrar» en el mensaje de A; A borra el suyo y desaparece también para B.
- [ ] **Límites:** publica dos mensajes seguidos: el segundo dice «Espera unos segundos antes de publicar otro mensaje.».
- [ ] **Luz fandom:** «N fans han aportado su luz» cuenta a quienes dieron apoyos (publicar no suma). Los tres apoyos siguen debajo; con la meta, «Sigue en la conversación».
- [ ] **Sin premios:** publicar y reaccionar no cambian tus Kpopis ni tus tesoros.
- [ ] **En el móvil (y con la letra al máximo):** las actuaciones en una fila que se desliza; justo debajo del vídeo, el compositor; después, la conversación. Nada se sale de lado.
- [ ] **Primer Encore:** igual que antes, sin vídeo ni conversación.

## 8j. «Imprimir y llevar contigo» y «TÚ DECIDES» (T076, desde E0119)

Con una cuenta que tenga al menos un avatar y un sello.

- [ ] **Llegar:** en «Mis avatares», con un avatar a la vista, «Imprimir y llevar contigo»: la página se abre con ese avatar elegido y sus photocards. Lo mismo desde «Mis sellos» con un sello, y desde el editor de un avatar o de un sello ya guardado («Más formas de imprimir…», debajo de sus botones de imprimir).
- [ ] **Tres accesos (E0162, D154):** arriba, «Photocards», «A tu medida» y «Para productos», cada uno con su icono. Al pulsar uno, solo se ve su apartado y él queda en fucsia; cambia de uno a otro y comprueba que lo que elegiste sigue igual. Desde Avatar Studio y Sello Studio, el botón «Imprimir y llevar contigo →» (sin abrir «Imprimir y descargar»); con un avatar o sello nuevo, primero pide guardarlo. (Antes, E0123: «A · Photocards», «B · Impresión libre en casa» y «C · Diseños para otros productos».)
- [ ] **Photocards (avatar):** «Imprimir avatar» (tamaño libre) abre **el diálogo de impresión** de tu navegador (antes solo abría el dibujo en otra pestaña): elige tu impresora o «Guardar como PDF», o pulsa «Cancelar»; al terminar, la pestaña del dibujo se cierra sola y vuelves a la página. «Photocard · PDF · 55 × 85 mm» y «54 × 86 mm» descargan el mismo PDF A4 con guías que en Avatar Studio. Debajo se dicen sus medidas y píxeles y que los PDF se imprimen al 100 %.
- [ ] **Impresión libre en casa (B, con tu impresora):** elige «Tu avatar», escribe un ancho (por ejemplo, 8): el alto y los píxeles salen solos. Pulsa «Imprimir»: se abre el diálogo de impresión; en «Más ajustes», pon la escala al 100 % (o «Tamaño real») e imprime. **Mide la hoja con una regla:** el avatar debe medir el ancho que escribiste. Prueba también con tu sello, «Descargar PNG» a 150 y a 300 ppp, y un ancho que no vale (30): avisa y no deja imprimir.
- [ ] **Tamaño de los diseños (C):** en «Tamaño y resolución del archivo», cambia el lado largo (por ejemplo, 30) y la resolución (150 ppp): los píxeles cambian; al cambiar de producto, el tamaño vuelve al de partida de ese producto (en la taza, «Alto»).
- [ ] **Photocards (sello):** «Imprimir», «Photocard 55 × 85 mm (PDF)» y «Descargar PNG», igual que en Sello Studio. El sello no tiene el tamaño 54 × 86.
- [ ] **Cambiar de creación:** elige otro avatar u otro sello arriba: cambian el dibujo y lo que se imprime, sin recargar.
- [ ] **Otros productos:** prueba «Solo avatar», «Solo sello» y «Avatar y sello juntos» en camiseta, tote bag y taza: el ejemplo cambia (dice «Ejemplo orientativo») y debajo salen los píxeles y los centímetros a 300 ppp. Descarga un PNG y ábrelo: es solo tu diseño, entero, con el fondo transparente, sin la camiseta ni botones, y su nombre dice qué es (por ejemplo, «kme-taza-avatar-y-sello-….png»).
- [ ] **Los dos juntos:** con «Avatar y sello juntos», en los tres productos van uno al lado del otro, igual de altos y apoyados en la misma línea; en la taza, más separados. En «¿Cuál va a la izquierda?», elige «El sello»: el sello pasa a la izquierda en el ejemplo y en el PNG (su nombre dice «sello-y-avatar»).
- [ ] **Uno encima del otro (D122):** con la camiseta o la tote bag, en «Con los dos, ¿cómo van?», elige «Uno encima del otro». La pregunta cambia a «¿Cuál va arriba?»; prueba los dos. En el ejemplo y en el PNG, uno encima del otro, igual de anchos y centrados (su nombre dice «avatar-sobre-sello» o «sello-sobre-avatar»). Después elige la taza: «Uno encima del otro» se desactiva, vuelven a ir uno al lado del otro y debajo pone «En la taza no caben uno encima del otro…».
- [ ] **Texturas:** con un avatar con el gorro de punto u otra pieza de tela, en la camiseta sale el aviso de que las texturas pueden verse borrosas.
- [ ] **Nada se compra:** no hay carrito, pagos ni envíos.
- [ ] **En el móvil (y con la letra al máximo):** todo se lee sin cortes ni salirse de lado; las opciones se eligen con el dedo y con el teclado (flechas).
- [ ] **TÚ DECIDES (Mi K-ME):** tres propuestas: K-ME EXCHANGE, MY STAGE y K-ME PRINT · Compra integrada, con su icono de impresora y la nota de que imprimir y descargar ya se puede. FAN EVENTS ya no está. Vota y cambia el voto, con y sin recargar.

## 8k. «Mis avatares» con el diseño aprobado (T077, desde E0123)

Con una cuenta con tres avatares o más (y, para el último punto, una sin ninguno).

- [ ] **La página:** arriba, la foto de la photocard con la cinta fucsia y «Mis avatares»; debajo, un solo avatar grande y, a su lado, «Nombre y acciones». Ninguna miniatura.
- [ ] **Elegir:** con «Ver avatar» o con las flechas, cambia el avatar, su nombre y «2 de 3», sin recargar. En el primero no hay «←» y en el último no hay «→». Con el teclado (Tab e Intro) también.
- [ ] **Las acciones son las del que ves:** «Abrir avatar» abre ese en el editor; «Usar en mi perfil» (o «En tu perfil»), «Imprimir y llevar contigo», «Duplicar» (enseña la copia) y «Borrar» (plegado, con «Sí, borrar»).
- [ ] **El nombre:** pulsa una idea («Look de concierto», «Día de comeback», «Mi luz», «A mi manera»): solo rellena el campo y avisa de «Sin guardar». Si cambias de avatar sin guardar, te pregunta. Pulsa «Guardar nombre»: dice «Nombre guardado.» y tu alias no cambia. Prueba un nombre vacío o de más de 40 caracteres: no se guarda.
- [ ] **Gestionar colección:** se abre una ventana con los nombres y sus casillas, sin nada marcado; «Borrar los seleccionados» está desactivado hasta que marcas uno. «Cancelar», la «×» y Escape la cierran sin borrar nada. Si eliges y borras, primero sale la confirmación de siempre.
- [ ] **En el móvil (y con la letra al máximo):** el avatar arriba y el nombre y las acciones debajo; nada se sale de lado; la ventana de gestión cabe en la pantalla.
- [ ] **Sin avatares:** «Todavía no tienes avatares» y «Crear un avatar».
- [ ] **Un avatar nuevo (D125):** al pulsar «Crear un avatar», empieza con el moño, los auriculares de estrella, la camiseta con estrella y la falda negra, y los ojos «Dulces» en azul eléctrico con el guiño derecho. Cambia algo y pulsa «Restaurar base»: vuelve a ese mismo avatar.

## 8l. «Entrar en K-ME» definitiva (T079, desde E0127)

Sin sesión (pulsa «Salir» si estás dentro), en http://localhost:3000/entrar.

- [ ] **En el ordenador:** la foto del concierto con su velo rosado; el logo grande a la izquierda, a la altura del bloque que va de «Usuario» a «Crear cuenta» (el título queda aparte, arriba); a la derecha, los campos con su brillo suave, «Mantener sesión abierta» y su ayuda (sobre un fondo oscuro), «Entrar» y la zona oscura con «Crear cuenta». Abajo, una sola vez, «Sin fan no hay idol.», debajo de las cabezas de los fans. La photocard con tu avatar y el peluche se ven enteros, sin nada encima. Compárala con la referencia aprobada.
- [ ] **Ventana más estrecha o más baja:** el bloque se aparta un poco a la izquierda, sin tapar la photocard; si la ventana es baja, la página se desplaza y el lema queda al final, sin tapar nada.
- [ ] **Con el teclado:** Tab pasa por Usuario, Contraseña, la casilla, «Entrar» y «Crear cuenta», y siempre se ve dónde estás.
- [ ] **Un error:** entra con una contraseña mal: sale «Los datos introducidos no son válidos.» junto al título, el formulario se vacía y el logo no se mueve.
- [ ] **Entrar de verdad** con tu cuenta, y «Crear cuenta» lleva al registro de siempre.
- [ ] **En el móvil (y con la letra al máximo):** todo en una columna (logo, título, campos, «Entrar», registro y el lema al final), sin salirse de lado. En el móvil no sale el bolso.
- [ ] **El pie** ya no dice «K-ME · fase 1 · cuentas ficticias de prueba» en ninguna página.

## 8m. La pestaña actual y los títulos (T080, desde E0128)

Con tu cuenta, en el ordenador y en el móvil.

- [ ] **La pestaña de la pantalla en la que estás:** a los lados, las comillas fucsias del logo, y alrededor, un halo rosa que sobresale del botón. El botón conserva su material: Mi K-ME blanco, Avatar Studio con tela y costura, Sello Studio con papel, Connect redondo y Mi escenario negro con su canto irisado. Ya no hay esquina fucsia doblada. Pruébalo en las cinco.
- [ ] **Las pantallas de dentro marcan su pestaña:** el editor de avatar y Colección «K» marcan Avatar Studio; el editor del sello, Sello Studio; las clases y los encuentros, Mi escenario. «Imprimir y llevar contigo» marca Avatar Studio desde «Mis avatares» y Sello Studio desde «Mis sellos». Nunca hay dos marcadas.
- [ ] **El halo y las comillas no tocan nada:** ni las otras pestañas ni la imagen de perfil, también con la ventana estrecha (el menú baja a su fila) y en el móvil.
- [ ] **Con el teclado:** al llegar con Tab a la pestaña actual, sale un anillo oscuro alrededor del botón, distinto del halo rosa.
- [ ] **Los títulos:** en Mi K-ME, Mis avatares, el editor de avatar, Mis sellos, el editor del sello, Colección «K», Imprimir, Connect, Mi escenario, una clase de HANGUL LIVE, una pregunta y los dos encuentros, el título va debajo de la navegación, a la izquierda, con la misma letra y la misma raya fucsia, y con el mismo aire arriba y abajo. Nunca encima de una foto, del cartel negro o dentro de una tarjeta.
- [ ] **Lo que se queda debajo:** la foto de Mis avatares y la de Mi escenario, con su frase; el cartel negro de las clases, con su lema en amarillo; el editor de avatar, igual por dentro (paneles y tamaño del avatar).
- [ ] **En el móvil y con la letra al máximo:** los títulos largos se parten sin salirse de lado.
- [ ] **Excepción en Mi K-ME (desde E0129):** el título lleva más aire encima, para que se vea la foto, y 28 px hasta las tarjetas (24 en el móvil).

## 8n. «Mi K-ME» definitiva y la votación (T081, desde E0129)

Con tu cuenta, en el ordenador y en el móvil. Abre la app con `localhost`.

- [ ] **Como en H:** la foto de fans (auriculares y denim a la izquierda; bolso, photocard y Rizo a la derecha), suavizada, que se funde hacia el carbón; sin la franja de concierto, los adornos ni el lila. Tarjetas blancas; el pie oscuro, con «Sin fan no hay idol.» una sola vez. En el móvil, el bolso, la photocard y Rizo arriba a la derecha, y el título libre a la izquierda.
- [ ] **El título «Mi K-ME»:** alineado con el borde de las tarjetas, con su raya rosa, cerca de ellas. Con la ventana más estrecha (por debajo de 1440 px), un halo rosa claro alrededor de las letras, para que se lean sobre la chaqueta.
- [ ] **Al cargar, en tu portátil (desde E0154):** el avatar y el sello se ven enteros sin bajar, centrados en su tarjeta; el título, más arriba y con aire hasta las tarjetas; a los lados, los fragmentos del fondo (chaqueta, auriculares, bolso y photocard) sin tapar.
- [ ] **Tus datos, los reales:** tu avatar y tu sello de perfil (no los de la captura), tus Kpopis y tus tesoros. El avatar, del mismo tamaño que antes, con «Ver detalles».
- [ ] **Sin imagen de perfil y sin avatares:** «Tu espacio empieza contigo», «Crear mi primer avatar», que abre el editor nuevo, y la ayuda debajo. (Prueba con una cuenta nueva).
- [ ] **Sin imagen de perfil pero con avatares guardados:** «Elegir mi avatar», que lleva a Mis avatares; no se elige ninguno solo. Pulsa «Usar en mi perfil» en uno y vuelve: sale tu avatar.
- [ ] **Solo avatar, solo sello y los dos:** su tarjeta, sin la bienvenida ni una tarjeta vacía; con los dos, el avatar a la izquierda y el sello a la derecha.
- [ ] **Mis Kpopis (desde E0151):** la moneda con el saldo, grandes, «Se ganan en…» (en dos líneas iguales) y «Canjear Kpopis», en el centro de la tarjeta; el título y los movimientos, a la izquierda; ya no hay «Ropa y accesorios…». Con dos tesoros o más, el bloque del saldo, la frase y el botón queda centrado entre el título y la línea de «Movimientos», con el mismo aire encima y debajo, y los movimientos van al final de la tarjeta (desde E0153).
- [ ] **La votación:** la ayuda «Elige qué funcionalidad quieres primero. Puedes cambiar tu voto cuando quieras.». Elige una tarjeta: sale «Sin guardar: pulsa «Guardar mi voto».». Pulsa «Guardar mi voto»: «¡Voto guardado!» y «Resultados de todos los fans: N votos.». Vuelve a guardar la misma: los porcentajes no cambian (salvo que otra de tus cuentas vote entre medias). Cambia de propuesta y guarda: solo se mueve tu voto. Recarga: sigue marcada la tuya.
- [ ] **«Atrás»:** elige otra tarjeta sin guardar, ve a Connect y vuelve con «Atrás»: la marcada vuelve a ser la de tu voto guardado.
- [ ] **Recuerda:** en tu base de datos ya votan dos de tus cuentas, una por EXCHANGE y otra por MY STAGE. Con esos dos votos, cada propuesta tiene el 50 %: son los resultados de todos los fans.

## 8o. «Mis avatares» en su funda de photocard (T087, desde E0152)

Con tu cuenta, en el ordenador (también en un portátil) y en el móvil, con la letra normal y al máximo.

- [ ] **Como en la referencia:** fuera, el vestuario (chaqueta, auriculares, lazos, bolso) más suave; la funda de PVC con el borde fino y la anilla pequeña con su estrella; dentro, solo el fondo limpio. Ninguna prenda dentro de la funda.
- [ ] **El título** «Mis avatares», en blanco, con su antetítulo rosa y el lema debajo; la anilla no pisa ningún texto.
- [ ] **La barra:** elegir el avatar, las flechas y «2 de 3» enteros en su cápsula; «Gestionar colección» y «Crear un avatar» en la otra. Con un avatar, sin selector; con veinte, el aviso del máximo en vez de «Crear».
- [ ] **El avatar:** grande, entero y a la izquierda, en una tarjeta que termina tras su nombre (sin hueco blanco debajo). En un portátil, al entrar se ven «Abrir avatar» y buena parte del avatar sin bajar.
- [ ] **El panel «Tu avatar»:** «Abrir avatar» lo primero, con el lápiz, y abre el editor de siempre; después el nombre y sus ideas, «Guardar nombre», «Usar en mi perfil» (o «En tu perfil»), «Imprimir y llevar contigo», «Duplicar» y «Borrar» plegado. Sin títulos repetidos.
- [ ] **Todo sigue funcionando:** cambiar de avatar sin recargar, renombrar (con «Sin guardar» antes de guardar), el perfil, imprimir, duplicar, borrar y «Gestionar colección» (Escape la cierra).
- [ ] **Sin avatares:** la misma funda, con «Crear un avatar».
- [ ] **En el móvil:** una columna; «Gestionar» y «Crear» en una fila; nada se sale de lado.

## 8p. El editor de avatares en «Rosa humo» (T088, desde E0156)

Con tu cuenta, en el portátil y en el móvil. Abre un avatar guardado y uno nuevo («Crear un avatar»).

- [ ] **Al entrar:** el fondo es Rosa humo (rosa grisáceo) desde el primer momento, sin ver antes el color papel de siempre; las tarjetas y paneles, blancos; el fucsia de siempre. La cabecera y el pie, como en las demás pantallas.
- [ ] **El título y los márgenes** («← Mis avatares», «K-ME / AVATAR STUDIO», «Hazlo muy tú.» y los lados) van del mismo Rosa humo que el editor, sin franjas de otro color.
- [ ] **El avatar** se ve sobre su tarjeta clara, igual que antes.
- [ ] **«Mi ambiente»:** al abrirlo, «Rosa humo» y «Blanco» marcados, con su nombre (no «Color anterior»). Elige otro fondo (por ejemplo Cielo): cambian también el título y los márgenes. Prueba también Papel cálido (el de antes) y otros paneles y acentos.
- [ ] **«Restaurar estilo K-ME»** vuelve a Rosa humo, Blanco y Fucsia. «Listo», la cruz, Escape y el clic fuera lo cierran; con el teclado, el foco vuelve a «Mi ambiente».
- [ ] **Temporal, como antes:** sal y vuelve a entrar → otra vez Rosa humo.
- [ ] **Todo se lee bien** (los textos oscuros sobre el rosa) y nada se sale de lado; en el móvil, «Mi ambiente» cabe en la pantalla.
- [ ] **Las descargas no cambian:** «Imprimir avatar», las photocards en PDF y el PNG salen con su papel de siempre, no rosa.
- [ ] **Decide:** ¿te gusta cómo queda? Si prefieres alrededor del dibujo un blanco puro en vez del rosa muy claro de la tarjeta, dímelo.

## 8q. Connect definitivo (T089, desde E0157)

Con tu cuenta, en el portátil y en el móvil (también con la letra al máximo), y compárala con REFERENCIA-DESKTOP y REFERENCIA-ESTRECHA.

- [ ] **Como en la referencia:** fondo rosa ahumado y granate con las personas en los márgenes, el centro despejado y, hacia el pie, carbón. Ni lavanda, ni círculos, ni el recorte con cinta. Las tarjetas, blancas.
- [ ] **El título** «Connect» y «Aquí el fan tiene voz», en blanco, a la izquierda, con la raya fucsia; la navegación, como siempre, con Connect marcada.
- [ ] **Hangul Live:** la franja blanca y fina bajo el título, con el libro fucsia, «Hangul Live», «Aprende coreano a tu ritmo.» y «Entrar →» negro con el filo fucsia (igual que «Crear publicación» y «Participar»). Al pulsar cualquier parte de la franja, abre Hangul Live. En el móvil, el texto en dos líneas.
- [ ] **Todo sigue igual por dentro:** «Crear publicación» (publicar, el borrador, Escape), el reto («Participar», y después «Completado» y «Ver mi participación»), los filtros, «Ver más publicaciones» y «Volver a lo último», las reacciones, «Tus reacciones», borrar lo tuyo y la lupa.
- [ ] **Se lee bien:** los textos blancos sobre la foto, y «Ver más» y «Volver a lo último» abajo, sobre el oscuro.
- [ ] **Con el teclado (Tab):** el foco se ve en la franja de Hangul y en los filtros (anillo blanco sobre el fondo oscuro).
- [ ] **El avatar** de cada publicación, sobre papel rosa suave (ya no lila).
- [ ] **Nada se sale de lado** en el móvil, y el pie con el lema sale una vez.

## 8r. Primer Encore definitivo y la vuelta de los encuentros (T090, desde E0158)

Con tu cuenta, en el portátil y en el móvil, y compáralo con REFERENCIA-PRINCIPAL-META-ALCANZADA (y la de la meta pendiente y la estrecha).

- [ ] **Arriba:** el fondo del público con los dos focos, «← Volver a Mi escenario» (grande, subrayado), «ENCUENTRO DE FANS» y «PRIMER ENCORE» en blanco. Mi escenario, marcada en la navegación.
- [ ] **La energía:** su panel, con «Actualizar» y su icono de flechas a la derecha del título; debajo, la barra, «N % · n de 6 aportaciones» y cuántos fans han aportado su luz.
- [ ] **Un solo panel blanco:** «Tu apoyo» con «Puedes dar cada apoyo una vez.», los tres botones y tus apoyos; a la derecha, el lightstick (sin el soporte negro ni la cinta) con su estado; abajo, «Fans que han aportado» centrado con sus recuadros.
- [ ] **Ya no salen:** «Sin coste…», «Quienes han dado algún apoyo…», «Otros encuentros» ni «Otra ocasión de participar», y «Tu participación» ya no repite la meta ni el lightstick.
- [ ] **Funciona igual:** dar un apoyo (sin recargar), «Recoger mi lightstick» cuando toca (negro con el filo fucsia), «Actualizar», y con los tres apoyos, el reconocimiento.
- [ ] **«Luces que nos unen»:** la misma vuelta; ya no está el bloque de frases sobre el fondo, y en «Dar apoyo» sale «Puedes dar cada apoyo una vez.». El vídeo, el buscador, la conversación y «Fans» siguen igual.
- [ ] **En el móvil:** todo apilado, el lightstick pequeño junto a su explicación, nada se sale de lado.

## 8s. «Mis sellos» definitivo y el botón de imprimir (T091, desde E0158)

Con tu cuenta (y si puedes, con muchos sellos), en el portátil, la tableta y el móvil, y compáralo con REFERENCIA-SELLOS-DESKTOP y -MOVIL.

- [ ] **El fondo:** rosa humo hacia carbón, con el bolso y el sello en su funda abajo a la derecha, entero (ninguna tarjeta lo tapa), sin ver una línea de corte arriba.
- [ ] **Arriba:** «Mis sellos» en blanco; la franja «Pequeñas creaciones que hablan de ti.» más baja; el contador y los botones de borrar, más juntos; «Borrar todos», claro con letras granates (ya no negro).
- [ ] **Las tarjetas:** las mismas, en el mismo orden; nombres y acciones centrados, la casilla de «Elegir para borrar» a la izquierda.
- [ ] **«Imprimir y llevar contigo»:** en cada sello, un botón blanco con la impresora con corazón, igual que el de «Mis avatares»; al pasar el ratón se pone rosa sin moverse, y abre la impresión con ese sello ya elegido. Prueba también el de «Mis avatares».
- [ ] **Todo sigue funcionando:** abrir y editar, usar en el perfil, duplicar, borrar los seleccionados y todos (con su confirmación).

## 8t. Acceso y recuperación (T092, desde E0159)

En el portátil (y si puedes, en una ventana de 1280 × 720) y en el móvil. Crea una cuenta **de prueba** (no la tuya). Si haces capturas del código, tápalo antes de enseñarlas.

- [ ] **Las cuatro pantallas con el mismo diseño:** «Entrar», «Crear tu cuenta», «Recuperar acceso» y «Guarda tu código»: la foto del concierto, el logo original a la izquierda (arriba en el móvil) y el lema una sola vez, al pie. En el portátil, cada formulario se ve entero sin desplazar. El logo, más grande que en E0159, centrado con todo el formulario (del título al final) y a la misma altura en las cuatro pantallas, también con el aviso «Has cerrado la sesión.» (D150). El formulario, más estrecho y con los recuadros algo más bajos, pero cómodo de leer y pulsar; el código de «Guarda tu código», en una línea (D151).
- [ ] **«Crear cuenta» en Entrar:** con el ratón encima, el botón se pone blanco con el filo fucsia y aparecen las comillas del logo a los lados; con Tab, igual (más el anillo blanco del foco). No se mueve nada (D152).
- [ ] **«Crear tu cuenta»:** Usuario y Alias público en una fila, Contraseña y Repetir contraseña en otra (en el móvil, uno debajo de otro), el aviso «Tu acceso, protegido» y «Crear cuenta».
- [ ] **«Guarda tu código»:** sale al terminar el registro, con el código en grupos. «Copiar código» dice «Código copiado.»; «Descargar» baja un .txt con tu alias y el código. Lee el aviso y pulsa «Ya lo he guardado · Ir a entrar».
- [ ] **Entrar:** con la cuenta nueva. Debajo de «Entrar», el enlace «¿Has olvidado tu usuario o contraseña?».
- [ ] **Recuperar:** sal y pulsa ese enlace. Prueba primero un código inventado: sale «El alias o el código no son válidos.». Después, tu alias y el código guardado (en minúsculas también vale).
- [ ] **Paso 2:** «Ver mi usuario», o una contraseña nueva dos veces. Sale tu usuario y un **código nuevo**: el anterior ya no vale (compruébalo). Entra con la contraseña nueva.
- [ ] **Gestionar mi cuenta:** al final de Mi K-ME, «Gestionar mi cuenta». Cambia la contraseña (la actual, la nueva y repetirla) y genera un código nuevo (con la contraseña): el anterior deja de valer.
- [ ] **Una cuenta de antes:** en Mi K-ME sale «Tu cuenta todavía no tiene código de recuperación.» junto a «Gestionar mi cuenta»; allí lo configuras.
- [ ] **Con el teclado (Tab)**, en Entrar: usuario, contraseña, la casilla, «Entrar», «¿Has olvidado…?» y «Crear cuenta», con el foco visible.
- [ ] **Decide:** qué hacer con el borrado voluntario de la cuenta (T093). Hoy no hay forma de borrarla desde la app.

## 8u. El saludo de «Mi K-ME» (T095, desde E0161)

En el portátil y en el móvil, con tu cuenta y, si puedes, con una de prueba sin imagen de perfil.

- [ ] **Debajo de «Mi K-ME»,** a la izquierda: 안녕! en fucsia (con su exclamación) y ¡Hola! en negro entre las comillas del logo, en la misma línea, sin punto. Se lee bien sobre la foto, sin un resplandor blanco grande.
- [ ] **Nada más cambia:** la cabecera (con tu alias) y las tarjetas, como estaban.
- [ ] **Al cargar en el portátil,** el avatar y el sello se ven enteros, sin desplazar.
- [ ] **Sin imagen de perfil:** la tarjeta de bienvenida ya no dice «Tu espacio empieza contigo»; empieza por «Crea tu primer avatar…» (o «Elige uno de tus avatares…») y su botón.

## 9. Teclado y contraste (T030)

- [ ] Recorre con Tab «Entrar», el editor y Connect: siempre se ve dónde estás (el foco).
- [ ] Los botones fucsia llevan el texto negro y se leen bien; el borde de los campos se ve.
- En Chrome sin ventana, el asistente midió el contraste de 18 páginas y estados: **0 fallos** (V107). Falta solo tu vistazo.

## Al terminar

Mándame: los pasos que fallaron (con captura) y tus respuestas a las decisiones marcadas con **Decide**. Con eso cierro las tareas en la bitácora y arreglo lo que haga falta el sábado, antes de congelar el código.
