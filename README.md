# Conceptual Design Group (CDG), portfolio site

The portfolio of Sonu Kumar, architect in Delhi.

    npm install
    npm run dev       # work on it, http://localhost:5173
    npm run build     # writes the finished site to dist/

Upload the contents of `dist/` to any static host (Netlify, Vercel, Cloudflare Pages, cPanel). It needs a web server: opening `dist/index.html` by double-click will not load the 3D model.

| To change | Edit |
| --- | --- |
| Words, phone, email, order of sections | `index.html` |
| Colours, type sizes, spacing | `src/tokens.css` |
| Layout | `src/style.css` |
| The 3D farmhouse (1 unit = 1 foot) | `src/house.js` |
| Scroll sequence, tabs, picture viewer | `src/main.js` |
| Pictures | `public/img/`, keep the file name to swap one. Names ending `-s` are the phone-size copies |

After the domain is known, make the `og:image` address in `index.html` a full URL so link previews show the picture.
