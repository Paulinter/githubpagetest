# Paulinter

Página del canal con videos de YouTube, redes sociales y acceso al portafolio de ingeniería.

[Ver mi página](https://pagina-web-paulinter.onrender.com/) · [Videos](https://pagina-web-paulinter.onrender.com/#videos) · [Portafolio](https://pagina-web-beta.onrender.com/#proyectos)

## Desarrollo

La página funciona sin dependencias de compilación. Al abrir `index.html` como archivo local, selecciona un video para ver su miniatura y la opción «Abrir en YouTube». Para probar el reproductor integrado, ejecuta `python -m http.server 8000` en la raíz y abre http://localhost:8000 con conexión a internet. Si el reproductor no está disponible, usa el enlace a YouTube.

- `index.html` contiene el texto, las tarjetas de videos y el mando vectorial.
- `styles.css` define la portada, los diálogos y la adaptación a móviles.
- `script.js` gestiona el reproductor, los enlaces para compartir y la navegación.
- `media/` contiene las miniaturas, el avatar y el banner.

Para añadir un video, duplica un bloque `.video-card` con una tarjeta `.video` de identificador único, un botón `.card-share` y un enlace `.card-youtube` dentro de `.video-card-actions`, con `data-video` igual a ese identificador y el enlace de YouTube en formato `watch?v=ID`, su miniatura local, duración y descripción. El reproductor usa `youtube-nocookie.com` y se carga al seleccionar un video. Si el autor desactiva la reproducción integrada, el enlace a YouTube sigue disponible.

Puedes abrir la tarjeta de [Magis TV](https://pagina-web-paulinter.onrender.com/#video-magis) o [Anime Cast](https://pagina-web-paulinter.onrender.com/#video-anime-cast) mediante su enlace sin iniciar la reproducción automáticamente. El botón «Copiar enlace» está debajo de cada tarjeta para compartirla sin cargar YouTube; también está en el reproductor. El acceso «Abrir en YouTube» al lado abre directamente el video en otra pestaña sin cargar el reproductor integrado ni compartir la página. En tarjetas de ancho intermedio, ambos botones caben en una sola fila sin reducir el tamaño de letra; siguen apilándose cuando el texto ampliado necesita más espacio. Si el permiso de copia se deniega después de que sales de la tarjeta, puedes volver y reintentar sin que la ventana manual interrumpa otra sección. El reproductor también conserva tu posición si el permiso se deniega al desplazarte dentro de la ventana; vuelve al botón para reintentar.

El menú superior reduce el espacio de los adornos y conserva el tamaño de letra y los enlaces al ampliar texto, incluido el botón «Compartir». La portada también adapta el avatar y los botones «Ver mi canal», «Mi portafolio» y «Ver videos aquí» al texto ampliado, sin modificar las fuentes ni los destinos.

En la sección de videos, «Todos en YouTube» lleva a la lista completa del canal. Los encabezados de videos y redes conservan su tamaño de letra al ampliar el texto, reduciendo solo el espacio de los adornos.

En [Sobre mí](https://pagina-web-paulinter.onrender.com/#sobre-mi), los dos botones llevan a los [proyectos](https://pagina-web-beta.onrender.com/#proyectos) y al [formulario de contacto](https://pagina-web-beta.onrender.com/#contacto) del portafolio.

Al pie de la página, «Canal de YouTube» y «Volver arriba» están agrupados como botones del mismo ancho en celulares y se apilan al usar texto ampliado; conservan sus destinos y el acceso por teclado.

## Publicación

El sitio se publica en Render desde la raíz de la rama `main`. Conserva los archivos de verificación, los iconos y las protecciones. Si cambias el CSS o JavaScript, actualiza su parámetro de versión en el HTML para evitar copias antiguas en caché.
