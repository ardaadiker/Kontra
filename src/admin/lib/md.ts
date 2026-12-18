// Biçimli metin kutusunun içeriğini iki biçim arasında çevirir:
//  - "md": site.json'daki kısa metinler (**kalın**, *italik*, ~~çizili~~, [metin](adres))
//  - "html": çalışma paragrafları (yalnızca b, i, s, a, br)
import { inline } from '../../lib/text';
import { cleanInline } from '../../lib/content';

export function mdToHtml(md: string) {
  return inline(md || '', { strike: '__s' }).replace(/<span class="__s">([\s\S]*?)<\/span>/g, '<s>$1</s>');
}

const wrap = (inner: string, mark: string) => {
  const m = inner.match(/^(\s*)([\s\S]*?)(\s*)$/)!;
  return m[2] ? `${m[1]}${mark}${m[2]}${mark}${m[3]}` : inner;
};

function walk(node: Node, out: { md: boolean }): string {
  if (node.nodeType === 3) {
    const t = (node.textContent || '').replace(/\u00a0/g, ' ');
    return out.md ? t : t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }
  if (node.nodeType !== 1) return '';
  const el = node as HTMLElement;
  const tag = el.tagName.toLowerCase();
  const kids = () => [...el.childNodes].map((n) => walk(n, out)).join('');
  if (tag === 'br') return out.md ? '\n' : '<br>';
  if (tag === 'div' || tag === 'p') {
    const inner = kids();
    const prev = el.previousSibling;
    return (prev ? (out.md ? '\n' : '<br>') : '') + inner;
  }
  const style = el.getAttribute('style') || '';
  const bold = tag === 'b' || tag === 'strong' || /font-weight:\s*(bold|[6-9]00)/.test(style);
  const ital = tag === 'i' || tag === 'em' || /font-style:\s*italic/.test(style);
  const strike = tag === 's' || tag === 'strike' || tag === 'del' || /line-through/.test(style);
  if (tag === 'a') {
    const href = el.getAttribute('href') || '';
    return out.md ? `[${el.textContent || ''}](${href})` : `<a href="${href.replace(/"/g, '&quot;')}">${kids()}</a>`;
  }
  let s = kids();
  if (out.md) {
    if (strike) s = wrap(s, '~~');
    if (ital) s = wrap(s, '*');
    if (bold) s = wrap(s, '**');
  } else {
    if (strike) s = `<s>${s}</s>`;
    if (ital) s = `<i>${s}</i>`;
    if (bold) s = `<b>${s}</b>`;
  }
  return s;
}

export function editorToMd(root: HTMLElement) {
  return [...root.childNodes].map((n) => walk(n, { md: true })).join('')
    .replace(/^\n+|\n+$/g, '')
    .replace(/[ \t]+\n/g, '\n');
}

export function editorToHtml(root: HTMLElement) {
  // metin düğümleri walk içinde kaçırılır; cleanInline yalnız izinli etiketleri bırakır
  return cleanInline([...root.childNodes].map((n) => walk(n, { md: false })).join('').replace(/^(<br>)+|(<br>)+$/g, ''));
}

/** Çalışma paragrafının (html) metin kutusunda gösterilecek hali. */
export const htmlToEditor = (html: string) =>
  cleanInline(html || '')
    .replace(/<strong>/g, '<b>')
    .replace(/<\/strong>/g, '</b>')
    .replace(/<em>/g, '<i>')
    .replace(/<\/em>/g, '</i>');

export const stripTags = (html: string) =>
  String(html || '')
    .replace(/<br\s*\/?>/g, ' ')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;/g, "'");
