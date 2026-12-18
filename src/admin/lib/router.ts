// Adres çubuğundaki # kısmıyla çalışan basit yönlendirme: #/calismalar/slug?q=… gibi.
import { useSyncExternalStore } from 'react';

const sub = (f: () => void) => (window.addEventListener('hashchange', f), () => window.removeEventListener('hashchange', f));
const snap = () => location.hash || '#/';

export function useRoute() {
  const h = useSyncExternalStore(sub, snap, () => '#/');
  const [path, qs = ''] = h.slice(1).split('?');
  const parts = path.split('/').filter(Boolean).map(decodeURIComponent);
  return { parts, query: new URLSearchParams(qs), hash: h };
}

export const go = (h: string) => {
  if (location.hash !== h) location.hash = h;
  window.scrollTo({ top: 0 });
};

/** Sorgu parametrelerini geçmişe yeni kayıt eklemeden güncelle. */
export function setQuery(path: string, q: Record<string, string>) {
  const p = new URLSearchParams(Object.entries(q).filter(([, v]) => v));
  const s = p.toString();
  history.replaceState(null, '', `#${path}${s ? '?' + s : ''}`);
  window.dispatchEvent(new HashChangeEvent('hashchange'));
}
