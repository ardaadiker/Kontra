// İçerik modeli: panelin yazdığı ham kayıtlar (works.json, site.json) ve
// sitenin kullandığı türetilmiş alanlar (html, tür, özet, okuma süresi, dönem özetleri).
// Bu dosya Astro'ya bağlı değildir; hem site derlemesinde hem panelde kullanılır.

export type Img = { src: string; thumb: string; w: number; h: number; color: string; alt?: string; caption?: string; fromVideo?: boolean };

export type Block =
  | { type: 'p'; html: string }
  | { type: 'h'; text: string }
  | { type: 'list'; ordered?: boolean; items: string[] }
  | { type: 'quote'; html: string }
  | { type: 'image'; image: Img }
  | { type: 'gallery'; images: Img[] }
  | { type: 'video'; provider: 'vimeo' | 'youtube'; id: string }
  | { type: 'html'; html: string };

export type WorkStatus = 'yayinda' | 'taslak' | 'arsiv';

/** works.json içindeki bir kayıt: panel yalnızca bunu düzenler. */
export type WorkSource = {
  slug: string;
  title: string;
  date: string;
  year: number;
  lang: 'tr' | 'en';
  status: WorkStatus;
  cover: Img | null;
  /** boşsa metnin başından otomatik üretilir */
  excerpt: string;
  blocks: Block[];
  wpUrl?: string | null;
};

export type VideoMeta = { ok?: boolean; title?: string; author?: string; duration?: number; w?: number; h?: number; thumb?: Img | null };
export type Video = { provider: 'vimeo' | 'youtube'; id: string; title: string; author: string; duration: number; ratio: number; thumb: Img | null };
export type WorkType = 'video' | 'gorsel' | 'yazi';

export type Work = {
  slug: string;
  title: string;
  date: string;
  year: number;
  excerpt: string;
  html: string;
  cover: Img | null;
  images: Img[];
  videos: Video[];
  types: WorkType[];
  words: number;
  readMin: number;
  lang: 'tr' | 'en';
  status: WorkStatus;
};

export type YearNote = { text?: string; cover?: Img | null };
export type Year = { year: number; count: number; videos: number; images: number; cover: Img | null; titles: string[]; text: string };

// ---------------------------------------------------------------- yardımcılar
export const escapeHtml = (s: string) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const ALLOWED_INLINE = new Set(['b', 'strong', 'i', 'em', 'u', 's', 'a', 'br', 'sup', 'sub', 'span']);

/** Paragraf içi HTML'de yalnızca basit biçimlere izin ver. */
export function cleanInline(html: string) {
  return String(html ?? '')
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<(script|style|iframe|object|embed)[\s\S]*?<\/\1>/gi, '')
    .replace(/<\/?([a-z0-9]+)([^>]*)>/gi, (m, tag: string, attrs: string) => {
      const t = tag.toLowerCase();
      if (!ALLOWED_INLINE.has(t)) return '';
      if (m.startsWith('</')) return `</${t}>`;
      if (t === 'a') {
        const href = attrs.match(/href\s*=\s*"([^"]*)"/i)?.[1] ?? attrs.match(/href\s*=\s*'([^']*)'/i)?.[1] ?? '';
        const safe = /^(https?:|mailto:|\/|#)/i.test(href.trim()) ? href.trim() : '#';
        const ext = /^https?:/i.test(safe);
        return `<a href="${escapeHtml(safe)}"${ext ? ' target="_blank" rel="noopener"' : ''}>`;
      }
      return t === 'br' ? '<br>' : `<${t}>`;
    })
    .replace(/&nbsp;/g, ' ')
    .trim();
}

function figure(i: Img) {
  const cap = i.caption ? `<figcaption>${escapeHtml(i.caption)}</figcaption>` : '';
  return `<figure class="k-figure" data-lightbox><img src="${escapeHtml(i.src)}" data-thumb="${escapeHtml(i.thumb || i.src)}" width="${i.w || ''}" height="${i.h || ''}" alt="${escapeHtml(i.alt || '')}" loading="lazy" decoding="async" style="background:${escapeHtml(i.color || '#eee')}">${cap}</figure>`;
}

