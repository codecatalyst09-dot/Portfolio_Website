import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);
const root = document.documentElement;
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const wide = matchMedia('(min-width: 60.01rem)');

/* ---------- opening: resolves as the CDG curtain starts to lift; any scroll, tap or key skips it ---------- */
const opened = new Promise((done) => {
  const curtain = $('.intro');
  const run = root.classList.contains('has-intro') && curtain.getAnimations()[0];
  if (!run) { curtain.remove(); done(); return; }
  const { delay } = run.effect.getTiming();
  const kinds = ['wheel', 'touchmove', 'pointerdown', 'keydown'];
  const skip = () => { root.classList.add('skip-intro'); end(); };
  const end = () => { kinds.forEach((k) => removeEventListener(k, skip)); done(); };
  kinds.forEach((k) => addEventListener(k, skip, { passive: true }));
  if (run.currentTime >= delay) end();
  curtain.addEventListener('animationstart', (e) => { if (e.target === curtain) end(); });
  curtain.addEventListener('animationend', (e) => { if (e.target === curtain) { end(); curtain.remove(); root.classList.remove('has-intro', 'skip-intro'); } });
});

/* ---------- the bar takes the tone of the section under it ---------- */
const bar = $('.bar');
const tones = $$('[data-tone]').filter((el) => el !== bar);
const links = $$('.bar__links a');
let toneWatch;
const watchTone = () => {
  toneWatch?.disconnect();
  toneWatch = new IntersectionObserver((es) => es.forEach((e) => {
    if (!e.isIntersecting) return;
    bar.dataset.tone = e.target.dataset.tone;
    links.forEach((a) => (a.hash === `#${e.target.id}` ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')));
  }), { rootMargin: `-36px 0px -${Math.max(0, innerHeight - 38)}px 0px` });
  tones.forEach((el) => toneWatch.observe(el));
};
watchTone();
addEventListener('resize', watchTone);
$$('.menu a').forEach((a) => a.addEventListener('click', () => $('.menu').hidePopover()));

/* ---------- WhatsApp button: steps aside where the same link is already on screen ---------- */
const chat = $('.wa-float');
let atEnd = false;
const placeChat = () => chat.classList.toggle('is-away', atEnd || (!wide.matches && scrollY < innerHeight * 0.4));
new IntersectionObserver(([e]) => { atEnd = e.isIntersecting; placeChat(); }, { rootMargin: '0px 0px -30% 0px' }).observe($('.end'));
addEventListener('scroll', placeChat, { passive: true });
wide.addEventListener('change', placeChat);
placeChat();

/* ---------- fetch a section's pictures before it is reached ----------
   The browser's own lazy loading starts late for pictures that are clipped or in a closed tab,
   so the download is started here, about a screen and a half early. */
const ahead = new IntersectionObserver((es) => es.forEach((e) => {
  if (!e.isIntersecting) return;
  $$('img[loading="lazy"]', e.target).forEach((img) => { img.loading = 'eager'; });
  ahead.unobserve(e.target);
}), { rootMargin: '1500px 0px' });
$$('main > section').forEach((el) => ahead.observe(el));

/* ---------- pictures rise from the ground line ---------- */
if (!calm) {
  root.classList.add('is-moving');
  $$('.posts .rise, .street .rise, .inside .rise').forEach((el, i) => el.style.setProperty('--i', i % 4));
  const seen = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('is-in'); seen.unobserve(e.target); } }), { rootMargin: '0px 0px -4% 0px' });
  $$('.rise').forEach((el) => seen.observe(el));
}

/* ---------- the farmhouse ---------- */
const STEPS = [['intro', 0.13, 0.23], ['ground', 0.23, 0.35], ['frame', 0.35, 0.5], ['walls', 0.5, 0.645], ['openings', 0.645, 0.785], ['roof', 0.785, 1.01]];
const lerp = (a, b, t) => a + (b - a) * t;

