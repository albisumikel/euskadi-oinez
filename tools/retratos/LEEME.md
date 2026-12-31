# Retratos de los montes

Imágenes de `web/mt/` (monte con el cielo transparente) y `web/og/` (tarjetas al compartir). No son fotos: son la malla 3D pública de geoEuskadi (Eusko Jaurlaritza / Gobierno Vasco, CC BY 4.0) con nuestra luz, y el relieve del IGN en el fondo lejano.

1. `gcc -O3 -march=native -ffast-math -fopenmp -shared -fPIC r.c -o r.so -lm`
2. Una ruta nueva necesita encuadre y luz: `python3 batch.py id` los elige con el relieve del IGN y `python3 dump.py` los guarda en `cams.json`.
3. `python3 lote.py salida id…` baja la malla de esas rutas y las pinta (alrededor de un minuto y 50 MB por ruta).
4. `python3 pack.py` copia a `web/mt/` y rehace `web/mt.json`; `python3 og.py` hace las tarjetas (borra antes las que quieras rehacer).

El paso 3 se puede lanzar en GitHub: rama `retratos` con `retratos.yml.txt` como `.github/workflows/retratos.yml` y las rutas en `lista.txt`, una línea por tanda. Deja las imágenes en la rama `retratos-salida`. Pocas tandas a la vez, que es un servidor público.

Las rutas de carpetas están al principio de cada archivo o en `EO_ROOT` y `EO_HD`. Una ruta sin retrato funciona igual: sale su nombre sobre el cielo.
