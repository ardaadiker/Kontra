import * as React from 'react';
import {
  AlertTriangle,
  BookOpen,
  CalendarRange,
  CheckCircle2,
  ChevronRight,
  CircleHelp,
  ExternalLink,
  FileText,
  History,
  House,
  LayoutGrid,
  Loader2,
  Menu,
  PanelsTopLeft,
  Plus,
  Search,
  Settings,
  X,
} from 'lucide-react';
import { cn } from './lib/cn';
import { go, useRoute } from './lib/router';
import * as store from './lib/store';
import { useStore } from './lib/store';
import { GitHubError } from './lib/github';
import { matches, ago } from './lib/tr';
import { Button, ConfirmProvider, Dialog, Kbd, LinkButton, Notice, Popover, PopoverContent, PopoverTrigger, Skeleton, Tip, ToastProvider, TooltipProvider, useConfirm, useToast } from './ui';
import Overview from './screens/Overview';
import WorksList from './screens/WorksList';
import WorkEdit, { newWork } from './screens/WorkEdit';
import Years from './screens/Years';
import Home from './screens/Home';
import About from './screens/About';
import Pages from './screens/Pages';
import SettingsScreen from './screens/Settings';
import Help from './screens/Help';

const NAV = [
  { key: '', label: 'Genel bakış', short: 'Özet', icon: LayoutGrid },
  { key: 'calismalar', label: 'Çalışmalar', short: 'Çalışmalar', icon: FileText },
  { key: 'donemler', label: 'Dönemler', short: 'Dönemler', icon: CalendarRange },
  { key: 'ana-sayfa', label: 'Ana sayfa', short: 'Ana sayfa', icon: House },
  { key: 'nedir', label: 'Nedir sayfası', short: 'Nedir', icon: BookOpen },
  { key: 'sayfalar', label: 'Sayfalar ve alt bilgi', short: 'Sayfalar', icon: PanelsTopLeft },
];
const NAV_BOTTOM = [
  { key: 'ayarlar', label: 'Ayarlar ve bağlantı', short: 'Ayarlar', icon: Settings },
  { key: 'yardim', label: 'Yardım', short: 'Yardım', icon: CircleHelp },
];
const ALL_NAV = [...NAV, ...NAV_BOTTOM];

export default function App({ config }: { config: store.Config }) {
  React.useEffect(() => {
    store.init(config).catch((e) => console.error(e));
  }, []); // eslint-disable-line
  return (
    <TooltipProvider>
      <ToastProvider>
        <ConfirmProvider>
          <Shell />
        </ConfirmProvider>
      </ToastProvider>
    </TooltipProvider>
  );
}

function Shell() {
  const phase = useStore((s) => s.phase);
  const { parts } = useRoute();
  const [palette, setPalette] = React.useState(false);
  const [mobileNav, setMobileNav] = React.useState(false);
  const section = parts[0] || '';

  React.useEffect(() => {
    const on = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPalette((v) => !v);
      }
    };
    window.addEventListener('keydown', on);
    return () => window.removeEventListener('keydown', on);
  }, []);

  React.useEffect(() => {
    const on = (e: BeforeUnloadEvent) => {
      if (store.changes().length) {
        e.preventDefault();
        e.returnValue = '';
      }
    };
    window.addEventListener('beforeunload', on);
    return () => window.removeEventListener('beforeunload', on);
  }, []);

  React.useEffect(() => setMobileNav(false), [parts.join('/')]);

  React.useEffect(() => {
    if (store.getState().deploy) store.watchDeploy();
  }, [phase]);

  return (
    <div className="relative min-h-screen overflow-x-clip">
      <a href="#icerik" className="fixed top-3 left-3 z-[70] -translate-y-20 rounded-full bg-primary px-4 py-2 text-[14px] text-primary-foreground focus:translate-y-0">
        İçeriğe atla
      </a>
      <Rail section={section} />
      <div className="pointer-events-none absolute inset-x-0 top-0 h-80 bg-[radial-gradient(ellipse_at_top_left,var(--wso-wash-from),transparent_60%),radial-gradient(ellipse_at_top_right,var(--wso-wash-to),transparent_55%)] md:left-[112px]" />
      <div className="relative md:pl-[124px]">
        <TopBar section={section} parts={parts} onSearch={() => setPalette(true)} onMenu={() => setMobileNav(true)} />
        <main id="icerik" className="mx-auto max-w-[1400px] px-4 pt-2 pb-40 sm:px-6 lg:pr-8">
          {phase === 'loading' ? <Loading /> : phase === 'error' ? <LoadError /> : <Banners />}
          {phase === 'ready' && <Screen parts={parts} />}
        </main>
      </div>
      {phase === 'ready' && <SaveBar />}
      {phase === 'ready' && <Palette open={palette} onOpenChange={setPalette} />}
      <MobileNav open={mobileNav} onClose={() => setMobileNav(false)} section={section} />
    </div>
  );
}

