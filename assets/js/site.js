/* ------------------------------------------------------------------
   Kaja — renders the lists on each page from the files in /data.
   You shouldn't need to edit this to add work: edit the JSON instead
   (see README.md).
   ------------------------------------------------------------------ */

const ARROW = '<svg class="arrow" aria-hidden="true" viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><path d="M4 10 L10 4 M5 4 H10 V9"/></svg>';
const PLAY = '<svg class="play" aria-hidden="true" viewBox="0 0 64 64"><circle cx="32" cy="32" r="31" fill="#3A2433" opacity="0.85"/><path d="M27 22 L44 32 L27 42 Z" fill="#F6E7EA"/></svg>';

/* Small helper: el('a', { href, class }, child, child...) */
function el(tag, attrs = {}, ...children) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(attrs)) {
    if (value === undefined || value === null || value === false) continue;
    if (key === 'html') node.innerHTML = value;           // only used for our own SVG constants
    else if (key.startsWith('on')) node.addEventListener(key.slice(2), value);
    else node.setAttribute(key, value === true ? '' : value);
  }
  for (const child of children.flat()) {
    if (child === null || child === undefined || child === '') continue;
    node.append(child instanceof Node ? child : document.createTextNode(String(child)));
  }
  return node;
}

function svg(markup) {
  const wrap = document.createElement('span');
  wrap.innerHTML = markup;
  return wrap.firstElementChild;
}

async function load(name) {
  const res = await fetch(`data/${name}.json`, { cache: 'no-cache' });
  if (!res.ok) throw new Error(`Could not load data/${name}.json`);
  return res.json();
}

const external = { target: '_blank', rel: 'noopener' };

/* A preview image, or a soft tile with a word on it when there is none */
function thumb(image, fallbackText, alt = '') {
  const fallback = () => el('span', { class: 'thumb thumb--fallback', 'aria-hidden': 'true' }, fallbackText || '');
  if (image) return el('img', { class: 'thumb', src: image, alt, loading: 'lazy', onerror: (e) => e.target.replaceWith(fallback()) });
  return fallback();
}

/* ---------- Writing: newsletter ---------- */

function renderNewsletter(root, nl) {
  root.replaceChildren(...[
    el('p', { class: 'label' }, 'Newsletter on Substack'),
    el('h2', { id: 'newsletter-name' }, nl.name),
    nl.description ? el('p', {}, nl.description) : null,
    nl.latest && nl.latest.url
      ? el('a', { class: 'link-row', href: nl.latest.url, ...external },
          thumb(nl.latest.image, nl.name),
          el('span', { class: 'link-text' },
            el('span', { class: 'link-meta' }, ['Latest post', nl.latest.date].filter(Boolean).join(' · ')),
            el('span', { class: 'link-title' }, nl.latest.title)))
      : null,
    el('a', { class: 'button', href: nl.url || '#', ...external }, 'Read on Substack', svg(ARROW))
  ].filter(Boolean));
}

/* ---------- Writing: publications ---------- */

function renderPublications(root, pubs) {
  if (!pubs.length) {
    root.replaceWith(el('p', { class: 'empty' }, 'More soon.'));
    return;
  }
  root.replaceChildren(...pubs.map((p) =>
    el('li', {},
      el('a', { class: 'link-row', href: p.url, ...external },
        thumb(p.image, p.publication),
        el('span', { class: 'link-text' },
          el('span', { class: 'link-meta' }, [p.publication, p.section, p.year].filter(Boolean).join(' · ')),
          el('span', { class: 'link-title' }, p.title),
          p.summary ? el('span', { class: 'link-summary' }, p.summary) : null),
        svg(ARROW)))
  ));
}

/* ---------- Videos ---------- */

function youtubeId(url) {
  try {
    const u = new URL(url);
    if (u.hostname === 'youtu.be') return u.pathname.slice(1);
    if (u.searchParams.get('v')) return u.searchParams.get('v');
    const m = u.pathname.match(/\/(embed|shorts|live)\/([^/?]+)/);
    return m ? m[2] : '';
  } catch { return ''; }
}

function renderVideos(root, videos) {
  if (!videos.length) {
    root.replaceWith(el('p', { class: 'empty' }, 'More soon.'));
    return;
  }
  root.replaceChildren(...videos.map((v) => {
    const id = v.id || youtubeId(v.url);
    const image = v.thumbnail || (id ? `https://i.ytimg.com/vi/${id}/hqdefault.jpg` : '');
    const url = v.url || `https://www.youtube.com/watch?v=${id}`;
    return el('a', { class: 'video-card', href: url, ...external },
      el('span', { class: 'video-thumb' },
        image ? el('img', { src: image, alt: '', loading: 'lazy', onerror: (e) => e.target.remove() }) : null,
        svg(PLAY),
        v.duration ? el('span', { class: 'duration' }, v.duration) : null),
      el('span', { class: 'video-text' },
        el('span', { class: 'video-title' }, v.title || 'Untitled'),
        el('span', { class: 'video-meta' }, ['Watch on YouTube', v.year].filter(Boolean).join(' · '), svg(ARROW))));
  }));
}

/* ---------- Photography: one tile per series, each opens its own gallery ---------- */

