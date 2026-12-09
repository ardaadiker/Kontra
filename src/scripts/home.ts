import { gsap, ScrollTrigger, SplitText, lenis, reduced, ready } from './core';

const $ = <T extends HTMLElement = HTMLElement>(s: string, root: ParentNode = document) => root.querySelector<T>(s);
const $$ = <T extends HTMLElement = HTMLElement>(s: string, root: ParentNode = document) => [...root.querySelectorAll<T>(s)];

/* ------------------------------------------------------------------ hero girişi */
const word = $('.hero__word')!;
const chars = $$('.hero__ch', word);
const k = $('.hero__k-in', word)!;
const media = $('.hero__media')!;
const mediaImg = $('img', media)!;
const heroIn = $$('[data-hero-in]');

if (!reduced) {
  gsap.set(chars, { yPercent: 105 });
  gsap.set(k, { rotationY: 180, transformOrigin: '50% 50%', transformPerspective: 800 });
  gsap.set('.hero__k', { opacity: 0 });
  gsap.set(media, { clipPath: 'inset(100% 0 0 0)' });
  gsap.set(mediaImg, { scale: 1.3 });
  gsap.set(heroIn, { opacity: 0, y: 30 });
}

ready.then(() => {
  if (reduced) return startSlogans();
  const tl = gsap.timeline({ defaults: { ease: 'expo.out' } });
  tl.to(media, { clipPath: 'inset(0% 0 0 0)', duration: 1.5, ease: 'expo.inOut' }, 0)
    .to(mediaImg, { scale: 1, duration: 2.2 }, 0.2)
    .to(chars, { yPercent: 0, stagger: 0.07, duration: 1.4 }, 0.5)
    .to('.hero__k', { opacity: 0.35, duration: 0.6 }, 0.9)
    .to(k, { rotationY: 0, duration: 1.4, ease: 'expo.inOut' }, 1.0)
    .to(heroIn, { opacity: 1, y: 0, stagger: 0.1, duration: 1.2 }, 0.9)
    .add(startSlogans, 1.3);

  // kaydırırken: görsel yavaşça kayar, kelime sola süzülür
  gsap.to(mediaImg, { yPercent: 12, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
  gsap.to(word, { xPercent: -8, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
});

/* ------------------------------------------------------------------ slogan makinesi: reklam -> kırmızı çizgi -> cevap */
function startSlogans() {
  const slogans = $$('.slogan');
  if (!slogans.length) return;
  if (reduced) {
    return; // ilk çift çizgili haliyle kalır
  }
  const splits = slogans.map((s) => ({
    el: s,
    ad: SplitText.create($('.slogan__ad .strike', s)!, { type: 'words', wordsClass: 'sw' }),
    answer: SplitText.create($('.slogan__answer', s)!, { type: 'words', mask: 'words' }),
    strike: $('.slogan__ad .strike', s)!,
  }));
  splits.forEach(({ el, strike, answer }) => {
    gsap.set(strike, { '--s': 0 });
    gsap.set(answer.words, { yPercent: 110 });
    el.style.visibility = 'hidden';
  });

  const master = gsap.timeline({ repeat: -1 });
  splits.forEach(({ el, ad, answer, strike }) => {
    const t = gsap.timeline();
    t.set(el, { visibility: 'visible' })
      .set(strike, { '--s': 0, color: '#0b0b0b' })
      .fromTo(ad.words, { yPercent: 60, opacity: 0 }, { yPercent: 0, opacity: 1, stagger: 0.06, duration: 0.8, ease: 'expo.out' })
      .to(strike, { '--s': 1, duration: 0.7, ease: 'expo.inOut' }, '+=0.9')
      .to(strike, { color: '#a3a3a3', duration: 0.5, ease: 'power2.out' }, '-=0.2')
      .to(answer.words, { yPercent: 0, stagger: 0.07, duration: 0.9, ease: 'expo.out' }, '-=0.25')
      .to({}, { duration: 2.3 })
      .to([ad.words, answer.words], { yPercent: -110, opacity: 0, stagger: 0.02, duration: 0.55, ease: 'expo.in' })
      .set(el, { visibility: 'hidden' })
      .set(answer.words, { yPercent: 110, opacity: 1 });
    master.add(t);
  });
  // ekran dışındayken durdur
  ScrollTrigger.create({ trigger: '.hero', start: 'top bottom', end: 'bottom top', onToggle: (self) => (self.isActive ? master.play() : master.pause()) });
}

/* ------------------------------------------------------------------ kayan sloganlar: hız kaydırma ile artar */
const rows = $$('.marquee__row');
const loops = rows.map((row) => {
  const track = $('.marquee__track', row)!;
  const dir = Number(row.dataset.dir) || -1;
  if (reduced) return null;
  const tween = gsap.fromTo(track, { xPercent: dir < 0 ? 0 : -50 }, { xPercent: dir < 0 ? -50 : 0, duration: 38, ease: 'none', repeat: -1 });
  return { tween, dir };
});
if (lenis && !reduced) {
  let boost = 1;
  lenis.on('scroll', ({ velocity, direction }: { velocity: number; direction: number }) => {
    boost = 1 + Math.min(Math.abs(velocity) * 0.25, 7);
    loops.forEach((l) => l && gsap.to(l.tween, { timeScale: boost * (direction < 0 ? -1 : 1), duration: 0.3, overwrite: true }));
  });
  gsap.ticker.add(() => {
    if (boost > 1.01) {
      boost += (1 - boost) * 0.04;
      loops.forEach((l) => l && l.tween.timeScale(Math.sign(l.tween.timeScale() || 1) * boost));
    }
  });
}

/* ------------------------------------------------------------------ manifesto: kelime kelime aydınlanan metin */
ready.then(() => {
  if (reduced) return;
  const scrub = $('[data-scrub]');
  if (scrub) {
    SplitText.create(scrub, {
      type: 'words',
      wordsClass: 'scrub-word',
      autoSplit: true,
      onSplit(self) {
        return gsap.to(self.words, {
          opacity: 1,
          stagger: 0.1,
          ease: 'none',
          scrollTrigger: { trigger: scrub, start: 'top 78%', end: 'bottom 42%', scrub: 0.6 },
        });
      },
    });
  }

  /* -------------------------------------------------------------- "Sürekli daha fazla iste!" sahnesi */
  const st = $('.statement');
  if (st) {
    const strike = $('[data-statement-strike]', st)!;
    const ad = $('.statement__ad', st)!;
    const small = $('.statement__small', st)!;
    const lines = $$('.statement__line span', st);
    gsap.set(lines, { yPercent: 150 });
    gsap.set(small, { opacity: 0, y: 20 });
    const tl = gsap.timeline({ scrollTrigger: { trigger: st, start: 'top top', end: 'bottom bottom', scrub: 0.8 } });
    tl.fromTo(ad, { scale: 1.08 }, { scale: 1, duration: 0.3, ease: 'none' }, 0)
      .to(strike, { '--s': 1, duration: 0.25, ease: 'power2.inOut' }, 0.12)
      .to(ad, { color: '#c9c9c9', duration: 0.1 }, 0.36)
      .to(ad, { yPercent: -40, opacity: 0, scale: 0.9, duration: 0.18, ease: 'power2.in' }, 0.5)
      .to(small, { opacity: 1, y: 0, duration: 0.12 }, 0.6)
      .to(lines, { yPercent: 0, stagger: 0.07, duration: 0.2, ease: 'power3.out' }, 0.62)
      .to({}, { duration: 0.15 });
  }

  /* -------------------------------------------------------------- dönemler: yatay şerit */
  const mm = gsap.matchMedia();
  mm.add('(min-width: 861px)', () => {
    const section = $('.years')!;
    const track = $('.years__track', section)!;
    const distance = () => track.scrollWidth - window.innerWidth;
    const tween = gsap.to(track, {
      x: () => -distance(),
      ease: 'none',
      scrollTrigger: {
        trigger: section,
        start: 'top top',
        end: () => '+=' + distance(),
        pin: true,
        scrub: 0.6,
        invalidateOnRefresh: true,
        anticipatePin: 1,
      },
    });
    $$('.year-card', section).forEach((card) => {
      const img = $('img', card);
      const num = $('.year-card__num', card);
      if (img)
        gsap.fromTo(
          img,
          { xPercent: -8, scale: 1.18 },
          { xPercent: 8, ease: 'none', scrollTrigger: { trigger: card, containerAnimation: tween, start: 'left right', end: 'right left', scrub: true } },
        );
      if (num)
        gsap.from(num, {
          yPercent: 60,
          opacity: 0,
          ease: 'expo.out',
          duration: 1,
          scrollTrigger: { trigger: card, containerAnimation: tween, start: 'left 92%', toggleActions: 'play none none reverse' },
        });
    });
  });

  /* -------------------------------------------------------------- galeri sütunları */
  $$('.gcols__col').forEach((col) => {
    const sp = Number(col.dataset.speed) || 10;
    gsap.fromTo(col, { yPercent: -sp }, { yPercent: sp, ease: 'none', scrollTrigger: { trigger: '.gcols', start: 'top bottom', end: 'bottom top', scrub: true } });
  });
  const center = $('.gcols__center h2');
  if (center) {
    SplitText.create(center, {
      type: 'lines',
      mask: 'lines',
      autoSplit: true,
      onSplit: (self) =>
        gsap.from(self.lines, { yPercent: 105, stagger: 0.12, duration: 1.3, scrollTrigger: { trigger: center, start: 'top 75%', once: true } }),
    });
  }
});

/* ------------------------------------------------------------------ "herkes için yapacak bir iş var" */
const rotator = $('.rotator');
if (rotator) {
  const list = $('.rotator__list', rotator)!;
  const items = $$('.rotator__item', list);
  if (reduced) {
    rotator.classList.add('is-static');
  } else {
    list.appendChild(items[0].cloneNode(true));
    let i = 0;
    const step = () => {
      i++;
      gsap.to(list, {
        yPercent: (-100 / (items.length + 1)) * i,
        duration: 0.9,
        ease: 'expo.inOut',
        onComplete: () => {
          if (i === items.length) {
            i = 0;
            gsap.set(list, { yPercent: 0 });
          }
        },
      });
    };
    let timer: number | undefined;
    ScrollTrigger.create({
      trigger: rotator,
      start: 'top bottom',
      end: 'bottom top',
      onToggle: (self) => {
        clearInterval(timer);
        if (self.isActive) timer = window.setInterval(step, 1700);
      },
    });
  }
}
