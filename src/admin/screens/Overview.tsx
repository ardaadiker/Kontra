import * as React from 'react';
import { ArrowRight, BookOpen, CalendarRange, CheckCircle2, Clapperboard, ExternalLink, FileText, House, ImageIcon, ImageOff, Loader2, Plus, AlertTriangle, PenLine, GitCommitHorizontal } from 'lucide-react';
import * as store from '../lib/store';
import { useStore } from '../lib/store';
import { useDerived } from '../lib/derive';
import { go } from '../lib/router';
import { recentCommits, type CommitInfo } from '../lib/github';
import { ago, num } from '../lib/tr';
import { Badge, Button, Card, LinkButton, PageHeader, Skeleton } from '../ui';
import { newWork } from './WorkEdit';
import { cn } from '../lib/cn';

function useCountUp(n: number) {
  const [v, setV] = React.useState(n);
  React.useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return setV(n);
    let raf = 0;
    const t0 = performance.now();
    const tick = (t: number) => {
      const p = Math.min(1, (t - t0) / 600);
      setV(Math.round(n * (1 - Math.pow(1 - p, 3))));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [n]);
  return v;
}

function Kpi({ icon, label, value, href }: { icon: React.ReactNode; label: string; value: number; href: string }) {
  const v = useCountUp(value);
  return (
    <a href={href}>
      <Card interactive className="flex flex-col gap-5 p-5">
        <div className="flex size-11 items-center justify-center rounded-xl bg-surface-muted text-text-secondary [&_svg]:size-5">{icon}</div>
        <div>
          <div className="text-[14.5px] text-text-secondary">{label}</div>
          <div className="mt-1 text-[34px] leading-none font-semibold tracking-tight tabular-nums">{num(v)}</div>
        </div>
      </Card>
    </a>
  );
}

function Action({ icon, title, text, onClick, href }: { icon: React.ReactNode; title: string; text: string; onClick?: () => void; href?: string }) {
  const inner = (
    <Card interactive className="flex h-full items-start gap-4 p-5 text-left">
      <div className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-[linear-gradient(135deg,var(--wso-wash-from),var(--wso-wash-to))] text-text [&_svg]:size-[22px]">{icon}</div>
      <div className="min-w-0 flex-1">
        <div className="text-[16px] font-semibold">{title}</div>
        <div className="mt-0.5 text-[14px] text-text-secondary">{text}</div>
      </div>
      <ArrowRight className="mt-1 size-5 shrink-0 text-text-muted" />
    </Card>
  );
  return href ? (
    <a href={href} className="block">
      {inner}
    </a>
  ) : (
    <button onClick={onClick} className="block w-full">
      {inner}
    </button>
  );
}

