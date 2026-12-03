#!/usr/bin/env node
/*
  Add a piece of work to the site from its link.

    node scripts/add-link.mjs publication <url>
    node scripts/add-link.mjs video <youtube-url>
    node scripts/add-link.mjs newsletter <substack-post-url>

  It reads the page's preview details (the same title, summary and image
  a site shows when you share its link) and writes them into /data.
  Always open the JSON afterwards and tidy anything that reads oddly.
  Needs Node 18 or newer. No packages to install.
*/

import { readFile, writeFile } from 'node:fs/promises';

const [kind, url] = process.argv.slice(2);
const KINDS = ['publication', 'video', 'newsletter'];

if (!KINDS.includes(kind) || !url) {
  console.error('Usage: node scripts/add-link.mjs <publication|video|newsletter> <url>');
  process.exit(1);
}

const dataPath = (name) => new URL(`../data/${name}.json`, import.meta.url);
const readJson = async (name) => JSON.parse(await readFile(dataPath(name), 'utf8'));
const writeJson = (name, value) => writeFile(dataPath(name), JSON.stringify(value, null, 2) + '\n');

function decode(s = '') {
  return s
    .replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#0?39;/g, "'")
    .replace(/&rsquo;/g, '’').replace(/&lsquo;/g, '‘').replace(/&ldquo;/g, '“').replace(/&rdquo;/g, '”')
    .replace(/&ndash;/g, '–').replace(/&mdash;/g, '—').replace(/&hellip;/g, '…')
    .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&nbsp;/g, ' ')
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .trim();
}

function meta(html, ...names) {
  for (const name of names) {
    const a = html.match(new RegExp(`<meta[^>]+(?:property|name)=["']${name}["'][^>]*content=["']([^"']*)["']`, 'i'));
    if (a) return decode(a[1]);
    const b = html.match(new RegExp(`<meta[^>]+content=["']([^"']*)["'][^>]*(?:property|name)=["']${name}["']`, 'i'));
    if (b) return decode(b[1]);
  }
  return '';
}

async function getHtml(link) {
  const res = await fetch(link, { headers: { 'user-agent': 'Mozilla/5.0 (personal site link preview)' } });
  if (!res.ok) throw new Error(`${link} answered ${res.status}`);
  return res.text();
}

function yearFrom(dateString) {
  const m = (dateString || '').match(/\b(19|20)\d{2}\b/);
  return m ? Number(m[0]) : '';
}

function absolute(src, base) {
  try { return src ? new URL(src, base).href : ''; } catch { return ''; }
}

async function addPublication() {
  const html = await getHtml(url);
  const title = meta(html, 'og:title', 'twitter:title') || decode((html.match(/<title>([^<]*)<\/title>/i) || [])[1]);
  const entry = {
    title: title.replace(/\s+[–—|-]\s+[^–—|-]+$/, ''), // drop " – Site name" endings
    publication: meta(html, 'og:site_name') || new URL(url).hostname.replace(/^www\./, ''),
    section: meta(html, 'article:section'),
    year: yearFrom(meta(html, 'article:published_time', 'date', 'pubdate')),
    summary: meta(html, 'og:description', 'description', 'twitter:description'),
    url,
    image: absolute(meta(html, 'og:image', 'twitter:image'), url),
  };
  const list = (await readJson('publications')).filter((p) => p.url !== url); // replaces an older copy
  list.unshift(entry);
  await writeJson('publications', list);
  return entry;
}

async function addVideo() {
  const res = await fetch(`https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(url)}`);
  if (!res.ok) throw new Error(`YouTube didn't recognise ${url} (${res.status})`);
  const info = await res.json();
  const entry = { title: info.title, url, year: '', duration: '' };
  const list = (await readJson('videos')).filter((v) => v.url !== url); // replaces an older copy
  list.unshift(entry);
  await writeJson('videos', list);
  return entry;
}

async function setNewsletterPost() {
  const html = await getHtml(url);
  const nl = await readJson('newsletter');
  nl.latest = {
    title: meta(html, 'og:title', 'twitter:title'),
    date: (meta(html, 'article:published_time') || '').slice(0, 10),
    url,
    image: absolute(meta(html, 'og:image', 'twitter:image'), url),
  };
  if (!nl.url) nl.url = new URL(url).origin;
  await writeJson('newsletter', nl);
  return nl.latest;
}

try {
  const run = { publication: addPublication, video: addVideo, newsletter: setNewsletterPost }[kind];
  const entry = await run();
  console.log(`Added to data/${kind === 'publication' ? 'publications' : kind === 'video' ? 'videos' : 'newsletter'}.json:`);
  console.log(JSON.stringify(entry, null, 2));
} catch (err) {
  console.error(`Couldn't read that link: ${err.message}`);
  console.error('You can still add it by hand: copy an existing entry in the JSON file and change the fields.');
  process.exit(1);
}
