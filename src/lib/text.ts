// Panelde yazılan kısa metinleri HTML'e çevirir.
// Desteklenen işaretler: **kalın**, *italik*, ***kalın italik***, ~~üstü çizili~~, [metin](adres), satır sonu.
// {ilk} {son} {calisma} {video} {gorsel} {donem} sitedeki güncel sayılarla değişir.

export type Counts = { ilk: number; son: number; calisma: number; video: number; gorsel: number; donem: number };

export const TOKENS: Record<keyof Counts, string> = {
  ilk: 'ilk dönem yılı',
  son: 'son dönem yılı',
  calisma: 'çalışma sayısı',
  video: 'video sayısı',
  gorsel: 'görsel sayısı',
  donem: 'dönem sayısı',
};

export function fill(s: string, c: Counts) {
  return (s || '').replace(/\{(ilk|son|calisma|video|gorsel|donem)\}/g, (_m, k: keyof Counts) => String(c[k]));
}

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export type InlineOptions = {
  /** üstü çizili sözcüklerin sınıfı */
  strike?: string;
  /** üstü çizili sözcüklere sırayla gecikme ver (saniye) */
  stagger?: number;
  /** site içi bağlantılara eklenecek kök (BASE_PATH) */
  base?: string;
};

export function inline(src: string, o: InlineOptions = {}) {
  let s = esc(src || '');
  // bağlantılar önce: adresin içindeki işaretler biçime dönüşmesin
  const links: string[] = [];
  s = s.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_m, text: string, href: string) => {
    const safe = /^(https?:|mailto:|\/|#)/i.test(href) ? href : '#';
    const abs = safe.startsWith('/') && o.base ? o.base + safe : safe;
    const ext = /^https?:/i.test(safe);
    links.push(`<a href="${abs}"${ext ? ' target="_blank" rel="noopener"' : ''}>${text}</a>`);
    return `\u0000${links.length - 1}\u0000`;
  });
  s = s
    .replace(/\*\*\*(.+?)\*\*\*/g, '<strong><em>$1</em></strong>')
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/(^|[^*])\*(?!\s)(.+?)\*(?!\*)/g, '$1<em>$2</em>');
  let n = 0;
  const cls = o.strike ?? 'strike is-pending';
  s = s.replace(/~~(.+?)~~/g, (_m, t: string) => {
    const delay = o.stagger ? ` data-delay="${(0.15 + n++ * o.stagger).toFixed(2)}"` : '';
    return `<span class="${cls}"${delay}>${t}</span>`;
  });
  s = s.replace(/\n/g, '<br>');
  return s.replace(/\u0000(\d+)\u0000/g, (_m, i) => links[+i]);
}

/** İşaretleri atılmış düz metin (açıklama, arama için). */
export function plain(src: string) {
  return (src || '')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/[*~]{1,3}/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}
