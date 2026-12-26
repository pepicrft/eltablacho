# El Tablacho

Con Node.js 20 o posterior, ejecuta `node build.mjs` y `python3 -m http.server 8080 -d dist`. Abre http://localhost:8080. La web y el RSS se generan juntos, sin dependencias.

## Publicar un episodio

Sube el MP3 a un alojamiento público con HTTPS que admita solicitudes por rangos. Usa una URL directa y permanente, sin caducidad. Añade una entrada al principio de `episodios.json`, dentro de los corchetes. Separa las entradas con comas. Ejemplo:

```json
{
  "titulo": "Título del episodio",
  "descripcion": "Una breve presentación.",
  "fecha": "2026-12-26",
  "mp3": "https://example.org/01.mp3",
  "bytes": 12345678
}
```

Usa el tamaño real (`wc -c < 01.mp3`). Cada URL identifica un episodio. Todas las entradas se publican al desplegar, incluso si la fecha es futura.

## Cloudflare Pages

Conecta el repositorio, rama `main`, sin framework, comando `node build.mjs`, directorio `dist`. Configura `SITE_URL` con el origen HTTPS definitivo sin barra final cuando tengas dominio propio. Por defecto se usa `CF_PAGES_URL`. Para una subida manual, genera `dist` con `SITE_URL=https://tu-dominio.example node build.mjs` y sube su contenido. El canal está en `/feed.xml`.

El nombre procede de las [Ordenanzas de la Huerta de Murcia, capítulo II](http://www.juntadehacendados.es/ordenanzas/capitulo-ii-de-los-cauces-de-aguas-vivas-y-muertas). Ilustración generada para el proyecto. Tipografía Fraunces bajo licencia OFL (ver `public/OFL.txt`).
