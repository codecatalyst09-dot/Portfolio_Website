# Conceptual Design Group (CDG), portfolio site

The portfolio of Sonu Kumar, architect in Delhi.

    npm install
    npm run dev       # work on it, http://localhost:5173
    npm run build     # writes the finished site to dist/

Upload the contents of `dist/` to any static host (Netlify, Vercel, Cloudflare Pages, cPanel). It needs a web server: opening `dist/index.html` by double-click will not run the page script.

| To change | Edit |
| --- | --- |
| Words, phone, email, order of sections | `index.html` |
| Colours, type sizes, spacing | `src/tokens.css` |
| Layout | `src/style.css` |
| Menu, booking form, tabs, picture viewer | `src/main.js` |
| Hero photos | `public/img/hero-*.webp`, 2560 px wide, with a 1280 px `-s` copy of each. They change every 2 seconds (`src/main.js`). Stock photographs from Unsplash |
| Pictures | `public/img/`, keep the file name to swap one. Names ending `-s` are the phone-size copies |

After the domain is known, make the `og:image` address in `index.html` a full URL so link previews show the picture.
