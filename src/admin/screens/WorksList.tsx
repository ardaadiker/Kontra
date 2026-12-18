import * as React from 'react';
import { ChevronRight, Clapperboard, FileText, ImageIcon, Plus, SearchX } from 'lucide-react';
import * as store from '../lib/store';
import { useStore } from '../lib/store';
import { useDerived } from '../lib/derive';
import { go, setQuery, useRoute } from '../lib/router';
import { formatDate, matches } from '../lib/tr';
import { stripTags } from '../lib/md';
import { Badge, Button, Card, Combobox, EmptyState, PageHeader, SearchInput, Segmented } from '../ui';
import { Thumb } from '../ui/Media';
import { newWork } from './WorkEdit';
import { cn } from '../lib/cn';
import type { WorkStatus } from '../../lib/content';

export const STATUS: Record<WorkStatus, { label: string; tone: 'success' | 'warning' | 'neutral'; help: string }> = {
  yayinda: { label: 'Yayında', tone: 'success', help: 'Sitede herkes görebilir.' },
  taslak: { label: 'Taslak', tone: 'warning', help: 'Sitede görünmez; hazır olunca yayına alın.' },
  arsiv: { label: 'Arşivde', tone: 'neutral', help: 'Siteden kaldırıldı ama silinmedi; istediğinizde geri yüklenir.' },
};

const PAGE = 40;

