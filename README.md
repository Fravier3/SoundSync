# SoundSync
Reproductor web experimental para archivos locales. El navegador y el sistema deciden qué rutas de audio ofrecen. La selección de dos dispositivos lógicos no garantiza que las dos bocinas físicas reciban audio. Usa volumen bajo.
## Modos
- Un celular. Buscar salidas, probar cada una y usar ambas si aparecen dos distintas.
- Dos dispositivos. Una bocina por equipo. Crea una sala y escribe el código en el segundo equipo. Activa el audio al recibir cada pista. La conexión necesita internet para señalización PeerJS y STUN de Google. La transferencia WebRTC es directa y temporal. Quien tenga el código puede recibir la canción. Evita compartirlo. No hay servidor propio. Las redes con aislamiento de clientes pueden bloquear el enlace.
- Sin sala. Selecciona la misma pista en cada equipo y programa el inicio en el mismo intervalo de 15 segundos. Ajusta la posición manualmente. Mantén ambas pantallas encendidas.
## Desarrollo
El sitio compilado se sirve desde main en la raíz. En source/ ejecutar npm ci y npm run build con Node 24. Copiar el contenido de dist a la raíz. El service worker espera el cierre de los clientes de la versión anterior y conserva una caché previa. No se guardan canciones al cerrar.
