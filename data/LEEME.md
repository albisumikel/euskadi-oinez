# Datos de Euskadi oinez

Cada ruta es un archivo en `rutas/<id>.json`. Las comarcas están en `comarcas.json` y las líneas del mapa (fronteras, ciudades) en `mapa.json`.

Antes de subir cualquier cambio, comprueba que todo está bien:

```
python3 tools/build.py --check
```

## Añadir una ruta nueva

1. Copia este ejemplo en `data/rutas/<id>.json`. El id va en minúsculas, sin acentos y con guiones: `pena-del-moro`.
2. Rellena los textos y los puntos de `input`. Los números (km, desnivel, tiempo, dificultad, cota) no hace falta ponerlos: se calculan solos.
3. Súbelo a GitHub. La acción **Web** traza la ruta, calcula los números, descarga la ortofoto de detalle y busca fotos candidatas. El resultado queda en `data/informe.txt` y en la propia ruta.
4. Revisa el informe. Si sale un AVISO (por ejemplo, que la ruta no llega a la cima), corrige los puntos y pon `"rebuild": true` dentro de `input`.
5. En `input.photo_candidates` tienes las fotos de Wikimedia Commons que hay cerca. Abre los enlaces, elige las buenas y escribe sus números en `input.photos_pick`, por ejemplo `[0, 3]`. En la siguiente subida se descargan.

```json
{
 "id": "pena-del-moro",
 "r": "enkarterri",
 "name": "Peña del Moro",
 "ic": "peak",
 "tags": ["summit"],
 "type": "oab",
 "start": "Lanestosa",
 "gq": "Lanestosa",
 "months": [1,1,2,2,2,2,2,2,2,2,2,1],
 "lead": {
  "es": "Una frase que diga por qué merece la pena.",
  "eu": "Esaldi bat euskaraz.",
  "en": "One sentence in English."
 },
 "src": [["Fuente", "https://..."]],
 "input": {
  "waypoints": [[43.2199, -3.4383], [43.2290, -3.4290]]
 }
}
```

Mientras una ruta no tiene trazado, la web no la publica: es un borrador.

### Los puntos de `input`

Los puntos van como `[latitud, longitud]` y el tipo de ruta decide cómo se usan:

- `"type": "oab"` (ida y vuelta): la salida y la cima. Si hay puntos intermedios, el camino pasa por ellos a la ida y a la vuelta.
- `"type": "loop"` (circular): la salida y los puntos por donde quieres que pase; vuelve sola a la salida.
- `"type": "line"` (lineal): de la salida al final, en orden.

Si tienes tu propio GPX (por ejemplo, de una salida que hiciste), guárdalo en `data/gpx/<id>.gpx` y pon en `input` `"gpx": "data/gpx/<id>.gpx"` en vez de `waypoints`. Si además pones `"walked": "2026-12-20"`, la ruta aparecerá como **recorrida** en esa fecha.

### Subidas alternativas a una cima

Una variante es un archivo aparte con `"of": "<id de la ruta principal>"` y una etiqueta `"lab"` en los tres idiomas (`"Desde Sarria"`). Usa la ortofoto de la ruta principal, así que conviene que no se aleje mucho de ella.

## Campos

| campo | qué es |
|---|---|
| `id` | nombre del archivo y de la dirección: `/rutas/<id>/` |
| `of`, `lab` | solo en variantes: ruta principal y etiqueta de la pestaña |
| `r` | comarca (clave de `comarcas.json`) |
| `name` | nombre de la ruta |
| `ic` | icono: `peak`, `coast`, `falls`, `forest` |
| `tags` | filtros: `summit`, `coast`, `family` |
| `type` | `loop` circular, `oab` ida y vuelta, `line` lineal |
| `top` | cota más alta (se calcula) |
| `ll` | `[lat, lon]` de la cima o punto principal (se calcula si no lo pones) |
| `start`, `gq` | punto de salida y texto para buscarlo en Google Maps |
| `months` | 12 valores, de enero a diciembre: 2 buena época, 1 posible con precauciones, 0 mejor no |
| `lead` | la frase de la ficha, en `es`, `eu` y `en` |
| `note` | aviso importante opcional (pasos expuestos, mareas...), también en los tres idiomas |
| `refs`, `src` | senderos señalizados por los que pasa y fuentes con enlace |
| `km`, `gain`, `time`, `diff` | distancia, desnivel positivo, tiempo y dificultad 1–3 (se calculan) |
| `drv` | minutos en coche desde Bilbao, Donostia y Vitoria (se calculan) |
| `status` | `oficial` (va por senderos señalizados), `calculada` (trazado automático sin revisar) o `recorrida` (con `date`, alguien la hizo y la comprobó) |
| `photos` | fotos de `web/ph/` con autor, licencia y enlace a Commons |
| `wikiloc` | tracks de Wikiloc enlazados |
| `track` | el trazado `[lon, lat, altitud]` (se calcula) |
| `input` | datos para preparar la ruta; se puede dejar tal cual después |

Para marcar una ruta como recorrida a mano: `"status": {"level": "recorrida", "date": "2026-12-20"}`.

## Ajustes de la web: `sitio.json`

| campo | qué es |
|---|---|
| `cloudflare_analytics` | token público de Cloudflare Web Analytics (32 letras y números). Vacío = sin estadísticas. Con token, cada página carga el contador sin cookies y la página de aviso legal lo menciona. |

## Cómo está hecha la web

| archivo | qué hace |
|---|---|
| `web/app.js` | la interfaz: lista, filtros, ficha, guardadas, tiempo y GPS |
| `web/map.js` | el mapa 3D; en el móvil solo se carga al abrirlo |
| `web/content.js` | textos largos en los tres idiomas |
| `web/sw.js` | uso sin cobertura: guarda la web y las rutas guardadas |
| `web/stage.js` | el escenario: cielo según la previsión, nombre detrás del monte, monte y ruta |
| `web/mt/`, `web/og/` | retratos de los montes y tarjetas al compartir, hechos con `tools/retratos` |
| `web/xp.js` | "Vivirla en 3D": sol, sombras, nubes y hielo previstos sobre el relieve real |
| `web/vuelo.js`, `web/vuelo/` | el vuelo en vídeo de las rutas que lo tienen, con los nombres, la hora y el perfil encima; ver `tools/vuelos/LEEME.md` |
| `web/malla.js` | la malla 3D pública de geoEuskadi (CC BY 4.0) pedida en directo, por piezas, encima del relieve; si no responde se ve el relieve de siempre |
| `web/real.png` | relieve verdadero de toda la zona; el mapa general usa una maqueta con Euskadi elevada |

`tools/build.py` marca cada versión con una huella para que nadie mezcle archivos viejos y nuevos.