/* Accepts the series format. An old flat list still works: photos are grouped by title. */
function toSeries(data) {
  if (data.length && Array.isArray(data[0].photos)) return data;
  const groups = new Map();
  for (const p of data) {
    const key = p.title || 'Photographs';
    if (!groups.has(key)) groups.set(key, { title: key, place: p.place, year: p.year, photos: [] });
    groups.get(key).photos.push(p);
  }
  return [...groups.values()];
}

function renderPhotos(root, data) {
  const series = toSeries(data).filter((s) => s.photos && s.photos.length);
  if (!series.length) {
    root.replaceWith(el('p', { class: 'empty' }, 'More soon.'));
    return;
  }
  const gallery = buildGallery();
  root.replaceChildren(...series.map((s) => {
    const cover = s.cover || s.photos[0].src;
    const count = `${s.photos.length} ${s.photos.length === 1 ? 'photo' : 'photos'}`;
    return el('figure', {},
      el('button', { class: 'photo-open', type: 'button', 'aria-label': `Open ${s.title} (${count})`, onclick: () => gallery.open(s) },
        cover ? el('img', { src: cover, alt: '', loading: 'lazy' }) : 'Photo'),
      el('figcaption', {},
        el('span', { class: 'series-title' }, s.title),
        el('span', { class: 'series-meta' }, [count, s.place, s.year].filter(Boolean).join(' · '))));
  }));
}

function buildGallery() {
  let series = null;     // the series currently open
  let index = 0;         // which photo in it
  let lastFocus = null;
  let touchX = null;

  const count = el('span', { class: 'gallery-count' });
  const title = el('span', { class: 'gallery-title' });
  const meta = el('span', { class: 'gallery-meta' });
  const imageSlot = el('div');
  const thumbs = el('div', { class: 'gallery-thumbs' });

  const icon = (d) => svg(`<svg aria-hidden="true" width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="${d}"/></svg>`);

  const overlay = el('div', { class: 'gallery', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Photo gallery', tabindex: '-1', hidden: true },
    el('div', { class: 'gallery-top' },
      count,
      el('button', { class: 'round-button', type: 'button', 'aria-label': 'Close gallery', onclick: close }, icon('M4 4 L16 16 M16 4 L4 16'))),
    el('div', { class: 'gallery-stage',
        ontouchstart: (e) => { touchX = e.touches[0].clientX; },
        ontouchend: (e) => {
          if (touchX === null) return;
          const dx = e.changedTouches[0].clientX - touchX;
          if (Math.abs(dx) > 40) show(index + (dx < 0 ? 1 : -1));
          touchX = null;
        } },
      el('button', { class: 'round-button round-button--big', type: 'button', 'aria-label': 'Previous photo', onclick: () => show(index - 1) }, icon('M12.5 4 L6.5 10 L12.5 16')),
      el('figure', {}, imageSlot, el('figcaption', {}, title, meta)),
      el('button', { class: 'round-button round-button--big', type: 'button', 'aria-label': 'Next photo', onclick: () => show(index + 1) }, icon('M7.5 4 L13.5 10 L7.5 16'))),
    thumbs);

  overlay.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') show(index - 1);
    else if (e.key === 'ArrowRight') show(index + 1);
    else if (e.key === 'Escape') close();
  });

  document.body.append(overlay);

  function show(i) {
    const photos = series.photos;
    const n = photos.length;
    index = (i + n) % n;   // wraps around at both ends
    const p = photos[index];
    const pad = (x) => String(x).padStart(2, '0');
    count.textContent = `${pad(index + 1)} / ${pad(n)}`;
    imageSlot.replaceChildren(p.src
      ? el('img', { class: 'gallery-image', src: p.src, alt: p.alt || '' })
      : el('div', { class: 'gallery-image' }));
    title.textContent = p.caption || series.title;
    meta.textContent = [p.place || series.place, p.year || series.year].filter(Boolean).join(' · ');
    thumbs.replaceChildren(...photos.map((t, k) =>
      el('button', { type: 'button', 'aria-label': `Photo ${k + 1}`, 'aria-current': k === index ? 'true' : null, onclick: () => show(k) },
        t.src ? el('img', { src: t.src, alt: '' }) : null)));
  }

  function open(s, i = 0) {
    series = s;
    lastFocus = document.activeElement;
    overlay.setAttribute('aria-label', `${s.title} gallery`);
    show(i);
    overlay.hidden = false;
    document.body.style.overflow = 'hidden';
    overlay.focus();
  }

  function close() {
    overlay.hidden = true;
    document.body.style.overflow = '';
    if (lastFocus) lastFocus.focus();
  }

  return { open };
}

/* ---------- Wire up whatever lists this page has ---------- */

const renderers = {
  newsletter: renderNewsletter,
  publications: renderPublications,
  videos: renderVideos,
  photos: renderPhotos,
  media: renderPhotos,
};

document.querySelectorAll('[data-list]').forEach(async (root) => {
  const name = root.dataset.list;
  try {
    renderers[name](root, await load(name));
  } catch (err) {
    console.error(err);
    root.replaceChildren(el('p', { class: 'empty' }, 'This list could not load. If you opened the file directly, run a local server (see README).'));
  }
});
