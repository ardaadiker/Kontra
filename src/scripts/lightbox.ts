import { gsap, lenis, reduced } from './core';

type Item =
  | { kind: 'image'; src: string; w: number; h: number; caption: string; href?: string; work?: string }
  | { kind: 'video'; provider: string; id: string; ratio: number; caption: string; href?: string; work?: string };

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

function toItem(el: HTMLElement): Item | null {
  const d = el.dataset;
  if (d.lb === 'video') {
    return { kind: 'video', provider: d.provider!, id: d.id!, ratio: Number(d.ratio) || 16 / 9, caption: d.caption || '', href: d.href, work: d.work };
  }
  if (d.lb === 'image') {
    return { kind: 'image', src: d.src!, w: Number(d.w), h: Number(d.h), caption: d.caption || '', href: d.href, work: d.work };
  }
  // içerikteki <figure data-lightbox>
  const img = el.querySelector('img');
  if (!img) return null;
  return {
    kind: 'image',
    src: img.getAttribute('src')!,
    w: Number(img.getAttribute('width')),
    h: Number(img.getAttribute('height')),
    caption: el.querySelector('figcaption')?.textContent || img.alt || '',
  };
}

export function initLightbox() {
  const box = document.querySelector<HTMLElement>('.lightbox');
  if (!box) return;
  const stage = box.querySelector<HTMLElement>('.lightbox__content')!;
  const count = box.querySelector<HTMLElement>('.lightbox__count')!;
  const title = box.querySelector<HTMLElement>('.lightbox__title')!;
  const link = box.querySelector<HTMLAnchorElement>('.lightbox__link')!;
  const closeBtn = box.querySelector<HTMLButtonElement>('.lightbox__close')!;
  const prevBtn = box.querySelector<HTMLButtonElement>('.lightbox__prev')!;
  const nextBtn = box.querySelector<HTMLButtonElement>('.lightbox__next')!;

  let items: Item[] = [];
  let index = 0;
  let opener: HTMLElement | null = null;

  const render = (dir = 0) => {
    const it = items[index];
    const html =
      it.kind === 'image'
        ? `<img src="${esc(it.src)}" width="${it.w}" height="${it.h}" alt="${esc(it.caption)}">`
        : `<div class="k-video" style="--ratio:${Math.max(0.56, Math.min(it.ratio, 2.4))}"><iframe src="${
            it.provider === 'vimeo'
              ? `https://player.vimeo.com/video/${esc(it.id)}?dnt=1&autoplay=1&title=0&byline=0&portrait=0`
              : `https://www.youtube-nocookie.com/embed/${esc(it.id)}?autoplay=1&rel=0&modestbranding=1`
          }" allow="autoplay; fullscreen; picture-in-picture" allowfullscreen title="${esc(it.caption)}"></iframe></div>`;
    const swap = () => {
      stage.innerHTML = html;
      count.textContent = items.length > 1 ? `${index + 1} / ${items.length}` : '';
      // başlık çalışma adıyla aynıysa sağdaki bağlantı yeterli: tekrar etme
      title.textContent = it.caption && it.caption !== it.work ? it.caption : '';
      if (it.href) {
        link.hidden = false;
        link.href = it.href;
        link.textContent = it.work ? `${it.work} →` : 'çalışmaya git →';
      } else link.hidden = true;
      prevBtn.hidden = nextBtn.hidden = items.length < 2;
      if (!reduced) gsap.fromTo(stage, { opacity: 0, x: dir * 60, scale: dir ? 1 : 0.94 }, { opacity: 1, x: 0, scale: 1, duration: 0.7, ease: 'expo.out' });
    };
    if (dir && !reduced) gsap.to(stage, { opacity: 0, x: -dir * 60, duration: 0.25, ease: 'power2.in', onComplete: swap });
    else swap();
  };

  const open = (list: Item[], i: number, from: HTMLElement) => {
    items = list;
    index = i;
    opener = from;
    box.classList.add('is-open');
    box.setAttribute('aria-hidden', 'false');
    lenis?.stop();
    document.documentElement.style.overflow = 'hidden';
    gsap.to(box, { opacity: 1, duration: reduced ? 0 : 0.4, ease: 'power2.out' });
    render(0);
    closeBtn.focus({ preventScroll: true });
  };
  const close = () => {
    gsap.to(box, {
      opacity: 0,
      duration: reduced ? 0 : 0.35,
      ease: 'power2.in',
      onComplete: () => {
        box.classList.remove('is-open');
        box.setAttribute('aria-hidden', 'true');
        stage.innerHTML = '';
      },
    });
    lenis?.start();
    document.documentElement.style.overflow = '';
    opener?.focus({ preventScroll: true });
  };
  const go = (d: number) => {
    if (items.length < 2) return;
    index = (index + d + items.length) % items.length;
    render(d);
  };

  document.addEventListener('click', (e) => {
    const el = (e.target as HTMLElement).closest<HTMLElement>('[data-lb], figure[data-lightbox]');
    if (!el || box.contains(el)) return;
    e.preventDefault();
    const group = el.closest('[data-lb-group]') || document;
    const els = [...group.querySelectorAll<HTMLElement>('[data-lb], figure[data-lightbox]')].filter((x) => x.offsetParent !== null || x === el);
    const list = els.map(toItem);
    const valid = list.filter(Boolean) as Item[];
    const i = valid.indexOf(list[els.indexOf(el)] as Item);
    open(valid, Math.max(0, i), el);
  });

  closeBtn.addEventListener('click', close);
  prevBtn.addEventListener('click', () => go(-1));
  nextBtn.addEventListener('click', () => go(1));
  box.addEventListener('click', (e) => {
    if (e.target === box || (e.target as HTMLElement).classList.contains('lightbox__stage')) close();
  });
  document.addEventListener('keydown', (e) => {
    if (!box.classList.contains('is-open')) return;
    if (e.key === 'Escape') close();
    if (e.key === 'ArrowRight') go(1);
    if (e.key === 'ArrowLeft') go(-1);
    if (e.key === 'Tab') {
      const f = [...box.querySelectorAll<HTMLElement>('button:not([hidden]), a:not([hidden]), iframe')];
      const first = f[0];
      const last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }
  });
  // dokunmatik kaydırma
  let sx = 0;
  let sy = 0;
  box.addEventListener('pointerdown', (e) => {
    sx = e.clientX;
    sy = e.clientY;
  });
  box.addEventListener('pointerup', (e) => {
    const dx = e.clientX - sx;
    if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(e.clientY - sy)) go(dx < 0 ? 1 : -1);
  });
}
