// Görsel alanları: tek görsel, galeri ve "arşivden seç" penceresi.
import * as React from 'react';
import { ArrowLeft, ArrowRight, ImagePlus, Images, Loader2, Trash2, Upload, X } from 'lucide-react';
import type { Img } from '../../lib/content';
import { prepareImage } from '../lib/image';
import { addUploads, allImages, getState, mediaUrl, useStore } from '../lib/store';
import { cn } from '../lib/cn';
import { Button, Dialog, Field, Input, SearchInput, Tip, useToast } from './index';
import { matches } from '../lib/tr';

export function useUpload() {
  const toast = useToast();
  const [busy, setBusy] = React.useState(false);
  const upload = React.useCallback(
    async (files: FileList | File[], hint = ''): Promise<Img[]> => {
      const arr = [...files].filter((f) => f.type.startsWith('image/'));
      if (!arr.length) {
        toast({ tone: 'danger', text: 'Lütfen bir görsel dosyası seçin (JPG, PNG ya da WEBP).' });
        return [];
      }
      setBusy(true);
      const out: Img[] = [];
      try {
        for (const f of arr) {
          const p = await prepareImage(f, hint);
          addUploads(p.files);
          out.push(p.img);
        }
        toast({ tone: 'success', text: arr.length > 1 ? `${arr.length} görsel eklendi. Kaydedince sitede görünecek.` : 'Görsel eklendi. Kaydedince sitede görünecek.' });
      } catch (e) {
        toast({ tone: 'danger', text: (e as Error).message });
      } finally {
        setBusy(false);
      }
      return out;
    },
    [toast],
  );
  return { upload, busy };
}

function pickFiles(multiple: boolean): Promise<FileList | null> {
  return new Promise((res) => {
    const inp = document.createElement('input');
    inp.type = 'file';
    inp.accept = 'image/*';
    inp.multiple = multiple;
    inp.onchange = () => res(inp.files);
    inp.click();
  });
}

export function Thumb({ img, className, fit = 'cover' }: { img?: Img | null; className?: string; fit?: 'cover' | 'contain' }) {
  useStore((s) => s.uploads); // yeni yüklenenler için yeniden çiz
  if (!img?.src) return <div className={cn('bg-surface-muted', className)} />;
  return <img src={mediaUrl(img.thumb || img.src)} alt={img.alt || ''} loading="lazy" className={cn('bg-surface-muted', fit === 'cover' ? 'object-cover' : 'object-contain', className)} style={{ backgroundColor: img.color }} />;
}

