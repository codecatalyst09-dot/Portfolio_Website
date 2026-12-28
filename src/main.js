import { splash } from './splash.js';
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const roomy = matchMedia('(min-width: 60.01rem) and (min-height: 38rem)'); // the booking card sits in the hero

/* ---------- the menu marks the section under the bar ---------- */
const places = $$('[data-nav]');
const links = $$('.bar__links a, .menu > a:not(.bar__go)');
const markPlace = () => {
  const line = $('.bar').offsetHeight + 40; // a little under the bar, so a jump lands inside the section
  const end = scrollY + innerHeight >= document.documentElement.scrollHeight - 2; // the last section can be too short to reach the line
  const now = end ? places.at(-1) : places.findLast((el) => el.getBoundingClientRect().top <= line);
  links.forEach((a) => (a.hash === `#${now?.dataset.nav}` ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')));
};
const clearBar = () => $('.bar').classList.toggle('is-clear', scrollY < 24); // clear over the hero photograph, solid below it
addEventListener('scroll', clearBar, { passive: true });
clearBar();
addEventListener('scroll', markPlace, { passive: true });
addEventListener('resize', markPlace);
markPlace();
$$('.menu a').forEach((a) => a.addEventListener('click', () => $('.menu').hidePopover()));

/* ---------- photographs in the hero and the closing panel: each fades to the next every two seconds ---------- */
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
const setPause = () => {
  document.documentElement.classList.toggle('shots-off', stopped);
  $$('.pause').forEach((b) => b.setAttribute('aria-label', stopped ? 'Play the photos' : 'Pause the photos'));
};
$$('.pause').forEach((b) => b.addEventListener('click', () => { stopped = !stopped; setPause(); if (!stopped) sliders.filter((s) => s.near).forEach(loadShots); }));
setPause();
// photos load and change only while their slideshow is close to the screen; with animation turned off, only the first one loads
const watchShots = () => sliders.forEach((s) => new IntersectionObserver(([e]) => {
  s.near = e.isIntersecting;
  if (s.near) loadShots(stopped ? { shots: s.shots.slice(0, 1) } : s);
}, { rootMargin: '300px' }).observe(s.box));
if (document.readyState === 'complete') watchShots(); else addEventListener('load', watchShots);

/* ---------- opening screen: the logo, then its sun falls and splashes the page open (splash.js) ---------- */
const loader = $('.loader');
const begin = () => { if (!loader.isConnected) return; loader.remove(); setInterval(next, 2000); };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
if (calm) begin();
else {
  const first = sliders[0].shots[0].decode().catch(() => {});
  Promise.all([wait(1050), Promise.race([first, wait(2200)])]).then(() => splash(loader, () => loader.classList.add('is-open'))).then(begin);
  setTimeout(begin, 6500); // never let it hold the page back
}
const layer = $('.hero__photos');
if (!calm) addEventListener('scroll', () => { if (scrollY < innerHeight * 1.5) layer.style.transform = `translateY(${scrollY * 0.12}px)`; }, { passive: true });

/* ---------- WhatsApp button: steps aside where the same link is already on screen ---------- */
const chat = $('.wa-float');
let atEnd = false;
const placeChat = () => chat.classList.toggle('is-away', atEnd || scrollY < innerHeight * 0.4);
new IntersectionObserver(([e]) => { atEnd = e.isIntersecting; placeChat(); }, { rootMargin: '0px 0px -30% 0px' }).observe($('.end'));
addEventListener('scroll', placeChat, { passive: true });
placeChat();

/* ---------- booking: the form is written out as a WhatsApp message, with email as the way round ---------- */
const book = $('.book'), note = $('.book__note');
// every "Book a consultation" button leads to this form: the card in the hero, or the full sheet on small screens
$$('[data-book]').forEach((a) => a.addEventListener('click', (e) => {
  e.preventDefault();
  if (!roomy.matches) return book.showPopover();
  scrollTo({ top: 0 });
  book.elements.name.focus({ preventScroll: true });
}));
roomy.addEventListener('change', () => { if (book.matches(':popover-open')) book.hidePopover(); });
book.addEventListener('submit', (e) => {
  e.preventDefault();
  const v = Object.fromEntries([...new FormData(book)].map(([k, x]) => [k, x.trim()]));
  const text = ['Hello Sonu, I would like to book a consultation.', '', ...[['Name', v.name], ['Company', v.company], ['Mobile', v.phone], ['Email', v.email], ['Location', v.place], ['Space', v.type], ['Budget', v.budget], ['Area', v.area]].filter(([, x]) => x).map(([k, x]) => `${k}: ${x}`)].join('\n');
  open(`${book.action}?text=${encodeURIComponent(text)}`, '_blank', 'noopener');
  const mail = Object.assign(document.createElement('a'), { href: `mailto:skumar5994@gmail.com?subject=${encodeURIComponent('Consultation booking')}&body=${encodeURIComponent(text.replaceAll('\n', '\r\n'))}`, textContent: 'Email the details instead' });
  note.replaceChildren('Press send in WhatsApp to finish booking. Did it not open? ', mail, '.');
});

/* ---------- drawing tabs ---------- */
$$('[data-tabs]').forEach((box) => {
  const tabs = $$('[role="tab"]', box), panels = tabs.map((t) => document.getElementById(t.getAttribute('aria-controls')));
  let at = 0;
  panels.forEach((q, i) => { q.hidden = i !== 0; });
  const open = (i, focus) => {
    if (i === at) return;
    tabs.forEach((t, k) => { t.setAttribute('aria-selected', String(k === i)); t.tabIndex = k === i ? 0 : -1; });
    panels.forEach((q, k) => { q.hidden = k !== i; });
    at = i;
    if (focus) tabs[i].focus();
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