function Screen({ parts }: { parts: string[] }) {
  const [a, b] = parts;
  const key = parts.join('/');
  const el = (() => {
    switch (a) {
      case undefined:
        return <Overview />;
      case 'calismalar':
        return b ? <WorkEdit slug={b} /> : <WorksList />;
      case 'donemler':
        return <Years />;
      case 'ana-sayfa':
        return <Home />;
      case 'nedir':
        return <About />;
      case 'sayfalar':
        return <Pages />;
      case 'ayarlar':
        return <SettingsScreen />;
      case 'yardim':
        return <Help />;
      default:
        return <Overview />;
    }
  })();
  return (
    <div key={a + (b ? '/x' : '')} className="animate-rise" data-screen={key}>
      {el}
    </div>
  );
}

// ---------------------------------------------------------------- sol ray
function Rail({ section }: { section: string }) {
  const dirty = useStore((s) => store.changes(s));
  const dirtyIn = (k: string) =>
    dirty.some((c) => c.route.replace('#/', '').split('/')[0] === k || (k === 'sayfalar' && c.route === '#/sayfalar'));
  const item = (n: (typeof NAV)[number]) => {
    const on = section === n.key;
    return (
      <a
        key={n.key}
        href={`#/${n.key}`}
        aria-current={on ? 'page' : undefined}
        className={cn(
          'group relative flex w-[76px] flex-col items-center gap-1 rounded-2xl px-1 py-2 text-center transition duration-200 ease-wso active:scale-95',
          on ? 'bg-primary text-primary-foreground shadow-sm' : 'text-text-secondary hover:bg-surface-muted hover:text-text',
        )}
      >
        <n.icon className="size-[21px]" />
        <span className="text-[11.5px] leading-tight font-medium">{n.short}</span>
        {dirtyIn(n.key) && <span className={cn('absolute top-1.5 right-3 size-2 rounded-full', on ? 'bg-warning-bg' : 'bg-warning-fg')} aria-label="kaydedilmemiş değişiklik var" />}
      </a>
    );
  };
  return (
    <nav aria-label="Panel menüsü" className="fixed inset-y-5 left-4 z-30 hidden w-[92px] flex-col items-center gap-3 md:flex">
      <a href="#/" className="flex size-12 items-center justify-center rounded-2xl bg-[linear-gradient(135deg,var(--wso-brand-from),var(--wso-brand-to))] text-[22px] font-semibold shadow-card" aria-label="Genel bakış">
        k
      </a>
      <div className="flex flex-col gap-1 rounded-[26px] border border-border bg-surface p-2 shadow-card">{NAV.map(item)}</div>
      <div className="mt-auto flex flex-col gap-1 rounded-[26px] border border-border bg-surface p-2 shadow-card">{NAV_BOTTOM.map(item)}</div>
    </nav>
  );
}

function MobileNav({ open, onClose, section }: { open: boolean; onClose: () => void; section: string }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 md:hidden">
      <div className="absolute inset-0 bg-black/20 backdrop-blur-[2px] animate-fade" onClick={onClose} />
      <nav className="absolute inset-y-3 left-3 flex w-72 flex-col gap-1 rounded-card bg-surface p-3 shadow-pop animate-sheet">
        <div className="mb-2 flex items-center justify-between px-2">
          <span className="text-[16px] font-semibold">kontra paneli</span>
          <Button variant="ghost" size="icon-sm" aria-label="Kapat" onClick={onClose}>
            <X />
          </Button>
        </div>
        {ALL_NAV.map((n) => (
          <a key={n.key} href={`#/${n.key}`} className={cn('flex h-12 items-center gap-3 rounded-2xl px-3 text-[15px] font-medium', section === n.key ? 'bg-primary text-primary-foreground' : 'text-text-secondary hover:bg-surface-muted')}>
            <n.icon className="size-5" />
            {n.label}
          </a>
        ))}
      </nav>
    </div>
  );
}

