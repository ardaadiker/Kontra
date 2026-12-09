# kontra

İstanbul Bilgi Üniversitesi TVJ 291–292 **Kontra: Social Spots for Television** dersinin arşiv sitesi.
Eski WordPress sitesinin (kontratvrp.wordpress.com) yerine, WordPress'e bağlı olmayan, baştan yazılmış statik bir site.

- 83 çalışma, 11 dönem (2012–2025), 65 video, 116 görsel
- Tasarım dili ethemozguven.com ile uyumlu: beyaz zemin, siyah Josefin Sans, küçük harfli menü, aynalı "k" logosu
- Fikir: **antireklam**. Reklam sloganları kırmızı bir çizgiyle üstü çiziliyor, yerine kontra'nın cevabı geliyor

## Teknoloji

| | |
|---|---|
| Site | [Astro](https://astro.build) (statik HTML, sunucu ya da veritabanı yok) |
| Animasyon | GSAP (ScrollTrigger, SplitText, Flip) + Lenis (yumuşak kaydırma) |
| Sayfa geçişleri | Tarayıcının kendi View Transitions özelliği |
| Yazı tipi | Josefin Sans (siteyle birlikte gelir, Türkçe karakter destekli) |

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

`dist-offline/` klasörü çıkar; içindeki `index.html` çift tıklanınca tüm site animasyonlarıyla çalışır. Bu kopya herhangi bir sunucuya da olduğu gibi yüklenebilir.

## Klasörler

```
data/raw/            WordPress'ten alınan ham içerik (yazılar, sayfalar): asıl kaynak
scripts/import-wp.mjs içeriği temizleyip src/data/*.json ve public/media/ üretir
scripts/offline.mjs  dist/'ten çift tıklayınca açılan dist-offline/ kopyasını üretir
src/data/            sitenin okuduğu JSON (çalışmalar, dönemler, videolar)
src/pages/           sayfalar: ana sayfa, nedir, çalışmalar, dönemler, video, galeri, 404
src/components/      başlık, alt bilgi, çalışma kartı
src/scripts/         animasyonlar (core, main, home, lightbox)
src/styles/global.css tasarım sistemi (renkler, yazı ölçüleri, bileşenler)
public/media/        çalışmaların görselleri (webp)
```

## İçerik

İçerik `src/data/works.json` dosyasında. Yeni bir çalışma eklemek için bu dosyaya bir kayıt eklemek, görselini `public/media/` altına koymak yeterli.

Eski WordPress sitesi yayında kaldığı sürece içerik oradan yeniden çekilebilir:

```bash
npm run import -- --fetch
```

`--fetch` olmadan çalıştırılırsa `data/raw/` içindeki kayıtlı kopyadan üretir (internet gerekmez).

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
