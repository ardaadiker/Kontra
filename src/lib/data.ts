import worksJson from '../data/works.json';
import siteJson from '../data/site.json';
import videosJson from '../data/videos.json';
import { deriveWork, deriveYears, sortWorks, type WorkSource, type VideoMeta, type YearNote, type Work, type Img, type Video, type Year, type WorkType } from './content';
import { fill as fillTokens, inline as inlineFmt, type InlineOptions, type Counts } from './text';

export type { Work, Img, Video, Year, WorkType };

const meta = videosJson as unknown as Record<string, VideoMeta>;
export const site = siteJson as unknown as SiteContent;

/** Yalnızca "yayında" olan çalışmalar sitede görünür. */
export const works: Work[] = sortWorks((worksJson as unknown as WorkSource[]).filter((w) => (w.status || 'yayinda') === 'yayinda').map((w) => deriveWork(w, meta)));
export const years: Year[] = deriveYears(works, site.years as Record<string, YearNote>);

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

const yearNums = years.map((y) => y.year);
export const totals = {
  works: works.length,
  videos: works.reduce((n, w) => n + w.videos.length, 0),
  images: works.reduce((n, w) => n + w.images.filter((i) => !i.fromVideo).length, 0),
  first: yearNums.length ? Math.min(...yearNums) : new Date().getFullYear(),
  last: yearNums.length ? Math.max(...yearNums) : new Date().getFullYear(),
  periods: years.length,
};

const counts: Counts = { ilk: totals.first, son: totals.last, calisma: totals.works, video: totals.videos, gorsel: totals.images, donem: totals.periods };
/** Paneldeki metin: sayıları yerleştirir (düz metin). */
export const fill = (s: string) => fillTokens(s, counts);
/** Paneldeki metin: sayılar + kalın/italik/üstü çizili/bağlantı (HTML). */
export const md = (s: string, o: InlineOptions = {}) => inlineFmt(fillTokens(s, counts), { base: BASE, ...o });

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
  // ilk paragraf kısaysa giriş paragrafı gibi daha büyük dizilir
  html = html.replace(/<p>([\s\S]*?)<\/p>/, (m, inner: string) => {
    const text = inner.replace(/<[^>]+>/g, '').trim();
    return text.length > 40 && text.length < 420 && !/^https?:|:\s*https?:/i.test(text) ? `<p class="lead">${inner}</p>` : m;
  });
  return html;
}

/** Liste yeniden eskiye sıralı: "sonraki" bir önceki döneme gider, uçlarda başa sarar. */
export function neighbors(w: Work) {
  const i = works.indexOf(w);
  return { newer: works[i - 1] || works[works.length - 1], older: works[i + 1] || works[0] };
}

// ---------------------------------------------------------------- site.json türleri
export type SiteImg = Img & { alt?: string };
export type AboutBlock = { type: 'lead' | 'p' | 'pull' | 'ad' | 'statement' | 'end'; text: string };
export type SiteContent = {
  seo: { title: string; titleSuffix: string; description: string; image: SiteImg };
  menu: { about: string; works: string; years: string; video: string; gallery: string; home: string; footnote: string; teacherLabel: string; teacherUrl: string };
  home: {
    show: Record<'marquee' | 'manifesto' | 'statement' | 'define' | 'years' | 'spots' | 'gallery' | 'join', boolean>;
    kicker: string;
    slogans: { ad: string; answer: string }[];
    lead: string;
    primaryButton: string;
    secondaryButton: string;
    heroImage: SiteImg;
    marqueeAds: string[];
    marqueeAnswers: string[];
    manifesto: { title: string; text: string; ads: string[]; image: SiteImg };
    statement: { ad: string; small: string; lines: string[] };
    define: { text: string; sub: string; more: string; figures: { works: string; videos: string; images: string; periods: string } };
    years: { title: string; text: string; hint: string; end: string };
    spots: { title: string; text: string; button: string; mode: 'auto' | 'manual'; picks: string[] };
    gallery: { title: string; button: string };
    join: { title: string; tasks: string[]; text: string; reach: string; countries: string[]; countriesMore: string };
  };
  pages: {
    works: { title: string; lead: string; search: string; description: string };
    years: { title: string; lead: string; description: string };
    video: { title: string; lead: string; description: string };
    gallery: { title: string; lead: string; description: string };
    notFound: { title: string; text: string };
  };
  about: {
    title: string;
    description: string;
    image: SiteImg;
    tr: { button: string; blocks: AboutBlock[] };
    en: { button: string; blocks: AboutBlock[] };
    contributorsTitle: string;
    contributorsText: string;
    contributors: string[];
    teacher: { show: boolean; kicker: string; name: string; bio: string[]; linkLabel: string; url: string; image: SiteImg };
  };
  footer: { statement: string; aboutTitle: string; about: string[]; linksTitle: string; links: { label: string; url: string }[]; image: SiteImg };
  years: Record<string, YearNote>;
};
