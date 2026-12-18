import * as React from 'react';
import { ChevronDown } from 'lucide-react';
import { Card, Kbd, PageHeader } from '../ui';
import { cn } from '../lib/cn';

const QA: { q: string; a: React.ReactNode }[] = [
  {
    q: 'Yaptığım değişiklik sitede ne zaman görünür?',
    a: (
      <>
        Ekranın altında beliren <b>Kaydet ve yayınla</b> düğmesine bastıktan sonra site kendini yeniden kurar. Bu genellikle <b>1–2 dakika</b> sürer; sağ altta "Site güncelleniyor" yazısı "sitede yayında" olunca sayfayı yenileyerek görebilirsiniz.
      </>
    ),
  },
  {
    q: 'Yeni bir çalışma nasıl eklenir?',
    a: (
      <>
        <b>Çalışmalar</b> sayfasında <b>Yeni çalışma</b> düğmesine basın. Başlığı yazın, içerik bölümüne paragraf, görsel ya da video ekleyin. Sağdaki <b>Durum</b> kutusundan <b>Yayında</b>yı seçip kaydedin. Yeni çalışmalar "Taslak" olarak başlar, yani siz yayına alana kadar sitede görünmez.
      </>
    ),
  },
  {
    q: 'Video nasıl eklenir?',
    a: (
      <>
        Videoyu önce Vimeo ya da YouTube'a yükleyin. Videonun sayfasını açıp tarayıcının adres çubuğundaki bağlantıyı kopyalayın. Çalışmada <b>Video</b> bölümü ekleyip bağlantıyı yapıştırın. Videonun başlığı ve kapak görseli, kaydettikten sonra otomatik alınır.
      </>
    ),
  },
  {
    q: 'Görseller çok büyükse sorun olur mu?',
    a: <>Hayır. Telefondan ya da fotoğraf makinesinden gelen büyük görseller panelde otomatik küçültülür ve sitede hızlı açılacak hale getirilir. JPG, PNG ya da WEBP dosyası seçebilirsiniz; görseli kutunun üstüne sürükleyip bırakmak da olur.</>,
  },
  {
    q: 'Metni kalın, italik ya da üstü çizili nasıl yaparım?',
    a: (
      <>
        Metin kutusunda değiştirmek istediğiniz sözcükleri fareyle seçin, sonra kutunun üstündeki <b>B</b> (kalın), <i>I</i> (italik) ya da <span className="line-through decoration-kontra decoration-2">Üstünü çiz</span> düğmesine basın. Üstü çizili sözcükler sitede Kontra'nın kırmızı çizgisiyle görünür. Bağlantı eklemek için sözcükleri seçip <b>Bağlantı</b>ya basın.
      </>
    ),
  },
  {
    q: '"Güncel sayı ekle" ne işe yarar?',
    a: <>Metne "{'{calisma}'}" gibi bir ifade ekler. Sitede bu ifade her zaman güncel sayıyla (örneğin toplam çalışma sayısıyla) değişir; yeni çalışma ekledikçe metni elle düzeltmeniz gerekmez.</>,
  },
  {
    q: 'Ana sayfadaki bir bölümü kaldırmak istiyorum.',
    a: (
      <>
        <b>Ana sayfa</b> ekranında o bölümün <b>Ana sayfada göster</b> anahtarını kapatın. Yazılar silinmez; anahtarı yeniden açınca bölüm aynen geri gelir.
      </>
    ),
  },
  {
    q: 'Yanlışlıkla bir şeyi değiştirdim ya da sildim.',
    a: (
      <>
        Henüz kaydetmediyseniz alttaki çubukta <b>Vazgeç</b>'e basın; her şey son kaydedilen haline döner. Bir bölümü sildiğinizde çıkan bildirimdeki <b>Geri al</b> da işe yarar. Kaydettikten sonra fark ettiyseniz endişelenmeyin: her kayıt GitHub'da saklanır ve eski haline döndürülebilir.
      </>
    ),
  },
  {
    q: 'Bir çalışmayı siteden kaldırmak istiyorum.',
    a: (
      <>
        Çalışmanın sayfasında sağ üstteki <b>⋯</b> düğmesinden <b>Arşivle</b>'yi seçin. Çalışma siteden kalkar ama silinmez; <b>Çalışmalar &gt; Arşiv</b> bölümünden istediğiniz zaman geri yükleyebilirsiniz.
      </>
    ),
  },
  {
    q: 'Bilgisayar kapanırsa yazdıklarım kaybolur mu?',
    a: <>Panel kaydedilmemiş değişiklikleri bu tarayıcıda ayrıca saklar. Paneli yeniden açtığınızda "Kaydedilmemiş değişiklikleriniz duruyor" uyarısı çıkar; <b>Geri getir</b>'e basmanız yeterli.</>,
  },
  {
    q: 'Başka bir bilgisayardan kayıt yapabilir miyim?',
    a: (
      <>
        Evet. O bilgisayarda paneli açıp <b>Ayarlar</b> sayfasından bir kez bağlantı kurmanız gerekir. Bağlantı kurulmamış bir bilgisayarda panel "önizleme modunda" açılır: her şeyi görebilir ve deneyebilirsiniz ama kaydedemezsiniz.
      </>
    ),
  },
];

export default function Help() {
  const [open, setOpen] = React.useState<number | null>(0);
  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Yardım" description="Panelle ilgili sık sorulan sorular." />
      <Card className="divide-y divide-hairline">
        {QA.map((x, i) => (
          <div key={i}>
            <button onClick={() => setOpen(open === i ? null : i)} aria-expanded={open === i} className="flex w-full items-center gap-4 px-6 py-5 text-left">
              <span className="flex-1 text-[16px] font-medium">{x.q}</span>
              <ChevronDown className={cn('size-5 shrink-0 text-text-muted transition-transform duration-200', open === i && 'rotate-180')} />
            </button>
            {open === i && <div className="-mt-1 max-w-3xl px-6 pb-6 text-[15px] leading-relaxed text-text-secondary animate-rise">{x.a}</div>}
          </div>
        ))}
      </Card>
      <Card className="p-6">
        <h2 className="mb-3 text-[17px] font-semibold">Kısayollar</h2>
        <ul className="grid gap-2 text-[15px] sm:grid-cols-2">
          <li className="flex items-center gap-3">
            <Kbd>Ctrl K</Kbd> Ara ya da bir yere git
          </li>
          <li className="flex items-center gap-3">
            <Kbd>Ctrl S</Kbd> Kaydet ve yayınla
          </li>
          <li className="flex items-center gap-3">
            <Kbd>Ctrl B</Kbd> Seçili metni kalın yap
          </li>
          <li className="flex items-center gap-3">
            <Kbd>Ctrl I</Kbd> Seçili metni italik yap
          </li>
        </ul>
        <p className="mt-4 text-[14px] text-text-secondary">Mac'te Ctrl yerine ⌘ tuşu kullanılır.</p>
      </Card>
    </div>
  );
}
