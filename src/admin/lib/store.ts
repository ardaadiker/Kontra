// Panelin tek durumu: içerik, kaydedilmemiş değişiklikler, bağlantı ve yayın durumu.
// React'te useStore(seçici) ile okunur; tek bir "Kaydet ve yayınla" bütün değişiklikleri birlikte yazar.
import { useRef, useSyncExternalStore } from 'react';
import type { Block, Img, VideoMeta, WorkSource, YearNote } from '../../lib/content';
import { slugify } from '../../lib/content';
import type { SiteContent } from '../../lib/data';
import * as gh from './github';

export type Config = { base: string; repo: string; branch: string; siteUrl: string };
export type Snapshot = { works: WorkSource[]; site: SiteContent; videos: Record<string, VideoMeta> };
export type Upload = { base64: string; url: string };
export type DeployState = { sha: string; phase: 'bekliyor' | 'kuruluyor' | 'yayinda' | 'hata'; url?: string; at: number };

export type State = {
  phase: 'loading' | 'ready' | 'error';
  error?: string;
  mode: 'demo' | 'live';
  conn: gh.Conn | null;
  user?: string;
  works: WorkSource[];
  site: SiteContent;
  videos: Record<string, VideoMeta>;
  /** son kaydedilen/okunan halin JSON'u: değişiklik karşılaştırması için */
  savedWorks: Map<string, string>;
  savedOrder: string;
  savedSite: Record<string, string>;
  shas: Record<string, string>;
  uploads: Record<string, Upload>;
  saving: boolean;
  deploy: DeployState | null;
  draftOffer: { at: number } | null;
};

const TOKEN_KEY = 'kontra-panel-token';
const DRAFT_KEY = 'kontra-panel-taslak';
const DEPLOY_KEY = 'kontra-panel-yayin';

let config: Config;
let state: State = {
  phase: 'loading',
  mode: 'demo',
  conn: null,
  works: [],
  site: null as unknown as SiteContent,
  videos: {},
  savedWorks: new Map(),
  savedOrder: '',
  savedSite: {},
  shas: {},
  uploads: {},
  saving: false,
  deploy: null,
  draftOffer: null,
};
const subs = new Set<() => void>();
const emit = () => subs.forEach((f) => f());
const set = (patch: Partial<State> | ((s: State) => Partial<State>)) => {
  state = { ...state, ...(typeof patch === 'function' ? patch(state) : patch) };
  emit();
  scheduleDraft();
};

export const getState = () => state;
export const getConfig = () => config;
const subscribe = (f: () => void) => (subs.add(f), () => void subs.delete(f));
/** Seçici her çağrıda yeni nesne döndürse de durum değişmedikçe aynı sonucu ver (sonsuz döngü olmasın). */
export function useStore<T>(sel: (s: State) => T): T {
  const cache = useRef<{ s: State | null; sel: unknown; v: T }>({ s: null, sel: null, v: undefined as T });
  const get = () => {
    const c = cache.current;
    if (c.s !== state || c.sel !== sel) cache.current = { s: state, sel, v: sel(state) };
    return cache.current.v;
  };
  return useSyncExternalStore(subscribe, get, get);
}

// ---------------------------------------------------------------- yardımcılar
export const SITE_SECTIONS: Record<keyof SiteContent, { label: string; route: string }> = {
  home: { label: 'Ana sayfa', route: '#/ana-sayfa' },
  about: { label: 'Nedir sayfası', route: '#/nedir' },
  pages: { label: 'Sayfa başlıkları', route: '#/sayfalar' },
  footer: { label: 'Alt bilgi', route: '#/sayfalar' },
  menu: { label: 'Menü', route: '#/sayfalar' },
  seo: { label: 'Arama motoru bilgileri', route: '#/sayfalar' },
  years: { label: 'Dönem notları', route: '#/donemler' },
};

const workStr = (w: WorkSource) => JSON.stringify(w);
const order = (ws: WorkSource[]) => ws.map((w) => w.slug).join('|');
const siteStrs = (s: SiteContent) => Object.fromEntries(Object.entries(s).map(([k, v]) => [k, JSON.stringify(v)]));

function baseline(works: WorkSource[], site: SiteContent) {
  return { savedWorks: new Map(works.map((w) => [w.slug, workStr(w)])), savedOrder: order(works), savedSite: siteStrs(site) };
}

export type Change = { label: string; route: string; kind: 'yeni' | 'degisti' };