/** Blokları sitenin anladığı HTML'e çevir (video yer tutucuları sonra oynatıcıya dönüşür). */
export function blocksToHtml(blocks: Block[]) {
  return blocks
    .map((b) => {
      switch (b.type) {
        case 'p': {
          const h = cleanInline(b.html);
          return h ? `<p>${h}</p>` : '';
        }
        case 'h':
          return b.text?.trim() ? `<h2>${escapeHtml(b.text.trim())}</h2>` : '';
        case 'list': {
          const items = (b.items || []).map(cleanInline).filter(Boolean);
          if (!items.length) return '';
          const tag = b.ordered ? 'ol' : 'ul';
          return `<${tag}>${items.map((i) => `<li>${i}</li>`).join('\n')}</${tag}>`;
        }
        case 'quote': {
          const h = cleanInline(b.html);
          return h ? `<blockquote><p>${h}</p></blockquote>` : '';
        }
        case 'image':
          return b.image?.src ? figure(b.image) : '';
        case 'gallery': {
          const imgs = (b.images || []).filter((i) => i?.src);
          if (!imgs.length) return '';
          if (imgs.length === 1) return figure(imgs[0]);
          return `<div class="k-gallery" data-count="${imgs.length}">${imgs.map(figure).join('')}</div>`;
        }
        case 'video':
          if (!b.id) return '';
          return `<div class="k-video" data-provider="${b.provider}" data-id="${escapeHtml(b.id)}"><a href="${b.provider === 'vimeo' ? `https://vimeo.com/${b.id}` : `https://www.youtube.com/watch?v=${b.id}`}" target="_blank" rel="noopener">videoyu izle</a></div>`;
        case 'html':
          return (b.html || '').replace(/<script[\s\S]*?<\/script>/gi, '');
        default:
          return '';
      }
    })
    .filter(Boolean)
    .join('\n');
}

const stripTags = (h: string) =>
  h
    .replace(/<br\s*\/?>/gi, ' ')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;/g, "'");

