import { cpSync, readFileSync, rmSync, writeFileSync } from 'node:fs';

const origin = new URL(process.env.SITE_URL || process.env.CF_PAGES_URL || 'http://localhost:8080').origin;
const episodes = JSON.parse(readFileSync('episodios.json', 'utf8'));
const escape = s => s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
const dates = new Intl.DateTimeFormat('es-ES', { dateStyle: 'long', timeZone: 'UTC' });
const seen = new Set();
let archive = '', items = '';
for (const { titulo, descripcion, fecha, mp3, bytes } of episodes) {
  const date = new Date(fecha + 'T00:00:00Z');
  if (!titulo?.trim() || !descripcion?.trim() || date.toISOString().slice(0, 10) !== fecha ||
      new URL(mp3).protocol !== 'https:' || seen.has(mp3) || !Number.isSafeInteger(bytes) || bytes <= 0) {
    throw new Error(`Revisa el episodio: ${titulo}`);
  }
  seen.add(mp3);
  const url = escape(mp3);
  archive += `<article><time datetime="${fecha}">${dates.format(date)}</time>
    <h3>${escape(titulo)}</h3><p>${escape(descripcion)}</p>
    <audio controls preload="none" aria-label="${escape(titulo)}" src="${url}"></audio>
    <a href="${url}">Abrir MP3 ↗</a></article>`;
  items += `<item><title>${escape(titulo)}</title><description>${escape(descripcion)}</description>
    <pubDate>${date.toUTCString()}</pubDate><guid isPermaLink="false">${url}</guid>
    <enclosure url="${url}" length="${bytes}" type="audio/mpeg"/></item>`;
}

rmSync('dist', { recursive: true, force: true });
cpSync('public', 'dist', { recursive: true });
const template = readFileSync('index.html', 'utf8');
writeFileSync('dist/index.html', template.replaceAll('SITE_URL', origin).replace('<!-- episodios -->', () =>
  archive || `<article class="soon"><strong>Primer episodio</strong><span>En edición</span></article>`));
writeFileSync('dist/feed.xml', `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:itunes="http://www.itunes.com/dtds/podcast-1.0.dtd">
<channel><title>El Tablacho</title><link>${origin}/</link><language>es-ES</language>
<description>El Tablacho, un pódcast desde Murcia.</description>
<atom:link href="${origin}/feed.xml" rel="self" type="application/rss+xml"/>
<itunes:image href="${origin}/huerta.jpg"/>${items}</channel></rss>`);
