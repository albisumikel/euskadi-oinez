# Euskadi oinez

Mapa 3D de 60 rutas de senderismo de un día por Euskadi (Bizkaia, Gipuzkoa y Araba), en castellano, euskera e inglés.

## Estructura

- `site/` es la web tal cual se sirve: un solo `index.html` con el código, más los datos y las imágenes. No necesita compilarse.
  - `routes.json`: trazado de cada ruta (lon, lat, altitud).
  - `relief.jpg`, `height.png`, `meta.json`: relieve general.
  - `hd/`: relieve en alta y, por ruta, ortofoto y modelo de 5 m (`o_` detalle, `w_` entorno).
  - `ph/`: fotos de Wikimedia Commons; `ph/index.json` guarda autor y licencia de cada una.
  - `wl.json`: tracks de Wikiloc enlazados a cada ruta.
  - `prov.png`: máscara de provincias para resaltarlas en el mapa.
  - `vendor/`: three.js.
- `tools/`: scripts de Python con los que se generaron los datos (relieve, parches, enrutado por senderos señalizados, fotos).

## Publicar

La web se publica en GitHub Pages con `.github/workflows/pages.yml`: cada `git push` a `main` sube la carpeta `site/`. GitHub Pages no depende de Cloudflare, así que no le afectan los bloqueos de LaLiga en días de partido.

## Probar en local

```
cd site
python3 -m http.server 8000
```

y abrir http://localhost:8000

## Fuentes y licencias

- Ortofoto PNOA y MDT05: © Instituto Geográfico Nacional (CC BY 4.0).
- Senderos y caminos: © colaboradores de OpenStreetMap (ODbL). Enrutado con BRouter.
- Relieve general: Mapzen / AWS Terrain Tiles.
- Fotos: Wikimedia Commons, con autor y licencia en cada una.
- Tracks y valoraciones enlazados: Wikiloc (solo enlaces).