export default function Overview() {
  const d = useDerived();
  const works = useStore((s) => s.works);
  const mode = useStore((s) => s.mode);
  const conn = useStore((s) => s.conn);
  const deploy = useStore((s) => s.deploy);
  const [commits, setCommits] = React.useState<CommitInfo[] | null>(null);
  React.useEffect(() => {
    if (mode === 'live' && conn) recentCommits(conn, 6).then(setCommits).catch(() => setCommits([]));
  }, [mode, conn, deploy?.sha]);

  const hello = (() => {
    const h = new Date().getHours();
    return h < 6 ? 'İyi geceler' : h < 12 ? 'Günaydın' : h < 18 ? 'İyi günler' : 'İyi akşamlar';
  })();

  const drafts = d.all.filter((w) => w.status === 'taslak');
  const noCover = d.live.filter((w) => !w.cover);
  const empty = d.live.filter((w) => !w.html.trim());
  const todo = [
    ...drafts.map((w) => ({ w, why: 'Taslak: sitede görünmüyor', tone: 'warning' as const })),
    ...noCover.map((w) => ({ w, why: 'Kapak görseli yok', tone: 'neutral' as const })),
    ...empty.map((w) => ({ w, why: 'İçeriği boş', tone: 'neutral' as const })),
  ];
  const cfg = store.getConfig();

  return (
    <div className="flex flex-col gap-8">
      <PageHeader title={`${hello} hocam`} description="Sitede neyi değiştirmek istersiniz? Aşağıdan seçin ya da üstteki arama kutusuna yazın." />

      <div className="grid gap-4 md:grid-cols-2">
        <Action
          icon={<Plus />}
          title="Yeni çalışma ekle"
          text="Bir spot, afiş ya da kampanya yayınlayın."
          onClick={() => {
            const w = newWork(works);
            store.addWork(w);
            go(`#/calismalar/${w.slug}`);
          }}
        />
        <Action icon={<PenLine />} title="Bir çalışmayı düzenle" text="Metni, görselleri ya da videoyu değiştirin." href="#/calismalar" />
        <Action icon={<House />} title="Ana sayfa metinleri" text="Sloganlar, giriş yazısı, bölümleri gizle ya da göster." href="#/ana-sayfa" />
        <Action icon={<BookOpen />} title="Nedir sayfası" text="Kontra'yı anlatan yazı, katkıda bulunanlar, hoca bilgisi." href="#/nedir" />
      </div>

      <section aria-label="Sayılar" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Kpi icon={<FileText />} label="Yayındaki çalışma" value={d.counts.calisma} href="#/calismalar?durum=yayinda" />
        <Kpi icon={<Clapperboard />} label="Video" value={d.counts.video} href="#/calismalar?tur=video" />
        <Kpi icon={<ImageIcon />} label="Görsel" value={d.counts.gorsel} href="#/calismalar?tur=gorsel" />
        <Kpi icon={<CalendarRange />} label="Dönem" value={d.counts.donem} href="#/donemler" />
      </section>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
        <Card className="p-6">
          <div className="mb-4 flex items-center justify-between gap-3">
            <div>
              <h2 className="text-[17px] font-semibold">Gözden geçirilecekler</h2>
              <p className="mt-0.5 text-help text-text-secondary">Eksik görünen ya da yayında olmayan çalışmalar.</p>
            </div>
            {todo.length > 0 && <Badge tone="warning">{todo.length}</Badge>}
          </div>
          {todo.length === 0 ? (
            <div className="flex items-center gap-3 rounded-2xl bg-success-bg px-4 py-4 text-[14.5px] text-success-fg">
              <CheckCircle2 className="size-5" />
              Her şey yolunda görünüyor.
            </div>
          ) : (
            <ul className="-mx-2 flex flex-col">
              {todo.slice(0, 8).map(({ w, why, tone }) => (
                <li key={w.slug + why}>
                  <a href={`#/calismalar/${w.slug}`} className="flex items-center gap-3 rounded-xl px-2 py-2.5 hover:bg-surface-hover">
                    <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-surface-muted text-text-secondary">{tone === 'warning' ? <PenLine className="size-4" /> : <ImageOff className="size-4" />}</span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[15px] font-medium">{w.title || 'Adsız çalışma'}</span>
                      <span className="text-[13px] text-text-secondary">{w.year}</span>
                    </span>
                    <Badge tone={tone}>{why}</Badge>
                  </a>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card className="p-6">
          <div className="mb-4 flex items-center justify-between gap-3">
            <div>
              <h2 className="text-[17px] font-semibold">Son değişiklikler</h2>
              <p className="mt-0.5 text-help text-text-secondary">Siteye yapılan son kayıtlar.</p>
            </div>
            <LinkButton href={cfg.siteUrl} target="_blank" rel="noopener" variant="secondary" size="sm">
              <ExternalLink />
              Siteyi aç
            </LinkButton>
          </div>
          {deploy && (
            <div className={cn('mb-3 flex items-center gap-3 rounded-2xl px-4 py-3 text-[14.5px]', deploy.phase === 'yayinda' ? 'bg-success-bg text-success-fg' : deploy.phase === 'hata' ? 'bg-danger-bg text-danger-fg' : 'bg-info-bg text-info-fg')}>
              {deploy.phase === 'yayinda' ? <CheckCircle2 className="size-5" /> : deploy.phase === 'hata' ? <AlertTriangle className="size-5" /> : <Loader2 className="size-5 animate-spin" />}
              {deploy.phase === 'yayinda' ? 'Son kayıt sitede yayında.' : deploy.phase === 'hata' ? 'Son kayıt yayınlanamadı.' : 'Son kayıt yayınlanıyor, 1–2 dakika sürer.'}
            </div>
          )}
          {mode !== 'live' ? (
            <p className="text-[14.5px] text-text-secondary">
              Kayıt geçmişini görmek için{' '}
              <a href="#/ayarlar" className="text-accent underline underline-offset-2">
                bağlantı kurun
              </a>
              .
            </p>
          ) : commits === null ? (
            <div className="flex flex-col gap-3">
              {[0, 1, 2].map((i) => (
                <Skeleton key={i} className="h-10" />
              ))}
            </div>
          ) : (
            <ul className="flex flex-col">
              {commits.map((c) => (
                <li key={c.sha} className="flex items-start gap-3 border-t border-hairline py-2.5 first:border-0">
                  <GitCommitHorizontal className="mt-0.5 size-4 shrink-0 text-text-muted" />
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-[14.5px]" title={c.message}>
                      {c.message}
                    </div>
                    <div className="text-[12.5px] text-text-muted">{ago(c.date)}</div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      <div className="flex justify-center">
        <Button variant="ghost" onClick={() => go('#/yardim')}>
          Panel nasıl kullanılır?
        </Button>
      </div>
    </div>
  );
}
