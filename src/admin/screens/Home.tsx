import { ExternalLink } from 'lucide-react';
import * as store from '../lib/store';
import { useStore } from '../lib/store';
import type { SiteContent } from '../../lib/data';
import { cn } from '../lib/cn';
import { Input, LinkButton, PageHeader, Section, SwitchRow, TextField } from '../ui';
import { RichText } from '../ui/RichText';
import { ImageField } from '../ui/Media';
import { ListField } from '../ui/List';

type H = SiteContent['home'];
const TOKEN_HINT = '{calisma}, {video}, {ilk} gibi ifadeler sitede güncel sayıyla değişir.';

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
        description="Ana sayfa bilerek sade: bir söz, yıllar ve kısa bir tanım. Bölümler sitedeki sırasıyla."
        actions={
          <LinkButton href={cfg.siteUrl} target="_blank" rel="noopener" variant="secondary">
            <ExternalLink />
            Ana sayfayı aç
          </LinkButton>
        }
      />

      <Section title="Açılış" description="Sayfanın en üstü. Her zaman görünür.">
        <ListField
          label="Sözler"
          hint="Önce reklamın sözü yazılır, kırmızı çizgiyle üstü çizilir, sonra Kontra'nın cevabı gelir. Ziyaretçi her gelişinde sıradaki sözü görür; sözün üstüne tıklayınca bir sonrakine geçer."
          items={h.slogans}
          onChange={(v) => up((x) => void (x.slogans = v))}
          make={() => ({ ad: '', answer: '' })}
          addLabel="Söz ekle"
          render={(it, set) => (
            <div className="grid gap-2 sm:grid-cols-2">
              <Input value={it.ad} onChange={(e) => set({ ...it, ad: e.target.value })} placeholder="Reklamın sözü (üstü çizilir)" className="line-through decoration-kontra decoration-2" />
              <Input value={it.answer} onChange={(e) => set({ ...it, answer: e.target.value })} placeholder="Kontra'nın cevabı" />
            </div>
          )}
        />
        <RichText label="Giriş paragrafı" hint={TOKEN_HINT} tokens value={h.lead} onChange={(v) => up((x) => void (x.lead = v))} />
        <ImageField label="Görsel" hint="Ana sayfadaki tek görsel. Kaldırırsanız sayfa yalnızca yazıyla açılır." value={h.heroImage} onChange={(img) => up((x) => void (x.heroImage = img as H['heroImage']))} nameHint="ana-sayfa" />
      </Section>

      <Section title="Yıllar" description="Yılların listesi. Her yıl, çalışmalar sayfasında o yılın başına götürür; yıllar çalışmalardan otomatik gelir.">
        {show('years')}
        <div className={hiddenCls('years')}>
          <TextField label="Başlık" value={h.years.title} onChange={(v) => up((x) => void (x.years.title = v))} />
        </div>
      </Section>

      <Section title="Tanım" description="Kontra'nın ne olduğunu anlatan kısa paragraf.">
        {show('define')}
        <div className={hiddenCls('define')}>
          <RichText label="Paragraf" size="lg" value={h.define.text} onChange={(v) => up((x) => void (x.define.text = v))} />
          <TextField label="Devamını oku bağlantısı" value={h.define.more} onChange={(v) => up((x) => void (x.define.more = v))} hint="Nedir sayfasına gider." />
        </div>
      </Section>
    </div>
  );
}
