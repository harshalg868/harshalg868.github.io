# Harshal Gawande, engineering portfolio

Live site: https://harshalg868.github.io

A plain static website. There is no build step. GitHub Pages serves these files exactly as they are, so what you see in this folder is what goes live.

## The rule for every change

The site should be **lightweight, full of detail, and never lag.**

- Keep every detail. Make things faster by doing less hidden work, not by removing parts, text or image quality.
- Check each change on a phone as well as a laptop.
- Check these widths: 360 px (a phone), 980 px tall (a phone's "Desktop site" view) and 1366 px (a laptop).
- Keep to the size limits below.

## What is where

| Place | What it holds |
| --- | --- |
| `index.html` | Home page: intro, 3D board, projects, about, contact |
| `bldc.html` | Sensorless BLDC controller: the 3D flyover, the blog, the build, design files, specs, questions, glossary and references |
| `dcm.html` | DC motor driver, laid out the same way with a photo flyover |
| `lf.html` | PID line follower |
| `holonomic.html` | Three-wheel holonomic robot |
| `rcboat.html` | RC airboat |
| `rtf.html` | Robo-Tech Forum club page and Robocon |
| `configurator.html` | Demo of the Flux 3D V1 configurator app, on a simulated controller. Linked from the "Configurator app" section of `bldc.html` |
| `stats.html` | Private visitor stats page for the owner (see below) |
| `css/site.css` | Look shared by every page: colours, fonts, top bar, footer, buttons |
| `css/blog.css` | Parts shared by the project pages: chapters, figures, photo grids |
| `css/flyover.css` | The full-screen flyover on `bldc.html` and `dcm.html`: its screens, text cards, close button and dots |
| `css/pages/<page>.css` | Styles used by one page only, named after the page |
| `js/site.js` | Top bar and phone menu, on every page |
| `js/common.js` | Shared helpers: `REDUCE` (less motion), `live()` (runs an animation only while it is on screen), autoplay for videos marked `data-auto` |
| `js/flyover.js` | Opens and closes the flyover: the "Fly over" button, the close button, Esc and the Back button, and links from a card to a chapter |
| `js/pages/<page>.js` | Animations and simulators used by one page only |
| `js/scene.js` | The 3D board (three.js), used on the home page and the BLDC page |
| `3d/` | Textures of the board and `parts.json`, the list of every part with its size and place |
| `img/` | Photos and pictures |
| `media/` | Videos and their poster pictures |
| `files/` | The resume PDF |

The page addresses (`bldc.html` and so on) stay at the top level, so old links keep working.

## How a project page with a flyover is laid out

`bldc.html` and `dcm.html` read top to bottom in this order: the top section (its two buttons go to the blog and to the build, and the round "Fly over" button at the edge of the board opens the flyover), a short "Why we built it", the blog, the build, the lessons (BLDC only), the design files (BLDC only), key specs, questions, glossary, references and "What comes next". Scrolling goes straight from the top into the blog.

The flyover is the block `<div class="flyover" id="fly">` right after the top section. Each `<section class="step" data-i="...">` inside it is one screen, numbered 0 (the opening screen) to 10 (the end screen). To change a card, edit its text there. The camera stop for each screen is in the list `keys` in `js/scene.js` (BLDC) or `K` in `js/pages/dcm.js` (DC motor driver), in the same order. A link to `#fly` anywhere on the page opens it, and `bldc.html#fly` opens it straight away.

**Screen sizes.** Held upright up to 1100 px wide (phones, tablets and a phone's "Desktop site" view), the top section stacks: top bar, "All projects", the board area (`.hero-board`) with the Fly over button under it, then the title, intro and buttons. `css/flyover.css` holds this rule, and `js/scene.js` and `js/pages/dcm.js` use the same media query to centre the board or photo on `.hero-board`; change all three together. On a laptop the button sits at the board's edge.

**Chapter list.** The "In this blog" list (`.blog .side`) sits beside the blog down to 861 px wide. Below that, `js/common.js` adds a Chapters button that opens the same list as a sheet, on every page that has one.

## Change some text

Open the page's `.html` file, find the sentence and change it. Text sits in normal HTML tags such as `<p>`, `<h2>` and `<li>`. Save, preview, publish.

## Swap a photo

1. Get the photo ready (see the size limits), and give the new file the same name as the old one in `img/`. Then nothing else needs to change.
2. If you use a new name, change the `src="./img/..."` in the page and the `width` and `height` beside it, so the page does not jump while it loads.
3. Some big photos also have smaller copies for phones, named `<photo>-800.jpg` and `<photo>-1200.jpg`, listed in the image's `srcset`. When you replace such a photo, make new smaller copies too (same name, 800 and 1200 px wide), or delete the `srcset` and `sizes` from that image. The DC motor driver's top photo (`img/dcm-1.jpg`) has no smaller copy on purpose: the flyover zooms into it, so phones need the full size.
3. Write a short `alt` text that says what the photo shows.
4. Raise the version number (see below), so phones load the new photo.

## Add a project page

1. Copy the page that is closest to it, for example `lf.html`, and rename it.
2. Change the title, the `<meta name="description">`, the `og:` lines and the content.
3. If it needs its own styles or animations, add `css/pages/<page>.css` and `js/pages/<page>.js`, and link them the same way as the page you copied.
4. Add a card for it in the Projects section of `index.html`.

## Preview on your computer

The 3D board only loads from a small local server, not by double-clicking the file. In this folder run:

```
python -m http.server 8000
```

Then open http://localhost:8000 in your browser. Press Ctrl+C to stop it. To see the phone layout, open the browser's developer tools and switch on the device toolbar.

## Publish

Commit your change and push it to the `main` branch, with GitHub Desktop or with:

```
git add -A
git commit -m "Say what you changed"
git push
```

GitHub Pages puts it live in about a minute. The Actions tab on GitHub shows when it is done.

## Version numbers

Every page loads its styles and scripts with a version at the end, such as `./css/site.css?v=20261227a`. Phones keep old copies for a while, and a new version makes them fetch the new files. When you change any file in `css/`, `js/` or `3d/`, put a new version in every page, for example today's date and a letter:

```
sed -i -E 's/v=20[0-9]{6}[a-z]/v=20270110a/g' *.html
```

On Windows without `sed`, use your editor's "replace in all files".

## Undo a bad change

On GitHub, open the commit in the History and choose "Revert", or run:

```
git revert <commit id>
git push
```

This adds a new commit that undoes the old one, so nothing is lost.

## Size limits

| Kind | Limit |
| --- | --- |
| Photo | Longest side 1600 px at most, JPEG at quality about 80, under 400 KB. Remove location data (EXIF) before you add it. |
| Photo you can zoom into | Up to 2400 px, only where the page links to the full size. |
| Video | H.264 MP4, up to 848 × 480 (or 576 × 1032 if upright), about 1.5 Mbit/s at most, under 4 MB, no sound track. Give it a poster JPEG, `preload="none"`, `muted`, `playsinline` and `data-auto`. |
| 3D textures in `3d/` | Leave them as they are. They hold the traces and silkscreen detail. |

Every photo below the first screen gets `loading="lazy"`, and every video starts only when it is on screen.

## Keep it fast

- Start every animation with `live(element, draw)` from `js/common.js`, so it runs only while it is on screen.
- On phones, nothing blurs over the moving 3D board (`backdrop-filter` is switched off there in the CSS).
- The 3D board merges its parts into a few draw calls while it is in one piece. On phones it draws at 30 frames a second when nothing moves, and it lowers the resolution only while the page scrolls, then returns to full sharpness.
- To check the board's speed, add `?perf` to the address, for example `bldc.html?perf`, for a frame-time readout. `?phone` uses the phone settings on a computer, and `?legacy` runs the old, heavier setup to compare with.

## Contact details

The contact rows use an email address, a WhatsApp username link, LinkedIn and GitHub. No phone number goes on the site, in the code or in the resume copy.

## Visitor counter

The site counts page views with [GoatCounter](https://www.goatcounter.com), which shows counts, pages, referrers, browsers, screen sizes and countries, with no cookies and no names. The dashboard is private: it opens only with Harshal's own GoatCounter sign-in, and no page shows a count or links to it. Keep GoatCounter's public-access setting off so it stays that way.

- The code lives in one place: the "Visitor counter" block at the end of `js/common.js`. It loads `https://gc.zgo.at/count.js` async and only when the page is on harshalg868.github.io, so a local copy or a preview is never counted.
- To point it at another GoatCounter account, change `COUNTER` in that block.
- To remove the counter, delete that block and raise the version number on `js/common.js`.

### Private stats page

`stats.html` (with `css/pages/stats.css` and `js/pages/stats.js`) shows the visitor numbers in the site's own style. The only link to it is the small **Owner** link in the home page footer; search engines are told not to list it, and it does not count its own visits.

- It opens locked. The owner pastes a GoatCounter API key that can only read statistics; the key is kept in that browser's local storage and sent only to `harshal.goatcounter.com`. **Lock** removes it. Never put a key in any file in this repo.
- It asks GoatCounter's API for the totals, top pages, referrers, countries and systems, a few requests at a time (the API allows 4 a second). Each list loads on its own, so one failed list leaves the rest. If the totals call fails, it tries again without a start date, then adds up the per-page numbers, and if all fail it shows GoatCounter's own error text and checks the key with `/me`.
- It shows exactly the last 7, 30 or 90 days on the phone's own clock, ending today; days with no visits show as 0. GoatCounter counts visits: one person on one page, counted again on each other page they open, but not again on the same page within 8 hours.
- It reloads the numbers when the page comes back into view, every 2 minutes while open, and on **Refresh**. Errors show a **Try again** button.
- Brave Shields (and other blockers) can stop it reaching GoatCounter, and stop visits from Brave being counted. Turning Shields off for the site fixes the page.
- Its content-security policy lets it talk only to `harshal.goatcounter.com` and load only its own scripts. If the GoatCounter account name changes, update `API` in `js/pages/stats.js` and `connect-src` in `stats.html`.

## Configurator demo

`configurator.html` is the configurator app that the Flux 3D V1 firmware serves from the ESP32 over its own Wi-Fi, running here on a simulated controller so it works in any browser. The BLDC page shows only a still picture (`img/configurator.jpg`, with an `-800` copy) and a button, so none of the app loads until someone opens it.

- `js/pages/configurator-sim.js` is the simulator. It replaces `WebSocket` with a fake controller, answers every command with made-up numbers, and connects on load. The **100 CONFIG** and **000 RUN** buttons in the yellow strip stand in for the board's DIP switch.
- `js/pages/configurator.js` is the app itself, the same code the board serves. It must load after the simulator.
- `css/pages/configurator.css` is its look, including the phone layout (tabs across the top, toolbar at the bottom).
- To use this copy with a real board, remove the simulator script from `configurator.html`, type the board's address in the box and press **Connect**. The copy on the board connects to the address it was loaded from by itself; that line is left out here (see the comment in `configurator.js`), because the simulator connects instead.
- Every number, test result and log on the demo is simulated. Keep the yellow strip and the "(simulated)" labels, and never put the board's Wi-Fi name or password in any file here.

