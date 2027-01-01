# Conceptual Design Group (CDG), portfolio site

The portfolio of Sonu Kr. Pandit, architect in Delhi.

    npm install
    npm run dev       # work on it, http://localhost:5173
    npm run build     # writes the finished site to dist/

Upload the contents of `dist/` to any static host (Netlify, Vercel, Cloudflare Pages, cPanel). It needs a web server: opening `dist/index.html` by double-click will not run the page script.

| To change | Edit |
| --- | --- |
| Front page words, phone, email | `index.html` |
| The About, Research and Projects pages | `about.html`, `research.html`, `projects.html`. Each has its own copy of the menu and footer, so change a phone number, email or menu link in all four pages |
| Colours, type sizes, spacing | `src/tokens.css` |
| Layout | `src/style.css` |
| Menu, slideshows, opening screen | `src/main.js` |
| Booking form | `src/home.js` |
| The project categories, their galleries (Project Management & Execution is a name only), picture viewer | `src/projects.js` |
| Scroll animations | `src/motion.js` |
| Front video | `public/video/hero.mp4` and the phone-size `hero-s.mp4`: two walkthrough clips joined as a loop, slowed to half the original speed (30 frames a second, with one made in-between frame after each real one) |
| Front still | `public/img/walk.webp` (and `walk-s.webp`), the first frame of that video, shown until it plays |
| Pictures | `public/img/`, keep the file name to swap one. Names ending `-s` are the phone-size copies |

After the domain is known, make the `og:image` address in `index.html` a full URL so link previews show the picture.
