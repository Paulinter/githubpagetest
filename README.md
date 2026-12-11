# Paulinter

Página del canal con videos de YouTube, redes sociales y acceso al portafolio de ingeniería.

## Desarrollo

La página funciona sin dependencias de compilación. Para probar el reproductor, ejecuta `python -m http.server 8000` en la raíz y abre http://localhost:8000. Al abrir el archivo con el protocolo file, los videos se abren en YouTube.

- `index.html` contiene el texto, las tarjetas de videos y el mando vectorial.
- `styles.css` define la portada, los diálogos y la adaptación a móviles.
- `script.js` gestiona el reproductor, los enlaces para compartir y la navegación.
- `media/` contiene las miniaturas, el avatar y el banner.

Para añadir un video, duplica una tarjeta .video con el enlace de YouTube en formato watch?v=ID, su miniatura local, duración y descripción. El reproductor usa youtube-nocookie.com y se carga al seleccionar un video. Si el autor desactiva la reproducción integrada, el enlace a YouTube sigue disponible.

## Publicación

Publica la raíz de la rama main como sitio estático. Conserva los archivos de verificación y los iconos. Si cambias el CSS o JavaScript, actualiza su parámetro de versión en el HTML para evitar copias antiguas en caché.
