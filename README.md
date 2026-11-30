# Jugnu Salon Kohat — Website

Professional, modular build of the Jugnu Salon Kohat website. The design, content, animations and behaviour are exactly the same as the original site — only the file structure and code organization were separated.

## How to run

The site is powered by a small Node.js server (it serves the pages and also provides the content API and the admin panel), so open it through the server, not by double-clicking the HTML files.

```bash
cd my-website
node server.js
```

Then open:

- Website: http://localhost:4173/
- Admin panel: http://localhost:4173/admin (first visit asks you to create the admin account)

To use a different port:

```bash
PORT=5000 node server.js
```

Requirements: Node.js 22.5+ (uses the built-in `node:sqlite`). No `npm install` is needed — there are no external dependencies.

## Project structure

```
my-website/
├── index.html                  Home page
├── pages/
│   ├── services.html           Services page
│   ├── transformations.html    Before / after transformations
│   └── tiktok-gallery.html     TikTok reels gallery
├── css/
│   ├── style.css               Base: tokens, layout, typography, hero
│   ├── components.css          Sections, cards, gallery, interior pages
│   ├── animations.css          Keyframes and scroll-reveal rules
│   └── responsive.css          All media queries (mobile-first, in cascade order)
├── js/
│   ├── cms-public.js           Loads published content from /api/content and applies it
│   ├── main.js                 Shared setup: helpers, GSAP/Lenis boot, hydration hook
│   ├── navigation.js           Nav, mobile menu, smooth anchors, scroll state
│   ├── animations.js           Hero image sequence, GSAP reveals, parallax, counters
│   ├── slider.js               Before/after slider, review carousel, review deck
│   └── interactions.js         Lightbox, filters/search, booking form, cursor
├── images/
│   ├── logo/                   Favicon
│   ├── hero/                   Hero stills + hero-seq/ (sequence frames) + video poster
│   ├── gallery/                About, before/after, transform/, social/
│   ├── services/pricelist/     Price list photos
│   ├── products/               (reserved for product photos)
│   └── icons/                  (reserved for icons)
├── videos/
│   ├── hero/                   Hero background video
│   ├── gallery/                (reserved for gallery videos)
│   └── tiktok/                 (reserved for TikTok videos)
├── fonts/                      (place self-hosted fonts here if you ever go offline)
├── assets/
│   └── uploads/                Photos/videos uploaded through the admin panel
├── admin/                      Admin panel assets
├── lib/seed.js                 Default content (texts, images, lists, settings)
├── data/                       SQLite database (created on first run; not in the ZIP)
└── server.js                   Node server: static files, /api, /admin, /preview
```

## Pages and links

- All internal links use relative paths, so the folder can be moved as a whole.
- `index.html` links to `pages/services.html`, `pages/transformations.html`, `pages/tiktok-gallery.html`.
- Interior pages link back to the home page sections (`../index.html#...`) and to the booking form (`../index.html?service=...#book`).
- Every page gets its content from `GET /api/content`. If the server/API is unreachable the original static HTML is shown unchanged.

## Fonts and libraries

- Fonts: Bellefair, Great Vibes, Jost, Playfair Display — loaded from Google Fonts.
- GSAP 3.12 + ScrollTrigger and Lenis — loaded from CDN.
- `prefers-reduced-motion` is respected; animations are skipped for users who ask for reduced motion.

## Content management

The admin panel (`/admin`) edits texts, images, videos, service lists, gallery items, opening hours and contact/social settings. Changes are saved as drafts; use **Publish** to make them live. Preview links (`/preview`) show drafts without publishing.

## Static preview only

If you open the HTML files directly from disk, the pages still render, but the admin/API-backed content (CMS text and list hydration) will not load — that requires running `node server.js`. Use the server for the complete experience.
