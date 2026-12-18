// Türkçe yardımcıları: aramada büyük/küçük harf ve aksan farkını yok say ("canta" -> "Çanta").
export const fold = (s: string) =>
  String(s ?? '')
    .toLocaleLowerCase('tr')
    .replace(/[çc]/g, 'c')
    .replace(/[ğg]/g, 'g')
    .replace(/[ıi̇i]/g, 'i')
    .replace(/[öo]/g, 'o')
    .replace(/[şs]/g, 's')
    .replace(/[üu]/g, 'u')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');

export const matches = (hay: string, q: string) => {
  const f = fold(hay);
  return fold(q)
    .split(/\s+/)
    .filter(Boolean)
    .every((w) => f.includes(w));
};

const dateFmt = new Intl.DateTimeFormat('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' });
const timeFmt = new Intl.DateTimeFormat('tr-TR', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });
export const formatDate = (iso: string) => {
  const d = new Date(iso.length === 10 ? iso + 'T12:00:00' : iso);
  return isNaN(+d) ? iso : dateFmt.format(d);
};
export const formatTime = (iso: string) => {
  const d = new Date(iso);
  return isNaN(+d) ? '' : timeFmt.format(d);
};
export const ago = (iso: string) => {
  const s = (Date.now() - new Date(iso).getTime()) / 1000;
  if (s < 60) return 'az önce';
  if (s < 3600) return `${Math.round(s / 60)} dk önce`;
  if (s < 86400) return `${Math.round(s / 3600)} saat önce`;
  if (s < 86400 * 7) return `${Math.round(s / 86400)} gün önce`;
  return formatDate(iso);
};
export const num = (n: number) => new Intl.NumberFormat('tr-TR').format(n);
