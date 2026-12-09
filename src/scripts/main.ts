import { gsap, ScrollTrigger, SplitText, lenis, reduced, finePointer, ready, splitLines, scrollTo } from './core';
import { initLightbox } from './lightbox';

const root = document.documentElement;
// head'deki güvenlik ağına "betikler çalışıyor" sinyali
(window as unknown as { __kontra: boolean }).__kontra = true;

/* ---------------------------------------------------------------- header: kaydırma yönüne göre gizle */
const header = document.querySelector<HTMLElement>('.site-header');
let lastY = window.scrollY;
const onScroll = (y: number) => {
  if (!header || root.classList.contains('menu-open')) return;
  const down = y > lastY && y > 140;
  header.classList.toggle('is-hidden', down);
  header.classList.toggle('is-scrolled', y > 60);
  lastY = y;
};
if (lenis) lenis.on('scroll', ({ scroll }: { scroll: number }) => onScroll(scroll));
else window.addEventListener('scroll', () => onScroll(window.scrollY), { passive: true });

/* ---------------------------------------------------------------- koyu bölümlerde başlık rengi */
if (header) {
  const darks = [...document.querySelectorAll<HTMLElement>('.night, .site-footer, [data-dark]')];
  const mid = () => header.offsetHeight / 2;
  const update = () => {
    const y = mid();
    const on = darks.some((el) => {
      const r = el.getBoundingClientRect();
      return r.top <= y && r.bottom >= y;
    });
    header.classList.toggle('on-dark', on);
  };
  ScrollTrigger.create({ start: 0, end: 'max', onUpdate: update, onRefresh: update });
  update();
}

/* ---------------------------------------------------------------- okuma çubuğu */
const progress = document.querySelector<HTMLElement>('.progress');
if (progress) {
  gsap.to(progress, { scaleX: 1, ease: 'none', scrollTrigger: { start: 0, end: 'max', scrub: 0.3 } });
}

/* ---------------------------------------------------------------- menü */
const menu = document.querySelector<HTMLElement>('.overlay-menu');
const menuBtn = document.querySelector<HTMLButtonElement>('.menu-btn');
if (menu && menuBtn) {
  const links = menu.querySelectorAll('nav a span');
  const extras = menu.querySelectorAll('.overlay-menu__years, .overlay-menu__foot');
  const tl = gsap
    .timeline({ paused: true, defaults: { ease: 'expo.inOut' } })
    .set(menu, { visibility: 'visible' })
    .to(menu, { clipPath: 'inset(0 0 0% 0)', duration: 0.9 })
    .from(links, { yPercent: 110, stagger: 0.05, duration: 0.9, ease: 'expo.out' }, 0.35)
    .from(extras, { opacity: 0, y: 20, stagger: 0.1, duration: 0.8, ease: 'expo.out' }, 0.6);
  const setOpen = (open: boolean) => {
    root.classList.toggle('menu-open', open);
    menuBtn.setAttribute('aria-expanded', String(open));
    menuBtn.querySelector('.menu-btn__label')!.textContent = open ? 'kapat' : 'menü';
    if (open) {
      header?.classList.remove('is-hidden');
      lenis?.stop();
      tl.timeScale(1).play();
    } else {
      lenis?.start();
      tl.timeScale(1.6).reverse();
    }
  };
  menuBtn.addEventListener('click', () => setOpen(!root.classList.contains('menu-open')));
  document.addEventListener('keydown', (e) => e.key === 'Escape' && root.classList.contains('menu-open') && setOpen(false));
}

/* ---------------------------------------------------------------- imleç */
if (finePointer && !reduced) {
  root.classList.add('has-cursor');
  const cursor = document.querySelector<HTMLElement>('.cursor')!;
  const dot = cursor.querySelector<HTMLElement>('.cursor__dot')!;
  const ring = cursor.querySelector<HTMLElement>('.cursor__ring')!;
  const label = cursor.querySelector<HTMLElement>('.cursor__label')!;
  const dx = gsap.quickTo(dot, 'x', { duration: 0.12, ease: 'power3' });
  const dy = gsap.quickTo(dot, 'y', { duration: 0.12, ease: 'power3' });
  const rx = gsap.quickTo(ring, 'x', { duration: 0.55, ease: 'power3' });
  const ry = gsap.quickTo(ring, 'y', { duration: 0.55, ease: 'power3' });
  gsap.set([dot, ring], { x: innerWidth / 2, y: innerHeight / 2 });
  window.addEventListener('pointermove', (e) => {
    dx(e.clientX);
    dy(e.clientY);
    rx(e.clientX);
    ry(e.clientY);
  });
  document.addEventListener('pointerover', (e) => {
    const t = e.target as HTMLElement;
    const labelled = t.closest<HTMLElement>('[data-cursor]');
    const link = t.closest('a, button, [role="button"], input, label');
    cursor.classList.toggle('has-label', !!labelled);
    cursor.classList.toggle('is-link', !!link && !labelled);
    if (labelled) label.textContent = labelled.dataset.cursor || '';
  });
  document.addEventListener('pointerleave', () => gsap.to(cursor, { opacity: 0, duration: 0.3 }));
  document.addEventListener('pointerenter', () => gsap.to(cursor, { opacity: 1, duration: 0.3 }));
}

/* ---------------------------------------------------------------- mıknatıslı öğeler */
if (finePointer && !reduced) {
  document.querySelectorAll<HTMLElement>('[data-magnetic]').forEach((el) => {
    const strength = Number(el.dataset.magnetic) || 0.35;
    const xTo = gsap.quickTo(el, 'x', { duration: 0.8, ease: 'elastic.out(1, 0.4)' });
    const yTo = gsap.quickTo(el, 'y', { duration: 0.8, ease: 'elastic.out(1, 0.4)' });
    el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect();
      xTo((e.clientX - (r.left + r.width / 2)) * strength);
      yTo((e.clientY - (r.top + r.height / 2)) * strength);
    });
    el.addEventListener('pointerleave', () => {
      xTo(0);
      yTo(0);
    });
  });
}

