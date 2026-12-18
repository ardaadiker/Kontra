// Yüklenen görseli tarayıcıda hazırlar: en çok 1800 px webp + 720 px küçük kopya + ortalama renk.
// Böylece telefondan çekilmiş 8 MB'lık fotoğraf da siteye ~200 KB olarak gider.
import type { Img } from '../../lib/content';
import { slugify } from '../../lib/content';

export type Prepared = { img: Img; files: { path: string; base64: string; url: string }[] };

async function toWebp(bmp: ImageBitmap, maxW: number, q: number) {
  const scale = Math.min(1, maxW / bmp.width);
  const w = Math.max(1, Math.round(bmp.width * scale));
  const h = Math.max(1, Math.round(bmp.height * scale));
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(bmp, 0, 0, w, h);
  let blob = await new Promise<Blob | null>((r) => c.toBlob(r, 'image/webp', q));
  // webp desteklemeyen eski tarayıcı png verir; o durumda jpeg'e düş
  if (!blob || blob.type !== 'image/webp') blob = await new Promise<Blob | null>((r) => c.toBlob(r, 'image/jpeg', q));
  if (!blob) throw new Error('Görsel işlenemedi.');
  return { blob, w, h, ext: blob.type === 'image/webp' ? 'webp' : 'jpg' };
}

function averageColor(bmp: ImageBitmap) {
  const c = document.createElement('canvas');
  c.width = c.height = 12;
  const ctx = c.getContext('2d')!;
  ctx.drawImage(bmp, 0, 0, 12, 12);
  const d = ctx.getImageData(0, 0, 12, 12).data;
  let r = 0, g = 0, b = 0;
  for (let i = 0; i < d.length; i += 4) {
    r += d[i];
    g += d[i + 1];
    b += d[i + 2];
  }
  const n = d.length / 4;
  return `rgb(${Math.round(r / n)},${Math.round(g / n)},${Math.round(b / n)})`;
}

const blobToB64 = (b: Blob) =>
  new Promise<string>((res, rej) => {
    const fr = new FileReader();
    fr.onload = () => res(String(fr.result).split(',')[1]);
    fr.onerror = () => rej(fr.error);
    fr.readAsDataURL(b);
  });

export async function prepareImage(file: File, hint = ''): Promise<Prepared> {
  if (!file.type.startsWith('image/')) throw new Error(`"${file.name}" bir görsel değil.`);
  let bmp: ImageBitmap;
  try {
    bmp = await createImageBitmap(file, { imageOrientation: 'from-image' } as ImageBitmapOptions);
  } catch {
    throw new Error(`"${file.name}" açılamadı. JPG, PNG ya da WEBP deneyin.`);
  }
  const full = await toWebp(bmp, 1800, 0.82);
  const small = await toWebp(bmp, 720, 0.72);
  const color = averageColor(bmp);
  bmp.close?.();
  const now = new Date();
  const dir = `/media/uploads/${now.getFullYear()}/${String(now.getMonth() + 1).padStart(2, '0')}`;
  const stem = (slugify(hint || file.name.replace(/\.[^.]+$/, '')) || 'gorsel').slice(0, 48) + '-' + Math.random().toString(36).slice(2, 7);
  const src = `${dir}/${stem}.${full.ext}`;
  const thumb = `${dir}/${stem}-t.${small.ext}`;
  return {
    img: { src, thumb, w: full.w, h: full.h, color, alt: '' },
    files: [
      { path: src, base64: await blobToB64(full.blob), url: URL.createObjectURL(full.blob) },
      { path: thumb, base64: await blobToB64(small.blob), url: URL.createObjectURL(small.blob) },
    ],
  };
}
