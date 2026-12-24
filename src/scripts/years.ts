/** Yıllar sütunu: kaydırırken bulunulan yılı işaretler, süzülünce boş kalan yılları kaldırır. */
export function initYears() {
  const nav = document.querySelector<HTMLElement>('[data-years]');
  if (!nav) return { refresh() {} };
  const links = [...nav.querySelectorAll<HTMLAnchorElement>('a')];
  const pairs = links.map((a) => ({ a, sec: document.getElementById(a.hash.slice(1))! })).filter((p) => p.sec);
  let current: HTMLAnchorElement | null = null;
  let locked = 0;

  const mark = (a: HTMLAnchorElement | null) => {
    if (a === current) return;
    current?.removeAttribute('aria-current');
    current = a;
    if (!a) return;
    a.setAttribute('aria-current', 'true');
    // dar ekranda yıllar yan yana: işaretli yıl görünür kalsın
    if (nav.scrollWidth > nav.clientWidth) nav.scrollTo({ left: a.offsetLeft - nav.clientWidth / 2 + a.offsetWidth / 2 });
  };
  const update = () => {
    if (performance.now() < locked) return;
    const shown = pairs.filter((p) => !p.sec.hidden);
    const line = Math.min(innerHeight * 0.4, 320);
    let on = shown[0];
    for (const p of shown) if (p.sec.getBoundingClientRect().top <= line) on = p;
    // sayfanın sonuna gelindiyse son yıllar hiç yukarı çıkamaz
    if (shown.length && innerHeight + scrollY >= document.documentElement.scrollHeight - 4) on = shown[shown.length - 1];
    mark(on?.a ?? null);
  };
  // tıklanan yıl hemen işaretlenir; kayarken aradaki yıllar yanıp sönmez
  links.forEach((a) =>
    a.addEventListener('click', () => {
      mark(a);
      locked = performance.now() + 900;
    }),
  );
  let raf = 0;
  addEventListener('scroll', () => (raf ||= requestAnimationFrame(() => ((raf = 0), update()))), { passive: true });
  addEventListener('resize', update);
  addEventListener('scrollend', () => ((locked = 0), update()));
  const refresh = () => {
    pairs.forEach((p) => (p.a.hidden = p.sec.hidden));
    nav.hidden = pairs.every((p) => p.sec.hidden);
    update();
  };
  refresh();
  return { refresh };
}
