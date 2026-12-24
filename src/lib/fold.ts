/** Aramada Türkçe harf ve büyük/küçük farkını kaldırır. Uzunluğu korur: bulunan yer özgün metinde de aynı yerdir. */
const MAP: Record<string, string> = { ç: 'c', ğ: 'g', ı: 'i', ö: 'o', ş: 's', ü: 'u', â: 'a', î: 'i', û: 'u' };
export const fold = (s: string) =>
  s
    .replace(/İ/g, 'i')
    .replace(/I/g, 'ı')
    .toLowerCase()
    .replace(/[çğıöşüâîû]/g, (c) => MAP[c])
    .replace(/[^a-z0-9]/g, ' ');
