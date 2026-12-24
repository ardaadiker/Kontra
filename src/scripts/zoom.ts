/** Görsel büyütme: tarayıcının kendi <dialog>'u (odak ve Esc hazır gelir). */
type Item = { src: string; alt: string; caption: string; href?: string };

const read = (el: HTMLElement): Item => {
  const img = el.querySelector('img')!;
  const caption = el.dataset.caption || el.querySelector('figcaption')?.textContent || '';
  return { src: el.dataset.src || img.getAttribute('src')!, alt: img.alt, caption, href: el.dataset.href };
};

export function initZoom() {
  const sel = '[data-zoom], figure[data-lightbox]';
  const all = [...document.querySelectorAll<HTMLElement>(sel)];
  if (!all.length) return;
  all.forEach((el) => {
    if (el.matches('a, button')) return;
    el.tabIndex = 0;
    el.setAttribute('role', 'button');
    el.setAttribute('aria-label', 'görseli büyüt');
  });

  const box = document.createElement('dialog');
  box.className = 'zoom';
  box.setAttribute('aria-label', 'görsel');
  box.innerHTML = `<div class="zoom__stage"></div><div class="zoom__bar"><span class="zoom__cap low"></span><span class="zoom__nav"><button type="button" data-d="-1">önceki</button><button type="button" data-d="1">sonraki</button><button type="button" data-close>kapat</button></span></div>`;
  document.body.append(box);
  const stage = box.querySelector<HTMLElement>('.zoom__stage')!;
  const cap = box.querySelector<HTMLElement>('.zoom__cap')!;
  const steps = box.querySelectorAll<HTMLButtonElement>('[data-d]');
  let i = 0;

  const show = () => {
    const it = read(all[i]);
    const img = new Image();
    img.src = it.src;
    img.alt = it.alt || it.caption;
    stage.replaceChildren(img);
    cap.replaceChildren();
    if (it.href) {
      const a = document.createElement('a');
      a.className = 'link';
      a.href = it.href;
      a.textContent = it.caption;
      cap.append(a);
    } else cap.textContent = it.caption;
  };
  const step = (d: number) => {
    i = (i + d + all.length) % all.length;
    show();
  };
  const open = (el: HTMLElement) => {
    i = all.indexOf(el);
    steps.forEach((b) => (b.hidden = all.length < 2));
    show();
    box.showModal();
    document.documentElement.style.overflow = 'hidden';
  };
  box.addEventListener('close', () => (document.documentElement.style.overflow = ''));

  document.addEventListener('click', (e) => {
    const el = (e.target as HTMLElement).closest<HTMLElement>(sel);
    if (!el) return;
    e.preventDefault();
    open(el);
  });
  document.addEventListener('keydown', (e) => {
    if (box.open) {
      if (e.key === 'ArrowRight') step(1);
      if (e.key === 'ArrowLeft') step(-1);
    } else if ((e.key === 'Enter' || e.key === ' ') && (e.target as HTMLElement).matches?.('figure[data-lightbox]')) {
      e.preventDefault();
      open(e.target as HTMLElement);
    }
  });
  box.addEventListener('click', (e) => {
    const t = e.target as HTMLElement;
    const d = t.closest<HTMLElement>('[data-d]');
    if (d) step(Number(d.dataset.d));
    else if (t.closest('[data-close]') || t.closest('.zoom__stage')) box.close();
  });
  let x = 0;
  box.addEventListener('touchstart', (e) => (x = e.changedTouches[0].clientX), { passive: true });
  box.addEventListener('touchend', (e) => {
    const dx = e.changedTouches[0].clientX - x;
    if (Math.abs(dx) > 60 && all.length > 1) step(dx < 0 ? 1 : -1);
  });
}
