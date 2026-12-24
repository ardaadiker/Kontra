import * as React from 'react';
import { CalendarRange, PenLine } from 'lucide-react';
import * as store from '../lib/store';
import { useStore } from '../lib/store';
import { useDerived } from '../lib/derive';
import { Badge, Button, Card, Dialog, EmptyState, PageHeader } from '../ui';
import { RichText } from '../ui/RichText';
import { Thumb } from '../ui/Media';
import type { YearNote } from '../../lib/content';

export default function Years() {
  const d = useDerived();
  const notes = useStore((s) => s.site.years || {});
  const [edit, setEdit] = React.useState<number | null>(null);
  const year = d.years.find((y) => y.year === edit);

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Yıllar" description="Yıllar, çalışmalardan otomatik oluşur. Buradan bir yıla kısa bir not yazabilirsiniz; not, çalışmalar sayfasında o yılın başlığının altında görünür." />
      {d.years.length === 0 ? (
        <Card>
          <EmptyState icon={<CalendarRange />} title="Henüz yayında çalışma yok" description="Çalışma eklenince yıllar burada görünür." />
        </Card>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {d.years.map((y) => {
            const n = notes[String(y.year)];
            return (
              <button key={y.year} onClick={() => setEdit(y.year)} className="text-left">
                <Card interactive className="overflow-hidden">
                  <div className="relative aspect-[16/9]">
                    <Thumb img={y.cover} className="absolute inset-0 size-full" />
                    <span className="absolute bottom-3 left-4 rounded-full bg-surface/95 px-3 py-1 text-[22px] font-semibold tracking-tight shadow-sm">{y.year}</span>
                  </div>
                  <div className="flex items-center gap-3 p-4">
                    <div className="min-w-0 flex-1">
                      <div className="text-[15px] font-medium">
                        {y.count} çalışma
                        {y.videos > 0 && <span className="text-text-secondary"> · {y.videos} video</span>}
                      </div>
                      <div className="mt-1 flex flex-wrap gap-1.5">
                        {n?.text ? <Badge tone="info">Not var</Badge> : <Badge>Not yok</Badge>}
                      </div>
                    </div>
                    <span className="flex size-10 items-center justify-center rounded-full border border-border text-text-secondary">
                      <PenLine className="size-4" />
                    </span>
                  </div>
                </Card>
              </button>
            );
          })}
        </div>
      )}
      {year && <YearDialog year={year.year} note={notes[String(year.year)] || {}} titles={year.titles} onClose={() => setEdit(null)} />}
    </div>
  );
}

function YearDialog({ year, note, titles, onClose }: { year: number; note: YearNote; titles: string[]; onClose: () => void }) {
  const [text, setText] = React.useState(note.text || '');
  const done = () => {
    store.setYearNote(year, { text });
    onClose();
  };
  return (
    <Dialog
      open
      onOpenChange={(o) => !o && onClose()}
      title={String(year)}
      description={`Bu yılın çalışmaları: ${titles.slice(0, 4).join(', ')}${titles.length > 4 ? '…' : ''}`}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Vazgeç
          </Button>
          <Button onClick={done}>Uygula</Button>
        </>
      }
    >
      <div className="flex flex-col gap-5">
        <RichText label="Yıl notu" hint="Çalışmalar sayfasında yılın altında görünür. Boş bırakabilirsiniz." value={text} onChange={setText} placeholder="Bu dönemde öğrenciler…" />
      </div>
    </Dialog>
  );
}
