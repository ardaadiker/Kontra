// Çift tıklayınca açılan kopya: dist/ -> dist-offline/
//
// Normal site bir sunucudan (GitHub Pages, Netlify...) yayınlanmak için yazıldı: yollar köke göre
// ("/_astro/...") ve betikler JavaScript modülü. index.html dosyadan (file://) açılınca tarayıcı
// bunların hiçbirini yükleyemez. Bu betik derlenmiş siteyi şöyle dönüştürür:
//   - kök yolları her sayfanın konumuna göre göreli yapar ("../../_astro/...")
//   - klasör bağlantılarına index.html ekler (dosya sisteminde klasör açılmaz)
//   - her sayfanın modüllerini tek bir klasik betikte (IIFE) birleştirir; klasik betik file:// ile çalışır
// Sonuç hem çift tıklayınca hem de herhangi bir sunucuda/alt klasörde çalışır.
//
//   npm run build:offline

import { cpSync, existsSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { dirname, join, relative, sep } from 'node:path';
import { rolldown } from 'rolldown';

const SRC = 'dist';
const OUT = 'dist-offline';

if (!existsSync(join(SRC, 'index.html'))) {
  console.error('Önce "npm run build" çalıştırın: dist/ bulunamadı.');
  process.exit(1);
}
if (!readFileSync(join(SRC, 'index.html'), 'utf8').includes('"/_astro/')) {
  console.error('dist/ BASE_PATH ile derlenmiş görünüyor; BASE_PATH olmadan "npm run build" çalıştırın.');
  process.exit(1);
}

rmSync(OUT, { recursive: true, force: true });
cpSync(SRC, OUT, { recursive: true });
// yönetim paneli internet (GitHub) ister; çevrimdışı kopyada işe yaramaz
rmSync(join(OUT, 'admin'), { recursive: true, force: true });
// eski dönem adreslerinin yönlendirmeleri; kopyada onlara bağlantı yok
rmSync(join(OUT, 'donemler'), { recursive: true, force: true });

const walk = (dir) =>
  readdirSync(dir).flatMap((n) => {
    const p = join(dir, n);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });
const files = walk(OUT);
const toPosix = (p) => p.split(sep).join('/');
const fontData = (url) => `data:font/woff2;base64,${readFileSync(join(OUT, url)).toString('base64')}`;

/** Sayfanın bulunduğu klasörden site köküne göreli önek: "./", "../", "../../" */
const prefixFor = (file) => {
  const up = toPosix(relative(dirname(file), OUT));
  return up ? `${up}/` : './';
};

/** "/calismalar/kompost/?q=1#x" -> "../../calismalar/kompost/index.html?q=1#x" */
function rel(url, prefix, isLink) {
  const m = url.match(/^\/([^?#]*)(.*)$/);
  let [, path, rest] = m;
  if (isLink) {
    const last = path.split('/').pop();
    if (path === '' || path.endsWith('/')) path += 'index.html';
    else if (!last.includes('.')) path += '/index.html';
  }
  return prefix + path + rest;
}

// --- betik paketleri: aynı modül listesini kullanan sayfalar aynı paketi paylaşır
const bundles = new Map(); // anahtar -> { name, srcs }
const bundleFor = (srcs) => {
  const key = srcs.join('|');
  if (!bundles.has(key)) {
    const name = `offline.${createHash('sha1').update(key).digest('hex').slice(0, 10)}.js`;
    bundles.set(key, { name, srcs });
  }
  return bundles.get(key).name;
};

let pages = 0;
for (const file of files.filter((f) => f.endsWith('.html'))) {
  const prefix = prefixFor(file);
  let html = readFileSync(file, 'utf8');

  // 1) modül betiklerini topla, ilkinin yerine tek klasik betik koy
  const srcs = [];
  let placed = false;
  html = html.replace(/<script type="module" src="(\/[^"]+)"><\/script>/g, (_, src) => {
    srcs.push(src);
    if (placed) return '';
    placed = true;
    return `<script defer src="__OFFLINE_BUNDLE__"></script>`;
  });
  if (srcs.length) html = html.replace('__OFFLINE_BUNDLE__', rel(`/_astro/${bundleFor(srcs)}`, prefix, false));
  // küçük sayfa betikleri HTML'in içinde gelir; içe aktarma yapmıyorlarsa gövdenin sonunda klasik betik olabilirler
  let inline = '';
  html = html.replace(/<script type="module">([\s\S]*?)<\/script>/g, (m, code) => {
    if (/\bimport\b/.test(code)) return m;
    inline += `<script>(()=>{${code}})()</script>`;
    return '';
  });
  if (inline) html = html.replace('</body>', () => `${inline}</body>`);
  if (/<script type="module"/.test(html)) console.warn('  ! satır içi modül betiği kaldı:', file);

  // 2) kök yolları göreli yap (protokolsüz "//" adreslerine dokunma)
  html = html.replace(/\b(href|src|data-src|data-thumb|data-href|poster)="(\/(?!\/)[^"]*)"/g, (_, attr, url) => {
    const isLink = attr === 'href' || attr === 'data-href';
    return `${attr}="${rel(url, prefix, isLink && !/\.[a-z0-9]{2,5}([?#]|$)/i.test(url))}"`;
  });
  html = html.replace(/url\((['"]?)(\/(?!\/)[^)'"]+)\1\)/g, (_, q, url) =>
    url.endsWith('.woff2') ? `url(${fontData(url)})` : `url(${q}${rel(url, prefix, false)}${q})`,
  );

  // 3) dosyadan açılınca kanonik adres ve sayfa önyüklemesi anlamsız
  html = html.replace(/<link rel="canonical"[^>]*>/, '');
  writeFileSync(file, html);
  pages++;
}

// --- CSS: yazı tiplerini CSS'e göm (Firefox dosyadan açılan sayfada başka klasördeki yazı tipini
// engelleyebilir), diğer yolları CSS dosyasının konumuna göre göreli yap
for (const file of files.filter((f) => f.endsWith('.css'))) {
  const prefix = prefixFor(file);
  const css = readFileSync(file, 'utf8').replace(/url\((['"]?)(\/(?!\/)[^)'"]+)\1\)/g, (_, q, url) =>
    url.endsWith('.woff2') ? `url(${fontData(url)})` : `url(${q}${rel(url, prefix, false)}${q})`,
  );
  writeFileSync(file, css);
}

// --- paketleri üret
for (const { name, srcs } of bundles.values()) {
  const entry = join(OUT, '_astro', name.replace(/\.js$/, '.entry.mjs'));
  writeFileSync(entry, srcs.map((s) => `import './${s.replace(/^\/_astro\//, '')}';`).join('\n') + '\n');
  const bundle = await rolldown({ input: entry, logLevel: 'silent' });
  await bundle.write({ file: join(OUT, '_astro', name), format: 'iife', codeSplitting: false, minify: true });
  await bundle.close();
  rmSync(entry);
}

// artık kullanılmayan modül dosyalarını kaldır
for (const f of walk(join(OUT, '_astro'))) if (f.endsWith('.js') && !/\/offline\.[0-9a-f]+\.js$/.test(toPosix(f))) rmSync(f);

console.log(`✓ ${pages} sayfa, ${bundles.size} betik paketi -> ${OUT}/ (index.html'e çift tıklayarak açılır)`);
