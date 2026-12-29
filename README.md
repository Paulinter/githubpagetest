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

Puedes abrir la tarjeta de [Magis TV](https://pagina-web-paulinter.onrender.com/#video-magis) o [Anime Cast](https://pagina-web-paulinter.onrender.com/#video-anime-cast) mediante su enlace sin iniciar la reproducción automáticamente. La tarjeta enlazada se identifica con un borde azul y la etiqueta «Enlace directo», incluso sin JavaScript; la indicación no equivale a «Último abierto». El botón «Copiar enlace» está debajo de cada tarjeta para compartirla sin cargar YouTube; también está en el reproductor. En el HTML local, el diálogo de copia ofrece «Abrir enlace publicado» para comprobar esa tarjeta en el sitio público en otra pestaña, sin reproducir automáticamente. Dentro del diálogo de copia manual puedes pulsar «Copiar enlace» para volver a intentarlo si existe la API de portapapeles; el diálogo confirma el resultado y conserva la opción manual si falla, sin cerrar la ventana. El acceso «Abrir en YouTube» al lado abre directamente el video en otra pestaña sin cargar el reproductor integrado ni compartir la página. En tarjetas de ancho intermedio, ambos botones caben en una sola fila sin reducir el tamaño de letra; siguen apilándose cuando el texto ampliado necesita más espacio. Entre 480 y 575 px, cada miniatura aparece al lado del título y descripción con ambas acciones debajo; con letra ampliada, se mantiene el diseño apilado para facilitar la lectura. Si el permiso de copia se deniega después de que sales de la tarjeta, puedes volver y reintentar sin que la ventana manual interrumpa otra sección. El reproductor también conserva tu posición si el permiso se deniega al desplazarte dentro de la ventana; vuelve al botón para reintentar.

El menú superior reduce el espacio de los adornos y conserva el tamaño de letra y los enlaces al ampliar texto, incluido el botón de compartir. Su etiqueta visible indica el destino antes de pulsar: «Compartir perfil», «Compartir videos», «Compartir redes», «Compartir Sobre mí» o «Compartir video», según el enlace activo. La confirmación de copia conserva su espacio y el enlace sigue siendo el público. Entre 320 y 374 px con letra normal, el logotipo y el botón de compartir mantienen una fila común y los enlaces de navegación quedan debajo. El texto conserva su tamaño y su alcance completo; el botón mantiene su posición al navegar entre secciones y al copiar. La portada también adapta el avatar y los botones «Ver mi canal», «Mi portafolio» y «Ver videos aquí» al texto ampliado, sin modificar las fuentes ni los destinos. Entre 576 y 736 px, la portada coloca el mando junto al perfil en lugar de debajo, con el texto del mismo tamaño y el diseño apilado conservado al ampliar la letra.

En la sección de videos, «Todos en YouTube» lleva a la lista completa del canal. Los encabezados de videos y redes conservan su tamaño de letra al ampliar el texto, reduciendo solo el espacio de los adornos. En celulares de 320–389 px con letra normal, el encabezado de Videos y su enlace a todos los videos en YouTube comparten una fila, usando saltos de línea naturales sin reducir las fuentes.

En [Sobre mí](https://pagina-web-paulinter.onrender.com/#sobre-mi), los botones «Ver mi portafolio» y «Contáctame» llevan a los [proyectos](https://pagina-web-beta.onrender.com/#proyectos) y al [formulario de contacto](https://pagina-web-beta.onrender.com/#contacto) del portafolio. Las etiquetas breves requieren menos desplazamiento con texto ampliado y mantienen sus nombres accesibles completos. «Ver banner ampliado» permite explorar la imagen original de 1138 × 188 píxeles con desplazamiento táctil o teclado, sin ampliar toda la página y sin JavaScript. En escritorio, si hay espacio, el banner abierto utiliza el ancho completo de la sección; a partir de 1280 px con letra normal se ve toda la imagen original sin desplazamiento horizontal. Al cerrar se restablece la distribución habitual.

Al pie de la página, «Canal de YouTube» y «Volver arriba» están agrupados como botones del mismo ancho en celulares y se apilan al usar texto ampliado; conservan sus destinos y el acceso por teclado. En vistas estrechas o con texto ampliado, «Volver al menú» al final de «Videos» y «Mis redes» enfoca directamente la navegación principal, también sin JavaScript.

En «Mis redes», con ancho de pantalla de 576 a 719 px y espacio suficiente para el texto, las tres tarjetas se muestran en una fila con el nombre y usuario debajo del icono. Conservan los enlaces en pestaña nueva, el foco visible y el tamaño de fuente. Al ampliar el texto, vuelven a la distribución adaptable.

En Sobre mí, pulsa «Imprimir o guardar como PDF» para abrir la ventana de impresión del navegador y elegir Guardar como PDF. También puedes usar el comando Imprimir del navegador, incluso sin JavaScript. En papel A4 o Carta con la configuración probada, el perfil cabe en una página con sus miniaturas, duraciones, redes y enlaces públicos completos, banner, biografía y accesos al portafolio. Los controles de navegación no se imprimen y el aspecto en pantalla no cambia. Funciona también en el HTML local sin JavaScript.

## Publicación

El sitio se publica en Render desde la raíz de la rama `main`. Conserva los archivos de verificación, los iconos y las protecciones. Si cambias el CSS o JavaScript, actualiza su parámetro de versión en el HTML para evitar copias antiguas en caché.