// ---------------------------------------------------------------- arşivden seç
export function MediaLibrary({ open, onOpenChange, onPick, multiple }: { open: boolean; onOpenChange: (v: boolean) => void; onPick: (imgs: Img[]) => void; multiple?: boolean }) {
  const works = useStore((s) => s.works);
  const [q, setQ] = React.useState('');
  const [sel, setSel] = React.useState<string[]>([]);
  const images = React.useMemo(() => {
    if (!open) return [];
    const imgs = allImages(getState());
    // hangi çalışmada geçtiğini arama için ekle
    const owner = new Map<string, string>();
    for (const w of works) {
      const add = (i?: Img | null) => i?.src && !owner.has(i.src) && owner.set(i.src, `${w.title} ${w.year}`);
      add(w.cover);
      w.blocks.forEach((b) => (b.type === 'image' ? add(b.image) : b.type === 'gallery' ? b.images.forEach(add) : null));
    }
    return imgs.map((i) => ({ img: i, label: owner.get(i.src) || 'site görseli' }));
  }, [open, works]);
  const list = q ? images.filter((x) => matches(x.label + ' ' + x.img.src, q)) : images;
  React.useEffect(() => {
    if (!open) setSel([]);
  }, [open]);
  const done = () => {
    const map = new Map(images.map((x) => [x.img.src, x.img]));
    onPick(sel.map((s) => map.get(s)!).filter(Boolean));
    onOpenChange(false);
  };
  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      wide
      title="Arşivden görsel seç"
      description="Sitede daha önce kullanılmış görseller. Çalışma adıyla arayabilirsiniz."
      footer={
        <>
          <Button variant="secondary" onClick={() => onOpenChange(false)}>
            Vazgeç
          </Button>
          <Button onClick={done} disabled={!sel.length}>
            {multiple && sel.length > 1 ? `${sel.length} görseli ekle` : 'Seç'}
          </Button>
        </>
      }
    >
      <SearchInput value={q} onChange={setQ} placeholder="Çalışma adı ya da yıl…" className="mb-4" autoFocus />
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
        {list.slice(0, 200).map(({ img, label }) => {
          const i = sel.indexOf(img.src);
          return (
            <button
              key={img.src}
              title={label}
              onClick={() => setSel((s) => (i >= 0 ? s.filter((x) => x !== img.src) : multiple ? [...s, img.src] : [img.src]))}
              className={cn('relative aspect-square overflow-hidden rounded-xl ring-offset-2 transition', i >= 0 ? 'ring-3 ring-accent' : 'hover:opacity-90')}
            >
              <Thumb img={img} className="size-full" />
              {i >= 0 && <span className="absolute top-1.5 right-1.5 flex size-6 items-center justify-center rounded-full bg-accent text-[12px] font-semibold text-white">{multiple ? i + 1 : '✓'}</span>}
            </button>
          );
        })}
      </div>
      {list.length > 200 && <p className="mt-3 text-center text-[13px] text-text-muted">İlk 200 görsel gösteriliyor; aramayı daraltın.</p>}
    </Dialog>
  );
}

// ---------------------------------------------------------------- tek görsel
export function ImageField({ label, hint, value, onChange, allowRemove = true, aspect = 'aspect-[16/10]', withAlt = true, nameHint = '' }: { label?: React.ReactNode; hint?: React.ReactNode; value: Img | null | undefined; onChange: (v: Img | null) => void; allowRemove?: boolean; aspect?: string; withAlt?: boolean; nameHint?: string }) {
  const { upload, busy } = useUpload();
  const [lib, setLib] = React.useState(false);
  const [drag, setDrag] = React.useState(false);
  const choose = async () => {
    const f = await pickFiles(false);
    if (f?.length) {
      const [img] = await upload(f, nameHint);
      if (img) onChange({ ...img, alt: value?.alt || '' });
    }
  };
  const body = (
    <div className="flex flex-col gap-3">
      <div
        onDragOver={(e) => (e.preventDefault(), setDrag(true))}
        onDragLeave={() => setDrag(false)}
        onDrop={async (e) => {
          e.preventDefault();
          setDrag(false);
          const [img] = await upload(e.dataTransfer.files, nameHint);
          if (img) onChange({ ...img, alt: value?.alt || '' });
        }}
        className={cn('relative overflow-hidden rounded-2xl border border-hairline bg-surface-muted', aspect, drag && 'ring-3 ring-accent')}
      >
        {value?.src ? (
          <Thumb img={value} className="absolute inset-0 size-full" />
        ) : (
          <button onClick={choose} className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-text-secondary hover:text-text">
            <ImagePlus className="size-7" />
            <span className="text-[14.5px] font-medium">Görsel seç ya da buraya sürükle</span>
          </button>
        )}
        {busy && (
          <div className="absolute inset-0 flex items-center justify-center bg-surface/70">
            <Loader2 className="size-6 animate-spin text-text-secondary" />
          </div>
        )}
        {value?.fromVideo && <span className="absolute bottom-2 left-2 rounded-full bg-surface/90 px-2.5 py-0.5 text-[12px] font-medium">videodan otomatik</span>}
      </div>
      <div className="flex flex-wrap gap-2">
        <Button variant="secondary" size="sm" onClick={choose} loading={busy}>
          <Upload />
          {value?.src ? 'Değiştir' : 'Bilgisayardan yükle'}
        </Button>
        <Button variant="secondary" size="sm" onClick={() => setLib(true)}>
          <Images />
          Arşivden seç
        </Button>
        {allowRemove && value?.src && (
          <Button variant="ghost" size="sm" onClick={() => onChange(null)}>
            <X />
            Kaldır
          </Button>
        )}
      </div>
      {withAlt && value?.src && !value.fromVideo && (
        <Input value={value.alt || ''} onChange={(e) => onChange({ ...value, alt: e.target.value })} placeholder="Görseli kısaca tarif edin (görme engelliler için)" />
      )}
      <MediaLibrary open={lib} onOpenChange={setLib} onPick={([img]) => img && onChange({ ...img })} />
    </div>
  );
  if (!label) return body;
  return (
    <Field label={label} hint={hint}>
      {body}
    </Field>
  );
}

