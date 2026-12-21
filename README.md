# Euskadi oinez

Rutas de senderismo de un día por Euskadi sobre un mapa 3D: https://euskadioinez.com

## Cómo está organizado

```
data/          las rutas (una por archivo), las comarcas y las líneas del mapa  → ver data/LEEME.md
web/           la página: index.html (plantilla), app.js, app.css, fotos, relieve general, fuentes, three.js
tools/         build.py construye la web · nueva_ruta.py prepara rutas nuevas · test_web.py comprueba la web construida
.github/       la acción que lo hace todo y la plantilla para recomendaciones
```

Las ortofotos y el relieve de detalle de cada ruta (unos 3 MB por ruta) no están en esta rama: viven en la rama **`assets`**, para que el historial de `main` no crezca con cada imagen. La acción las junta al publicar.

## Publicar

Todo cambio que llega a `main` pasa por la acción **Web**:

1. comprueba los datos (`tools/build.py --check`); si hay un error, no publica nada y la web sigue como estaba;
2. prepara las rutas nuevas (`tools/nueva_ruta.py`) y guarda el resultado en `main` y en `assets`;
3. construye la web con una página por ruta y por comarca, `sitemap.xml` y `robots.txt`;
4. comprueba la web construida (`tools/test_web.py`): páginas, fotos, ortofotos y sintaxis;
5. la publica en GitHub Pages.

En cualquier otra rama hace los pasos 1 a 4 sin publicar. Sirve para probar cambios grandes: crea una rama, súbela y mira si la acción sale en verde.

## Probar en tu ordenador

```
git clone --depth=1 --branch assets https://github.com/albisumikel/euskadi-oinez ../assets
python3 tools/build.py --out dist --hd ../assets/hd
python3 tools/test_web.py dist
python3 -m http.server 8000 --directory dist
```

y abre http://localhost:8000.

## Datos y licencias

- Relieve y ortofotos: © Instituto Geográfico Nacional (PNOA, MDT05/MDT25), CC BY 4.0.
- Caminos y senderos: © colaboradores de OpenStreetMap, ODbL. Trazados calculados con BRouter.
- Tiempos en coche: OSRM sobre OpenStreetMap.
- Fotos: Wikimedia Commons; cada una con su autor y licencia en la propia ficha.
- Fuentes tipográficas: Fraunces y Manrope (SIL Open Font License), servidas desde la propia web.
- Contorno de provincias para el relieve: es-atlas (MIT).