/** Okunacak metin (görsel ve videolar hariç). */
export function blocksToText(blocks: Block[]) {
  return blocks
    .map((b) => {
      if (b.type === 'p' || b.type === 'quote') return stripTags(b.html || '');
      if (b.type === 'h') return b.text || '';
      if (b.type === 'list') return (b.items || []).map(stripTags).join(' ');
      if (b.type === 'html') return stripTags(b.html || '');
      return '';
    })
    .join(' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function makeExcerpt(text: string, n = 220) {
  if (text.length <= n) return text;
  const cut = text.slice(0, n);
  return cut.slice(0, cut.lastIndexOf(' ')).replace(/[,;:.\-–—]+$/, '') + '…';
}

export function contentImages(blocks: Block[]): Img[] {
  return blocks.flatMap((b) => (b.type === 'image' && b.image?.src ? [b.image] : b.type === 'gallery' ? (b.images || []).filter((i) => i?.src) : []));
}

export function videoKey(v: { provider: string; id: string }) {
  return `${v.provider}:${v.id}`;
}

export function contentVideos(blocks: Block[]) {
  const seen = new Set<string>();
  const out: { provider: 'vimeo' | 'youtube'; id: string }[] = [];
  for (const b of blocks) {
    if (b.type !== 'video' || !b.id) continue;
    const k = videoKey(b);
    if (seen.has(k)) continue;
    seen.add(k);
    out.push({ provider: b.provider, id: b.id });
  }
  return out;
}

export function deriveWork(s: WorkSource, meta: Record<string, VideoMeta>): Work {
  const blocks = s.blocks || [];
  const text = blocksToText(blocks);
  const words = text ? text.split(/\s+/).length : 0;
  const imgs = contentImages(blocks);
  const videos: Video[] = contentVideos(blocks).map((v) => {
    const m = meta[videoKey(v)] || {};
    return {
      ...v,
      title: m.title || '',
      author: m.author || '',
      duration: m.duration || 0,
      ratio: m.w && m.h ? +(m.w / m.h).toFixed(4) : 16 / 9,
      thumb: m.thumb || null,
    };
  });
  const types: WorkType[] = [];
  if (videos.length) types.push('video');
  if (imgs.length) types.push('gorsel');
  if (words > 160) types.push('yazi');
  if (!types.length) types.push('yazi');

  let cover: Img | null = s.cover?.src ? { src: s.cover.src, thumb: s.cover.thumb || s.cover.src, w: s.cover.w, h: s.cover.h, color: s.cover.color } : null;
  if (!cover && imgs[0]) cover = { src: imgs[0].src, thumb: imgs[0].thumb, w: imgs[0].w, h: imgs[0].h, color: imgs[0].color };
  const images = [...imgs.map((i) => ({ src: i.src, thumb: i.thumb, w: i.w, h: i.h, color: i.color, alt: i.alt || '', caption: i.caption || '' }))];
  if (cover && !images.some((i) => i.src === cover!.src)) images.unshift({ ...cover, alt: '', caption: '' });
  if (!cover) {
    const t = videos.find((v) => v.thumb)?.thumb;
    if (t) cover = { ...t, fromVideo: true };
  }

  return {
    slug: s.slug,
    title: (s.title || '').trim(),
    date: s.date,
    year: s.year,
    excerpt: s.excerpt?.trim() || makeExcerpt(text),
    html: blocksToHtml(blocks),
    cover,
    images,
    videos,
    types,
    words,
    readMin: Math.max(1, Math.round(words / 200)),
    lang: s.lang === 'en' ? 'en' : 'tr',
    status: s.status || 'yayinda',
  };
}

export function sortWorks<T extends { year: number; date: string }>(list: T[]) {
  return [...list].sort((a, b) => b.year - a.year || (b.date || '').localeCompare(a.date || ''));
}

export function deriveYears(works: Work[], notes: Record<string, YearNote> = {}): Year[] {
  return [...new Set(works.map((w) => w.year))]
    .sort((a, b) => b - a)
    .map((year) => {
      const ws = works.filter((w) => w.year === year);
      const note = notes[String(year)] || {};
      return {
        year,
        count: ws.length,
        videos: ws.reduce((n, w) => n + w.videos.length, 0),
        images: ws.reduce((n, w) => n + w.images.length, 0),
        cover: note.cover?.src ? note.cover : ws.find((w) => w.cover)?.cover || null,
        titles: ws.slice(0, 6).map((w) => w.title),
        text: note.text || '',
      };
    });
}

export function slugify(s: string) {
  const map: Record<string, string> = { ç: 'c', ğ: 'g', ı: 'i', İ: 'i', ö: 'o', ş: 's', ü: 'u', Ç: 'c', Ğ: 'g', Ö: 'o', Ş: 's', Ü: 'u' };
  return (s || '')
    .replace(/[çğıİöşüÇĞÖŞÜ]/g, (c) => map[c])
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 80);
}

/** Vimeo ya da YouTube bağlantısından video kimliği çıkar. */
export function parseVideoUrl(input: string): { provider: 'vimeo' | 'youtube'; id: string } | null {
  const s = (input || '').trim();
  let m = s.match(/vimeo\.com\/(?:.*\/)?(\d{5,})/i);
  if (m) return { provider: 'vimeo', id: m[1] };
  m = s.match(/(?:youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/)|youtu\.be\/)([\w-]{11})/i);
  if (m) return { provider: 'youtube', id: m[1] };
  if (/^\d{6,}$/.test(s)) return { provider: 'vimeo', id: s };
  return null;
}
