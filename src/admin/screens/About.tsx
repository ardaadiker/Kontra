import * as React from 'react';
import { ExternalLink } from 'lucide-react';
import * as store from '../lib/store';
import { useStore } from '../lib/store';
import type { AboutBlock, SiteContent } from '../../lib/data';
import { Combobox, Field, LinkButton, PageHeader, PillPicker, Section, SwitchRow, Textarea, TextField } from '../ui';
import { RichText } from '../ui/RichText';
import { ImageField } from '../ui/Media';
import { ListField } from '../ui/List';

type A = SiteContent['about'];

const KINDS: { value: AboutBlock['type']; label: string; hint: string }[] = [
  { value: 'lead', label: 'Giriş paragrafı', hint: 'büyük yazı' },
  { value: 'p', label: 'Paragraf', hint: 'normal' },
  { value: 'pull', label: 'Öne çıkan söz', hint: 'iri' },
  { value: 'ad', label: 'Reklam sözü', hint: 'üstü çizilir' },
  { value: 'statement', label: 'Büyük ifade', hint: 'ekranı kaplar' },
  { value: 'end', label: 'Kapanış', hint: 'düğmeyle' },
];

export default function About() {
  const a = useStore((s) => s.site.about);
  const up = (fn: (a: A) => void) => store.updateSite((s) => fn(s.about));
  const [lang, setLang] = React.useState<'tr' | 'en'>('tr');
  const cfg = store.getConfig();
  const L = a[lang];

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Nedir sayfası"
        description="Kontra'yı anlatan uzun yazı, katkıda bulunanlar ve hoca bilgisi."
        actions={
          <LinkButton href={`${cfg.siteUrl.replace(/\/$/, '')}/nedir/`} target="_blank" rel="noopener" variant="secondary">
            <ExternalLink />
            Sayfayı aç
          </LinkButton>
        }
      />

      <Section title="Sayfa başlığı">
        <TextField label="Başlık" value={a.title} onChange={(v) => up((x) => void (x.title = v))} />
        <Field label="Arama motoru açıklaması" hint="Google'da sayfanın altında görünen kısa açıklama.">
          <Textarea rows={2} value={a.description} onChange={(e) => up((x) => void (x.description = e.target.value))} />
        </Field>
        <ImageField label="Başlığın yanındaki görsel" value={a.image} onChange={(img) => up((x) => void (x.image = img as A['image']))} nameHint="nedir" />
      </Section>

      <Section
        title="Yazı"
        description="Sayfadaki metin bölüm bölüm. Her bölümün görünüşünü soldaki seçiciden değiştirebilirsiniz."
        actions={
          <PillPicker
            value={lang}
            onChange={setLang}
            options={[
              { value: 'tr', label: 'Türkçe' },
              { value: 'en', label: 'English' },
            ]}
          />
        }
      >
        <ListField
          items={L.blocks}
          onChange={(v) => up((x) => void (x[lang].blocks = v))}
          make={(): AboutBlock => ({ type: 'p', text: '' })}
          addLabel="Bölüm ekle"
          render={(b, set) => (
            <div className="flex flex-col gap-2">
              <div className="w-60 max-w-full">
                <Combobox value={b.type} onChange={(v) => set({ ...b, type: v as AboutBlock['type'] })} options={KINDS.map((k) => ({ value: k.value, label: k.label, hint: k.hint }))} />
              </div>
              <RichText value={b.text} onChange={(t) => set({ ...b, text: t })} size={b.type === 'lead' || b.type === 'p' ? 'lg' : 'md'} />
            </div>
          )}
        />
        <TextField label="Sayfa sonundaki düğme" value={L.button} onChange={(v) => up((x) => void (x[lang].button = v))} hint="Çalışmalar sayfasına gider." />
      </Section>

      <Section title="Katkıda bulunanlar" description="Yıllar içinde derse katılan öğrenciler.">
        <TextField label="Başlık" value={a.contributorsTitle} onChange={(v) => up((x) => void (x.contributorsTitle = v))} />
        <RichText label="Açıklama" value={a.contributorsText} onChange={(v) => up((x) => void (x.contributorsText = v))} />
        <Field label={`İsimler (${a.contributors.filter(Boolean).length})`} hint="Her satıra bir isim yazın.">
          <Textarea rows={10} value={a.contributors.join('\n')} onChange={(e) => up((x) => void (x.contributors = e.target.value.split('\n')))} onBlur={() => up((x) => void (x.contributors = x.contributors.map((n) => n.trim()).filter(Boolean)))} />
        </Field>
      </Section>

      <Section title="Hoca" description="Sayfanın sonunda hocayı tanıtan bölüm.">
        <SwitchRow label="Sayfada göster" checked={a.teacher.show} onChange={(v) => up((x) => void (x.teacher.show = v))} />
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField label="Üst küçük yazı" value={a.teacher.kicker} onChange={(v) => up((x) => void (x.teacher.kicker = v))} />
          <TextField label="Ad soyad" value={a.teacher.name} onChange={(v) => up((x) => void (x.teacher.name = v))} />
        </div>
        <ListField
          label="Tanıtım paragrafları"
          items={a.teacher.bio}
          onChange={(v) => up((x) => void (x.teacher.bio = v))}
          make={() => ''}
          addLabel="Paragraf ekle"
          render={(t, set) => <RichText value={t} onChange={set} />}
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField label="Bağlantı yazısı" value={a.teacher.linkLabel} onChange={(v) => up((x) => void (x.teacher.linkLabel = v))} />
          <TextField label="Bağlantı adresi" value={a.teacher.url} onChange={(v) => up((x) => void (x.teacher.url = v))} placeholder="https://" />
        </div>
        <ImageField label="Görsel" value={a.teacher.image} onChange={(img) => up((x) => void (x.teacher.image = img as A['image']))} nameHint="hoca" />
      </Section>
    </div>
  );
}
