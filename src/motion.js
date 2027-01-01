// Scrolling brings the page in piece by piece: words rise, photographs open upwards. Each piece moves once.
// Only what is still below the window at the start is hidden, so nothing already seen can blink out.
const TEXT = '.work__text > *, .group__head > *, .group__text, .group__note, .farm__parts li, .pic figcaption, .approach p, .focus h2, .focus__list :is(h3, p), .vision :is(h2, p), .end:not(.end--mirror) .cta, .end--mirror .cta__text > *, .foot__top > *, .foot__word';
const PHOTO = '.pic .zoom, .work__pic, .focus__list img';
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

export const reveal = (root = document) => {
  const show = (el, delay) => {
    const photo = el.matches(PHOTO);
    (photo ? loaded(el) : Promise.resolve()).then(() => { (photo ? unveil : rise)(el, delay); el.classList.remove('is-waiting'); });
  };
  const io = new IntersectionObserver((entries) => {
    entries.filter((e) => e.isIntersecting).map((e) => { io.unobserve(e.target); return e.target; })
      .forEach((el, i) => show(el, Math.min(i * STEP, MOST)));
  }, { rootMargin: '0px 0px -10% 0px' });
  root.querySelectorAll(`${TEXT}, ${PHOTO}`).forEach((el) => {
    if (el.getBoundingClientRect().top < innerHeight) return;
    el.classList.add('is-waiting');
    io.observe(el);
  });
};
