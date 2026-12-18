import * as React from 'react';
import { ExternalLink, Plus } from 'lucide-react';
import * as store from '../lib/store';
import { useStore } from '../lib/store';
import { allVideoOptions } from '../lib/derive';
import type { SiteContent } from '../../lib/data';
import { cn } from '../lib/cn';
import { Badge, Button, Combobox, Field, Input, Textarea, LinkButton, PageHeader, Section, Segmented, SwitchRow, TextField } from '../ui';
import { RichText } from '../ui/RichText';
import { ImageField } from '../ui/Media';
import { ListField, StringList } from '../ui/List';

type H = SiteContent['home'];
const TOKEN_HINT = '{calisma}, {video}, {ilk} gibi ifadeler sitede güncel sayıyla değişir.';

const PARTS: { id: string; label: string; show?: keyof H['show'] }[] = [
  { id: 'giris', label: 'Giriş' },
  { id: 'kayan', label: 'Kayan yazı', show: 'marquee' },
  { id: 'manifesto', label: 'Manifesto', show: 'manifesto' },
  { id: 'cumle', label: 'Büyük cümle', show: 'statement' },
  { id: 'tanim', label: 'Tanım ve sayılar', show: 'define' },
  { id: 'donemler', label: 'Dönemler şeridi', show: 'years' },
  { id: 'spotlar', label: 'Spotlar', show: 'spots' },
  { id: 'galeri', label: 'Galeri', show: 'gallery' },
  { id: 'katil', label: 'Katıl', show: 'join' },
];