// ---------------------------------------------------------------- üst çubuk
function TopBar({ section, parts, onSearch, onMenu }: { section: string; parts: string[]; onSearch: () => void; onMenu: () => void }) {
  const mode = useStore((s) => s.mode);
  const works = useStore((s) => s.works);
  const cfg = store.getConfig();
  const nav = ALL_NAV.find((n) => n.key === section);
  const work = section === 'calismalar' && parts[1] ? works.find((w) => w.slug === parts[1]) : null;
  return (
    <header className="sticky top-0 z-20 grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-3 bg-bg/80 px-4 py-4 backdrop-blur sm:px-6 lg:pr-8">
      <div className="flex min-w-0 items-center gap-2">
        <Button variant="secondary" size="icon" className="md:hidden" aria-label="Menüyü aç" onClick={onMenu}>
          <Menu />
        </Button>
        <nav aria-label="Konum" className="hidden min-w-0 items-center gap-1.5 text-[14px] text-text-secondary sm:flex">
          <a href="#/" className="hover:text-text">
            Panel
          </a>
          {nav && nav.key && (
            <>
              <ChevronRight className="size-4 shrink-0 text-text-muted" />
              <a href={`#/${nav.key}`} className={cn('truncate hover:text-text', !work && 'font-medium text-text')}>
                {nav.label}
              </a>
            </>
          )}
          {work && (
            <>
              <ChevronRight className="size-4 shrink-0 text-text-muted" />
              <span className="truncate font-medium text-text" title={work.title}>
                {work.title || 'Yeni çalışma'}
              </span>
            </>
          )}
        </nav>
      </div>
      <button onClick={onSearch} className="flex h-11 w-[min(42vw,420px)] items-center gap-2.5 rounded-full border border-border bg-surface/80 px-4 text-[14.5px] text-text-muted shadow-card backdrop-blur hover:text-text-secondary">
        <Search className="size-4 shrink-0" />
        <span className="flex-1 truncate text-left">Ara ya da bir yere git…</span>
        <span className="hidden sm:inline">
          <Kbd>Ctrl K</Kbd>
        </span>
      </button>
      <div className="flex items-center justify-end gap-2">
        <Tip label="Siteyi yeni sekmede aç">
          <LinkButton href={cfg?.siteUrl || '/'} target="_blank" rel="noopener" variant="secondary" size="icon" className="shadow-card" aria-label="Siteyi aç">
            <ExternalLink />
          </LinkButton>
        </Tip>
        <a href="#/ayarlar" className="hidden h-11 items-center gap-2 rounded-full border border-border bg-surface py-1 pr-4 pl-1 shadow-card lg:flex">
          <span className="flex size-9 items-center justify-center rounded-full bg-[linear-gradient(135deg,var(--wso-brand-from),var(--wso-brand-to))] text-[14px] font-semibold">e</span>
          <span className="flex flex-col leading-tight">
            <span className="text-[13px] font-semibold">Ethem Özgüven</span>
            <span className={cn('text-[11.5px]', mode === 'live' ? 'text-success-fg' : 'text-warning-fg')}>{mode === 'live' ? 'Bağlı · kaydedebilir' : 'Bağlı değil · önizleme'}</span>
          </span>
        </a>
      </div>
    </header>
  );
}

// ---------------------------------------------------------------- yükleniyor / hata / bantlar
function Loading() {
  return (
    <div className="flex flex-col gap-6 pt-4">
      <Skeleton className="h-9 w-64" />
      <Skeleton className="h-5 w-96 max-w-full" />
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-36 rounded-card" />
        ))}
      </div>
      <Skeleton className="h-80 rounded-card" />
    </div>
  );
}

