# Kaja — personal site

A small static site: plain HTML, one stylesheet, one script, no build step.
Your work lives in four JSON files in `data/`, and the pages draw their lists from them.

```
index.html          Home
writing.html        Substack card + essays & publications
videos.html         YouTube cards (rings stay fixed while you scroll)
photography.html    Photo grid + gallery overlay
about.html          Bio (edit the text right in this file)

data/
  newsletter.json   your Substack + its latest post
  publications.json one entry per essay / piece, newest first
  videos.json       one entry per YouTube video, newest first
  photos.json       one entry per photo, in the order you want them

images/photos/      put photo files here
images/previews/    optional: your own preview images for links
assets/css/site.css colours, type, spacing (all colours are at the top)
assets/js/site.js   draws the lists; you shouldn't need to touch it
scripts/add-link.mjs fills in a new entry from its link
```

## See it locally

The pages load the JSON files, so open them through a small local server
rather than double-clicking the HTML:

```sh
python3 -m http.server 8000
# then open http://localhost:8000
```

(`npx serve` works too.)

## Adding work

### The quick way: from a link

Needs Node 18+. From the repo folder:

```sh
node scripts/add-link.mjs publication https://confluence.gallatin.nyu.edu/sections/fiction/williamsburg-2009
node scripts/add-link.mjs video https://youtu.be/oyscLON6pF0
node scripts/add-link.mjs newsletter https://yourname.substack.com/p/your-latest-post
```

It reads the same preview a site shows when you share its link (title,
summary, image) and writes it into the right JSON file, newest first. Adding
a link that's already there replaces the old entry. **Open the JSON after and
tidy anything that reads oddly**: sites write these previews for social
media, so the summary is sometimes salesy or cut short.

Run the video one for `https://youtu.be/oyscLON6pF0` first: it will swap the
`[Video title]` placeholder for the real title.

### By hand

Copy an existing entry and change the fields. Leave a field as `""` to hide it.

**Publication** (`data/publications.json`)
```json
{
  "title": "Williamsburg, 2009",
  "publication": "Confluence",
  "section": "Fiction",
  "year": 2023,
  "summary": "One or two sentences.",
  "url": "https://…",
  "image": ""
}
```
No image? The row shows a soft tile with the publication's name instead.
To use your own picture, put it in `images/previews/` and set
`"image": "images/previews/williamsburg.jpg"`.

**Video** (`data/videos.json`)
```json
{ "title": "…", "url": "https://youtu.be/VIDEO_ID", "year": 2025, "duration": "4:12" }
```
The thumbnail comes from YouTube automatically.

**Photo** (`data/photos.json`)
```json
{ "src": "images/photos/paris-01.jpg", "alt": "What's in the picture", "title": "Series title", "place": "Paris", "year": 2025 }
```
Export photos at about 2000px on the long side so the gallery stays sharp
without being slow. Always fill in `alt`: it's what screen readers say.

**Newsletter** (`data/newsletter.json`): set `name`, `description` and `url`
(your Substack's address) once; update `latest` with the command above whenever
you post.

## Still placeholders

- Home tagline (`index.html`) and the lines under the Videos and Photography titles
- Substack name, description and address (`data/newsletter.json`)
- Video title, year and length (`data/videos.json`; run the command above)
- Photos (`data/photos.json` + `images/photos/`)
- Portrait and email (`about.html`)

## Putting it online

**GitHub Pages** (free): push this repo to GitHub, then *Settings → Pages →
Deploy from a branch → main → / (root)*. It goes live at
`https://<username>.github.io/<repo>/`, and you can add your own domain on the same screen.

**Netlify or Vercel** also work: point them at the repo; there's no build
command and the publish folder is the root.

## Changing the look

All colours, fonts and the Videos ring position are variables at the top of
`assets/css/site.css`. For example `--video-rings-top` moves the fixed rings
up or down, and `--frost` is the see-through white behind the video titles.
