import * as React from 'react';
import {
  Archive,
  ArchiveRestore,
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Clapperboard,
  Code2,
  ExternalLink,
  Heading2,
  ImageIcon,
  Images,
  List,
  MoreHorizontal,
  Pilcrow,
  Plus,
  Quote,
  Trash2,
  FileQuestion,
  Lock,
} from 'lucide-react';
import type { Block, Img, WorkSource, WorkStatus } from '../../lib/content';
import { parseVideoUrl, slugify } from '../../lib/content';
import * as store from '../lib/store';
import { useStore } from '../lib/store';
import { useDerived } from '../lib/derive';
import { go } from '../lib/router';
import { formatDate } from '../lib/tr';
import { Badge, Button, Card, Combobox, EmptyState, Field, Input, LinkButton, MenuItem, Notice, PillPicker, Popover, PopoverContent, PopoverTrigger, Segmented, Textarea, Tip, useConfirm, useToast } from '../ui';
import { RichText } from '../ui/RichText';
import { GalleryField, ImageField, Thumb } from '../ui/Media';
import { STATUS } from './WorksList';

// ---------------------------------------------------------------- yeni çalışma
export function newWork(existing: WorkSource[]): WorkSource {
  const today = new Date();
  const iso = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
  let slug = `yeni-calisma-${Math.random().toString(36).slice(2, 6)}`;
  while (existing.some((w) => w.slug === slug)) slug += '1';
  return { slug, title: '', date: iso, year: today.getFullYear(), lang: 'tr', status: 'taslak', cover: null, excerpt: '', blocks: [{ type: 'p', html: '' }], wpUrl: null };
}

const BLOCKS: { type: Block['type']; label: string; icon: React.ReactNode; help: string }[] = [
  { type: 'p', label: 'Paragraf', icon: <Pilcrow />, help: 'Düz yazı' },
  { type: 'h', label: 'Ara başlık', icon: <Heading2 />, help: 'Yazıyı bölümlere ayırır' },
  { type: 'image', label: 'Görsel', icon: <ImageIcon />, help: 'Tek bir fotoğraf ya da afiş' },
  { type: 'gallery', label: 'Galeri', icon: <Images />, help: 'Birden çok görsel yan yana' },
  { type: 'video', label: 'Video', icon: <Clapperboard />, help: 'Vimeo ya da YouTube bağlantısı' },
  { type: 'list', label: 'Liste', icon: <List />, help: 'Maddeler halinde' },
  { type: 'quote', label: 'Alıntı', icon: <Quote />, help: 'Öne çıkan söz' },
];

function makeBlock(t: Block['type']): Block {
  switch (t) {
    case 'p':
      return { type: 'p', html: '' };
    case 'h':
      return { type: 'h', text: '' };
    case 'list':
      return { type: 'list', items: [''] };
    case 'quote':
      return { type: 'quote', html: '' };
    case 'image':
      return { type: 'image', image: null as unknown as Img };
    case 'gallery':
      return { type: 'gallery', images: [] };
    case 'video':
      return { type: 'video', provider: 'vimeo', id: '' };
    default:
      return { type: 'html', html: '' };
  }
}

