// the home page only: booking form, row of houses, picture viewer
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const roomy = matchMedia('(min-width: 60.01rem) and (min-height: 38rem)').matches; // the booking form is a card, not a full sheet

/* ---------- booking: the form is written out as a WhatsApp message, with email as the way round ---------- */
const book = $('.book'), note = $('.book__note');
// every booking button opens this form
const openBook = () => {
  book.showPopover();
  if (roomy) book.elements.name.focus(); // not on phones, where it would bring up the keyboard
};
$$('[data-book]').forEach((a) => a.addEventListener('click', (e) => { e.preventDefault(); openBook(); }));
if (location.hash === '#book') { history.replaceState(null, '', location.pathname); openBook(); } // the same buttons on the other pages
book.addEventListener('submit', (e) => {
  e.preventDefault();
  const v = Object.fromEntries([...new FormData(book)].map(([k, x]) => [k, x.trim()]));
  const text = ['Hello Sonu, I would like to book a consultation.', '', ...[['Name', v.name], ['Company', v.company], ['Mobile', v.phone], ['Email', v.email], ['Location', v.place], ['Space', v.type], ['Budget', v.budget], ['Area', v.area]].filter(([, x]) => x).map(([k, x]) => `${k}: ${x}`)].join('\n');
  open(`${book.action}?text=${encodeURIComponent(text)}`, '_blank', 'noopener');
  const mail = Object.assign(document.createElement('a'), { href: `mailto:skumar5994@gmail.com?subject=${encodeURIComponent('Consultation booking')}&body=${encodeURIComponent(text.replaceAll('\n', '\r\n'))}`, textContent: 'Email the details instead' });
  note.replaceChildren('Press send in WhatsApp to finish booking. Did it not open? ', mail, '.');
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