async function raise() {
  const { createHouse } = await import('./house.js');
  const canvas = $('#house'), model = $('.stage__model'), build = $('.build'), hero = $('.hero');
  const house = createHouse(canvas);
  const { view } = house;
  root.classList.add('has-model');

  // where the house sits: under the headline first, then beside the step text
  let p = 0;
  const frame = () => {
    const k = gsap.utils.clamp(0, 1, (p - 0.02) / 0.12), e = k * k * (3 - 2 * k);
    if (wide.matches) {
      const c = Math.min(1, 1440 / innerWidth); // stay inside the page container on very wide screens
      view.fw = lerp(0.68, 0.51, e) * c; view.fh = lerp(0.6, 0.8, e);
      view.sx = lerp(0.125, 0.055, e) * c; view.sy = lerp(0.2, -0.01, e);
    } else {
      view.fw = 0.84; view.fh = lerp(0.4, 0.5, e); view.sx = 0; view.sy = lerp(0.06, -0.1, e);
    }
    view.az = lerp(0.56, 0.56 + 1.0 * gsap.utils.clamp(0, 1, (p - 0.1) / 0.68) - 1.0 * gsap.utils.clamp(0, 1, (p - 0.78) / 0.2), 1);
    view.el = lerp(0.24, 0.5, gsap.utils.clamp(0, 1, (p - 0.04) / 0.2)) - 0.24 * gsap.utils.clamp(0, 1, (p - 0.8) / 0.18);
    house.touch();
  };
  const fit = () => { house.resize(); frame(); };
  new ResizeObserver(fit).observe(model);
  fit();

  // draw only while the stage is on screen and something changed
  let near = true;
  new IntersectionObserver(([e]) => { near = e.isIntersecting; }).observe(build);
  gsap.ticker.add(() => { if (near) house.render(); });

  // turn it: a button, or drag
  const turnTo = (d) => gsap.to(view, { turn: `+=${d}`, duration: calm ? 0 : 1.1, ease: 'power3.inOut', onUpdate: house.touch, overwrite: true });
  $('[data-turn]').addEventListener('click', () => turnTo(Math.PI / 2));
  let held = null;
  model.addEventListener('pointerdown', (e) => { if (e.button) return; held = { x: e.clientX, turn: view.turn }; gsap.killTweensOf(view); model.setPointerCapture(e.pointerId); model.classList.add('is-held'); });
  model.addEventListener('pointermove', (e) => { if (!held) return; view.turn = held.turn - (e.clientX - held.x) * 0.006; house.touch(); });
  ['pointerup', 'pointercancel'].forEach((t) => model.addEventListener(t, () => { held = null; model.classList.remove('is-held'); }));

  if (calm) { house.layers.forEach((l) => house.setLift(l, 0)); return; }

  // first sight: the parts arrive in building order
  const up = { ground: 1, frame: 1, walls: 1, openings: 1, roof: 1 };
  let landed = false;
  const settle = () => { landed = true; house.scrub(p); root.dataset.landed = ''; };
  const intro = gsap.timeline({ paused: true, onUpdate: () => { if (!landed) house.layers.forEach((l) => house.setLift(l, up[l])); }, onComplete: settle });
  house.layers.forEach((l, i) => intro.to(up, { [l]: 0, duration: 1.15, ease: 'power2.inOut' }, i * 0.36));
  intro.fromTo(view, { turn: -0.5 }, { turn: 0, duration: 2.6, ease: 'power3.out', onUpdate: house.touch }, 0);
  opened.then(() => intro.delay(0.15).play());

  const steps = $$('.step'), layerNav = $('.layers'), layerBtns = $$('[data-go]'), turnBtn = $('[data-turn]');
  const show = () => {
    hero.style.opacity = String(1 - gsap.utils.clamp(0, 1, (p - 0.015) / 0.06));
    hero.style.transform = `translateY(${-p * 420}px)`;
    hero.inert = p > 0.07;
    hero.style.visibility = p > 0.08 ? 'hidden' : 'visible';
    const now = STEPS.findIndex(([, a, b]) => p >= a && p < b);
    steps.forEach((s, i) => s.classList.toggle('is-on', i === now));
    layerNav.classList.toggle('is-on', p > 0.13);
    layerBtns.forEach((b) => { const i = STEPS.findIndex(([n]) => n === b.dataset.go); b.classList.toggle('is-built', now >= i); if (i === now) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current'); });
    turnBtn.hidden = false;
  };
  const drive = { p: 0 };
  gsap.to(drive, {
    p: 1, ease: 'none',
    scrollTrigger: { trigger: build, start: 'top top', end: 'bottom bottom', scrub: 0.6 },
    onUpdate() {
      p = drive.p;
      if (!landed && p > 0.015) { intro.progress(1); }
      if (landed) house.scrub(p);
      frame(); show();
    },
  });
  show();
  const goTo = (name, extra = 0.6) => {
    const [, a, b] = STEPS.find(([n]) => n === name);
    const y = build.offsetTop + (build.offsetHeight - innerHeight) * Math.min(1, lerp(a, b, extra));
    scrollTo({ top: y, behavior: 'smooth' });
  };
  layerBtns.forEach((b) => b.addEventListener('click', () => goTo(b.dataset.go, 0.85)));
  $$('a[href="#prefab"]').forEach((a) => a.addEventListener('click', (e) => { e.preventDefault(); goTo('intro', 0.4); }));
  ScrollTrigger.refresh();
}
if (!calm) {
  const head = gsap.from('.hero .line > span', { yPercent: 110, duration: 0.9, ease: 'power4.out', stagger: 0.09, paused: true, immediateRender: true });
  opened.then(() => gsap.delayedCall(0.25, () => head.play()));
}
raise().catch((err) => {
  // no WebGL: the still page stands, with the render in the model's place
  console.warn('3D model unavailable, showing the render instead.', err);
  root.classList.remove('is-live', 'has-model');
  const img = Object.assign(new Image(662, 356), { src: './img/farm-colour.webp', alt: 'The modular farmhouse, a white house with a blue-grey sheet roof', className: 'still' });
  $('.stage__model').replaceWith(img);
});

/* ---------- drawing scale: going deeper zooms in, coming back zooms out ---------- */
$$('[data-tabs]').forEach((box) => {
  const tabs = $$('[role="tab"]', box), panels = tabs.map((t) => document.getElementById(t.getAttribute('aria-controls')));
  let at = 0;
  panels.forEach((q, i) => { q.hidden = i !== 0; });
  const open = (i, focus) => {
    if (i === at) return;
    const deeper = i > at;
    tabs.forEach((t, k) => { t.setAttribute('aria-selected', String(k === i)); t.tabIndex = k === i ? 0 : -1; });
    panels.forEach((q, k) => { q.hidden = k !== i; $$('.rise', q).forEach((r) => r.classList.add('is-in')); });
    if (!calm) {
      gsap.fromTo($('.panel__draw img', panels[i]), { scale: deeper ? 0.55 : 1.7, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.75, ease: 'power3.out', clearProps: 'all' });
      gsap.fromTo($('.panel__side', panels[i]).children, { opacity: 0, y: 16 }, { opacity: 1, y: 0, duration: 0.5, stagger: 0.07, delay: 0.1, ease: 'power2.out', clearProps: 'all' });
    }
    at = i;
    if (focus) tabs[i].focus();
    ScrollTrigger.refresh();
  };
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => open(i));
    t.addEventListener('keydown', (e) => {
      const to = { ArrowRight: (i + 1) % tabs.length, ArrowLeft: (i - 1 + tabs.length) % tabs.length, Home: 0, End: tabs.length - 1 }[e.key];
      if (to !== undefined) { e.preventDefault(); open(to, true); }
    });
  });
});

