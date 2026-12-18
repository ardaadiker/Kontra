// Panelden eklenen yeni videoların bilgilerini (başlık, süre, oran) ve kapak görsellerini getirir.
// Yayın sırasında (GitHub Actions) "astro build"dan önce çalışır; yalnızca videos.json'da olmayan
// videolara bakar. İnternet yoksa ya da bir video bulunamazsa siteyi durdurmaz, o video kapaksız kalır.
//
//   node scripts/video-meta.mjs

import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import sharp from 'sharp';

const ROOT = process.cwd();
const DATA = join(ROOT, 'src/data');
const OUT_DIR = join(ROOT, 'public/media/video');

const works = JSON.parse(readFileSync(join(DATA, 'works.json'), 'utf8'));
const metaPath = join(DATA, 'videos.json');
const meta = existsSync(metaPath) ? JSON.parse(readFileSync(metaPath, 'utf8')) : {};

const videos = new Map();
for (const w of works) for (const b of w.blocks || []) if (b.type === 'video' && b.id) videos.set(`${b.provider}:${b.id}`, b);

const missing = [...videos.entries()].filter(([k]) => !meta[k]);
if (!missing.length) {
  console.log('video bilgileri güncel.');
  process.exit(0);
}
console.log(`${missing.length} yeni video için bilgi alınıyor…`);

const decode = (s) => s.replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#0?39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>');

async function get(url) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), 15000);
  try {
    const r = await fetch(url, { signal: ctrl.signal, headers: { 'User-Agent': 'kontra-site-build' } });
    return r.ok ? r : null;
  } catch {
    return null;
  } finally {
    clearTimeout(t);
  }
}

async function thumbFrom(url, stem) {
  const r = await get(url);
  if (!r) return null;
  const buf = Buffer.from(await r.arrayBuffer());
  if (buf.length < 2000) return null;
  mkdirSync(OUT_DIR, { recursive: true });
  const full = await sharp(buf).resize({ width: 1280, withoutEnlargement: true }).webp({ quality: 78 }).toFile(join(OUT_DIR, `${stem}.webp`));
  await sharp(buf).resize({ width: 640, withoutEnlargement: true }).webp({ quality: 70 }).toFile(join(OUT_DIR, `${stem}-t.webp`));
  const { dominant } = await sharp(buf).stats();
  return { src: `/media/video/${stem}.webp`, thumb: `/media/video/${stem}-t.webp`, w: full.width, h: full.height, color: `rgb(${dominant.r},${dominant.g},${dominant.b})` };
}

for (const [key, v] of missing) {
  try {
    if (v.provider === 'vimeo') {
      const r = await get(`https://vimeo.com/api/oembed.json?url=https://vimeo.com/${v.id}&width=1280`);
      if (!r) {
        console.warn('  ! vimeo bilgisi alınamadı:', v.id);
        continue; // kaydetme: bir sonraki yayında yeniden denensin
      }
      const o = await r.json();
      const thumb = o.thumbnail_url ? await thumbFrom(o.thumbnail_url.replace(/_\d+x\d+|-d_\d+x?\d*/, '-d_1280'), `vimeo-${v.id}`) : null;
      meta[key] = { ok: true, title: decode(o.title || ''), author: o.author_name || '', duration: o.duration || 0, w: o.width || 16, h: o.height || 9, thumb };
    } else {
      let thumb = await thumbFrom(`https://i.ytimg.com/vi/${v.id}/maxresdefault.jpg`, `yt-${v.id}`);
      if (!thumb) thumb = await thumbFrom(`https://i.ytimg.com/vi/${v.id}/hqdefault.jpg`, `yt-${v.id}`);
      let title = '';
      let author = '';
      const r = await get(`https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v=${v.id}&format=json`);
      if (r) {
        const o = await r.json();
        title = decode(o.title || '');
        author = o.author_name || '';
      }
      if (!thumb && !title) {
        console.warn('  ! youtube bilgisi alınamadı:', v.id);
        continue;
      }
      meta[key] = { ok: true, title, author, duration: 0, w: 16, h: 9, thumb };
    }
    console.log('  +', key, meta[key].title || '');
  } catch (e) {
    console.warn('  !', key, e.message);
  }
}

writeFileSync(metaPath, JSON.stringify(meta, null, 1));
