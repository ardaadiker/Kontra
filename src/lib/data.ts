import worksJson from '../data/works.json';
import yearsJson from '../data/years.json';
import heroJson from '../data/hero.json';

export type Img = { src: string; thumb: string; w: number; h: number; color: string; alt?: string; caption?: string; fromVideo?: boolean };
export type Video = {
  provider: 'vimeo' | 'youtube';
  id: string;
  title: string;
  author: string;
  duration: number;
  ratio: number;
  thumb: Img | null;
};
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
};
export type Year = { year: number; count: number; videos: number; images: number; cover: Img | null; titles: string[] };

export const works = worksJson as unknown as Work[];
export const years = yearsJson as unknown as Year[];
export const hero = heroJson as unknown as { david: Img; forest: Img };

const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
/** Site içi yol: alt klasöre yayınlamada (BASE_PATH) doğru çalışır. */
export const url = (p: string) => (p.startsWith('/') ? BASE + p : p);

export const typeLabel: Record<WorkType, string> = { video: 'video', gorsel: 'görsel', yazi: 'yazı' };

const MONTHS = ['ocak', 'şubat', 'mart', 'nisan', 'mayıs', 'haziran', 'temmuz', 'ağustos', 'eylül', 'ekim', 'kasım', 'aralık'];
export function formatDate(iso: string) {
  const [y, m, d] = iso.split('-').map(Number);
  return `${d} ${MONTHS[m - 1]} ${y}`;
}

export function duration(s: number) {
  if (!s) return '';
  const m = Math.floor(s / 60);
  const r = String(s % 60).padStart(2, '0');
  return `${m}:${r}`;
}

/** Vimeo'daki dosya adı gibi duran başlıkları ayıkla. */
export function videoTitle(v: Video, fallback: string) {
  let t = (v.title || '').replace(/\.(mp4|mov|m4v)$/i, '').replace(/\s+\.mp4/i, '').trim();
  if (!t || /whatsapp|^img[_-]?\d|^video\s?\d|_\d+$/i.test(t) || t.toLowerCase() === 'kontra') return fallback;
  return t;
}

export function lowerTr(s: string) {
  return s.replace(/İ/g, 'i').replace(/I/g, 'ı').toLowerCase();
}
export function searchKey(s: string) {
  return lowerTr(s)
    .replace(/[çğıöşü]/g, (c) => ({ ç: 'c', ğ: 'g', ı: 'i', ö: 'o', ş: 's', ü: 'u' })[c] as string)
    .replace(/[^a-z0-9 ]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export const totals = {
  works: works.length,
  videos: works.reduce((n, w) => n + w.videos.length, 0),
  images: works.reduce((n, w) => n + w.images.filter((i) => !i.fromVideo).length, 0),
  first: Math.min(...years.map((y) => y.year)),
  last: Math.max(...years.map((y) => y.year)),
  periods: years.length,
};

export type VideoEntry = Video & { work: Work; label: string };
export const allVideos: VideoEntry[] = works.flatMap((w) =>
  w.videos.map((v, i) => ({ ...v, work: w, label: w.videos.length > 1 ? videoTitle(v, `${w.title} ${i + 1}`) : videoTitle(v, w.title) })),
);

export type ImageEntry = Img & { work: Work };
export const allImages: ImageEntry[] = works.flatMap((w) => w.images.filter((i) => !i.fromVideo).map((i) => ({ ...i, work: w })));

export function workBySlug(slug: string) {
  return works.find((w) => w.slug === slug);
}

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export function embedUrl(v: { provider: string; id: string }, autoplay = true) {
  return v.provider === 'vimeo'
    ? `https://player.vimeo.com/video/${v.id}?dnt=1&title=0&byline=0&portrait=0${autoplay ? '&autoplay=1' : ''}`
    : `https://www.youtube-nocookie.com/embed/${v.id}?rel=0&modestbranding=1${autoplay ? '&autoplay=1' : ''}`;
}

/** İçerikteki video yer tutucularını zengin oynatıcıya, site içi yolları BASE'e çevirir. */
export function enhanceHtml(w: Work) {
  let html = w.html.replace(/<div class="k-video" data-provider="(\w+)" data-id="([\w-]+)">[\s\S]*?<\/div>/g, (_m, provider, id) => {
    const v = w.videos.find((x) => x.id === id && x.provider === provider);
    const ratio = v?.ratio || 16 / 9;
    const title = v ? videoTitle(v, w.title) : w.title;
    const thumb = v?.thumb;
    return `<div class="k-video" data-provider="${provider}" data-id="${id}" data-cursor="izle" style="--ratio:${Math.max(0.56, Math.min(ratio, 2.4))}">
<button type="button" class="k-video__btn" aria-label="${esc(title)} videosunu oynat">
${thumb ? `<img src="${url(thumb.src)}" width="${thumb.w}" height="${thumb.h}" alt="" loading="lazy" decoding="async" style="background:${thumb.color}">` : `<span class="k-video__title">${esc(title)}</span>`}
<span class="k-video__play" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg></span>
<span class="k-video__meta"><span>${esc(title)}</span>${v?.duration ? `<span>${duration(v.duration)}</span>` : ''}</span>
</button></div>`;
  });
  if (BASE) html = html.replace(/(src|href|data-thumb)="\/(?!\/)/g, `$1="${BASE}/`);
  return html;
}

/** Liste yeniden eskiye sıralı: "sonraki" bir önceki döneme gider, uçlarda başa sarar. */
export function neighbors(w: Work) {
  const i = works.indexOf(w);
  return { newer: works[i - 1] || works[works.length - 1], older: works[i + 1] || works[0] };
}
