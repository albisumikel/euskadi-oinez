# Retratos de los montes

Imágenes de `web/mt/` (monte con el cielo transparente) y `web/og/` (tarjetas al compartir). Salen del relieve y la ortofoto del IGN, no son fotos.

1. `gcc -O3 -march=native -ffast-math -fopenmp -shared -fPIC r.c -o r.so -lm`
2. `python3 batch.py [id …]` elige encuadre y luz y pinta las rutas que falten (unos 45 s cada una).
3. `python3 pack.py` copia a `web/mt/` y rehace `web/mt.json`; `python3 og.py` hace las tarjetas.

Las rutas de carpetas están al principio de cada archivo. Hacen falta las imágenes de detalle (rama `assets`), el DEM general y Archivo en .ttf.
Una ruta sin retrato funciona igual: sale su nombre sobre el cielo.
