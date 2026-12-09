// WordPress (kontratvrp.wordpress.com) içeriğini bu projeye taşır.
//
//   npm run import            -> data/raw/*.json okunur, görseller indirilir
//   npm run import -- --fetch -> önce WordPress REST API'den JSON yeniden çekilir
//
// Çıktı: src/data/works.json, src/data/years.json, public/media/**
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync, statSync } from 'node:fs';
import { dirname, join, extname } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as cheerio from 'cheerio';
import sharp from 'sharp';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const RAW = join(ROOT, 'data/raw');
const OUT = join(ROOT, 'src/data');
const MEDIA = join(ROOT, 'public/media');
const API = 'https://public-api.wordpress.com/rest/v1.1/sites/kontratvrp.wordpress.com';
const SITE = 'https://kontratvrp.wordpress.com';

mkdirSync(OUT, { recursive: true });
mkdirSync(MEDIA, { recursive: true });

function curl(url, dest) {
  const args = ['-sSL', '--retry', '3', '--retry-delay', '2', '-A', 'Mozilla/5.0 (kontra-import)', '-o', dest, '-w', '%{http_code}', url];
  try {
    return execFileSync('curl', args, { encoding: 'utf8' }).trim();
  } catch {
    return '000';
  }
}

if (process.argv.includes('--fetch')) {
  mkdirSync(RAW, { recursive: true });
  console.log('WordPress API çekiliyor…');
  curl(`${API}/posts/?number=100&type=page`, join(RAW, 'pages.json'));
  curl(`${API}/posts/?number=100`, join(RAW, 'posts.json'));
  curl(API, join(RAW, 'site.json'));
}

const posts = JSON.parse(readFileSync(join(RAW, 'posts.json'), 'utf8')).posts;
const pages = JSON.parse(readFileSync(join(RAW, 'pages.json'), 'utf8')).posts;

const decode = (s = '') => cheerio.load(`<p>${s}</p>`)('p').text();
const clean = (s = '') => s.replace(/ /g, ' ').replace(/\s+/g, ' ').trim();

