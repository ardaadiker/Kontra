import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import { Flip } from 'gsap/Flip';
import Lenis from 'lenis';

gsap.registerPlugin(ScrollTrigger, SplitText, Flip);

export { gsap, ScrollTrigger, SplitText, Flip };

export const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
export const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
export const EASE = 'expo.out';
export const EASE_IO = 'expo.inOut';

gsap.defaults({ ease: EASE, duration: 1.1 });
ScrollTrigger.config({ ignoreMobileResize: true });

export let lenis: Lenis | null = null;
if (!reduced) {
  lenis = new Lenis({ duration: 1.15, easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)), smoothWheel: true, syncTouch: false });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((time) => lenis!.raf(time * 1000));
  gsap.ticker.lagSmoothing(0);
}

export function scrollTo(target: number | string | HTMLElement, opts: { offset?: number; immediate?: boolean } = {}) {
  if (lenis) lenis.scrollTo(target as any, { offset: opts.offset ?? 0, immediate: opts.immediate, duration: 1.4 });
  else {
    const y = typeof target === 'number' ? target : (typeof target === 'string' ? document.querySelector(target) : target)?.getBoundingClientRect().top! + window.scrollY + (opts.offset ?? 0);
    window.scrollTo({ top: y, behavior: reduced ? 'auto' : 'smooth' });
  }
}

const fontsReady = Promise.race([document.fonts?.ready ?? Promise.resolve(), new Promise((r) => setTimeout(r, 1500))]);

/** Açılış ekranı (yalnızca ana sayfada, oturum başına bir kez). Bittiğinde çözülür. */
export const ready: Promise<void> = (async () => {
  await fontsReady;
  const loader = document.querySelector<HTMLElement>('.loader');
  const root = document.documentElement;
  if (!loader || root.classList.contains('no-loader') || reduced) {
    loader?.remove();
    return;
  }
  lenis?.stop();
  const letters = loader.querySelectorAll('.loader__word span');
  const num = loader.querySelector<HTMLElement>('[data-count]')!;
  const bar = loader.querySelector<HTMLElement>('.loader__bar i')!;
  const from = Number(num.dataset.from);
  const to = Number(num.dataset.to);
  const state = { v: from };
  await new Promise<void>((resolve) => {
    const tl = gsap.timeline({ onComplete: resolve });
    tl.from(letters, { yPercent: 110, stagger: 0.06, duration: 1, ease: 'expo.out' })
      .to(state, { v: to, duration: 1.2, ease: 'power2.inOut', onUpdate: () => (num.textContent = String(Math.round(state.v))) }, 0.15)
      .to(bar, { scaleX: 1, duration: 1.2, ease: 'power2.inOut' }, 0.15)
      .to(letters, { yPercent: -110, stagger: 0.04, duration: 0.7, ease: 'expo.in' }, '+=0.15')
      .to(loader, { clipPath: 'inset(0 0 100% 0)', duration: 0.9, ease: 'expo.inOut' }, '-=0.35');
  });
  try {
    sessionStorage.setItem('kontra-intro', '1');
  } catch {}
  loader.remove();
  lenis?.start();
})();

/** Satır satır maskeli başlık animasyonu. */
export function splitLines(el: HTMLElement, vars: gsap.TweenVars = {}, trigger: boolean | ScrollTrigger.Vars = true) {
  if (reduced) return null;
  return SplitText.create(el, {
    type: 'lines',
    mask: 'lines',
    linesClass: 'split-line',
    autoSplit: true,
    onSplit(self) {
      return gsap.from(self.lines, {
        yPercent: 105,
        stagger: 0.09,
        duration: 1.25,
        ...vars,
        scrollTrigger: trigger === false ? undefined : { trigger: el, start: 'top 88%', once: true, ...(typeof trigger === 'object' ? trigger : {}) },
      });
    },
  });
}
