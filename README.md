# kontra

İstanbul Bilgi Üniversitesi TVJ 291–292 **Kontra: Social Spots for Television** dersinin arşiv sitesi.
Eski WordPress sitesinin (kontratvrp.wordpress.com) yerine, WordPress'e bağlı olmayan, baştan yazılmış statik bir site.

- 83 çalışma, 11 dönem (2012–2025), 65 video, 116 görsel
- Tasarım dili ethemozguven.com ile uyumlu: beyaz zemin, ince Josefin Sans, küçük harfler, bol boşluk. Tek renk var: reklam sözünün üstünü çizen kırmızı
- Çalışmalar tek sayfada, yıl yıl: solda hep görünen yıllar, başlıkta ve metnin içinde arama, video / görsel / yazı süzgeci
- Fikir: **antireklam**. Reklam sloganları kırmızı bir çizgiyle üstü çiziliyor, yerine kontra'nın cevabı geliyor

## Teknoloji

| | |
|---|---|
| Site | [Astro](https://astro.build) (statik HTML, sunucu ya da veritabanı yok) |
| Hareket | Kütüphane yok; CSS geçişleri ve küçük betikler |
| Sayfa geçişleri | Tarayıcının kendi View Transitions özelliği |
| Yazı tipi | Josefin Sans (siteyle birlikte gelir, Türkçe karakter destekli) |
| Yönetim paneli | `/admin`: React + Tailwind, sunucusuz; kayıtları doğrudan GitHub'a yazar |

Hareket azaltma ayarı (`prefers-reduced-motion`) açık olan ziyaretçiler animasyonsuz, tamamen okunur bir site görür.

## Çalıştırma

Node.js 22.12 veya üstü gerekir.

```bash
npm install
```

```bash
npm run dev
```

Tarayıcıda http://localhost:4321 açılır.

```bash
npm run build
```

Yayına hazır site `dist/` klasörüne çıkar. `npm run preview` ile kontrol edilebilir.

`dist/` içindeki `index.html` dosyaya çift tıklanarak açılmaz: site bir sunucudan yayınlanmak için yazıldı, tarayıcı dosyadan açılan sayfada yazı tiplerini, stilleri ve betikleri yüklemez. Sunucusuz göstermek (ör. zip olarak göndermek) için:

```bash
npm run build:offline
```

`dist-offline/` klasörü çıkar; içindeki `index.html` çift tıklanınca tüm site çalışır. Bu kopya herhangi bir sunucuya da olduğu gibi yüklenebilir.

## Yönetim paneli

Sitenin her yazısı, görseli ve bölümü **https://ardaadiker.github.io/Kontra/admin/** adresindeki panelden değiştirilir. Kod bilmek gerekmez.

| Ekran | Ne yapılır |
|---|---|
| Genel bakış | Kısayollar, sayılar, kapaksız ya da taslak çalışmalar, son kayıtlar |
| Çalışmalar | Arama, yıl/tür/durum süzgeci; yeni çalışma; metin, görsel, galeri, video, kapak, tarih, dönem, dil; taslak / yayında / arşiv |
| Yıllar | Her yıla kısa not (çalışmalar sayfasında yılın altında görünür) |
| Ana sayfa | Üstü çizilen sözler, giriş yazısı, görsel, yıllar ve tanım bölümü |
| Nedir sayfası | Türkçe ve İngilizce metin, katkıda bulunanlar, hoca bölümü |
| Sayfalar ve alt bilgi | Sayfa başlıkları, menü adları, alt bilgi, 404 sayfası, arama motoru bilgileri |
| Ayarlar | GitHub bağlantısı |

Nasıl çalışır: panel bir sunucu kullanmaz. "Kaydet ve yayınla"ya basınca değişiklikler (ve yüklenen görseller) tek bir commit olarak bu depoya yazılır; `yayınla` iş akışı siteyi 1–2 dakikada yeniden kurar. Panel yayının bittiğini kendisi gösterir. Her kayıt git geçmişinde durduğu için yanlış bir değişiklik her zaman geri alınabilir.

- Görseller tarayıcıda küçültülür (en çok 1800 px webp + 720 px küçük kopya) ve `public/media/uploads/YIL/AY/` altına yazılır.
- Video için Vimeo ya da YouTube bağlantısı yapıştırmak yeter; başlık ve kapak yayın sırasında `scripts/video-meta.mjs` ile alınır.
- Biçimli metin kutusunda kalın, italik, kırmızı üstü çizili ve bağlantı düğmeleri var; "Güncel sayı ekle" metne `{calisma}` gibi her zaman güncel kalan sayılar koyar.
- Kaydedilmemiş değişiklikler tarayıcıda ayrıca saklanır; sayfa kapanırsa panel geri getirmeyi önerir.
- Başka bir yerde aynı anda kayıt yapılmışsa panel üzerine yazmadan önce uyarır.

### Bağlantı (bir kez)

Panel bağlantı kurulmadan da açılır ("önizleme modu": her şey denenebilir, kaydedilemez). Kayıt için hocanın kullanacağı tarayıcıda bir kez:

1. GitHub > Settings > Developer settings > [Fine-grained tokens](https://github.com/settings/personal-access-tokens/new)
2. Repository access: **Only select repositories** → `ardaadiker/Kontra`
3. Permissions: **Contents: Read and write**, **Actions: Read-only**
4. Oluşan `github_pat_…` anahtarını panelde **Ayarlar** sayfasına yapıştırıp **Bağlan**.

Anahtar yalnızca o tarayıcının `localStorage`'ında durur, depoya ya da siteye hiçbir zaman yazılmaz. Bilgisayar değişirse yeniden girilir; anahtar sızarsa GitHub'dan silinip yenisi oluşturulur.

## Klasörler

```
src/data/works.json    çalışmalar (panelin yazdığı ham kayıtlar: başlık, tarih, durum, içerik blokları)
src/data/site.json     sitedeki bütün diğer yazılar ve ayarlar (ana sayfa, nedir, menü, alt bilgi, SEO)
src/data/videos.json   video başlık/süre/kapak önbelleği (scripts/video-meta.mjs doldurur)
src/lib/content.ts     içerik modeli: bloklardan HTML, özet, tür, kapak ve dönem hesapları
src/lib/text.ts        kısa metin biçimleri (**kalın**, *italik*, ~~çizili~~, [bağlantı](adres)) ve {sayı} ifadeleri
src/admin/             yönetim paneli (ekranlar, bileşenler, GitHub katmanı)
src/pages/admin/       panelin sayfası ve önizleme verisi
src/pages/             site sayfaları: ana sayfa, nedir, çalışmalar, dönemler, video, galeri, 404
src/components/        başlık, alt bilgi, çalışma kartı
src/scripts/           animasyonlar (core, main, home, lightbox)
src/styles/global.css  sitenin tasarım sistemi
scripts/video-meta.mjs yeni videoların bilgilerini ve kapaklarını getirir (yayında otomatik çalışır)
scripts/offline.mjs    dist/'ten çift tıklayınca açılan dist-offline/ kopyasını üretir
scripts/legacy-import-wp.mjs  ilk aktarımda WordPress'ten içerik çeken betik (artık kullanılmıyor)
public/media/          görseller (webp); panelden yüklenenler uploads/ altında
```

## İçerik

İçerik panelden düzenlenir. Elle düzenlemek gerekirse `src/data/works.json` ve `src/data/site.json` okunaklı JSON dosyalarıdır; site derlenirken bloklardan HTML, özet, okuma süresi, türler ve dönem özetleri otomatik hesaplanır. Yalnızca durumu `yayinda` olan çalışmalar siteye girer.

Bilinen eksikler (eski sitede de çalışmıyor):

- 2012 dönemindeki 16 görsel Photobucket'ta barındırılıyormuş, artık erişilemiyor.
- 4 YouTube videosunun kapak görseli alınamadı (büyük olasılıkla kaldırılmış ya da gizlenmiş). Oynatıcıları sayfada duruyor; video YouTube'da yoksa oynatıcı "kullanılamıyor" der.

## Yayınlama

Site tamamen statik olduğu için herhangi bir statik barındırma hizmetinde çalışır.

**Netlify (en kolayı):** `npm run build` sonrası `dist/` klasörünü https://app.netlify.com/drop adresine sürükleyip bırakın. Ya da depoyu bağlayın: build komutu `npm run build`, yayın klasörü `dist`.

**Vercel / Cloudflare Pages:** Depoyu bağlayın; Astro otomatik tanınır.

**GitHub Pages:** Depo ayarlarında Pages kaynağını "GitHub Actions" yapın. `.github/workflows/deploy.yml` her `main` gönderiminde siteyi kurar ve yayınlar. Site `kullanici.github.io/depo-adi/` gibi bir alt klasörde açılacağı için iş akışı `BASE_PATH` ve `SITE_URL` değerlerini kendisi ayarlar.

Kendi alan adı kullanılacaksa (ör. `kontra.ethemozguven.com`), build sırasında:

```bash
SITE_URL=https://kontra.ethemozguven.com npm run build
```

Alt klasörde yayınlanacaksa `BASE_PATH=/klasor-adi` de verilir.

## Kaynaklar

- Türkçe manifesto: eski sitenin ana sayfası (birkaç yazım hatası düzeltildi: "BP, Shell, Facebook", "Belo Horizonte", "tanımlamak")
- İngilizce metin, katkıda bulunanlar ve Ethem Özgüven'in özgeçmişi: ethemozguven.com
- Spotların ve kampanyaların tüm hakları kamuya devredilmiştir.
