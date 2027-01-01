// the projects page only: the four categories, picture viewer
import { reveal } from './motion.js';
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- the list, or one category: the address says which (#interior), so the back button and shared links work ---------- */
const list = $('.works'), cats = $$('.cat'), seen = new Set();
let listAt = 0;
const show = (cat) => {
  const open = cats.find((c) => c.classList.contains('is-open'));
  if (cat === open) return;
  if (!open) listAt = scrollY;
  const swap = () => {
    list.classList.toggle('is-away', !!cat);
    cats.forEach((c) => c.classList.toggle('is-open', c === cat));
    scrollTo({ top: cat ? 0 : listAt, behavior: 'instant' });
    if (!cat) return $(`.work[href="#${open.id}"]`).focus({ preventScroll: true });
    $('h2', cat).focus({ preventScroll: true });
    const tab = $('.cat__tabs [aria-current]', cat);
    tab.parentElement.scrollLeft = tab.offsetLeft - 20; // on a phone the row of names is wider than the screen
    if (!calm && !seen.has(cat)) reveal(cat);
    seen.add(cat);
  };
  if (calm || !document.startViewTransition || document.readyState !== 'complete') swap(); else document.startViewTransition(swap);
};
const follow = () => {
  const cat = cats.find((c) => `#${c.id}` === location.hash);
  if (cat || ['', '#list'].includes(location.hash)) show(cat); // any other address, such as Back to top, stays in the open category
};
addEventListener('hashchange', follow);
follow();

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
