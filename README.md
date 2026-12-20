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

## Publicar en Cloudflare Pages

1. En Cloudflare: Workers & Pages → Create → Pages → Connect to Git → este repositorio.
2. Framework preset: None. Build command: vacío. Build output directory: `site`.
3. Save and Deploy. Cada `git push` a `main` vuelve a publicar la web.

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
