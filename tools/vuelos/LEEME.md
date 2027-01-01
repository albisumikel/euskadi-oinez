# Vuelos sobre las rutas

Vídeos de 20 a 40 segundos calculados de antemano con la malla 3D de geoEuskadi (CC BY 4.0). El vídeo lleva el monte y el camino; los nombres, la hora, la previsión y el perfil los pone la web encima (`web/vuelo.js`), en el idioma de cada visitante.

## Una ruta nueva

1. `python3 ensayo.py carpeta ruta` saca diez fotogramas rápidos con nuestro relieve, sin descargar nada. Sirve para ver si la cámara va bien. `ruta.py` decide el recorrido, el sol y la niebla de cada una.
2. `python3 rotulos.py ruta web/vuelo/ruta.json` calcula dónde cae cada nombre en cada momento. Añade la ruta a `portadas.json` (número del fotograma de portada).
3. Apunta la ruta en `tools/lista.txt` de la rama `vuelo` y sube la rama. GitHub pinta un trabajo por ruta (`vuelo.yml.txt`, entre 30 minutos y 2 horas cada uno) y deja ocho archivos en la versión (release) `vuelos`. Las rutas que ya están no se repiten. Cada subida a la rama corta lo que esté en marcha.
4. Sube la rama `subir-vuelos` (`subir.yml.txt`): copia la versión `vuelos` al almacén R2 de Cloudflare. Usa los secretos `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY` y `R2_BUCKET` del repositorio.
5. `python3 registro.py` actualiza `data/vuelos.json` (peso y versión de cada vídeo).

`data/sitio.json`, clave `vuelos`: dirección del almacén, acabada en `/`. Si está vacía, la web usa solo los vídeos de la carpeta `vuelo` de la rama `assets`.

Una ruta sin vuelo sale con el paseo en 3D de siempre. Si cambia `ruta.py`, hay que repetir el vídeo y los rótulos de las rutas afectadas.

El vuelo de Anboto se hizo con la primera versión de la cámara: no repitas solo sus rótulos.
