import { initZoom } from './zoom';

(window as unknown as { __kontra: boolean }).__kontra = true;

/* kırmızı çizgi: söz ekrana gelince çekilir */
const pending = document.querySelectorAll<HTMLElement>('.strike.is-pending:not([data-manual])');
if (pending.length) {
  const io = new IntersectionObserver(
    (es) =>
      es.forEach((e) => {
        if (!e.isIntersecting) return;
        io.unobserve(e.target);
        setTimeout(() => e.target.classList.remove('is-pending'), 250);
      }),
    { rootMargin: '0px 0px -18% 0px' },
  );
  pending.forEach((el) => io.observe(el));
}

/* içerikteki video: tıklanınca yerinde oynar */
document.addEventListener('click', (e) => {
  const btn = (e.target as HTMLElement).closest<HTMLButtonElement>('.k-video__btn');
  if (!btn) return;
  const { provider, id } = (btn.parentElement as HTMLElement).dataset;
  btn.replaceWith(player(provider!, id!, btn.getAttribute('aria-label') || 'video'));
});

export function player(provider: string, id: string, title: string) {
  const f = document.createElement('iframe');
  f.src = provider === 'vimeo' ? `https://player.vimeo.com/video/${id}?dnt=1&autoplay=1&title=0&byline=0&portrait=0` : `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0&modestbranding=1`;
  f.allow = 'autoplay; fullscreen; picture-in-picture';
  f.allowFullscreen = true;
  f.title = title;
  return f;
}

initZoom();