// ---------------------------------------------------------------- galeri
export function GalleryField({ value, onChange, nameHint = '' }: { value: Img[]; onChange: (v: Img[]) => void; nameHint?: string }) {
  const { upload, busy } = useUpload();
  const [lib, setLib] = React.useState(false);
  const move = (i: number, d: number) => {
    const n = [...value];
    const [x] = n.splice(i, 1);
    n.splice(i + d, 0, x);
    onChange(n);
  };
  return (
    <div className="flex flex-col gap-3">
      <div
        className="grid grid-cols-2 gap-2 sm:grid-cols-4"
        onDragOver={(e) => e.preventDefault()}
        onDrop={async (e) => {
          e.preventDefault();
          const imgs = await upload(e.dataTransfer.files, nameHint);
          if (imgs.length) onChange([...value, ...imgs]);
        }}
      >
        {value.map((img, i) => (
          <div key={img.src + i} className="group relative aspect-square overflow-hidden rounded-xl border border-hairline">
            <Thumb img={img} className="size-full" />
            <div className="absolute inset-x-1 bottom-1 flex justify-between gap-1 opacity-100 sm:opacity-0 sm:transition sm:group-focus-within:opacity-100 sm:group-hover:opacity-100">
              <div className="flex gap-1">
                <Tip label="Sola al">
                  <button aria-label="Sola al" disabled={i === 0} onClick={() => move(i, -1)} className="flex size-8 items-center justify-center rounded-full bg-surface/95 shadow-sm disabled:opacity-40">
                    <ArrowLeft className="size-4" />
                  </button>
                </Tip>
                <Tip label="Sağa al">
                  <button aria-label="Sağa al" disabled={i === value.length - 1} onClick={() => move(i, 1)} className="flex size-8 items-center justify-center rounded-full bg-surface/95 shadow-sm disabled:opacity-40">
                    <ArrowRight className="size-4" />
                  </button>
                </Tip>
              </div>
              <Tip label="Galeriden çıkar">
                <button aria-label="Galeriden çıkar" onClick={() => onChange(value.filter((_, j) => j !== i))} className="flex size-8 items-center justify-center rounded-full bg-surface/95 text-danger-fg shadow-sm">
                  <Trash2 className="size-4" />
                </button>
              </Tip>
            </div>
          </div>
        ))}
        <button
          onClick={async () => {
            const f = await pickFiles(true);
            if (f?.length) {
              const imgs = await upload(f, nameHint);
              if (imgs.length) onChange([...value, ...imgs]);
            }
          }}
          className="flex aspect-square flex-col items-center justify-center gap-1.5 rounded-xl border border-dashed border-border-strong text-text-secondary hover:bg-surface-hover hover:text-text"
        >
          {busy ? <Loader2 className="size-6 animate-spin" /> : <ImagePlus className="size-6" />}
          <span className="text-[13.5px] font-medium">Görsel ekle</span>
        </button>
      </div>
      <div>
        <Button variant="ghost" size="sm" onClick={() => setLib(true)}>
          <Images />
          Arşivden ekle
        </Button>
      </div>
      <MediaLibrary open={lib} multiple onOpenChange={setLib} onPick={(imgs) => onChange([...value, ...imgs])} />
    </div>
  );
}