export function changes(s: State = state): Change[] {
  if (s.phase !== 'ready') return [];
  const out: Change[] = [];
  for (const w of s.works) {
    const was = s.savedWorks.get(w.slug);
    if (was == null) out.push({ label: w.title || 'Adsız çalışma', route: `#/calismalar/${w.slug}`, kind: 'yeni' });
    else if (was !== workStr(w)) out.push({ label: w.title || 'Adsız çalışma', route: `#/calismalar/${w.slug}`, kind: 'degisti' });
  }
  for (const k of Object.keys(SITE_SECTIONS) as (keyof SiteContent)[]) {
    if (JSON.stringify(s.site[k]) !== s.savedSite[k]) out.push({ label: SITE_SECTIONS[k].label, route: SITE_SECTIONS[k].route, kind: 'degisti' });
  }
  return out;
}

export const isWorkDirty = (slug: string, s: State = state) => {
  const w = s.works.find((x) => x.slug === slug);
  return !!w && s.savedWorks.get(slug) !== workStr(w);
};
export const isSiteDirty = (keys: (keyof SiteContent)[], s: State = state) => keys.some((k) => JSON.stringify(s.site[k]) !== s.savedSite[k]);

/** Görselin panelde gösterilecek adresi: yeni yüklenenler için tarayıcıdaki kopya. */
export function mediaUrl(src?: string | null, s: State = state) {
  if (!src) return '';
  if (/^(https?:|blob:|data:)/.test(src)) return src;
  return s.uploads[src]?.url || `${config.base}${src}`;
}

// ---------------------------------------------------------------- yükleme
export async function init(cfg: Config) {
  config = cfg;
  const token = localStorage.getItem(TOKEN_KEY);
  try {
    const deploy = JSON.parse(localStorage.getItem(DEPLOY_KEY) || 'null');
    if (deploy && Date.now() - deploy.at < 30 * 60 * 1000) state.deploy = deploy;
  } catch {}
  if (token) {
    try {
      await loadLive({ repo: cfg.repo, branch: cfg.branch, token });
      offerDraft();
      return;
    } catch (e) {
      const err = e as gh.GitHubError;
      // anahtar bozuksa demo verisiyle aç, ama nedenini göster
      await loadDemo();
      set({ error: err.message });
      offerDraft();
      return;
    }
  }
  await loadDemo();
  offerDraft();
}

async function loadDemo() {
  const r = await fetch(`${config.base}/admin/data.json`, { cache: 'no-store' });
  if (!r.ok) throw new Error('Panel verisi yüklenemedi.');
  const d = (await r.json()) as Snapshot;
  set({ phase: 'ready', mode: 'demo', conn: null, works: d.works, site: d.site, videos: d.videos, ...baseline(d.works, d.site), shas: {} });
}

async function loadLive(conn: gh.Conn) {
  const head = await gh.getHead(conn);
  const shas = await gh.listData(conn, head.commit);
  const p = (n: string) => `${gh.DATA_DIR}/${n}`;
  const need = ['works.json', 'site.json', 'videos.json'];
  for (const n of need) if (!shas[p(n)]) throw new Error(`Depoda ${p(n)} bulunamadı.`);
  const [works, site, videos] = await Promise.all(need.map(async (n) => JSON.parse(await gh.readBlob(conn, shas[p(n)]))));
  set({ phase: 'ready', mode: 'live', conn, works, site, videos, ...baseline(works, site), shas, error: undefined });
}

export async function connect(token: string) {
  const conn = { repo: config.repo, branch: config.branch, token: token.trim() };
  const me = await gh.whoami(conn);
  if (!me.canPush) throw new gh.GitHubError('Bu anahtar depoyu okuyabiliyor ama yazamıyor. "Contents: Read and write" izni gerekli.', 403, 'perm');
  const keep = changes().length ? { works: state.works, site: state.site, uploads: state.uploads } : null;
  await loadLive(conn);
  localStorage.setItem(TOKEN_KEY, conn.token);
  if (keep) set({ works: keep.works, site: keep.site, uploads: keep.uploads });
}

export function disconnect() {
  localStorage.removeItem(TOKEN_KEY);
  set({ mode: 'demo', conn: null, shas: {} });
}

export const hasToken = () => !!localStorage.getItem(TOKEN_KEY);

// ---------------------------------------------------------------- taslak koruma
// Sayfa kapanır ya da elektrik giderse kaydedilmemiş yazılar kaybolmasın.
let draftTimer: number | undefined;
function scheduleDraft() {
  if (state.phase !== 'ready' || state.draftOffer) return;
  clearTimeout(draftTimer);
  draftTimer = window.setTimeout(() => {
    if (!changes().length) return localStorage.removeItem(DRAFT_KEY);
    const draft = { at: Date.now(), works: state.works, site: state.site, uploads: Object.fromEntries(Object.entries(state.uploads).map(([k, v]) => [k, v.base64])) };
    try {
      localStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
    } catch {
      try {
        localStorage.setItem(DRAFT_KEY, JSON.stringify({ ...draft, uploads: {} }));
      } catch {}
    }
  }, 600);
}

