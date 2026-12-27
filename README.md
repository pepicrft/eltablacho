# El Tablacho

Con Node.js 20 o posterior, ejecuta `node build.mjs` y `python3 -m http.server 8080 -d dist`. Abre http://localhost:8080. La web y el RSS se generan juntos, sin dependencias.

## Publicar un episodio

Crea `public/episodios/01-ejemplo/` con `transcripcion.txt` en UTF-8 y `portada.jpg`. Para crear el JPG, ejecuta `python3 -m http.server 8081 --bind 127.0.0.1` desde la raíz del repositorio y abre http://localhost:8081/portada.html. Cambia el texto y el retrato y descarga la imagen. El editor no se publica en la web.

Añade una entrada al principio de `episodios.json`. El campo `slug` debe coincidir con la carpeta. Ejemplo:

```json
{
  "slug": "01-ejemplo",
  "titulo": "Título del episodio",
  "descripcion": "Una breve presentación.",
  "fecha": "2026-12-26",
  "youtube": "XXXXXXXXXXX",
  "capitulos": {"0:30": "Presentación"}
}
```

Los capítulos son opcionales. Para aparecer en el RSS, añade `mp3` (URL HTTPS directa y permanente) y `bytes` (tamaño real del archivo). Si solo tienes audio, omite `youtube` y `capitulos`.

## Cloudflare Pages

El proyecto `eltablacho` de Cloudflare Pages sigue la rama `main`. Cada envío ejecuta `node build.mjs` y publica `dist` en https://eltablacho.pages.dev. GitHub Actions comprueba que la versión publicada y la portada coincidan con el último envío. Si cambias de dominio, actualiza `SITE_URL` en Cloudflare Pages y en `.github/workflows/pages.yml`.

El repositorio es público y se publica todo lo que haya en `public/`, incluso si no aparece en el índice. Guarda los borradores fuera del repositorio.

## La cabecera

El casete mezcla tres ambientes en el navegador. La página independiente permite descargar 12 segundos en WAV. La vista incrustada muestra los niveles para compartirlos por mensaje. Los carretes giran con WebGL 2 si el dispositivo admite movimiento.

## Créditos

- Efectos de sonido generados con ElevenLabs. No son grabaciones de campo.
- Imagen del casete generada con Painter.
- Tipografía: [Archivo](https://github.com/Omnibus-Type/Archivo), licencia OFL (ver `public/OFL.txt`).