export default function WorksList() {
  const { query } = useRoute();
  const works = useStore((s) => s.works);
  const d = useDerived();
  const changed = useStore((s) => new Set(store.changes(s).map((c) => c.route)));
  const q = query.get('q') || '';
  const durum = (query.get('durum') || 'hepsi') as 'hepsi' | WorkStatus;
  const yil = query.get('yil') || '';
  const tur = query.get('tur') || '';
  const [limit, setLimit] = React.useState(PAGE);
  const upd = (patch: Record<string, string>) => {
    setLimit(PAGE);
    setQuery('/calismalar', { q, durum: durum === 'hepsi' ? '' : durum, yil, tur, ...patch });
  };

  const list = React.useMemo(() => {
    return works
      .map((src) => ({ src, w: d.bySlug.get(src.slug)! }))
      .filter(({ src, w }) => {
        if (durum !== 'hepsi' && src.status !== durum) return false;
        if (durum === 'hepsi' && src.status === 'arsiv') return false;
        if (yil && String(src.year) !== yil) return false;
        if (tur && !w.types.includes(tur as never)) return false;
        if (q && !matches(`${src.title} ${src.year} ${stripTags(w.excerpt)}`, q)) return false;
        return true;
      })
      .sort((a, b) => (a.src.status === 'taslak' ? -1 : 0) - (b.src.status === 'taslak' ? -1 : 0) || b.src.year - a.src.year || b.src.date.localeCompare(a.src.date));
  }, [works, d, q, durum, yil, tur]);

  const count = (st: WorkStatus) => works.filter((w) => w.status === st).length;
  const years = [...new Set(works.map((w) => w.year))].sort((a, b) => b - a);
  const filtered = q || yil || tur || durum !== 'hepsi';

  const add = () => {
    const w = newWork(works);
    store.addWork(w);
    go(`#/calismalar/${w.slug}`);
  };

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Çalışmalar"
        description="Sitedeki bütün spotlar, afişler ve kampanyalar. Düzenlemek için bir satıra tıklayın."
        actions={
          <Button onClick={add}>
            <Plus />
            Yeni çalışma
          </Button>
        }
      />

      <Card className="overflow-hidden">
        <div className="flex flex-wrap items-center gap-3 border-b border-hairline p-4">
          <Segmented
            label="Durum"
            value={durum}
            onChange={(v) => upd({ durum: v === 'hepsi' ? '' : v })}
            options={[
              { value: 'hepsi', label: `Tümü` },
              { value: 'yayinda', label: `Yayında ${count('yayinda')}` },
              { value: 'taslak', label: `Taslak ${count('taslak')}` },
              { value: 'arsiv', label: `Arşiv ${count('arsiv')}` },
            ]}
          />
          <SearchInput value={q} onChange={(v) => upd({ q: v })} placeholder="Başlıkta ya da metinde ara…" className="min-w-56 flex-1" />
          <div className="w-40">
            <Combobox value={yil} onChange={(v) => upd({ yil: v })} placeholder="Tüm yıllar" options={[{ value: '', label: 'Tüm yıllar' }, ...years.map((y) => ({ value: String(y), label: String(y) }))]} />
          </div>
          <div className="w-40">
            <Combobox
              value={tur}
              onChange={(v) => upd({ tur: v })}
              placeholder="Tüm türler"
              options={[
                { value: '', label: 'Tüm türler' },
                { value: 'video', label: 'Videolu' },
                { value: 'gorsel', label: 'Görselli' },
                { value: 'yazi', label: 'Yazı' },
              ]}
            />
          </div>
          {filtered && (
            <Button variant="ghost" size="sm" onClick={() => setQuery('/calismalar', {})}>
              Filtreleri temizle
            </Button>
          )}
        </div>

        {list.length === 0 ? (
          <EmptyState icon={<SearchX />} title="Bu aramaya uyan çalışma yok" description="Aramayı değiştirin ya da filtreleri temizleyin." action={<Button variant="secondary" size="sm" onClick={() => setQuery('/calismalar', {})}>Filtreleri temizle</Button>} />
        ) : (
          <div className="w-full max-w-full min-w-0 overflow-x-auto">
            <table className="w-full border-collapse text-[15px]">
              <thead>
                <tr>
                  <th className="px-5 py-3.5 text-left text-[13px] font-medium text-text-secondary">Çalışma</th>
                  <th className="hidden px-5 py-3.5 text-left text-[13px] font-medium text-text-secondary md:table-cell">Tür</th>
                  <th className="hidden px-5 py-3.5 text-left text-[13px] font-medium text-text-secondary sm:table-cell">Tarih</th>
                  <th className="px-5 py-3.5 text-left text-[13px] font-medium text-text-secondary">Durum</th>
                  <th className="w-10" />
                </tr>
              </thead>
              <tbody>
                {list.slice(0, limit).map(({ src, w }, i) => {
                  const dirty = changed.has(`#/calismalar/${src.slug}`);
                  return (
                    <tr
                      key={src.slug}
                      onClick={() => go(`#/calismalar/${src.slug}`)}
                      className="group cursor-pointer border-t border-hairline transition-colors duration-150 hover:bg-surface-hover"
                      style={i < 20 ? { animation: `wso-rise 250ms var(--wso-ease-out) ${i * 20}ms both` } : undefined}
                    >
                      <td className="h-[64px] px-5">
                        <a href={`#/calismalar/${src.slug}`} className="flex min-w-0 items-center gap-3 focus-visible:outline-none" onClick={(e) => e.preventDefault()}>
                          <Thumb img={w.cover} className="h-11 w-16 shrink-0 rounded-lg" />
                          <span className="min-w-0">
                            <span className="flex items-center gap-2">
                              <span className="truncate font-medium" title={src.title}>
                                {src.title || 'Adsız çalışma'}
                              </span>
                              {dirty && <span className="size-2 shrink-0 rounded-full bg-warning-fg" title="Kaydedilmemiş değişiklik" />}
                            </span>
                            <span className="block truncate text-[13px] text-text-secondary">kontra {src.year}</span>
                          </span>
                        </a>
                      </td>
                      <td className="hidden px-5 md:table-cell">
                        <span className="flex gap-1.5 text-text-muted">
                          {w.types.includes('video') && <Clapperboard className="size-4" aria-label="video" />}
                          {w.types.includes('gorsel') && <ImageIcon className="size-4" aria-label="görsel" />}
                          {w.types.includes('yazi') && <FileText className="size-4" aria-label="yazı" />}
                        </span>
                      </td>
                      <td className="hidden px-5 text-[14px] whitespace-nowrap text-text-secondary tabular-nums sm:table-cell">{formatDate(src.date)}</td>
                      <td className="px-5">
                        <Badge tone={STATUS[src.status].tone}>{STATUS[src.status].label}</Badge>
                      </td>
                      <td className="pr-4">
                        <ChevronRight className={cn('size-5 text-text-muted transition group-hover:translate-x-0.5 group-hover:text-text')} />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        {list.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-hairline px-5 py-3.5 text-[14px] text-text-secondary">
            <span className="tabular-nums">
              {Math.min(limit, list.length)} / {list.length} çalışma
            </span>
            {limit < list.length && (
              <Button variant="secondary" size="sm" onClick={() => setLimit((l) => l + PAGE)}>
                Daha fazla göster
              </Button>
            )}
          </div>
        )}
      </Card>
    </div>
  );
}
