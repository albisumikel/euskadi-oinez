# Valoraciones

Cada visitante puede dar de una a cinco estrellas a una ruta sin registrarse. Lo lleva un servicio propio en Cloudflare (`worker.js`) con una base de datos pequeña. Entra de sobra en el plan gratuito.

## Cómo evita los robots y los votos repetidos

- **Robots**: no se le pide nada al visitante. El voto necesita un pase firmado que la página pide al llegar a las estrellas y que no vale hasta pasado segundo y medio, tiene que venir de nuestra web y no puede llegar desde un centro de datos, que es donde se alojan los robots. Quien use una VPN puede tener que apagarla.
- **Un voto por dispositivo**: un número al azar queda en el navegador y en una cookie del servicio. Si alguien borra una de las dos, la otra lo reconoce. Volver a votar cambia el voto.
- **Insistentes**: si alguien borra las dos o usa otro navegador, desde una misma conexión solo entran 4 votos nuevos por ruta y 40 en total al día.

Nada de esto es infalible: con varias redes y paciencia se puede votar más de una vez. Para evitarlo del todo haría falta registro.

No se guardan direcciones IP ni nombres. La nota se enseña a partir de 3 votos.

## Instalarlo (una sola vez)

1. En Cloudflare, Mi perfil, Tokens de API, Crear token, Crear token personalizado. Permisos de **Cuenta**: Workers Scripts (Editar), D1 (Editar), Turnstile (Editar). Permisos de **Zona**, solo para euskadioinez.com: Zona (Leer), DNS (Editar), Workers Routes (Editar).
2. En GitHub, el repositorio, Settings, Secrets and variables, Actions, New repository secret. Nombre `CLOUDFLARE_API_TOKEN` y el token como valor.
3. Sube la rama `votos` con `votos.yml.txt` como `.github/workflows/votos.yml`. Deja en la rama `votos-salida` un `votos.json` que hay que copiar en `data/sitio.json`, clave `votos`.

Hay que repetir el paso 3 cuando se añaden rutas, porque el servicio solo acepta votos de rutas que existen. La ruta `prueba` solo la usa el instalador y nunca se enseña. Turnstile se queda para las páginas guardadas de la primera versión.

Mientras falte la clave `votos`, la web no enseña las estrellas.

Pruebas: `npm i miniflare@4 && node votos/test/prueba.mjs`.