// ---------------------------------------------------------------- yıllar
// Her "Kontra YYYY" sayfası o döneme ait yazılara link veriyor: eşleşmeyi buradan alıyoruz.
const YEAR_PAGES = { 2012: 929, 2013: 934, 2014: 943, 2016: 953, 2017: 982, 2018: 990, 2019: 997, 2020: 890, 2023: 1609, 2025: 1710 };
const postByUrl = new Map(posts.map((p) => [p.URL.replace(/\/$/, ''), p]));
const yearOf = new Map();
for (const [year, pid] of Object.entries(YEAR_PAGES)) {
  const page = pages.find((p) => p.ID === pid);
  const $ = cheerio.load(page.content);
  $('a[href]').each((_, a) => {
    const href = ($(a).attr('href') || '').split(/[?#]/)[0].replace(/\/$/, '');
    const p = postByUrl.get(href);
    if (!p) return;
    const prev = yearOf.get(p.ID);
    const py = Number(p.date.slice(0, 4));
    if (!prev || Math.abs(Number(year) - py) < Math.abs(prev - py)) yearOf.set(p.ID, Number(year));
  });
}

// ---------------------------------------------------------------- medya
const mediaIndex = existsSync(join(OUT, 'media-index.json'))
  ? JSON.parse(readFileSync(join(OUT, 'media-index.json'), 'utf8'))
  : {};
const missing = new Set();

function normalizeImageUrl(u) {
  if (!u) return null;
  u = u.replace(/&amp;/g, '&').trim();
  if (u.startsWith('//')) u = 'https:' + u;
  // Jetpack CDN: i0.wp.com/kontratvrp.wordpress.com/... -> asıl dosya
  const photon = u.match(/^https?:\/\/i\d\.wp\.com\/(.+)$/);
  if (photon) u = 'https://' + photon[1];
  u = u.split('?')[0];
  u = u.replace(/^http:\/\//, 'https://');
  u = u.replace('https://kontratvrp.files.wordpress.com/', `${SITE}/wp-content/uploads/`);
  if (!u.startsWith(`${SITE}/wp-content/uploads/`)) return { external: u };
  return { url: u };
}

async function localImage(rawUrl) {
  const n = normalizeImageUrl(rawUrl);
  if (!n) return null;
  if (n.external) {
    missing.add(n.external);
    return null;
  }
  const url = n.url;
  if (mediaIndex[url]) return mediaIndex[url];

  const rel = url.replace(`${SITE}/wp-content/uploads/`, '');
  const stem = rel.slice(0, -extname(rel).length).replace(/[^a-zA-Z0-9/_-]+/g, '-').toLowerCase();
  const tmp = join(ROOT, 'data/cache', rel);
  mkdirSync(dirname(tmp), { recursive: true });
  if (!existsSync(tmp) || statSync(tmp).size < 200) {
    const code = curl(`${url}?w=2000`, tmp);
    if (code !== '200') {
      console.warn('  ! indirilemedi', code, url);
      missing.add(url);
      return null;
    }
  }
  try {
    const img = sharp(tmp, { failOn: 'none' }).rotate();
    const meta = await img.metadata();
    const fullPath = join(MEDIA, `${stem}.webp`);
    const thumbPath = join(MEDIA, `${stem}-t.webp`);
    mkdirSync(dirname(fullPath), { recursive: true });
    const full = await sharp(tmp, { failOn: 'none' }).rotate().resize({ width: 1800, withoutEnlargement: true }).webp({ quality: 80 }).toFile(fullPath);
    await sharp(tmp, { failOn: 'none' }).rotate().resize({ width: 720, withoutEnlargement: true }).webp({ quality: 72 }).toFile(thumbPath);
    // Ortalama renk: görsel yüklenirken arka plan olarak kullanılır
    const { dominant } = await sharp(tmp, { failOn: 'none' }).stats();
    const rec = {
      src: `/media/${stem}.webp`,
      thumb: `/media/${stem}-t.webp`,
      w: full.width,
      h: full.height,
      color: `rgb(${dominant.r},${dominant.g},${dominant.b})`,
      orig: url,
      tiny: meta.width < 260,
    };
    mediaIndex[url] = rec;
    return rec;
  } catch (e) {
    console.warn('  ! işlenemedi', url, e.message);
    missing.add(url);
    return null;
  }
}

const fileIndex = {};
function localFile(url) {
  const u = url.replace(/^http:\/\//, 'https://').replace('https://kontratvrp.files.wordpress.com/', `${SITE}/wp-content/uploads/`);
  if (!u.startsWith(`${SITE}/wp-content/uploads/`)) return url;
  if (fileIndex[u]) return fileIndex[u];
  const rel = u.replace(`${SITE}/wp-content/uploads/`, '');
  const dest = join(MEDIA, 'files', rel);
  mkdirSync(dirname(dest), { recursive: true });
  if (!existsSync(dest)) {
    const code = curl(u, dest);
    if (code !== '200') {
      console.warn('  ! dosya indirilemedi', code, u);
      return url;
    }
  }
  fileIndex[u] = `/media/files/${rel}`;
  return fileIndex[u];
}

// ---------------------------------------------------------------- video
function parseVideo(s = '') {
  s = s.replace(/&amp;/g, '&');
  let m = s.match(/(?:player\.vimeo\.com\/video\/|vimeo\.com\/(?:video\/)?)(\d{5,})/);
  if (m) return { provider: 'vimeo', id: m[1] };
  m = s.match(/(?:youtube(?:-nocookie)?\.com\/(?:embed\/|watch\?v=|v\/)|youtu\.be\/)([\w-]{11})/);
  if (m) return { provider: 'youtube', id: m[1] };
  return null;
}
const videoHtml = (v) =>
  `<div class="k-video" data-provider="${v.provider}" data-id="${v.id}"><a href="${
    v.provider === 'vimeo' ? `https://vimeo.com/${v.id}` : `https://www.youtube.com/watch?v=${v.id}`
  }" target="_blank" rel="noopener">videoyu izle</a></div>`;

// ---------------------------------------------------------------- html temizliği
const ALLOWED = new Set(['p', 'br', 'h2', 'h3', 'h4', 'strong', 'b', 'em', 'i', 'u', 'a', 'ul', 'ol', 'li', 'blockquote', 'figure', 'figcaption', 'img', 'div', 'table', 'thead', 'tbody', 'tr', 'td', 'th', 'sup', 'sub', 'hr', 'cite']);

async function cleanHtml(html, postSlugMap) {
  const $ = cheerio.load(`<main>${html}</main>`, null, false);
  const images = [];
  const videos = [];
  const seenImg = new Set();

  $('script, style, noscript, form, .sharedaddy, .jp-relatedposts, meta').remove();

  // <pre> şiir/metin blokları -> paragraf
  $('pre').each((_, el) => {
    const lines = $(el).text().split('\n').map((l) => l.trim()).filter(Boolean);
    $(el).replaceWith(`<p>${lines.map((l) => escapeHtml(l)).join('<br>')}</p>`);
  });

  // iframe & embed blokları -> video
  $('iframe, embed, object').each((_, el) => {
    const v = parseVideo($(el).attr('src') || $(el).attr('data') || $.html(el));
    const host = $(el).closest('figure.wp-block-embed, .embed-vimeo, .embed-youtube, .wp-block-embed__wrapper');
    if (v) {
      videos.push(v);
      (host.length ? host.first() : $(el)).replaceWith(videoHtml(v));
    } else {
      $(el).remove();
    }
  });
  $('figure.wp-block-embed').each((_, el) => {
    const v = parseVideo($(el).text() + ' ' + ($(el).find('a').attr('href') || ''));
    if (v) {
      videos.push(v);
      $(el).replaceWith(videoHtml(v));
    }
  });
  // satırda tek başına duran video bağlantıları (oEmbed)
  $('p').each((_, el) => {
    const txt = clean($(el).text());
    if (/^https?:\/\/\S+$/.test(txt)) {
      const v = parseVideo(txt);
      if (v) {
        videos.push(v);
        $(el).replaceWith(videoHtml(v));
      }
    }
  });

  // görseller
  const imgEls = $('img').toArray();
  for (const el of imgEls) {
    const $el = $(el);
    const src = $el.attr('data-orig-file') || $el.attr('data-large-file') || $el.attr('src');
    const rec = await localImage(src);
    const caption = clean($el.attr('data-image-caption') ? decode($el.attr('data-image-caption')) : '');
    const figure = $el.closest('figure');
    const altText = clean($el.attr('alt') || '');
    if (!rec || rec.tiny) {
      // küçük ikon/logo ise satır içi kalsın, yoksa kaldır
      if (rec && rec.tiny) {
        $el.replaceWith(`<img class="k-inline" src="${rec.src}" width="${rec.w}" height="${rec.h}" alt="${escapeAttr(altText)}" loading="lazy" decoding="async">`);
      } else {
        const a = $el.parent('a');
        (a.length ? a : $el).remove();
      }
      continue;
    }
    if (!seenImg.has(rec.src)) {
      seenImg.add(rec.src);
      images.push({ ...rec, alt: altText, caption });
    }
    const imgTag = `<img src="${rec.src}" data-thumb="${rec.thumb}" width="${rec.w}" height="${rec.h}" alt="${escapeAttr(altText)}" loading="lazy" decoding="async" style="background:${rec.color}">`;
    const figHtml = `<figure class="k-figure" data-lightbox>${imgTag}${caption ? `<figcaption>${escapeHtml(caption)}</figcaption>` : ''}</figure>`;
    const a = $el.parent('a');
    const target = a.length ? a : $el;
    if (figure.length && !figure.hasClass('k-figure') && figure.find('img').length === 1 && !figure.closest('.tiled-gallery, .wp-block-gallery, .gallery').length) {
      const cap = clean(figure.find('figcaption').text());
      figure.replaceWith(`<figure class="k-figure" data-lightbox>${imgTag}${cap || caption ? `<figcaption>${escapeHtml(cap || caption)}</figcaption>` : ''}</figure>`);
    } else {
      target.replaceWith(figHtml);
    }
  }

  // galeriler -> düz ızgara
  $('.tiled-gallery, .wp-block-gallery, .gallery').each((_, el) => {
    const figs = $(el).find('figure.k-figure').toArray().map((f) => $.html(f));
    $(el).replaceWith(figs.length ? `<div class="k-gallery" data-count="${figs.length}">${figs.join('')}</div>` : '');
  });

  // bağlantılar
  $('a[href]').each((_, el) => {
    let href = ($(el).attr('href') || '').trim();
    if (/\.(pdf|docx?|pptx?)$/i.test(href.split('?')[0])) href = localFile(href.split('?')[0]);
    const internal = href.match(/^https?:\/\/kontratvrp\.(?:wordpress|files\.wordpress)\.com\/(\d{4})\/\d\d\/\d\d\/([^/?#]+)/);
    if (internal && postSlugMap.has(internal[2])) href = `/calismalar/${postSlugMap.get(internal[2])}/`;
    else if (/^https?:\/\/kontratvrp\.wordpress\.com\/?$/.test(href)) href = '/';
    $(el).attr('href', href);
    if (/^https?:/.test(href)) {
      $(el).attr('target', '_blank');
      $(el).attr('rel', 'noopener');
    } else {
      $(el).removeAttr('target');
      $(el).removeAttr('rel');
    }
    if (!clean($(el).text()) && !$(el).find('img').length) $(el).replaceWith('');
  });

  // başlık seviyeleri
  $('h1').each((_, el) => (el.tagName = 'h2'));
  $('h5, h6').each((_, el) => (el.tagName = 'h4'));

  // izin verilmeyen etiketleri aç, öznitelikleri temizle
  let changed = true;
  while (changed) {
    changed = false;
    $('main *').each((_, el) => {
      const tag = el.tagName?.toLowerCase();
      if (tag && !ALLOWED.has(tag)) {
        $(el).replaceWith($(el).contents());
        changed = true;
        return false;
      }
    });
  }
  $('main *').each((_, el) => {
    const keep = {
      a: ['href', 'target', 'rel'],
      img: ['src', 'width', 'height', 'alt', 'loading', 'decoding', 'class', 'data-thumb', 'style'],
      figure: ['class', 'data-lightbox'],
      div: ['class', 'data-provider', 'data-id', 'data-count'],
      td: ['colspan', 'rowspan'],
      th: ['colspan', 'rowspan'],
    }[el.tagName] || [];
    for (const name of Object.keys(el.attribs || {})) if (!keep.includes(name)) $(el).removeAttr(name);
  });
  // div'leri sadeleştir (yalnızca bizim sınıflarımız kalsın)
  $('main div').each((_, el) => {
    const c = $(el).attr('class') || '';
    if (!/\bk-(video|gallery)\b/.test(c)) $(el).replaceWith($(el).contents());
  });

  // video kutuları <p> içinde kalmasın
  $('p').each((_, el) => {
    if ($(el).find('.k-video, .k-figure, .k-gallery').length) {
      const parts = [];
      let buf = '';
      $(el).contents().each((_, c) => {
        const isBlock = c.type === 'tag' && /\bk-(video|figure|gallery)\b/.test($(c).attr('class') || '');
        if (isBlock) {
          if (clean(cheerio.load(`<i>${buf}</i>`)('i').text())) parts.push(`<p>${buf}</p>`);
          buf = '';
          parts.push($.html(c));
        } else buf += $.html(c);
      });
      if (clean(cheerio.load(`<i>${buf}</i>`)('i').text())) parts.push(`<p>${buf}</p>`);
      $(el).replaceWith(parts.join(''));
    }
  });

  // boşluk temizliği
  $('p, h2, h3, h4, li, strong, em, b, i').each((_, el) => {
    const $el = $(el);
    $el.contents().each((_, c) => {
      if (c.type === 'text') c.data = c.data.replace(/^[\s ]{2,}/, '').replace(/ {2,}/g, ' ');
    });
  });
  // br zincirlerini kısalt
  let out = $('main').html();
  out = out.replace(/(<br\s*\/?>\s*){3,}/g, '<br><br>');
  const $2 = cheerio.load(`<main>${out}</main>`, null, false);
  $2('p, h2, h3, h4, strong, em, li, ul, ol, blockquote').each((_, el) => {
    const $el = $2(el);
    if (!clean($el.text()) && !$el.find('img, .k-video, br').length) $el.remove();
  });
  $2('p').each((_, el) => {
    const h = ($2(el).html() || '').replace(/^(\s|<br\s*\/?>)+|(\s|<br\s*\/?>)+$/g, '');
    $2(el).html(h);
  });
  out = $2('main').html().replace(/\n{2,}/g, '\n').replace(/[“"]&gt;/g, '').trim();

  // tekrarlanan videoları ayıkla
  const uniq = [];
  const seenV = new Set();
  for (const v of videos) {
    const k = v.provider + v.id;
    if (!seenV.has(k)) {
      seenV.add(k);
      uniq.push(v);
    }
  }
  return { html: out, images, videos: uniq };
}

function escapeHtml(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}
function escapeAttr(s) {
  return escapeHtml(s).replace(/"/g, '&quot;');
}
function plain(html) {
  const $ = cheerio.load(`<main>${html}</main>`);
  $('.k-video, figure').remove();
  $('br').replaceWith(' ');
  $('p, h2, h3, h4, li').append(' ');
  return clean($('main').text());
}
function excerpt(text, n = 220) {
  if (text.length <= n) return text;
  const cut = text.slice(0, n);
  return cut.slice(0, cut.lastIndexOf(' ')).replace(/[,;:.\-–—]+$/, '') + '…';
}
function slugify(s) {
  const map = { ç: 'c', ğ: 'g', ı: 'i', İ: 'i', ö: 'o', ş: 's', ü: 'u', Ç: 'c', Ğ: 'g', Ö: 'o', Ş: 's', Ü: 'u' };
  return s
    .replace(/[çğıİöşüÇĞÖŞÜ]/g, (c) => map[c])
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

// ---------------------------------------------------------------- yazılar
// Aynı başlık + aynı içerikli kopyaları birleştir
const byKey = new Map();
for (const p of [...posts].sort((a, b) => a.ID - b.ID)) {
  const key = decode(p.title).toLowerCase() + '|' + p.content.replace(/\s+/g, '');
  if (byKey.has(key)) {
    const kept = byKey.get(key);
    kept._cats = new Set([...kept._cats, ...Object.keys(p.categories)]);
    continue;
  }
  p._cats = new Set(Object.keys(p.categories));
  byKey.set(key, p);
}
const unique = [...byKey.values()].filter((p) => p.slug !== 'kontra'); // "kontra hakkında" tanıtım yazısı
const slugMap = new Map();
for (const p of posts) {
  const u = [...byKey.values()].find((k) => decode(k.title).toLowerCase() === decode(p.title).toLowerCase() && k.content.replace(/\s+/g, '') === p.content.replace(/\s+/g, ''));
  slugMap.set(p.slug, (u || p).slug);
}

const works = [];
console.log(`${unique.length} yazı işleniyor…`);
for (const p of unique) {
  const { html, images, videos } = await cleanHtml(p.content, slugMap);
  const contentImages = images.length;
  let cover = null;
  if (p.featured_image) cover = await localImage(p.featured_image);
  if (cover?.tiny) cover = null;
  if (!cover && images.length) cover = images[0];
  if (cover && !images.find((i) => i.src === cover.src)) images.unshift({ ...cover, alt: '', caption: '' });
  const text = plain(html);
  const year = yearOf.get(p.ID) ?? Number(p.date.slice(0, 4));
  works.push(makeWork({ slug: p.slug, title: decode(p.title), date: p.date, year, html, images, videos, text, cats: [...p._cats], wpUrl: p.URL, contentImages }));
}

function makeWork({ slug, title, date, year, html, images, videos, text, cats = [], wpUrl = null, contentImages = images.length }) {
  const words = text ? text.split(/\s+/).length : 0;
  const types = [];
  if (videos.length) types.push('video');
  if (contentImages) types.push('gorsel');
  if (words > 160) types.push('yazi');
  if (!types.length) types.push('yazi');
  const lang = /\b(the|and|is|of|to|in)\b/gi.test(text.slice(0, 600)) && (text.slice(0, 600).match(/\b(the|and|of)\b/gi) || []).length > 4 ? 'en' : 'tr';
  return {
    slug,
    title: clean(title),
    date: date.slice(0, 10),
    year,
    excerpt: excerpt(text),
    html,
    cover: coverOf(images),
    images: images.map(({ src, thumb, w, h, color, alt, caption }) => ({ src, thumb, w, h, color, alt, caption })),
    videos,
    types,
    words,
    readMin: Math.max(1, Math.round(words / 200)),
    lang,
    wpUrl,
  };
}
function coverOf(images) {
  const c = images[0];
  return c ? { src: c.src, thumb: c.thumb, w: c.w, h: c.h, color: c.color } : null;
}

// ---------------------------------------------------------------- 2023 & 2025 sayfaları
// 2025: içerik yazı olarak değil doğrudan sayfaya girilmiş; başlıklara göre ayır.
async function splitPage(pageId, year, date) {
  const page = pages.find((p) => p.ID === pageId);
  const parts = page.content.split(/(?=<h[1-4][^>]*>)/);
  const out = [];
  for (const part of parts) {
    const m = part.match(/<h[1-4][^>]*>([\s\S]*?)<\/h[1-4]>/);
    if (!m) continue;
    const title = clean(decode(m[1].replace(/<[^>]+>/g, '')));
    const body = part.replace(m[0], '');
    const { html, images, videos } = await cleanHtml(body, slugMap);
    out.push({ title, html, images, videos, date });
  }
  return out;
}
for (const s of await splitPage(1710, 2025, '2025-05-12')) {
  works.push(makeWork({ slug: slugify(s.title), title: s.title, date: s.date, year: 2025, html: s.html, images: s.images, videos: s.videos, text: plain(s.html) }));
}
// 2023: sayfada yazılarda olmayan ek spotlar ve fotoğraflar var
{
  const page = pages.find((p) => p.ID === 1609);
  const { images, videos } = await cleanHtml(page.content, slugMap);
  const in2023 = works.filter((w) => w.year === 2023);
  const knownV = new Set(in2023.flatMap((w) => w.videos.map((v) => v.id)));
  const knownI = new Set(in2023.flatMap((w) => w.images.map((i) => i.src)));
  const extraV = videos.filter((v) => !knownV.has(v.id));
  const extraI = images.filter((i) => !knownI.has(i.src));
  // Scooter yazısının sayfadaki afiş serisi (1-8.png) yazıya ait: onu oraya ekle
  const scooter = in2023.find((w) => w.slug.startsWith('elektrikli-scooter'));
  const posters = extraI.filter((i) => /\/2023\/01\/\d\.webp$/.test(i.src));
  if (scooter && posters.length) {
    scooter.images.push(...posters);
    scooter.types = [...new Set([...scooter.types, 'gorsel'])];
    scooter.html += `<div class="k-gallery" data-count="${posters.length}">${posters
      .map((i) => `<figure class="k-figure" data-lightbox><img src="${i.src}" data-thumb="${i.thumb}" width="${i.w}" height="${i.h}" alt="" loading="lazy" decoding="async" style="background:${i.color}"></figure>`)
      .join('')}</div>`;
  }
  const photos = extraI.filter((i) => !posters.includes(i));
  if (extraV.length || photos.length) {
    const html =
      `<p>Kontra 2023 dönemine ait diğer spotlar ve çalışma fotoğrafları.</p>` +
      extraV.map(videoHtml).join('') +
      (photos.length
        ? `<div class="k-gallery" data-count="${photos.length}">${photos
            .map((i) => `<figure class="k-figure" data-lightbox><img src="${i.src}" data-thumb="${i.thumb}" width="${i.w}" height="${i.h}" alt="" loading="lazy" decoding="async" style="background:${i.color}"></figure>`)
            .join('')}</div>`
        : '');
    works.push(makeWork({ slug: 'kontra-2023-seckisi', title: '2023 Seçkisi', date: '2023-01-09', year: 2023, html, images: photos, videos: extraV, text: '' }));
  }
}

// ---------------------------------------------------------------- ana sayfa görselleri
const heroImages = {};
for (const [key, url] of Object.entries({
  david: `${SITE}/wp-content/uploads/2022/04/dd.jpg`,
  forest: `${SITE}/wp-content/uploads/2022/04/engin-akyurt-am7pcobpuie-unsplash-2.jpg`,
})) {
  const r = await localImage(url);
  if (r) heroImages[key] = { src: r.src, thumb: r.thumb, w: r.w, h: r.h, color: r.color };
}

// ---------------------------------------------------------------- video bilgileri
// Vimeo oEmbed: başlık, süre, oran, kapak. YouTube: kapak görseli.
const videoMeta = existsSync(join(OUT, 'videos.json')) ? JSON.parse(readFileSync(join(OUT, 'videos.json'), 'utf8')) : {};
async function thumbFrom(url, stem) {
  const tmp = join(ROOT, 'data/cache/video', `${stem}.jpg`);
  mkdirSync(dirname(tmp), { recursive: true });
  if (!existsSync(tmp) || statSync(tmp).size < 2000) {
    const code = curl(url, tmp);
    if (code !== '200' || statSync(tmp).size < 2000) return null;
  }
  const dir = join(MEDIA, 'video');
  mkdirSync(dir, { recursive: true });
  const full = await sharp(tmp).resize({ width: 1280, withoutEnlargement: true }).webp({ quality: 78 }).toFile(join(dir, `${stem}.webp`));
  await sharp(tmp).resize({ width: 640, withoutEnlargement: true }).webp({ quality: 70 }).toFile(join(dir, `${stem}-t.webp`));
  const { dominant } = await sharp(tmp).stats();
  return { src: `/media/video/${stem}.webp`, thumb: `/media/video/${stem}-t.webp`, w: full.width, h: full.height, color: `rgb(${dominant.r},${dominant.g},${dominant.b})` };
}
const allVideos = [...new Map(works.flatMap((w) => w.videos).map((v) => [`${v.provider}:${v.id}`, v])).values()];
console.log(`${allVideos.length} video için bilgi alınıyor…`);
for (const v of allVideos) {
  const key = `${v.provider}:${v.id}`;
  if (videoMeta[key]) continue;
  if (v.provider === 'vimeo') {
    const tmp = join(ROOT, 'data/cache/video', `vimeo-${v.id}.json`);
    mkdirSync(dirname(tmp), { recursive: true });
    const code = curl(`https://vimeo.com/api/oembed.json?url=https://vimeo.com/${v.id}&width=1280`, tmp);
    if (code !== '200') {
      console.warn('  ! vimeo bilgisi yok', v.id, code);
      videoMeta[key] = { ok: false };
      continue;
    }
    const o = JSON.parse(readFileSync(tmp, 'utf8'));
    const thumb = o.thumbnail_url ? await thumbFrom(o.thumbnail_url.replace(/_\d+x\d+|-d_\d+x?\d*/, '-d_1280'), `vimeo-${v.id}`) : null;
    videoMeta[key] = { ok: true, title: decode(o.title || ''), author: o.author_name || '', duration: o.duration || 0, w: o.width || 16, h: o.height || 9, thumb };
  } else {
    let thumb = await thumbFrom(`https://i.ytimg.com/vi/${v.id}/maxresdefault.jpg`, `yt-${v.id}`);
    if (!thumb) thumb = await thumbFrom(`https://i.ytimg.com/vi/${v.id}/hqdefault.jpg`, `yt-${v.id}`);
    videoMeta[key] = { ok: !!thumb, title: '', author: '', duration: 0, w: 16, h: 9, thumb };
  }
}
for (const w of works) {
  w.videos = w.videos.map((v) => {
    const m = videoMeta[`${v.provider}:${v.id}`] || {};
    return { ...v, title: m.title || '', author: m.author || '', duration: m.duration || 0, ratio: m.w && m.h ? +(m.w / m.h).toFixed(4) : 16 / 9, thumb: m.thumb || null };
  });
  if (!w.cover) {
    const t = w.videos.find((v) => v.thumb)?.thumb;
    if (t) w.cover = { ...t, fromVideo: true };
  }
}
writeFileSync(join(OUT, 'videos.json'), JSON.stringify(videoMeta, null, 1));

// ---------------------------------------------------------------- yaz
works.sort((a, b) => (b.year - a.year) || b.date.localeCompare(a.date));
const seen = new Set();
for (const w of works) {
  let s = w.slug;
  let i = 2;
  while (seen.has(s)) s = `${w.slug}-${i++}`;
  w.slug = s;
  seen.add(s);
}

const years = [...new Set(works.map((w) => w.year))]
  .sort((a, b) => b - a)
  .map((year) => {
    const ws = works.filter((w) => w.year === year);
    return {
      year,
      count: ws.length,
      videos: ws.reduce((n, w) => n + w.videos.length, 0),
      images: ws.reduce((n, w) => n + w.images.length, 0),
      cover: ws.find((w) => w.cover)?.cover || null,
      titles: ws.slice(0, 6).map((w) => w.title),
    };
  });

writeFileSync(join(OUT, 'works.json'), JSON.stringify(works, null, 1));
writeFileSync(join(OUT, 'years.json'), JSON.stringify(years, null, 1));
writeFileSync(join(OUT, 'hero.json'), JSON.stringify(heroImages, null, 1));
writeFileSync(join(OUT, 'media-index.json'), JSON.stringify(mediaIndex, null, 1));

console.log(`\n✓ ${works.length} çalışma, ${years.length} dönem`);
console.log(`✓ ${works.reduce((n, w) => n + w.images.length, 0)} görsel, ${works.reduce((n, w) => n + w.videos.length, 0)} video`);
if (missing.size) {
  console.log(`\n${missing.size} görsel taşınamadı (dış kaynak ya da silinmiş):`);
  for (const m of missing) console.log('  -', m);
}
