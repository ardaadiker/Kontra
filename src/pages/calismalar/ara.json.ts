import { works } from '../../lib/data';

/** Arama için çalışmaların düz metni. Sayfaya gömülmez; ilk aramada indirilir. */
export function GET() {
  const text = (html: string) =>
    html
      .replace(/<[^>]+>/g, ' ')
      .replace(/&nbsp;/g, ' ')
      .replace(/&amp;/g, '&')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&quot;/g, '"')
      .replace(/&#0?39;/g, "'")
      .replace(/videoyu izle/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  return new Response(JSON.stringify(Object.fromEntries(works.map((w) => [w.slug, text(w.html)]))), { headers: { 'Content-Type': 'application/json' } });
}
