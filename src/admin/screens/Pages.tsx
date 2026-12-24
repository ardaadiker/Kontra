import * as store from '../lib/store';
import { useStore } from '../lib/store';
import type { SiteContent } from '../../lib/data';
import { Field, Input, PageHeader, Section, Tabs, TabsContent, TabsList, TabsTrigger, Textarea, TextField } from '../ui';
import { RichText } from '../ui/RichText';
import { ImageField } from '../ui/Media';
import { ListField } from '../ui/List';
import { setQuery, useRoute } from '../lib/router';

const TOKEN_HINT = '{calisma}, {donem}, {ilk}, {son} gibi ifadeler sitede güncel sayıyla değişir.';

type PageKey = 'works' | 'video' | 'gallery';
const PAGE_LABELS: Record<PageKey, { label: string; path: string }> = {
  works: { label: 'Çalışmalar sayfası', path: '/calismalar/' },
  video: { label: 'Video sayfası', path: '/video/' },
  gallery: { label: 'Galeri sayfası', path: '/galeri/' },
};

export default function Pages() {
  const site = useStore((s) => s.site);
  const up = (fn: (s: SiteContent) => void) => store.updateSite(fn);
  const { query } = useRoute();
  const tab = query.get('sekme') || 'basliklar';
  const dirty = (keys: (keyof SiteContent)[]) => useStore((s) => store.isSiteDirty(keys, s));
  const dPages = dirty(['pages']);
  const dMenu = dirty(['menu']);
  const dFooter = dirty(['footer']);
  const dSeo = dirty(['seo']);
  const dot = (on: boolean) => on && <span className="ml-1.5 inline-block size-1.5 rounded-full bg-warning-fg align-middle" aria-label="kaydedilmedi" />;

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Sayfalar ve alt bilgi" description="Sayfa başlıkları, üst menü, sayfanın en altındaki bilgi ve arama motorlarında görünen yazılar." />
      <Tabs value={tab} onValueChange={(v) => setQuery('/sayfalar', { sekme: v === 'basliklar' ? '' : v })}>
        <TabsList>
          <TabsTrigger value="basliklar">Sayfa başlıkları{dot(dPages)}</TabsTrigger>
          <TabsTrigger value="menu">Menü{dot(dMenu)}</TabsTrigger>
          <TabsTrigger value="alt">Alt bilgi{dot(dFooter)}</TabsTrigger>
          <TabsTrigger value="seo">Arama motorları{dot(dSeo)}</TabsTrigger>
        </TabsList>

        <TabsContent value="basliklar" className="flex flex-col gap-6">
          {(Object.keys(PAGE_LABELS) as PageKey[]).map((k) => {
            const p = site.pages[k] as SiteContent['pages']['works'];
            return (
              <Section key={k} title={PAGE_LABELS[k].label} description={`Adresi: ${PAGE_LABELS[k].path}`}>
                <TextField label="Başlık" value={p.title} onChange={(v) => up((s) => void ((s.pages[k] as typeof p).title = v))} />
                <RichText label="Giriş yazısı" tokens hint={TOKEN_HINT} value={p.lead} onChange={(v) => up((s) => void ((s.pages[k] as typeof p).lead = v))} />
                {k === 'works' && <TextField label="Arama kutusundaki ipucu" value={p.search} onChange={(v) => up((s) => void (s.pages.works.search = v))} />}
                <Field label="Arama motoru açıklaması" hint={TOKEN_HINT}>
                  <Textarea rows={2} value={p.description} onChange={(e) => up((s) => void ((s.pages[k] as typeof p).description = e.target.value))} />
                </Field>
              </Section>
            );
          })}
          <Section title="Bulunamadı sayfası" description="Yanlış bir adres açıldığında görünen sayfa.">
            <RichText label="Başlık" multiline={false} value={site.pages.notFound.title} onChange={(v) => up((s) => void (s.pages.notFound.title = v))} />
            <RichText label="Metin" value={site.pages.notFound.text} onChange={(v) => up((s) => void (s.pages.notFound.text = v))} />
          </Section>
        </TabsContent>

        <TabsContent value="menu" className="flex flex-col gap-6">
          <Section title="Menüdeki adlar" description="Her sayfanın üstünde duran dört bağlantı.">
            <div className="grid gap-4 sm:grid-cols-2">
              <TextField label="Nedir" value={site.menu.about} onChange={(v) => up((s) => void (s.menu.about = v))} />
              <TextField label="Çalışmalar" value={site.menu.works} onChange={(v) => up((s) => void (s.menu.works = v))} />
              <TextField label="Video" value={site.menu.video} onChange={(v) => up((s) => void (s.menu.video = v))} />
              <TextField label="Galeri" value={site.menu.gallery} onChange={(v) => up((s) => void (s.menu.gallery = v))} />
            </div>
          </Section>
        </TabsContent>

        <TabsContent value="alt" className="flex flex-col gap-6">
          <Section title="Alt bilgi" description="Her sayfanın en altında görünen bölüm.">
            <RichText label="Büyük cümle" value={site.footer.statement} onChange={(v) => up((s) => void (s.footer.statement = v))} hint="Üstü çizili sözcük kırmızı çizgiyle çizilir." />
            <TextField label="Küçük yazı" value={site.footer.note} onChange={(v) => up((s) => void (s.footer.note = v))} hint="Bağlantıların solunda durur." />
            <ListField
              label="Bağlantılar"
              items={site.footer.links}
              onChange={(v) => up((s) => void (s.footer.links = v))}
              make={() => ({ label: '', url: '' })}
              addLabel="Bağlantı ekle"
              render={(l, set) => (
                <div className="grid gap-2 sm:grid-cols-2">
                  <Input value={l.label} onChange={(e) => set({ ...l, label: e.target.value })} placeholder="Görünen yazı" />
                  <Input value={l.url} onChange={(e) => set({ ...l, url: e.target.value })} placeholder="https://" />
                </div>
              )}
            />
          </Section>
        </TabsContent>

        <TabsContent value="seo" className="flex flex-col gap-6">
          <Section title="Arama motorları ve paylaşım" description="Google'da ve sosyal medyada paylaşıldığında görünen bilgiler.">
            <TextField label="Site başlığı" value={site.seo.title} onChange={(v) => up((s) => void (s.seo.title = v))} hint="Ana sayfanın tarayıcı sekmesindeki adı." />
            <TextField label="Diğer sayfaların sonuna eklenen" value={site.seo.titleSuffix} onChange={(v) => up((s) => void (s.seo.titleSuffix = v))} hint={'Örnek: "Çalışmalar' + site.seo.titleSuffix + '"'} />
            <Field label="Site açıklaması">
              <Textarea rows={3} value={site.seo.description} onChange={(e) => up((s) => void (s.seo.description = e.target.value))} />
            </Field>
            <ImageField label="Paylaşım görseli" hint="Bağlantı WhatsApp ya da sosyal medyada paylaşılınca görünen görsel." value={site.seo.image} onChange={(img) => up((s) => void (s.seo.image = img as SiteContent['seo']['image']))} nameHint="paylasim" />
          </Section>
        </TabsContent>
      </Tabs>
    </div>
  );
}