function offerDraft() {
  try {
    const d = JSON.parse(localStorage.getItem(DRAFT_KEY) || 'null');
    if (d?.works && d?.site) set({ draftOffer: { at: d.at } });
  } catch {}
}

const b64ToUrl = (b64: string, path: string) => {
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return URL.createObjectURL(new Blob([bytes], { type: path.endsWith('.webp') ? 'image/webp' : 'image/jpeg' }));
};

export function restoreDraft() {
  try {
    const d = JSON.parse(localStorage.getItem(DRAFT_KEY) || 'null');
    if (!d) return set({ draftOffer: null });
    const uploads: Record<string, Upload> = {};
    for (const [k, v] of Object.entries(d.uploads || {})) uploads[k] = { base64: v as string, url: b64ToUrl(v as string, k) };
    set({ draftOffer: null, works: d.works, site: d.site, uploads });
  } catch {
    set({ draftOffer: null });
  }
}

export function dropDraft() {
  localStorage.removeItem(DRAFT_KEY);
  set({ draftOffer: null });
}

// ---------------------------------------------------------------- düzenleme
export function updateSite(fn: (s: SiteContent) => void) {
  const next = structuredClone(state.site);
  fn(next);
  set({ site: next });
}

export function updateWork(slug: string, fn: (w: WorkSource) => void) {
  set((s) => ({
    works: s.works.map((w) => {
      if (w.slug !== slug) return w;
      const n = structuredClone(w);
      fn(n);
      return n;
    }),
  }));
}

/** Adres (slug) değişince çalışmanın kimliği de değişir; kayıtlı karşılığı da taşınır. */
export function renameWork(oldSlug: string, newSlug: string) {
  set((s) => {
    const savedWorks = new Map(s.savedWorks);
    const was = savedWorks.get(oldSlug);
    if (was != null) {
      savedWorks.delete(oldSlug);
      savedWorks.set(newSlug, was);
    }
    return { works: s.works.map((w) => (w.slug === oldSlug ? { ...w, slug: newSlug } : w)), savedWorks };
  });
}

export function addWork(w: WorkSource) {
  set((s) => ({ works: [w, ...s.works] }));
}

/** Henüz hiç kaydedilmemiş yeni bir çalışmayı tamamen kaldır. */
export function discardNewWork(slug: string) {
  set((s) => ({ works: s.works.filter((w) => w.slug !== slug) }));
}

export function setYearNote(year: number, note: YearNote) {
  updateSite((s) => {
    s.years = s.years || {};
    const clean: YearNote = {};
    if (note.text?.trim()) clean.text = note.text;
    if (note.cover) clean.cover = note.cover;
    if (Object.keys(clean).length) s.years[String(year)] = clean;
    else delete s.years[String(year)];
  });
}

export function addUploads(files: { path: string; base64: string; url: string }[]) {
  set((s) => ({ uploads: { ...s.uploads, ...Object.fromEntries(files.map((f) => [f.path, { base64: f.base64, url: f.url }])) } }));
}

export function discardAll() {
  set((s) => ({
    works: sortWorksSrc([...s.savedWorks.values()].map((x) => JSON.parse(x) as WorkSource)),
    site: Object.fromEntries(Object.entries(s.savedSite).map(([k, v]) => [k, JSON.parse(v)])) as unknown as SiteContent,
  }));
  localStorage.removeItem(DRAFT_KEY);
}

// ---------------------------------------------------------------- kaydet ve yayınla
const stripHtml = (h: string) => (h || '').replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').trim();
function isEmptyBlock(b: Block) {
  switch (b.type) {
    case 'p':
    case 'quote':
    case 'html':
      return !stripHtml(b.html);
    case 'h':
      return !b.text?.trim();
    case 'list':
      return !b.items.some((i) => stripHtml(i));
    case 'image':
      return !b.image?.src;
    case 'gallery':
      return !b.images.length;
    case 'video':
      return !b.id;
  }
}

export const sortWorksSrc = (ws: WorkSource[]) => [...ws].sort((a, b) => b.year - a.year || b.date.localeCompare(a.date));
const json = (x: unknown) => JSON.stringify(x, null, 1) + '\n';

/** Kullanılan görselleri bul: yüklenip sonra vazgeçilenleri depoya gönderme. */
function usedMedia(s: State) {
  const text = JSON.stringify(s.works) + JSON.stringify(s.site);
  return Object.keys(s.uploads).filter((p) => text.includes(`"${p}"`));
}

function message(list: Change[]) {
  if (list.length === 1) return `Panel: ${list[0].label} ${list[0].kind === 'yeni' ? 'eklendi' : 'güncellendi'}`;
  const names = list.slice(0, 3).map((c) => c.label).join(', ');
  return `Panel: ${list.length} değişiklik (${names}${list.length > 3 ? '…' : ''})`;
}

