// what every page shares; home.js holds the rest of the home page
import { splash } from './splash.js';
import { reveal } from './motion.js';
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

if (!calm) reveal();

/* ---------- the menu marks the section under the bar ---------- */
const places = $$('[data-nav]');
const links = $$('.bar__links a, .menu > a:not(.bar__go)');
const markPlace = () => {
  const line = $('.bar').offsetHeight + 40; // a little under the bar, so a jump lands inside the section
  const end = scrollY + innerHeight >= document.documentElement.scrollHeight - 2; // the last section can be too short to reach the line
  const now = end ? places.at(-1) : places.findLast((el) => el.getBoundingClientRect().top <= line);
  links.forEach((a) => (a.hash === `#${now?.dataset.nav}` ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')));
};
const sizeBar = () => $('.bar').classList.toggle('is-top', scrollY < 24); // full width and solid at the very top, a small see-through bar below it
addEventListener('scroll', sizeBar, { passive: true });
sizeBar();
if ($('.hero')) { // on the other pages the page's own link stays marked
  addEventListener('scroll', markPlace, { passive: true });
  addEventListener('resize', markPlace);
  markPlace();
}
$$('.menu a').forEach((a) => a.addEventListener('click', () => $('.menu').hidePopover()));

/* ---------- photographs in the closing panel: each fades to the next every two seconds ---------- */
const sliders = $$('[data-slides]').map((box) => ({ box, shots: $$('.shot', box), at: 0, near: false }));
let stopped = calm;
const loadShots = ({ shots }) => shots.forEach((el) => { if (el.dataset.src) { if (el.dataset.srcset) el.srcset = el.dataset.srcset; el.src = el.dataset.src; delete el.dataset.src; } });
const next = () => {
  if (stopped || document.hidden) return;
  sliders.filter((s) => s.near).forEach((s) => {
    const n = (s.at + 1) % s.shots.length;
    if (!s.shots[n].complete || !s.shots[n].naturalWidth) return; // wait until the next photo has loaded
    s.shots.forEach((el) => el.classList.remove('is-prev'));
    s.shots[s.at].classList.replace('is-on', 'is-prev');
    s.shots[n].classList.add('is-on');
    s.at = n;
  });
};
/* ---------- front page: the walkthrough plays round and round while it is on screen ---------- */
const clip = $('.hero__clip');
let clipReady = false, clipSeen = false, clipTimer;
const runClip = () => {
  if (!clip) return;
  clearTimeout(clipTimer);
  if (stopped || !clipReady || !clipSeen) return clip.pause();
  clip.play().catch(() => { // the photo stays, and it tries again
    if (stopped || !clipSeen) return;
    clipTimer = setTimeout(() => { if (clip.error) clip.load(); runClip(); }, 3000);
  });
};
if (clip) {
  clip.addEventListener('playing', () => clip.classList.add('is-on'));
  new IntersectionObserver(([e]) => { clipSeen = e.isIntersecting; runClip(); }).observe(clip);
}
const setPause = () => {
  document.documentElement.classList.toggle('shots-off', stopped);
  $$('.pause').forEach((b) => b.setAttribute('aria-label', stopped ? 'Play the photos' : 'Pause the photos'));
  runClip();
};
$$('.pause').forEach((b) => b.addEventListener('click', () => { stopped = !stopped; setPause(); if (!stopped) sliders.filter((s) => s.near).forEach(loadShots); }));
setPause();
// photos load and change only while their slideshow is close to the screen; with animation turned off, only the first one loads
const watchShots = () => sliders.forEach((s) => new IntersectionObserver(([e]) => {
  s.near = e.isIntersecting;
  if (s.near) loadShots(stopped ? { shots: s.shots.slice(0, 1) } : s);
}, { rootMargin: '300px' }).observe(s.box));
if (document.readyState === 'complete') watchShots(); else addEventListener('load', watchShots);

/* ---------- opening screen, on the first arrival at the home page only: the logo, then its sun falls and splashes the page open (splash.js) ---------- */
const loader = $('.loader');
let begun = false;
const begin = () => { if (begun) return; begun = true; loader?.remove(); setInterval(next, 2000); clipReady = true; runClip(); };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
if (calm || !loader || document.documentElement.classList.contains('is-back')) begin();
else {
  const first = $('.hero__photo').decode().catch(() => {});
  Promise.all([wait(1050), Promise.race([first, wait(2200)])]).then(() => splash(loader, () => loader.classList.add('is-open'))).then(begin);
  setTimeout(begin, 6500); // never let it hold the page back
}
/* ---------- WhatsApp button: stays off the front page's first view, and steps aside at the end where the same link is on screen ---------- */
const chat = $('.wa-float');
let atEnd = false;
const placeChat = () => chat.classList.toggle('is-away', atEnd || (!!$('.hero') && scrollY < innerHeight * 0.4));
new IntersectionObserver(([e]) => { atEnd = e.isIntersecting; placeChat(); }, { rootMargin: '0px 0px -30% 0px' }).observe($('.end'));
addEventListener('scroll', placeChat, { passive: true });
placeChat();

/* ---------- copy the address ---------- */
$$('[data-copy]').forEach((b) => {
  const label = b.textContent, status = b.parentElement.querySelector('[role="status"]');
  b.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(b.dataset.copy); b.textContent = 'Copied'; status.textContent = 'Email address copied'; }
    catch { b.textContent = 'Press Ctrl+C'; getSelection().selectAllChildren(b.previousElementSibling); }
    setTimeout(() => { b.textContent = label; status.textContent = ''; }, 2000);
  });
});