function LoadError() {
  const err = useStore((s) => s.error);
  return (
    <Notice tone="danger" icon={<AlertTriangle />} title="Panel açılamadı" action={<Button variant="secondary" onClick={() => location.reload()}>Yeniden dene</Button>}>
      {err || 'Bilinmeyen bir sorun oluştu.'}
    </Notice>
  );
}

function Banners() {
  const mode = useStore((s) => s.mode);
  const err = useStore((s) => s.error);
  const offer = useStore((s) => s.draftOffer);
  const { parts } = useRoute();
  return (
    <div className="mb-6 flex flex-col gap-3 empty:hidden">
      {offer && (
        <Notice
          tone="warning"
          icon={<History />}
          title="Kaydedilmemiş değişiklikleriniz duruyor"
          action={
            <div className="flex gap-2">
              <Button variant="secondary" size="sm" onClick={store.dropDraft}>
                At
              </Button>
              <Button variant="secondary" size="sm" onClick={store.restoreDraft}>
                Geri getir
              </Button>
            </div>
          }
        >
          {ago(new Date(offer.at).toISOString())} panelde yaptığınız ama kaydetmediğiniz değişiklikler bulundu.
        </Notice>
      )}
      {err && (
        <Notice tone="danger" icon={<AlertTriangle />} title="Bağlantı sorunu" action={<LinkButton href="#/ayarlar" variant="secondary" size="sm">Ayarlara git</LinkButton>}>
          {err}
        </Notice>
      )}
      {mode === 'demo' && !err && parts[0] !== 'ayarlar' && (
        <Notice tone="info" icon={<CircleHelp />} title="Önizleme modundasınız" action={<LinkButton href="#/ayarlar" variant="secondary" size="sm">Bağlan</LinkButton>}>
          Her şeyi deneyebilirsiniz; değişiklikleri siteye kaydetmek için bu bilgisayarda bir kez bağlantı kurmanız gerekir.
        </Notice>
      )}
    </div>
  );
}

