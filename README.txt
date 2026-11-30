UNO ONLINE 3.0 — WEB MULTIJUGADOR + BASE ANDROID

NOVEDADES
- Interfaz renovada, adaptable a PC y celular.
- Cartas inspiradas en el diseño del PDF de referencia: colores vivos, óvalo blanco y comodines multicolor.
- Mensajes explícitos de turno y acciones disponibles.
- Cartas jugables resaltadas automáticamente.
- Anfitrión elige quién empieza.
- Animación visual de mezclado/reparto.
- Hasta 10 jugadores, salas por código.
- +2 y +4 se acumulan entre sí.
- PWA: se puede instalar desde el navegador compatible.
- Proyecto preparado para generar APK con Capacitor.

PUBLICAR EN RENDER
1. Subí TODO el contenido de esta carpeta al repositorio, reemplazando los archivos viejos.
2. Build Command: npm install
3. Start Command: npm start
4. Node runtime recomendado: 20 o superior.
5. En Render hacé Manual Deploy > Deploy latest commit.

PROBAR EN PC
npm install
npm start
Abrí http://localhost:3000

ANDROID / APK (requiere PC, Android Studio y JDK instalados)
1. En esta carpeta ejecutá: npm install
2. Ejecutá: npx cap add android
3. Ejecutá: npx cap sync android
4. Ejecutá: npx cap open android
5. En Android Studio: Build > Generate App Bundles or APKs > Generate APKs.

IMPORTANTE SOBRE APK Y MULTIJUGADOR
La app Android usa el servidor público de Render para las partidas. El APK es una envoltura Android de la interfaz web y necesita internet para jugar online. Si Render duerme el servicio gratuito, la primera conexión puede tardar.

ESTADO Y LIMITACIONES
Esta es una versión mejorada para pruebas, no un producto comercial certificado. No tiene cuentas, recuperación de partidas, chat ni base de datos persistente. Si alguien se desconecta durante una partida, se elimina de la sala. Probá una partida con amigos antes de compartirla ampliamente.

REGLAS
- 2 a 10 jugadores, 7 cartas iniciales.
- Se elige el primer jugador desde el panel del anfitrión.
- +2 y +4 se pueden acumular entre sí.
- Si no acumulás, aceptás el total y robás esas cartas.
- Comodines requieren elegir color.