/* ---------- the street ---------- */
const street = $('.street'), railBtns = $$('[data-rail]');
const ends = () => {
  const max = street.scrollWidth - street.clientWidth;
  railBtns[0].disabled = street.scrollLeft < 8;
  railBtns[1].disabled = street.scrollLeft > max - 8;
};
railBtns.forEach((b) => b.addEventListener('click', () => street.scrollBy({ left: Number(b.dataset.rail) * street.clientWidth * 0.6, behavior: calm ? 'auto' : 'smooth' })));
street.addEventListener('scroll', ends, { passive: true });
addEventListener('resize', ends);
addEventListener('load', ends);
ends();

/* ---------- picture viewer ---------- */
const viewer = $('.view'), pic = $('img', viewer), cap = $('.view__cap');
let set = [], idx = 0;
const showPic = (i) => {
  idx = (i + set.length) % set.length;
  const a = set[idx], im = $('img', a);
  pic.src = a.href; pic.alt = im.alt; cap.textContent = im.alt;
  viewer.classList.toggle('is-sheet', !!a.closest('.sheet'));
  if (!calm) gsap.fromTo(pic, { opacity: 0 }, { opacity: 1, duration: 0.3, ease: 'power1.out' });
};
$$('.zoom').forEach((a) => a.addEventListener('click', (e) => {
  if (e.metaKey || e.ctrlKey || e.shiftKey) return;
  e.preventDefault();
  set = $$(`.zoom[data-group="${a.dataset.group}"]`);
  showPic(set.indexOf(a));
  viewer.showModal();
}));
$$('[data-view]', viewer).forEach((b) => b.addEventListener('click', () => (b.dataset.view === 'close' ? viewer.close() : showPic(idx + Number(b.dataset.view)))));
viewer.addEventListener('keydown', (e) => { if (e.key === 'ArrowRight') showPic(idx + 1); if (e.key === 'ArrowLeft') showPic(idx - 1); });

/* ---------- copy the address ---------- */
$$('[data-copy]').forEach((b) => {
  const label = b.textContent, status = b.parentElement.querySelector('[role="status"]');
  b.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(b.dataset.copy); b.textContent = 'Copied'; status.textContent = 'Email address copied'; }
    catch { b.textContent = 'Press Ctrl+C'; getSelection().selectAllChildren(b.previousElementSibling); }
    setTimeout(() => { b.textContent = label; status.textContent = ''; }, 2000);
  });
});