// ---------------------------------------------------------------- kaydet çubuğu ve yayın durumu
function SaveBar() {
  const list = useStore((s) => store.changes(s));
  const saving = useStore((s) => s.saving);
  const mode = useStore((s) => s.mode);
  const deploy = useStore((s) => s.deploy);
  const toast = useToast();
  const confirm = useConfirm();

  const doSave = React.useCallback(
    async (force = false) => {
      try {
        const renames = (await store.save(force)) || {};
        const cur = location.hash.match(/^#\/calismalar\/([^?]+)/)?.[1];
        if (cur && renames[decodeURIComponent(cur)]) history.replaceState(null, '', `#/calismalar/${renames[decodeURIComponent(cur)]}`), window.dispatchEvent(new HashChangeEvent('hashchange'));
        toast({ tone: 'success', text: 'Kaydedildi. Değişiklikler 1–2 dakika içinde sitede görünecek.' });
      } catch (e) {
        const err = e as GitHubError;
        if (err.kind === 'conflict' && !force) {
          const ok = await confirm({
            title: 'Site bu arada başka yerden değişmiş',
            description: 'Başka bir bilgisayarda ya da sekmede kayıt yapılmış olabilir. Yine de kaydederseniz oradaki değişiklikler kaybolabilir. Emin değilseniz vazgeçip sayfayı yenileyin.',
            confirm: 'Yine de kaydet',
            tone: 'danger',
          });
          if (ok) return doSave(true);
          return;
        }
        toast({ tone: 'danger', text: err.message || 'Kaydedilemedi.' });
      }
    },
    [toast, confirm],
  );

  React.useEffect(() => {
    const on = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        if (store.changes().length && store.getState().mode === 'live' && !store.getState().saving) doSave();
      }
    };
    window.addEventListener('keydown', on);
    return () => window.removeEventListener('keydown', on);
  }, [doSave]);

  const discard = async () => {
    const ok = await confirm({
      title: 'Kaydedilmemiş değişiklikler atılsın mı?',
      description: `${list.length} değişiklik geri alınacak ve son kaydedilen hale dönülecek. Bu işlem geri alınamaz.`,
      confirm: 'Değişiklikleri at',
      tone: 'danger',
    });
    if (ok) {
      store.discardAll();
      toast({ tone: 'info', text: 'Değişiklikler geri alındı.' });
    }
  };

  if (!list.length) return deploy ? <DeployChip /> : null;

  return (
    <div className="fixed inset-x-3 bottom-3 z-30 flex justify-center md:left-[124px]">
      <div role="region" aria-label="Kaydedilmemiş değişiklikler" className="flex w-full max-w-3xl flex-wrap items-center gap-3 rounded-[24px] border border-border bg-surface p-2.5 pl-5 shadow-pop animate-up">
        <span className="relative flex size-2.5 shrink-0">
          <span className="absolute inline-flex size-full animate-ping rounded-full bg-warning-fg opacity-40 motion-reduce:hidden" />
          <span className="relative inline-flex size-2.5 rounded-full bg-warning-fg" />
        </span>
        <div className="min-w-0 flex-1">
          <div className="text-[15px] font-semibold">{list.length === 1 ? '1 değişiklik henüz sitede değil' : `${list.length} değişiklik henüz sitede değil`}</div>
          <Popover>
            <PopoverTrigger asChild>
              <button className="text-[13.5px] text-text-secondary underline decoration-border-strong underline-offset-2 hover:text-text">Neler değişti?</button>
            </PopoverTrigger>
            <PopoverContent side="top" align="start" className="w-80 p-2">
              <div className="px-3 pt-1 pb-2 text-[12.5px] text-text-muted">Kaydedilecek değişiklikler</div>
              {list.map((c, i) => (
                <a key={i} href={c.route} className="flex items-center gap-2 rounded-xl px-3 py-2 text-[14px] hover:bg-surface-muted">
                  <span className={cn('rounded-full px-2 py-0.5 text-[11.5px] font-medium', c.kind === 'yeni' ? 'bg-info-bg text-info-fg' : 'bg-warning-bg text-warning-fg')}>{c.kind === 'yeni' ? 'yeni' : 'değişti'}</span>
                  <span className="min-w-0 flex-1 truncate">{c.label}</span>
                </a>
              ))}
            </PopoverContent>
          </Popover>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <Button variant="ghost" onClick={discard} disabled={saving}>
            Vazgeç
          </Button>
          {mode === 'live' ? (
            <Button size="lg" onClick={() => doSave()} loading={saving}>
              {saving ? 'Kaydediliyor…' : 'Kaydet ve yayınla'}
            </Button>
          ) : (
            <Button size="lg" onClick={() => go('#/ayarlar')}>
              Kaydetmek için bağlan
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}

function DeployChip() {
  const d = useStore((s) => s.deploy)!;
  React.useEffect(() => {
    if (d.phase === 'yayinda') {
      const t = setTimeout(store.clearDeploy, 15000);
      return () => clearTimeout(t);
    }
  }, [d.phase]);
  const cfg = store.getConfig();
  const tone = d.phase === 'yayinda' ? 'border-success-fg/20 bg-success-bg text-success-fg' : d.phase === 'hata' ? 'border-danger-fg/20 bg-danger-bg text-danger-fg' : 'border-info-fg/15 bg-info-bg text-info-fg';
  return (
    <div className="fixed right-4 bottom-4 z-30 animate-up">
      <div className={cn('flex items-center gap-3 rounded-full border py-2 pr-2 pl-4 shadow-card', tone)}>
        {d.phase === 'yayinda' ? <CheckCircle2 className="size-5" /> : d.phase === 'hata' ? <AlertTriangle className="size-5" /> : <Loader2 className="size-5 animate-spin" />}
        <span className="text-[14px] font-medium">
          {d.phase === 'yayinda' ? 'Değişiklikler sitede yayında.' : d.phase === 'hata' ? 'Yayınlanamadı. Yardım sayfasına bakın.' : 'Site güncelleniyor… (1–2 dk)'}
        </span>
        {d.phase === 'yayinda' ? (
          <LinkButton href={cfg.siteUrl} target="_blank" rel="noopener" size="sm" variant="secondary">
            Siteyi aç
          </LinkButton>
        ) : d.phase === 'hata' && d.url ? (
          <LinkButton href={d.url} target="_blank" rel="noopener" size="sm" variant="secondary">
            Ayrıntı
          </LinkButton>
        ) : null}
        <button aria-label="Kapat" onClick={store.clearDeploy} className="flex size-8 items-center justify-center rounded-full hover:bg-black/5">
          <X className="size-4" />
        </button>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- hızlı arama (Ctrl K)
function Palette({ open, onOpenChange }: { open: boolean; onOpenChange: (v: boolean) => void }) {
  const works = useStore((s) => s.works);
  const [q, setQ] = React.useState('');
  const [hi, setHi] = React.useState(0);
  React.useEffect(() => {
    if (open) (setQ(''), setHi(0));
  }, [open]);
  const cfg = store.getConfig();
  const items = React.useMemo(() => {
    const base: { label: string; hint?: string; icon: React.ReactNode; run: () => void; group: string }[] = [
      {
        label: 'Yeni çalışma ekle',
        icon: <Plus className="size-[18px]" />,
        group: 'İşlemler',
        run: () => {
          const w = newWork(works);
          store.addWork(w);
          go(`#/calismalar/${w.slug}`);
        },
      },
      { label: 'Siteyi aç', icon: <ExternalLink className="size-[18px]" />, group: 'İşlemler', run: () => window.open(cfg.siteUrl, '_blank') },
      ...ALL_NAV.map((n) => ({ label: n.label, icon: <n.icon className="size-[18px]" />, group: 'Sayfalar', run: () => go(`#/${n.key}`) })),
      ...works.map((w) => ({ label: w.title || 'Adsız', hint: String(w.year), icon: <FileText className="size-[18px]" />, group: 'Çalışmalar', run: () => go(`#/calismalar/${w.slug}`) })),
    ];
    const list = q ? base.filter((x) => matches(`${x.label} ${x.hint || ''}`, q)) : base.filter((x) => x.group !== 'Çalışmalar').concat(base.filter((x) => x.group === 'Çalışmalar').slice(0, 6));
    return list.slice(0, 40);
  }, [q, works, cfg]);
  const run = (i: number) => {
    items[i]?.run();
    onOpenChange(false);
  };
  let lastGroup = '';
  return (
    <Dialog open={open} onOpenChange={onOpenChange} title="Ara ya da git" description="Çalışma adı, sayfa ya da işlem yazın. Ok tuşlarıyla seçip Enter'a basın.">
      <div
        onKeyDown={(e) => {
          if (e.key === 'ArrowDown') (e.preventDefault(), setHi((h) => Math.min(items.length - 1, h + 1)));
          if (e.key === 'ArrowUp') (e.preventDefault(), setHi((h) => Math.max(0, h - 1)));
          if (e.key === 'Enter') (e.preventDefault(), run(hi));
        }}
      >
        <div className="relative mb-3">
          <Search className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-text-muted" />
          <input autoFocus value={q} onChange={(e) => (setQ(e.target.value), setHi(0))} placeholder="ör. plastik, 2019, ana sayfa…" className="h-12 w-full rounded-full border border-border-strong bg-surface pr-4 pl-10 text-[16px] outline-none focus:border-accent focus:ring-2 focus:ring-ring" />
        </div>
        <div role="listbox" className="-mx-2 max-h-[50vh] overflow-y-auto">
          {items.length === 0 && <div className="py-10 text-center text-[14.5px] text-text-muted">Sonuç yok</div>}
          {items.map((it, i) => {
            const head = it.group !== lastGroup ? ((lastGroup = it.group), <div className="px-3 pt-3 pb-1 text-[12px] font-medium text-text-muted">{it.group}</div>) : null;
            return (
              <React.Fragment key={it.group + it.label + i}>
                {head}
                <div role="option" aria-selected={i === hi} onMouseEnter={() => setHi(i)} onClick={() => run(i)} className={cn('flex cursor-pointer items-center gap-3 rounded-xl px-3 py-2.5 text-[15px]', i === hi && 'bg-surface-muted')}>
                  <span className="text-text-secondary">{it.icon}</span>
                  <span className="min-w-0 flex-1 truncate">{it.label}</span>
                  {it.hint && <span className="text-[13px] tabular-nums text-text-muted">{it.hint}</span>}
                </div>
              </React.Fragment>
            );
          })}
        </div>
      </div>
    </Dialog>
  );
}
