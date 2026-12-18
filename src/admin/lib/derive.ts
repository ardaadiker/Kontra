// Sitenin derlemede yaptığı hesapları panelde de yap: sayılar, kapaklar, dönem özetleri.
import { deriveWork, deriveYears, videoKey, type Work, type WorkSource, type Year } from '../../lib/content';
import type { Counts } from '../../lib/text';
import { useStore, type State } from './store';

let memo: { works: WorkSource[]; videos: unknown; site: unknown; out: Derived } | null = null;
export type Derived = { all: Work[]; live: Work[]; years: Year[]; counts: Counts; bySlug: Map<string, Work> };

export function derive(s: State): Derived {
  if (memo && memo.works === s.works && memo.videos === s.videos && memo.site === s.site.years) return memo.out;
  const all = s.works.map((w) => deriveWork(w, s.videos));
  const live = all.filter((w) => w.status === 'yayinda').sort((a, b) => b.year - a.year || b.date.localeCompare(a.date));
  const years = deriveYears(live, s.site.years || {});
  const counts: Counts = {
    ilk: years.length ? years[years.length - 1].year : new Date().getFullYear(),
    son: years.length ? years[0].year : new Date().getFullYear(),
    calisma: live.length,
    video: live.reduce((n, w) => n + w.videos.length, 0),
    gorsel: live.reduce((n, w) => n + w.images.filter((i) => !i.fromVideo).length, 0),
    donem: years.length,
  };
  const out = { all, live, years, counts, bySlug: new Map(all.map((w) => [w.slug, w])) };
  memo = { works: s.works, videos: s.videos, site: s.site.years, out };
  return out;
}

export const useDerived = () => useStore(derive);

export function allVideoOptions(s: State) {
  const out: { key: string; title: string; work: string; year: number; thumb: string | null }[] = [];
  for (const w of derive(s).live)
    for (const v of w.videos) {
      out.push({ key: videoKey(v), title: v.title || w.title, work: w.title, year: w.year, thumb: v.thumb?.thumb || v.thumb?.src || null });
    }
  return out;
}
