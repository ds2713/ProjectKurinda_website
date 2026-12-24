# kurinda.space

The website of Kurinda: low-cost, open-source ground sensors for the gap between satellite passes.
One static page, plain HTML, CSS and JavaScript. No build step, no framework, nothing to install.
GitHub Pages serves the `main` branch at kurinda.space (`CNAME`; don't edit it). The full brief is in `SPEC.md`.

## How the site is laid out

| Path | What it is |
| --- | --- |
| `index.html` | The page. Every card's text is here as real HTML, so the page reads as an ordinary long page without JavaScript. The `<head>` carries the title, description, sharing tags and favicon. |
| `404.html` | GitHub Pages serves this for any missing URL, such as the old pages. Same CSS, no scene, all paths absolute (`/css/style.css`). |
| `css/style.css` | All styling: paper cards, the nav bar, the no-JavaScript long page (`html.no-js`) and the scene layout (`html.js`). |
| `js/scene.js` | The engine and drawing kit. It renders the cards from `story.json`, draws the card pictures, moves the camera stop by stop and handles wheel, swipe, keys and the nav. |
| `js/levels/` | One file per stop: `orbit.js` (0), `earth.js` (1), `rwanda.js` (2), `catchment.js` (3), `sensor.js` (4), `plan.js` (5), `team.js` (6), `join.js` (7). Stops 4 to 7 load only once the visitor leaves the first screen. |
| `content/story.json` | All site text: cards, nav, buttons, canvas labels, footer, the 404 page. |
| `assets/data/` | Map data: `world-simple.js` (Natural Earth countries) and `rwanda-elev.png` (Rwanda elevation for stop 2), plus their sources. |
| `assets/img/` | Logo (`kurinda-logo.svg`), favicons, the share image (`share.jpg`), `sensor/` (V1.1: pictures for the model, and photos), `team/` (photos, 420 px square WebP) and `logos/` (team members' employers). |
| `assets/papers/` | The three PDFs linked from the site. |
| `.claude/` | Local tools: `serve.ps1` (preview server), `check-links.ps1` (link check), `simplify-world.ps1` (makes `world-simple.js`). |

## Editing text

All text lives in `content/story.json`. Change it there, then make the same change in `index.html`
(and `404.html` for the `notFound` block), because readers without JavaScript see the HTML.

- `{TODO}` in a string marks an unknown. It shows as a yellow TODO tag. Don't remove it until the fact is known and sourced.
- `{EMAIL}` becomes the contact link (`site.email`, info@kurinda.space).
- `titleLogo` on a stop shows that picture as its title; `title` is then the alt text.
- Each person in `team` can have a `photo` (a square WebP in `assets/img/team/`; without one the slip and polaroid stay striped) and a `logo` (`src`, and `w` and `h` in CSS pixels, chosen so wide and square logos take up about the same area).
- `labels` holds the words drawn on the card pictures (Rwanda, pass, event, scale labels and so on). Keys starting with `_` are notes for editors and are not shown.
- `site.title` and `site.description` must match the `<title>`, `meta description`, `og:title` and `og:description` in `index.html`.

The check: open the page with the browser console open. `js/scene.js` warns
`index.html text differs from story.json in #…` for any card or footer whose words differ, and
`index.html <head> … differs from story.json site` for the title or description. No warnings means the two match.

## Preview locally

Windows PowerShell, from the repo root:

```powershell
powershell -ExecutionPolicy Bypass -File .claude\serve.ps1 -Port 8080
```

Then open http://localhost:8080/. Like GitHub Pages, the server answers a missing URL with `404.html`.
Opening `index.html` straight from disk doesn't work, because the browser blocks `fetch` of `story.json` from `file://`.

To check every link (local files, PDFs, anchors, external URLs, mailto):

```powershell
powershell -ExecutionPolicy Bypass -File .claude\check-links.ps1
```

Add `-All` to list every link, not only failures, and `-Offline` to skip external URLs.

Lighthouse (mobile) needs Node. On this machine Node is unpacked in `%LOCALAPPDATA%\node` and Lighthouse is in `%LOCALAPPDATA%\kurinda-tools`; with the preview server running:

```powershell
$env:CHROME_PATH = "${env:ProgramFiles(x86)}\Google\Chrome\Application\chrome.exe"; & "$env:LOCALAPPDATA\node\node-v26.14.0-win-x64\node.exe" "$env:LOCALAPPDATA\kurinda-tools\node_modules\lighthouse\cli\index.js" http://localhost:8080/ --chrome-flags="--headless=new" --view
```

Lighthouse won't audit a page served with status 404: test `/404.html` directly (its SEO score is low on purpose, because it is `noindex`).

## Loading order

The first card is shown by a small inline script in `index.html` before `js/scene.js` loads, and scene.js leaves a card's HTML alone when it already matches story.json, so the first text paints at once. The Google Fonts stylesheet loads without blocking the page (`#fontcss`); scene.js waits for it, at most 3 s, before drawing canvas labels. The logo is `kurinda-logo.svg`. Team photos and employer logos load only when the visitor moves past the first screen.

## Reduced motion

The page follows the visitor's `prefers-reduced-motion` setting: the camera jumps between stops instead of flying,
each stop is one still picture, and the cards swap without peeling. To test this without changing the system setting,
add `?motion=reduce` to the URL (for example http://localhost:8080/?motion=reduce).
`js/scene.js` treats the switch exactly like the media query, and it puts `reduce-motion` on `<html>`,
which turns off the CSS animations. Those rules in `css/style.css` mirror the `@media (prefers-reduced-motion: reduce)` block; keep the two the same.

## Rwanda elevation (stop 2)

`assets/data/rwanda-elev.png` is baked from the twelve Terrain Tiles in `assets/data/terrain-rwanda/`:

```powershell
powershell -ExecutionPolicy Bypass -File assets/data/terrain-rwanda/bake.ps1
```

The crop, smoothing and encoding are described in `assets/data/terrain-rwanda/README.md`. Attribution is required and is in the footer.
`world-simple.js` is made the same way from `world-50m.js` with `.claude/simplify-world.ps1`.

## Wording rules

Only claims from the sources in `SPEC.md` (the RSA overview, the STFC application and the IAC 2025 and 2026 papers).
Never in site text: warning, alert, early warning system, real-time or live data, end-to-end system, or expansion plans.
Pictures that are not data say so (ILLUSTRATION). Unknowns are marked `{TODO}`.
Every dataset the site uses is credited in the footer.