export async function save(force = false) {
  const s = state;
  if (s.mode !== 'live' || !s.conn) throw new gh.GitHubError('Kaydetmek için önce Ayarlar sayfasından bağlantı kurun.', 0, 'auth');
  const list = changes(s);
  if (!list.length) return;
  const untitled = s.works.find((w) => w.status === 'yayinda' && !w.title.trim());
  if (untitled) throw new gh.GitHubError('Başlığı olmayan bir çalışma yayına alınamaz. Başlık yazın ya da durumunu "Taslak" yapın.', 0, 'other');
  set({ saving: true });
  try {
    // yeni çalışmalara başlıktan okunaklı bir adres ver; boş bölümleri at
    const renames: Record<string, string> = {};
    const taken = new Set(s.works.map((w) => w.slug));
    const prepared = s.works.map((w) => {
      let n = w;
      if (!s.savedWorks.has(w.slug) && /^yeni-calisma-/.test(w.slug) && w.title.trim()) {
        const base = slugify(w.title) || w.slug;
        let slug = base;
        for (let i = 2; taken.has(slug) && slug !== w.slug; i++) slug = `${base}-${i}`;
        if (slug !== w.slug) {
          taken.add(slug);
          renames[w.slug] = slug;
          n = { ...n, slug };
        }
      }
      const blocks = n.blocks.filter((b) => !isEmptyBlock(b)).map((b) => (b.type === 'list' ? { ...b, items: b.items.filter((i) => stripHtml(i)) } : b));
      return JSON.stringify(blocks) === JSON.stringify(n.blocks) ? n : { ...n, blocks };
    });
    const sorted = sortWorksSrc(prepared);
    const files: gh.FileChange[] = [];
    const worksChanged = list.some((c) => c.route.startsWith('#/calismalar')) || order(s.works) !== s.savedOrder;
    if (worksChanged) files.push({ path: `${gh.DATA_DIR}/works.json`, text: json(sorted) });
    if (list.some((c) => !c.route.startsWith('#/calismalar'))) files.push({ path: `${gh.DATA_DIR}/site.json`, text: json(s.site) });
    for (const p of usedMedia(s)) files.push({ path: `public${p}`, base64: s.uploads[p].base64 });
    const res = await gh.commitFiles(s.conn, files, message(list), s.shas, force);
    const deploy: DeployState = { sha: res.commit, phase: 'bekliyor', at: Date.now() };
    localStorage.setItem(DEPLOY_KEY, JSON.stringify(deploy));
    localStorage.removeItem(DRAFT_KEY);
    set({
      saving: false,
      works: sorted,
      ...baseline(sorted, s.site),
      shas: { ...s.shas, ...res.shas },
      deploy,
    });
    watchDeploy();
    return renames;
  } catch (e) {
    set({ saving: false });
    throw e;
  }
}

// ---------------------------------------------------------------- yayın takibi
let watching = false;
export async function watchDeploy() {
  if (watching) return;
  watching = true;
  try {
    for (let i = 0; i < 120; i++) {
      const d = state.deploy;
      if (!d || !state.conn || d.phase === 'yayinda' || d.phase === 'hata') break;
      try {
        const run = await gh.runFor(state.conn, d.sha);
        if (run) {
          const phase: DeployState['phase'] =
            run.status === 'completed' ? (run.conclusion === 'success' ? 'yayinda' : run.conclusion === 'cancelled' ? 'yayinda' : 'hata') : 'kuruluyor';
          if (state.deploy?.sha === d.sha) {
            const next = { ...d, phase, url: run.url };
            localStorage.setItem(DEPLOY_KEY, JSON.stringify(next));
            set({ deploy: next });
          }
        }
      } catch {}
      await new Promise((r) => setTimeout(r, i < 6 ? 5000 : 10000));
    }
  } finally {
    watching = false;
  }
}

export function clearDeploy() {
  localStorage.removeItem(DEPLOY_KEY);
  set({ deploy: null });
}

// ---------------------------------------------------------------- seçenekler
export function allImages(s: State = state): Img[] {
  const seen = new Map<string, Img>();
  const add = (i?: Img | null) => i?.src && !i.fromVideo && !seen.has(i.src) && seen.set(i.src, i);
  for (const w of s.works) {
    add(w.cover);
    for (const b of w.blocks) {
      if (b.type === 'image') add(b.image);
      if (b.type === 'gallery') b.images.forEach(add);
    }
  }
  const site = s.site;
  [site.seo.image, site.home.heroImage, site.home.manifesto.image, site.about.image, site.about.teacher.image, site.footer.image].forEach(add);
  return [...seen.values()];
}