// ---------------------------------------------------------------- ekran
export default function WorkEdit({ slug }: { slug: string }) {
  const work = useStore((s) => s.works.find((w) => w.slug === slug));
  const isNew = useStore((s) => !s.savedWorks.has(slug));
  const dirty = useStore((s) => store.isWorkDirty(slug, s));
  const d = useDerived();
  const confirm = useConfirm();
  const toast = useToast();
  const cfg = store.getConfig();

  if (!work) {
    return (
      <Card>
        <EmptyState icon={<FileQuestion />} title="Bu çalışma bulunamadı" description="Adresi değişmiş ya da kaldırılmış olabilir." action={<LinkButton href="#/calismalar" variant="secondary" size="sm">Çalışmalara dön</LinkButton>} />
      </Card>
    );
  }
  const derived = d.bySlug.get(slug);
  const up = (fn: (w: WorkSource) => void) => store.updateWork(slug, fn);
  const setStatus = (st: WorkStatus) => up((w) => void (w.status = st));

  const archive = async () => {
    const ok = await confirm({ title: `"${work.title || 'Adsız çalışma'}" arşivlensin mi?`, description: 'Çalışma siteden kalkar ama silinmez. Çalışmalar > Arşiv bölümünden istediğiniz zaman geri yükleyebilirsiniz.', confirm: 'Arşivle', tone: 'danger' });
    if (ok) {
      setStatus('arsiv');
      toast({ tone: 'info', text: 'Arşivlendi. Kaydedince siteden kalkacak.', action: { label: 'Geri al', run: () => setStatus(work.status) } });
    }
  };

  const throwAway = async () => {
    const ok = await confirm({ title: 'Bu yeni çalışma atılsın mı?', description: 'Henüz kaydedilmemiş olduğu için tamamen silinecek.', confirm: 'At', tone: 'danger' });
    if (ok) {
      store.discardNewWork(slug);
      go('#/calismalar');
    }
  };

  const liveUrl = `${cfg.siteUrl.replace(/\/$/, '')}/calismalar/${slug}/`;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-3">
        <a href="#/calismalar" className="inline-flex w-fit items-center gap-1.5 rounded-full py-1 pr-3 text-[14.5px] text-text-secondary hover:text-text">
          <ArrowLeft className="size-4" />
          Çalışmalara dön
        </a>
        <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-3">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-[26px] leading-tight font-semibold break-words sm:text-[30px]">{work.title || (isNew ? 'Yeni çalışma' : 'Adsız çalışma')}</h1>
              {dirty && (
                <Badge tone="warning">
                  <span className="size-1.5 rounded-full bg-warning-fg" />
                  Kaydedilmedi
                </Badge>
              )}
            </div>
            <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[14.5px] text-text-secondary">
              <Badge tone={STATUS[work.status].tone}>{STATUS[work.status].label}</Badge>
              <span>kontra {work.year}</span>
              <span aria-hidden>·</span>
              <span>{formatDate(work.date)}</span>
              {derived && derived.words > 0 && (
                <>
                  <span aria-hidden>·</span>
                  <span>{derived.words} sözcük</span>
                </>
              )}
            </div>
          </div>
          <div className="flex items-center gap-2">
            {!isNew && work.status === 'yayinda' && (
              <LinkButton href={liveUrl} target="_blank" rel="noopener" variant="secondary">
                <ExternalLink />
                Sitede gör
              </LinkButton>
            )}
            <Popover>
              <PopoverTrigger asChild>
                <Button variant="secondary" size="icon" aria-label="Diğer işlemler">
                  <MoreHorizontal />
                </Button>
              </PopoverTrigger>
              <PopoverContent align="end" className="w-60">
                {work.status !== 'yayinda' && (
                  <MenuItem icon={<ArchiveRestore />} onClick={() => setStatus('yayinda')}>
                    Yayına al
                  </MenuItem>
                )}
                {work.status !== 'taslak' && (
                  <MenuItem icon={<Lock />} onClick={() => setStatus('taslak')}>
                    Taslağa al (gizle)
                  </MenuItem>
                )}
                {isNew ? (
                  <MenuItem icon={<Trash2 />} tone="danger" onClick={throwAway}>
                    Bu yeni çalışmayı at
                  </MenuItem>
                ) : work.status !== 'arsiv' ? (
                  <MenuItem icon={<Archive />} tone="danger" onClick={archive}>
                    Arşivle
                  </MenuItem>
                ) : null}
              </PopoverContent>
            </Popover>
          </div>
        </div>
      </div>

      {work.status === 'arsiv' && (
        <Notice tone="neutral" icon={<Archive />} title="Bu çalışma arşivde" action={<Button variant="secondary" size="sm" onClick={() => setStatus('yayinda')}>Geri yükle</Button>}>
          Sitede görünmüyor. Geri yüklerseniz kaydettikten sonra yeniden yayına girer.
        </Notice>
      )}

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="flex min-w-0 flex-col gap-6">
          <Card className="p-6">
            <Field label="Başlık" hint="Sitede büyük harflerle değil, burada yazdığınız gibi görünür.">
              <Input value={work.title} onChange={(e) => up((w) => void (w.title = e.target.value))} placeholder="Çalışmanın adı" className="h-12 text-[18px] font-medium" autoFocus={isNew} />
            </Field>
          </Card>

          <Card className="p-6">
            <div className="mb-5">
              <h2 className="text-[17px] font-semibold">İçerik</h2>
              <p className="mt-1 text-help text-text-secondary">Yazıyı, görselleri ve videoları sırayla ekleyin. Okları kullanarak yerlerini değiştirebilirsiniz.</p>
            </div>
            <Blocks slug={slug} blocks={work.blocks} title={work.title} />
          </Card>
        </div>

        <div className="flex min-w-0 flex-col gap-6 lg:sticky lg:top-24">
          <Card className="p-5">
            <h2 className="mb-3 text-[16px] font-semibold">Durum</h2>
            <Segmented
              label="Durum"
              value={work.status}
              onChange={setStatus}
              options={[
                { value: 'yayinda', label: 'Yayında' },
                { value: 'taslak', label: 'Taslak' },
                { value: 'arsiv', label: 'Arşiv' },
              ]}
            />
            <p className="mt-2 px-1 text-help text-text-secondary">{STATUS[work.status].help}</p>
          </Card>

          <Card className="flex flex-col gap-4 p-5">
            <h2 className="text-[16px] font-semibold">Bilgiler</h2>
            <Field label="Yayın tarihi">
              <Input
                type="date"
                value={work.date}
                onChange={(e) =>
                  up((w) => {
                    const v = e.target.value;
                    if (!v) return;
                    if (String(w.year) === w.date.slice(0, 4)) w.year = Number(v.slice(0, 4));
                    w.date = v;
                  })
                }
              />
            </Field>
            <Field label="Dönem" hint="Çalışmanın hangi yılın dersinde yapıldığı.">
              <Combobox
                value={String(work.year)}
                onChange={(v) => up((w) => void (w.year = Number(v)))}
                options={Array.from({ length: new Date().getFullYear() + 2 - 2010 }, (_, i) => {
                  const y = new Date().getFullYear() + 1 - i;
                  return { value: String(y), label: `kontra ${y}` };
                })}
              />
            </Field>
            <Field label="Dil">
              <PillPicker
                value={work.lang}
                onChange={(v) => up((w) => void (w.lang = v))}
                options={[
                  { value: 'tr', label: 'Türkçe' },
                  { value: 'en', label: 'English' },
                ]}
              />
            </Field>
          </Card>

          <Card className="p-5">
            <h2 className="mb-1 text-[16px] font-semibold">Kapak görseli</h2>
            <p className="mb-3 text-help text-text-secondary">Listelerde ve paylaşımlarda görünür. Boş bırakırsanız içerikteki ilk görsel ya da video kapağı kullanılır.</p>
            <ImageField value={work.cover} onChange={(img) => up((w) => void (w.cover = img))} nameHint={work.title || slug} />
            {!work.cover && derived?.cover && (
              <div className="mt-3 flex items-center gap-3 rounded-2xl bg-surface-muted p-2 pr-3">
                <Thumb img={derived.cover} className="h-12 w-[72px] shrink-0 rounded-xl" />
                <span className="text-[13.5px] text-text-secondary">Şu an otomatik olarak bu görsel kullanılıyor.</span>
              </div>
            )}
          </Card>

          <Card className="p-5">
            <h2 className="mb-1 text-[16px] font-semibold">Kısa özet</h2>
            <p className="mb-3 text-help text-text-secondary">Arama motorlarında ve listelerde görünür. Boş bırakırsanız yazının başından alınır.</p>
            <Textarea value={work.excerpt} onChange={(e) => up((w) => void (w.excerpt = e.target.value))} placeholder={derived?.excerpt ? derived.excerpt.slice(0, 140) + '…' : 'Bir iki cümle…'} rows={3} />
          </Card>

          <Advanced work={work} isNew={isNew} />
        </div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- gelişmiş (adres)
function Advanced({ work, isNew }: { work: WorkSource; isNew: boolean }) {
  const [open, setOpen] = React.useState(false);
  const [slug, setSlug] = React.useState(work.slug);
  const works = useStore((s) => s.works);
  React.useEffect(() => setSlug(work.slug), [work.slug]);
  const clean = slugify(slug);
  const taken = clean !== work.slug && works.some((w) => w.slug === clean);
  const suggest = slugify(work.title);
  return (
    <Card className="p-5">
      <button onClick={() => setOpen((o) => !o)} className="flex w-full items-center justify-between text-left" aria-expanded={open}>
        <span className="text-[16px] font-semibold">Gelişmiş</span>
        <span className="text-[13.5px] text-text-secondary">{open ? 'Gizle' : 'Göster'}</span>
      </button>
      {open && (
        <div className="mt-4 flex flex-col gap-3">
          <Field label="Sayfa adresi" hint={isNew ? 'Başlıktan otomatik önerilir. Yalnızca küçük harf, rakam ve tire.' : 'Değiştirirseniz eski bağlantılar çalışmaz. Gerekmedikçe değiştirmeyin.'} error={taken ? 'Bu adres başka bir çalışmada kullanılıyor.' : undefined}>
            <Input value={slug} onChange={(e) => setSlug(e.target.value)} className="font-mono text-[14px]" aria-invalid={taken} />
          </Field>
          <div className="flex flex-wrap gap-2">
            {suggest && suggest !== work.slug && (
              <Button variant="ghost" size="sm" onClick={() => setSlug(suggest)}>
                Başlıktan öner
              </Button>
            )}
            <Button variant="secondary" size="sm" disabled={!clean || clean === work.slug || taken} onClick={() => (store.renameWork(work.slug, clean), go(`#/calismalar/${clean}`))}>
              Adresi uygula
            </Button>
          </div>
          {work.wpUrl && (
            <Field label="Eski WordPress adresi">
              <div className="flex h-11 items-center gap-2 rounded-full bg-surface-muted px-4 text-[13.5px] text-text-secondary">
                <Lock className="size-4 shrink-0 text-text-muted" />
                <span className="truncate">{work.wpUrl}</span>
              </div>
            </Field>
          )}
        </div>
      )}
    </Card>
  );
}

// ---------------------------------------------------------------- bloklar
function AddMenu({ onAdd, children }: { onAdd: (t: Block['type']) => void; children: React.ReactElement }) {
  return (
    <Popover>
      <PopoverTrigger asChild>{children}</PopoverTrigger>
      <PopoverContent className="w-72" align="center">
        {BLOCKS.map((b) => (
          <MenuItem key={b.type} icon={b.icon} hint={b.help} onClick={() => onAdd(b.type)}>
            {b.label}
          </MenuItem>
        ))}
      </PopoverContent>
    </Popover>
  );
}

function Blocks({ slug, blocks, title }: { slug: string; blocks: Block[]; title: string }) {
  const toast = useToast();
  const set = (fn: (b: Block[]) => Block[]) => store.updateWork(slug, (w) => void (w.blocks = fn(w.blocks)));
  const insert = (at: number, t: Block['type']) => set((b) => [...b.slice(0, at), makeBlock(t), ...b.slice(at)]);
  const move = (i: number, d: number) =>
    set((b) => {
      const n = [...b];
      const [x] = n.splice(i, 1);
      n.splice(i + d, 0, x);
      return n;
    });
  const remove = (i: number) => {
    const removed = blocks[i];
    set((b) => b.filter((_, j) => j !== i));
    toast({ tone: 'info', text: 'Bölüm kaldırıldı.', action: { label: 'Geri al', run: () => set((b) => [...b.slice(0, i), removed, ...b.slice(i)]) } });
  };

  return (
    <div className="flex flex-col">
      {blocks.length === 0 && <p className="mb-4 rounded-2xl bg-surface-muted px-4 py-6 text-center text-[14.5px] text-text-secondary">Henüz içerik yok. Aşağıdan bir bölüm ekleyin.</p>}
      {blocks.map((b, i) => (
        <React.Fragment key={i}>
          {i > 0 && (
            <div className="group/add relative flex h-6 items-center justify-center">
              <div className="absolute inset-x-0 top-1/2 h-px bg-transparent transition group-hover/add:bg-border-strong" />
              <AddMenu onAdd={(t) => insert(i, t)}>
                <button aria-label="Araya bölüm ekle" className="relative flex h-7 items-center gap-1 rounded-full border border-border bg-surface px-2.5 text-[12.5px] text-text-secondary opacity-0 shadow-sm transition group-hover/add:opacity-100 focus-visible:opacity-100 data-[state=open]:opacity-100">
                  <Plus className="size-3.5" />
                  araya ekle
                </button>
              </AddMenu>
            </div>
          )}
          <BlockCard
            block={b}
            index={i}
            total={blocks.length}
            title={title}
            onChange={(nb) => set((arr) => arr.map((x, j) => (j === i ? nb : x)))}
            onMove={(dd) => move(i, dd)}
            onRemove={() => remove(i)}
          />
        </React.Fragment>
      ))}
      <div className="mt-5 rounded-2xl border border-dashed border-border-strong p-4">
        <div className="mb-3 text-[14px] font-medium text-text-secondary">Sona ekle</div>
        <div className="flex flex-wrap gap-2">
          {BLOCKS.map((t) => (
            <Button key={t.type} variant="secondary" size="sm" onClick={() => insert(blocks.length, t.type)}>
              {t.icon}
              {t.label}
            </Button>
          ))}
        </div>
      </div>
    </div>
  );
}

function BlockCard({ block, index, total, title, onChange, onMove, onRemove }: { block: Block; index: number; total: number; title: string; onChange: (b: Block) => void; onMove: (d: number) => void; onRemove: () => void }) {
  const meta = BLOCKS.find((b) => b.type === block.type) || { label: 'HTML (gelişmiş)', icon: <Code2 /> };
  return (
    <div className="rounded-2xl border border-hairline bg-surface p-3 transition-shadow focus-within:shadow-card sm:p-4">
      <div className="mb-3 flex items-center gap-2">
        <span className="flex items-center gap-1.5 rounded-full bg-surface-muted px-2.5 py-1 text-[12.5px] font-medium text-text-secondary [&_svg]:size-3.5">
          {meta.icon}
          {meta.label}
        </span>
        <span className="flex-1" />
        <Tip label="Yukarı taşı">
          <Button variant="ghost" size="icon-sm" aria-label="Yukarı taşı" disabled={index === 0} onClick={() => onMove(-1)}>
            <ArrowUp />
          </Button>
        </Tip>
        <Tip label="Aşağı taşı">
          <Button variant="ghost" size="icon-sm" aria-label="Aşağı taşı" disabled={index === total - 1} onClick={() => onMove(1)}>
            <ArrowDown />
          </Button>
        </Tip>
        <Tip label="Bu bölümü kaldır">
          <Button variant="ghost" size="icon-sm" aria-label="Bu bölümü kaldır" className="hover:text-danger-fg" onClick={onRemove}>
            <Trash2 />
          </Button>
        </Tip>
      </div>
      <BlockBody block={block} onChange={onChange} title={title} />
    </div>
  );
}

function BlockBody({ block: b, onChange, title }: { block: Block; onChange: (b: Block) => void; title: string }) {
  switch (b.type) {
    case 'p':
      return <RichText mode="html" value={b.html} onChange={(html) => onChange({ ...b, html })} placeholder="Yazmaya başlayın…" size="lg" />;
    case 'h':
      return <Input value={b.text} onChange={(e) => onChange({ ...b, text: e.target.value })} placeholder="Ara başlık" className="h-12 text-[17px] font-semibold" />;
    case 'quote':
      return <RichText mode="html" value={b.html} onChange={(html) => onChange({ ...b, html })} placeholder="Alıntı metni…" />;
    case 'list':
      return (
        <div className="flex flex-col gap-3">
          <Segmented
            size="sm"
            value={b.ordered ? 'num' : 'dot'}
            onChange={(v) => onChange({ ...b, ordered: v === 'num' || undefined })}
            options={[
              { value: 'dot', label: '• Madde işaretli' },
              { value: 'num', label: '1. Numaralı' },
            ]}
          />
          <RichText
            mode="html"
            value={b.items.join('<br>')}
            onChange={(html) => onChange({ ...b, items: html.split(/<br\s*\/?>/) })}
            placeholder="Her satır bir madde olur. Yeni madde için Enter'a basın."
          />
        </div>
      );
    case 'image':
      return (
        <div className="flex flex-col gap-3">
          <ImageField value={b.image} onChange={(img) => onChange({ ...b, image: img as Img })} allowRemove={false} aspect="aspect-[16/9]" nameHint={title} />
          {b.image?.src && <Input value={b.image.caption || ''} onChange={(e) => onChange({ ...b, image: { ...b.image, caption: e.target.value } })} placeholder="Görsel altı yazısı (isteğe bağlı)" />}
        </div>
      );
    case 'gallery':
      return <GalleryField value={b.images} onChange={(images) => onChange({ ...b, images })} nameHint={title} />;
    case 'video':
      return <VideoBlock block={b} onChange={onChange} />;
    case 'html':
      return (
        <Field hint="Eski siteden gelen özel içerik. Ne olduğundan emin değilseniz dokunmayın.">
          <Textarea value={b.html} onChange={(e) => onChange({ ...b, html: e.target.value })} className="font-mono text-[13px]" rows={5} />
        </Field>
      );
  }
}

function VideoBlock({ block: b, onChange }: { block: Extract<Block, { type: 'video' }>; onChange: (b: Block) => void }) {
  const meta = useStore((s) => (b.id ? s.videos[`${b.provider}:${b.id}`] : undefined));
  const url = b.id ? (b.provider === 'vimeo' ? `https://vimeo.com/${b.id}` : `https://www.youtube.com/watch?v=${b.id}`) : '';
  const [text, setText] = React.useState(url);
  const [vimeo, setVimeo] = React.useState<{ title: string; thumb: string } | null>(null);
  const [broken, setBroken] = React.useState(false);
  React.useEffect(() => setBroken(false), [b.id]);
  React.useEffect(() => setText(url), [url]);
  const parsed = parseVideoUrl(text);
  const bad = text.trim() && !parsed;
  React.useEffect(() => {
    setVimeo(null);
    if (b.provider !== 'vimeo' || !b.id || meta?.thumb) return;
    let off = false;
    fetch(`https://vimeo.com/api/oembed.json?url=https://vimeo.com/${b.id}&width=640`)
      .then((r) => (r.ok ? r.json() : null))
      .then((o) => !off && o && setVimeo({ title: o.title, thumb: o.thumbnail_url }))
      .catch(() => {});
    return () => void (off = true);
  }, [b.provider, b.id, meta]);
  const thumb = meta?.thumb ? store.mediaUrl(meta.thumb.thumb || meta.thumb.src) : b.provider === 'youtube' && b.id ? `https://i.ytimg.com/vi/${b.id}/hqdefault.jpg` : vimeo?.thumb || '';
  const title = meta?.title || vimeo?.title || '';
  return (
    <div className="flex flex-col gap-3">
      <Field label="Video bağlantısı" hint="Vimeo ya da YouTube'da videonun sayfasını açın, adres çubuğundaki bağlantıyı kopyalayıp buraya yapıştırın." error={bad ? 'Bu bağlantı tanınmadı. Vimeo ya da YouTube bağlantısı olmalı.' : undefined}>
        <Input
          value={text}
          aria-invalid={!!bad}
          placeholder="https://vimeo.com/123456789"
          onChange={(e) => {
            setText(e.target.value);
            const p = parseVideoUrl(e.target.value);
            if (p) onChange({ ...b, ...p });
          }}
        />
      </Field>
      {b.id && (
        <div className="flex items-center gap-3 rounded-2xl bg-surface-muted p-2 pr-4">
          {thumb && !broken ? <img src={thumb} alt="" onError={() => setBroken(true)} className="h-16 w-28 shrink-0 rounded-xl object-cover" /> : <div className="flex h-16 w-28 shrink-0 items-center justify-center rounded-xl bg-surface text-text-muted"><Clapperboard className="size-5" /></div>}
          <div className="min-w-0 text-[14px]">
            <div className="truncate font-medium">{title || (b.provider === 'vimeo' ? 'Vimeo videosu' : 'YouTube videosu')}</div>
            <div className="text-[13px] text-text-secondary">{meta ? 'Video bilgileri hazır.' : 'Başlığı ve kapağı, kaydettikten sonra yayında otomatik alınır.'}</div>
          </div>
        </div>
      )}
    </div>
  );
}