/* ---------------------------------------------------------------- iç bağlantılar: #hash */
document.querySelectorAll<HTMLAnchorElement>('a[href^="#"]').forEach((a) =>
  a.addEventListener('click', (e) => {
    const id = a.getAttribute('href')!;
    if (id === '#') return;
    const t = document.querySelector(id);
    if (!t) return;
    e.preventDefault();
    scrollTo(t as HTMLElement, { offset: -20 });
  }),
);
document.querySelectorAll('[data-top]').forEach((b) => b.addEventListener('click', () => scrollTo(0)));

/* ---------------------------------------------------------------- kapak görseli -> detay sayfası geçişi */
document.addEventListener('click', (e) => {
  const a = (e.target as HTMLElement).closest<HTMLAnchorElement>('a[data-vt]');
  if (!a) return;
  document.querySelectorAll<HTMLElement>('[style*="view-transition-name"]').forEach((el) => {
    if (el.dataset.vtKeep === undefined) el.style.viewTransitionName = '';
  });
  const img = a.querySelector<HTMLElement>('.card__media, [data-vt-media]');
  if (img) img.style.viewTransitionName = 'work-cover';
});

/* ---------------------------------------------------------------- satır içi videolar */
document.addEventListener('click', (e) => {
  const btn = (e.target as HTMLElement).closest<HTMLButtonElement>('.k-video__btn');
  if (!btn || btn.closest('[data-video-lightbox]')) return;
  const box = btn.parentElement as HTMLElement;
  const { provider, id } = box.dataset;
  const src =
    provider === 'vimeo'
      ? `https://player.vimeo.com/video/${id}?dnt=1&autoplay=1&title=0&byline=0&portrait=0`
      : `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0&modestbranding=1`;
  const iframe = document.createElement('iframe');
  iframe.src = src;
  iframe.allow = 'autoplay; fullscreen; picture-in-picture';
  iframe.allowFullscreen = true;
  iframe.title = btn.getAttribute('aria-label') || 'video';
  box.removeAttribute('data-cursor');
  btn.replaceWith(iframe);
});

initLightbox();

/* ---------------------------------------------------------------- kaydırma animasyonları */
ready.then(() => {
  if (reduced) {
    document.querySelectorAll<HTMLElement>('[data-reveal]').forEach((el) => {
      el.style.opacity = '1';
      el.style.clipPath = 'none';
    });
    return;
  }

  document.querySelectorAll<HTMLElement>('[data-split]').forEach((el) => splitLines(el, { delay: Number(el.dataset.delay) || 0 }, el.dataset.split === 'now' ? false : true));

  // "up": aşağıdan yukarı belirme. Aynı kapsayıcıdaki kardeşler sırayla gelir.
  ScrollTrigger.batch('[data-reveal="up"]', {
    start: 'top 92%',
    once: true,
    onEnter: (els) => gsap.fromTo(els, { opacity: 0, y: 48 }, { opacity: 1, y: 0, stagger: 0.08, duration: 1.2, overwrite: true }),
  });
  // "clip": görseller perde gibi açılır
  document.querySelectorAll<HTMLElement>('[data-reveal="clip"]').forEach((el) => {
    const img = el.querySelector('img');
    const tl = gsap.timeline({ scrollTrigger: { trigger: el, start: 'top 90%', once: true } });
    tl.to(el, { clipPath: 'inset(0 0 0% 0)', duration: 1.4, ease: 'expo.inOut' });
    if (img) tl.from(img, { scale: 1.35, duration: 1.8, ease: 'expo.out' }, 0.1);
  });
  document.querySelectorAll<HTMLElement>('[data-reveal="fade"]').forEach((el) =>
    gsap.to(el, { opacity: 1, duration: 1.4, scrollTrigger: { trigger: el, start: 'top 92%', once: true } }),
  );

  // parallax
  document.querySelectorAll<HTMLElement>('[data-parallax]').forEach((el) => {
    const amt = Number(el.dataset.parallax) || 12;
    gsap.fromTo(
      el,
      { yPercent: -amt },
      { yPercent: amt, ease: 'none', scrollTrigger: { trigger: el.parentElement || el, start: 'top bottom', end: 'bottom top', scrub: true } },
    );
  });

  // kırmızı çizgi: görünür olunca çekilir
  document.querySelectorAll<HTMLElement>('.strike.is-pending').forEach((el) => {
    ScrollTrigger.create({
      trigger: el,
      start: 'top 80%',
      once: true,
      onEnter: () => gsap.to(el, { '--s': 1, duration: 0.9, ease: 'expo.inOut', delay: Number(el.dataset.delay) || 0.15 }),
    });
  });

  // sayaçlar
  document.querySelectorAll<HTMLElement>('[data-count-to]').forEach((el) => {
    const to = Number(el.dataset.countTo);
    const o = { v: 0 };
    ScrollTrigger.create({
      trigger: el,
      start: 'top 90%',
      once: true,
      onEnter: () => gsap.to(o, { v: to, duration: 2, ease: 'power3.out', onUpdate: () => (el.textContent = String(Math.round(o.v))) }),
    });
  });

  // yazı tipi geç yüklenirse ölçüleri tazele
  window.addEventListener('load', () => ScrollTrigger.refresh());
});

// SplitText'i ihtiyaç halinde dışarıdan kullanmak için
(window as any).__kontra = { gsap, ScrollTrigger, SplitText };