export default function Home() {
  const h = useStore((s) => s.site.home);
  const up = (fn: (h: H) => void) => store.updateSite((s) => fn(s.home));
  const cfg = store.getConfig();
  const show = (k: keyof H['show']) => (
    <SwitchRow label="Ana sayfada göster" description={h.show[k] ? 'Bu bölüm sitede görünüyor.' : 'Bu bölüm gizli; yazılar silinmez, istediğinizde yeniden açabilirsiniz.'} checked={h.show[k]} onChange={(v) => up((x) => void (x.show[k] = v))} />
  );
  const hiddenCls = (k: keyof H['show']) => cn('flex flex-col gap-5 transition-opacity', !h.show[k] && 'opacity-50');

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Ana sayfa"
        description="Ana sayfadaki bütün yazılar ve görseller, sitedeki sırasıyla. İstemediğiniz bölümü kapatabilirsiniz."
        actions={
          <LinkButton href={cfg.siteUrl} target="_blank" rel="noopener" variant="secondary">
            <ExternalLink />
            Ana sayfayı aç
          </LinkButton>
        }
      />

      <nav aria-label="Bölümler" className="sticky top-[76px] z-10 -mx-1 flex gap-1.5 overflow-x-auto px-1 py-1 [scrollbar-width:none]">
        {PARTS.map((p) => (
          <a
            key={p.id}
            href={`#bolum-${p.id}`}
            onClick={(e) => {
              e.preventDefault();
              document.getElementById(`bolum-${p.id}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }}
            className={cn('flex h-9 shrink-0 items-center gap-1.5 rounded-full border border-border bg-surface px-3.5 text-[13.5px] font-medium shadow-sm hover:bg-surface-hover', p.show && !h.show[p.show] && 'text-text-muted line-through decoration-text-muted/60')}
          >
            {p.label}
          </a>
        ))}
      </nav>

      <Section id="bolum-giris" title="Giriş" description="Sayfanın en üstü: büyük kontra yazısı, değişen sloganlar ve görsel. Bu bölüm her zaman görünür.">
        <RichText label="Üst küçük yazı" value={h.kicker} onChange={(v) => up((x) => void (x.kicker = v))} />
        <ListField
          label="Değişen sloganlar"
          hint="Önce reklamın sözü yazılır, kırmızı çizgiyle üstü çizilir, sonra Kontra'nın cevabı gelir."
          items={h.slogans}
          onChange={(v) => up((x) => void (x.slogans = v))}
          make={() => ({ ad: '', answer: '' })}
          addLabel="Slogan ekle"
          render={(it, set) => (
            <div className="grid gap-2 sm:grid-cols-2">
              <Input value={it.ad} onChange={(e) => set({ ...it, ad: e.target.value })} placeholder="Reklamın sözü (üstü çizilir)" className="line-through decoration-kontra decoration-2" />
              <Input value={it.answer} onChange={(e) => set({ ...it, answer: e.target.value })} placeholder="Kontra'nın cevabı" />
            </div>
          )}
        />
        <RichText label="Giriş paragrafı" hint={TOKEN_HINT} tokens value={h.lead} onChange={(v) => up((x) => void (x.lead = v))} />
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField label="Birinci düğme" value={h.primaryButton} onChange={(v) => up((x) => void (x.primaryButton = v))} hint="Çalışmalar sayfasına gider." />
          <TextField label="İkinci düğme" value={h.secondaryButton} onChange={(v) => up((x) => void (x.secondaryButton = v))} hint="Nedir sayfasına gider." />
        </div>
        <ImageField label="Giriş görseli" value={h.heroImage} onChange={(img) => up((x) => void (x.heroImage = img as H['heroImage']))} nameHint="ana-sayfa" />
      </Section>

      <Section id="bolum-kayan" title="Kayan yazı" description="Sayfa boyunca kayan iki sıra söz: üstteki reklam dili (üstü çizili), alttaki Kontra'nın cevabı.">
        {show('marquee')}
        <div className={hiddenCls('marquee')}>
          <div className="grid gap-5 lg:grid-cols-2">
            <StringList label="Reklamın sözleri (üstü çizili)" items={h.marqueeAds} onChange={(v) => up((x) => void (x.marqueeAds = v))} addLabel="Söz ekle" />
            <StringList label="Kontra'nın cevapları" items={h.marqueeAnswers} onChange={(v) => up((x) => void (x.marqueeAnswers = v))} addLabel="Cevap ekle" />
          </div>
        </div>
      </Section>

      <Section id="bolum-manifesto" title="Manifesto" description="Görselin yanında duran başlık ve kısa metin.">
        {show('manifesto')}
        <div className={hiddenCls('manifesto')}>
          <TextField label="Başlık" value={h.manifesto.title} onChange={(v) => up((x) => void (x.manifesto.title = v))} />
          <Field label="Metin" hint={TOKEN_HINT}>
            <Textarea value={h.manifesto.text} onChange={(e) => up((x) => void (x.manifesto.text = e.target.value))} />
          </Field>
          <StringList label="Üstü çizili reklam sözleri" items={h.manifesto.ads} onChange={(v) => up((x) => void (x.manifesto.ads = v))} addLabel="Söz ekle" />
          <ImageField label="Görsel" value={h.manifesto.image} onChange={(img) => up((x) => void (x.manifesto.image = img as H['heroImage']))} nameHint="manifesto" />
        </div>
      </Section>

      <Section id="bolum-cumle" title="Büyük cümle" description="Ekranı kaplayan cümle: önce reklamın sözü çizilir, sonra cevap üç satırda büyür.">
        {show('statement')}
        <div className={hiddenCls('statement')}>
          <TextField label="Reklamın sözü (üstü çizilir)" value={h.statement.ad} onChange={(v) => up((x) => void (x.statement.ad = v))} />
          <TextField label="Küçük ara söz" value={h.statement.small} onChange={(v) => up((x) => void (x.statement.small = v))} />
          <Field label="Büyük cevap (üç satır)">
            <div className="grid gap-2 sm:grid-cols-3">
              {[0, 1, 2].map((i) => (
                <Input key={i} value={h.statement.lines[i] || ''} placeholder={`${i + 1}. satır`} onChange={(e) => up((x) => void (x.statement.lines[i] = e.target.value))} />
              ))}
            </div>
          </Field>
        </div>
      </Section>

      <Section id="bolum-tanim" title="Tanım ve sayılar" description="Kontra'nın ne olduğunu anlatan büyük paragraf ve altındaki sayaçlar.">
        {show('define')}
        <div className={hiddenCls('define')}>
          <RichText label="Ana paragraf" size="lg" value={h.define.text} onChange={(v) => up((x) => void (x.define.text = v))} />
          <RichText label="Alt paragraf" value={h.define.sub} onChange={(v) => up((x) => void (x.define.sub = v))} />
          <TextField label="Devamını oku bağlantısı" value={h.define.more} onChange={(v) => up((x) => void (x.define.more = v))} hint="Nedir sayfasına gider." />
          <Field label="Sayaçların altındaki yazılar" hint="Sayılar sitede otomatik hesaplanır.">
            <div className="grid gap-2 sm:grid-cols-2">
              <Input value={h.define.figures.works} onChange={(e) => up((x) => void (x.define.figures.works = e.target.value))} placeholder="çalışma" />
              <Input value={h.define.figures.videos} onChange={(e) => up((x) => void (x.define.figures.videos = e.target.value))} placeholder="video" />
              <Input value={h.define.figures.images} onChange={(e) => up((x) => void (x.define.figures.images = e.target.value))} placeholder="görsel" />
              <Input value={h.define.figures.periods} onChange={(e) => up((x) => void (x.define.figures.periods = e.target.value))} placeholder="dönem" />
            </div>
          </Field>
        </div>
      </Section>

      <Section id="bolum-donemler" title="Dönemler şeridi" description="Kaydırdıkça yana akan yıl kartları. Kartlar Dönemler sayfasından otomatik gelir.">
        {show('years')}
        <div className={hiddenCls('years')}>
          <TextField label="Başlık" value={h.years.title} onChange={(v) => up((x) => void (x.years.title = v))} />
          <RichText label="Açıklama" tokens hint={TOKEN_HINT} value={h.years.text} onChange={(v) => up((x) => void (x.years.text = v))} />
          <div className="grid gap-4 sm:grid-cols-2">
            <TextField label="Kaydırma ipucu" value={h.years.hint} onChange={(v) => up((x) => void (x.years.hint = v))} />
            <RichText label="Son kartın yazısı" value={h.years.end} onChange={(v) => up((x) => void (x.years.end = v))} />
          </div>
        </div>
      </Section>

      <Spots h={h} up={up} show={show('spots')} cls={hiddenCls('spots')} />

      <Section id="bolum-galeri" title="Galeri" description="Görsellerin sütunlar halinde aktığı bölüm. Görseller çalışmalardan otomatik seçilir.">
        {show('gallery')}
        <div className={hiddenCls('gallery')}>
          <RichText label="Başlık" multiline={false} value={h.gallery.title} onChange={(v) => up((x) => void (x.gallery.title = v))} />
          <TextField label="Düğme" value={h.gallery.button} onChange={(v) => up((x) => void (x.gallery.button = v))} />
        </div>
      </Section>

      <Section id="bolum-katil" title="Katıl" description="Sayfanın sonundaki çağrı: herkes için yapacak bir iş var.">
        {show('join')}
        <div className={hiddenCls('join')}>
          <TextField label="Başlık" value={h.join.title} onChange={(v) => up((x) => void (x.join.title = v))} />
          <StringList label="Yapılacak işler" items={h.join.tasks} onChange={(v) => up((x) => void (x.join.tasks = v))} addLabel="İş ekle" />
          <RichText label="Metin" value={h.join.text} onChange={(v) => up((x) => void (x.join.text = v))} />
          <RichText label="Ulaşılan ülkeler cümlesi" value={h.join.reach} onChange={(v) => up((x) => void (x.join.reach = v))} />
          <StringList label="Ülkeler" items={h.join.countries} onChange={(v) => up((x) => void (x.join.countries = v))} addLabel="Ülke ekle" />
          <TextField label="Ülkelerden sonra" value={h.join.countriesMore} onChange={(v) => up((x) => void (x.join.countriesMore = v))} />
        </div>
      </Section>
    </div>
  );
}

function Spots({ h, up, show, cls }: { h: H; up: (fn: (h: H) => void) => void; show: React.ReactNode; cls: string }) {
  const options = useStore(allVideoOptions);
  const [pick, setPick] = React.useState('');
  const byKey = new Map(options.map((o) => [o.key, o]));
  const media = (t: string | null) => (t ? store.mediaUrl(t) : '');
  return (
    <Section id="bolum-spotlar" title="Spotlar" description="Ana sayfada öne çıkan videolar.">
      {show}
      <div className={cls}>
        <TextField label="Başlık" value={h.spots.title} onChange={(v) => up((x) => void (x.spots.title = v))} />
        <RichText label="Açıklama" value={h.spots.text} onChange={(v) => up((x) => void (x.spots.text = v))} />
        <TextField label="Düğme" value={h.spots.button} onChange={(v) => up((x) => void (x.spots.button = v))} hint="{video} sitede toplam video sayısıyla değişir." />
        <Field label="Hangi videolar gösterilsin?">
          <Segmented
            value={h.spots.mode}
            onChange={(v) => up((x) => void (x.spots.mode = v))}
            options={[
              { value: 'auto', label: 'Otomatik seç' },
              { value: 'manual', label: 'Kendim seçeyim' },
            ]}
          />
          <p className="px-1 text-help text-text-secondary">{h.spots.mode === 'auto' ? 'Her dönemden kısa, kapaklı bir spot otomatik seçilir.' : 'En çok 9 video seçin; sayı 3’ün katı değilse kalanı otomatik tamamlanır.'}</p>
        </Field>
        {h.spots.mode === 'manual' && (
          <div className="flex flex-col gap-3">
            <ListField
              items={h.spots.picks}
              onChange={(v) => up((x) => void (x.spots.picks = v))}
              make={() => ''}
              hideAdd
              numbered
              render={(k) => {
                const o = byKey.get(k);
                return (
                  <div className="flex items-center gap-3">
                    {o?.thumb ? <img src={media(o.thumb)} alt="" className="h-12 w-20 rounded-lg object-cover" /> : <div className="h-12 w-20 rounded-lg bg-surface-muted" />}
                    <div className="min-w-0">
                      <div className="truncate text-[14.5px] font-medium">{o ? o.title : 'Bulunamadı'}</div>
                      <div className="text-[13px] text-text-secondary">{o ? `${o.work} · ${o.year}` : k}</div>
                    </div>
                  </div>
                );
              }}
            />
            {h.spots.picks.length < 9 && (
              <div className="flex flex-wrap items-center gap-2">
                <div className="min-w-64 flex-1">
                  <Combobox
                    value={pick}
                    onChange={setPick}
                    placeholder="Eklemek için video seçin"
                    searchPlaceholder="Video ya da çalışma adı…"
                    options={options.filter((o) => o.thumb && !h.spots.picks.includes(o.key)).map((o) => ({ value: o.key, label: `${o.title}`, hint: String(o.year) }))}
                  />
                </div>
                <Button variant="secondary" disabled={!pick} onClick={() => (up((x) => void x.spots.picks.push(pick)), setPick(''))}>
                  <Plus />
                  Ekle
                </Button>
              </div>
            )}
            <Badge tone="info" className="w-fit">
              {h.spots.picks.length} / 9 seçildi
            </Badge>
          </div>
        )}
      </div>
    </Section>
  );
}
