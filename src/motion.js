// Scrolling brings the page in piece by piece: words rise, photographs open upwards. Each piece moves once.
// Only what is still below the window at the start is hidden, so nothing already seen can blink out.
const TEXT = '.services h2, .services__list li > div, .projects h2, .kind p, .head h2, .head p, .defence__text > :is(h2, p), .defence__note, .houses__head > *, .farm__parts li, .inside__text > *, .pic figcaption, .intro :is(h2, p), .study :is(h2, p), .approach p, .focus h2, .focus__list :is(h3, p), .vision :is(h2, p), .cta, .foot__top > *, .foot__word';
const PHOTO = '.pic .zoom, .services__list img, .focus__list img, .study__photo';
const EASE = 'cubic-bezier(0.16, 1, 0.3, 1)';
const STEP = 70, MOST = 350; // ms between neighbours that arrive together, and the longest any of them waits

const rise = (el, delay) => el.animate([{ opacity: 0, transform: 'translateY(32px)' }, { opacity: 1, transform: 'none' }], { duration: 800, delay, easing: EASE, fill: 'backwards' });
const unveil = (el, delay) => {
  const round = `round ${getComputedStyle(el).borderRadius}`, time = { duration: 900, delay, easing: EASE, fill: 'backwards' };
  el.animate([{ clipPath: `inset(100% 0 0 0 ${round})` }, { clipPath: `inset(0 0 0 0 ${round})` }], time);
  const inner = el.matches('img') ? null : el.querySelector('img');
  inner?.animate([{ transform: 'scale(1.12)' }, { transform: 'none' }], { ...time, duration: 1200 }); // settles to its real size, so it ends sharp
};
// a photograph still on its way gets a moment to arrive, so the curtain never opens on nothing
const loaded = (el) => {
  const img = el.matches('img') ? el : el.querySelector('img');
  return img.complete ? Promise.resolve() : Promise.race([img.decode().catch(() => {}), new Promise((r) => setTimeout(r, 600))]);
};

export const reveal = () => {
  const show = (el, delay) => {
    const photo = el.matches(PHOTO);
    (photo ? loaded(el) : Promise.resolve()).then(() => { (photo ? unveil : rise)(el, delay); el.classList.remove('is-waiting'); });
  };
  const waiting = new Map(); // what is watched, and the pieces it brings in
  const io = new IntersectionObserver((entries) => {
    entries.filter((e) => e.isIntersecting).flatMap((e) => { io.unobserve(e.target); return waiting.get(e.target); })
      .forEach((el, i) => show(el, Math.min(i * STEP, MOST)));
  }, { rootMargin: '0px 0px -10% 0px' });
  document.querySelectorAll(`${TEXT}, ${PHOTO}`).forEach((el) => {
    if (el.getBoundingClientRect().top < innerHeight) return;
    const watched = el.closest('.street') ?? el; // the row of houses scrolls sideways, so it comes in as one
    el.classList.add('is-waiting');
    waiting.set(watched, [...(waiting.get(watched) ?? []), el]);
  });
  waiting.forEach((_, el) => io.observe(el));
};
