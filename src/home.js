// the home page only: booking form
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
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
  const mail = Object.assign(document.createElement('a'), { href: `mailto:conceptualdesigngroup@gmail.com?subject=${encodeURIComponent('Consultation booking')}&body=${encodeURIComponent(text.replaceAll('\n', '\r\n'))}`, textContent: 'Email the details instead' });
  note.replaceChildren('Press send in WhatsApp to finish booking. Did it not open? ', mail, '.');
});
