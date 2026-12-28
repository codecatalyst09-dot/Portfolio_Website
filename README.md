# Conceptual Design Group (CDG), portfolio site

The portfolio of Sonu Kumar, architect in Delhi.

    npm install
    npm run dev       # work on it, http://localhost:5173
    npm run build     # writes the finished site to dist/

Upload the contents of `dist/` to any static host (Netlify, Vercel, Cloudflare Pages, cPanel). It needs a web server: opening `dist/index.html` by double-click will not run the page script.

| To change | Edit |
| --- | --- |
| Words, phone, email, order of sections | `index.html` |
| The About and Research pages | `about.html`, `research.html` (only a heading so far). Each has its own copy of the menu and footer, so change a phone number, email or menu link in all three pages |
| Colours, type sizes, spacing | `src/tokens.css` |
| Layout | `src/style.css` |
| Menu, slideshows, opening screen | `src/main.js` |
| Booking form, row of houses, picture viewer | `src/home.js` |
| Front photo | `public/img/front-house.webp` (1904 px wide, with a 960 px `-s` copy), enlarged from the approved front page design |
| Pictures | `public/img/`, keep the file name to swap one. Names ending `-s` are the phone-size copies |

After the domain is known, make the `og:image` address in `index.html` a full URL so link previews show the picture.
