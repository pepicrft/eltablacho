import { cpSync, existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs';

const site = new URL(process.env.SITE_URL || process.env.CF_PAGES_URL || 'http://localhost:8080');
const base = site.pathname.replace(/\/$/, '');
const origin = site.origin + base;
const episodes = JSON.parse(readFileSync('episodios.json', 'utf8'));
const escape = s => s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
const dates = new Intl.DateTimeFormat('es-ES', { dateStyle: 'long', timeZone: 'UTC' });
const seen = new Set();
const template = readFileSync('index.html', 'utf8').replaceAll('href="/', `href="${base}/`).replaceAll('url(/', `url(${base}/`);
const pages = new Map();
function render(path, title, description, content) {
  const html = path ? template.replace(/<!-- inicio -->[\s\S]*?<!-- fin -->/, '').replace('La huerta ↓', '← Episodios').replace('/#huerta', '/#episodios') : template;
  const url = escape(origin + path);
  return html.replace('<!-- metadatos -->', () => `<title>${escape(title)}</title>
<meta name="description" content="${escape(description)}">
<link rel="canonical" href="${url}/">
<meta property="og:url" content="${url}/">
<meta property="og:type" content="${path ? 'article' : 'website'}">
<meta property="og:title" content="${escape(title)}">
<meta property="og:description" content="${escape(description)}">
<meta property="og:image" content="${url}/portada.jpg">
<meta property="og:image:alt" content="${escape(title)}">
<meta name="twitter:card" content="summary_large_image">`).replace('<!-- episodios -->', () => content);
}
let archive = '', items = '';
for (const { slug, titulo, descripcion, fecha, youtube, capitulos = {}, mp3, bytes } of episodes) {
  const date = new Date(fecha + 'T00:00:00Z');
  const path = `/episodios/${slug}`;
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug ?? '') || pages.has(path) || !existsSync(`public${path}/portada.jpg`) ||
      !titulo?.trim() || !descripcion?.trim() || date.toISOString().slice(0, 10) !== fecha ||
      (!youtube && !mp3) || (youtube && !/^[\w-]{11}$/.test(youtube)) ||
      (mp3 && (new URL(mp3).protocol !== 'https:' || seen.has(mp3) || !Number.isSafeInteger(bytes) || bytes <= 0))) {
    throw new Error(`Revisa el episodio: ${titulo}`);
  }
  const transcript = readFileSync(`public${path}/transcripcion.txt`, 'utf8').trim();
  if (!transcript) throw new Error(`Falta la transcripción: ${slug}`);
  const video = `https://youtu.be/${youtube}`;
  const cover = `<img src="${base}${path}/portada.jpg" width="1280" height="720" alt="${escape(titulo)}">`;
  const info = `<div class="estado">Episodio ${String(episodes.length - pages.size).padStart(2,'0')} · <time datetime="${fecha}">${dates.format(date)}</time></div>
    <h2>${escape(titulo)}</h2><p>${escape(descripcion)}</p>`;
  archive += `<article class="ficha"><a class="foto" href="${base}${path}/">${cover}</a>
    <div>${info}<a class="ver" href="${base}${path}/">${youtube ? '▶ Ver' : 'Escuchar'} episodio</a>
    <a href="${base}${path}/#transcripcion">Transcripción</a></div></article>`;
  const chapters = Object.entries(capitulos).map(([time, text]) => {
    if (!youtube || !/^\d+:[0-5]\d$/.test(time)) throw new Error(`Revisa el capítulo: ${time}`);
    const [m,s] = time.split(':').map(Number);
    return `<a href="${video}?t=${m*60+s}"><b>${time}</b>${escape(text)}</a>`;
  }).join('');
  const url = mp3 && escape(mp3);
  const player = youtube ? `<a class="video" href="${video}" aria-label="Reproducir ${escape(titulo)}">${cover}</a>
    <template><iframe title="${escape(titulo)}" src="https://www.youtube-nocookie.com/embed/${youtube}?autoplay=1" referrerpolicy="strict-origin-when-cross-origin" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen></iframe></template>
    <script>
      document.querySelector('.video').onclick = event => {
        if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        event.currentTarget.replaceWith(document.querySelector('template').content);
      };
    </script>` : cover;
  pages.set(path, render(path, `${titulo} · El Tablacho`, descripcion, `<article class="ficha"><div class="foto">${player}</div>
    <div>${info}${youtube ? `<a class="ver" href="${video}">Ver en YouTube ↗</a>` : ''}
    ${mp3 ? `<audio controls preload="none" aria-label="${escape(titulo)}" src="${url}"></audio><a href="${url}">Abrir el MP3</a>` : ''}</div></article>
    <div class="notas">${chapters ? `<div><h3>En la conversación</h3>${chapters}</div>` : ''}
    <div id="transcripcion"><details><summary>Leer la transcripción</summary><div class="texto" tabindex="0">${escape(transcript)}</div></details>
    <a href="transcripcion.txt" download="${slug}.txt">↓ Descargar transcripción (.txt)</a></div></div>`));
  if (!mp3) continue;
  seen.add(mp3);
  items += `<item><title>${escape(titulo)}</title><description>${escape(descripcion)}</description>
    <pubDate>${date.toUTCString()}</pubDate><guid isPermaLink="false">${url}</guid>
    <enclosure url="${url}" length="${bytes}" type="audio/mpeg"/></item>`;
}

rmSync('dist', { recursive: true, force: true });
cpSync('public', 'dist', { recursive: true });
if (process.env.CF_PAGES_COMMIT_SHA) writeFileSync('dist/version.txt', process.env.CF_PAGES_COMMIT_SHA);
for (const [path, html] of pages) writeFileSync(`dist${path}/index.html`, html);
writeFileSync('dist/index.html', render('', 'El Tablacho · Un pódcast desde Cieza', 'Conversaciones con gente de Cieza que hace algo por los demás.', archive || '<h2>El primer episodio está en edición.</h2>'));
writeFileSync('dist/feed.xml', `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:itunes="http://www.itunes.com/dtds/podcast-1.0.dtd">
<channel><title>El Tablacho</title><link>${origin}/</link><language>es-ES</language>
<description>El Tablacho, un pódcast desde Cieza, en la Vega Alta del Segura.</description>
<atom:link href="${origin}/feed.xml" rel="self" type="application/rss+xml"/>
<itunes:image href="${origin}/portada.jpg"/>${items}</channel></rss>`);
