// Kurinda: the shared engine. One fixed scene; the camera moves stop by stop.
// Drawing kit and camera path come from prototypes/zoom-flow.html (card pictures drawn once,
// scaled around a shared point and cross-faded; only live parts redrawn each frame).
// Stepping comes from prototypes/style-a.html: one gesture, one stop, and the camera catches there.
import buildOrbit from './levels/orbit.js';
import buildEarth from './levels/earth.js';
import buildRwanda, { STRIP } from './levels/rwanda.js';
import buildCatchment, { wireModes } from './levels/catchment.js';

// Reduced motion: the media query, or the test switch ?motion=reduce (the browser pane cannot emulate the query).
// The switch also puts .reduce-motion on <html> (inline script in index.html), which mirrors the CSS @media rules.
const motionParam = new URLSearchParams(location.search).get('motion') === 'reduce';
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches || motionParam;
if (motionParam) document.documentElement.classList.add('reduce-motion');
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const WORK = 5;              // stops 0..4 are "Our work"; 5 plan, 6 team, 7 work with us
const SENSOR = 4;            // "Our sensor", the last of them: from here on the pictures are fetched later
const SHEET = 8;             // one step past stop 7: the footer sheet

// ---------- text: content/story.json, rendered as real HTML ----------
let TEXT = null;
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const inline = s => esc(s).replace(/\{TODO\}/g, '<span class="todo">TODO</span>')
  .replace(/\{EMAIL\}/g, `<a href="mailto:${esc(TEXT.site.email)}">${esc(TEXT.site.email)}</a>`);
const linkList = ls => ls && ls.length ? `<ul class="links">${ls.map(l => `<li><a href="${esc(l.href)}" target="_blank" rel="noopener">${esc(l.text)}</a></li>`).join('')}</ul>` : '';
// stop 2's time strip (day 1 to the next pass) and stop 3's scale toggle; positions come from js/levels/rwanda.js
const pct = d => (STRIP.x0 + d / STRIP.days * STRIP.w).toFixed(2) + '%';
function stripHTML(t) {
  let line = '', days = ''; for (let d = 1; d <= STRIP.days; d++) days += `<span class="lb" style="left:${pct(d - .5)}">${esc(t.day.replace('{d}', d))}</span>`;
  for (let d = 0; d <= STRIP.days; d++) line += `<span class="tk" style="left:${pct(d)}"></span>`;
  line += `<span class="ev" style="left:${pct(STRIP.ev[0])};width:${((STRIP.ev[1] - STRIP.ev[0]) / STRIP.days * STRIP.w).toFixed(2)}%"></span><span class="cur" style="left:${pct(0)}"></span>`;
  return `<figure class="strip" data-strip><div class="days">${days}</div><div class="line" aria-hidden="true">${line}</div><figcaption><span class="lb first" style="left:${pct(0)}">${esc(t.start)}</span><span class="lb evl" style="left:${pct((STRIP.ev[0] + STRIP.ev[1]) / 2)}">${esc(t.event)}</span><span class="lb next" style="left:${pct(STRIP.days)}">${esc(t.end)}</span></figcaption>${t.source ? `<p class="note">${inline(t.source)}</p>` : ''}</figure>`;
}
function modesHTML(m) {
  return `<div class="dock"><div class="modes" role="group" aria-label="${esc(m.label)}">${m.items.map((x, i) => `<button type="button" data-mode="${esc(x.id)}" aria-pressed="${i ? 'false' : 'true'}">${esc(x.button)}</button>`).join('')}</div>` +
    `<ul class="mnotes" aria-live="polite">${m.items.map((x, i) => `<li data-mode-note="${esc(x.id)}"${i ? '' : ' class="on"'}>${inline(x.note)}</li>`).join('')}</ul></div>`;
}
// a team slip's pictures: the photo (or a striped placeholder) on the left, the employer's logo top right. Both are decorative
// (the name and the employer are in the text), and lazy, so nothing loads before the team card is on screen.
const slipPics = m => `<span class="ph" aria-hidden="true">${m.photo ? `<img src="${esc(m.photo)}" alt="" width="420" height="420" loading="lazy">` : ''}</span>` +
  (m.logo ? `<img class="org" src="${esc(m.logo.src)}" alt="" width="${m.logo.w}" height="${m.logo.h}" loading="lazy">` : '');
// stop 4: the parts of the sensor (a click turns the model to it) and the photos (a click opens one whole on the table); js/levels/sensor.js
function partsHTML(s) {
  return `<ul class="parts">${s.parts.map((p, i) => `<li><button type="button" data-part="${esc(p.id)}" data-short="${esc(p.short)}" aria-pressed="false"><i>${i + 1}</i><span>${esc(p.name)}</span> <small>${esc(p.part)}</small> <span class="more">${esc(p.more)}</span></button></li>`).join('')}</ul>` +
    `<p class="tlhead">${esc(s.photos.head)}</p><div class="shots">${s.photos.items.map(p => `<button type="button" data-shot="${esc(p.id)}"${p.lie ? ' data-lie' : ''}${p.tags ? ` data-tags="${esc(p.tags.join('|'))}"` : ''} aria-pressed="false"><img src="${esc(p.src)}" alt="${esc(p.alt)}" width="${p.w}" height="${p.h}" loading="lazy"><span>${esc(p.caption)}</span></button>`).join('')}</div>`;
}
function stopHTML(s, i) {
  const H = i ? 'h2' : 'h1';
  let h = `<article class="card"><${H} id="${esc(s.id)}-h">${s.titleLogo ? `<img src="${esc(s.titleLogo)}" alt="${esc(s.title)}" width="1191" height="439">` : esc(s.title)}</${H}>`;
  if (s.mission) h += `<p class="mission">${inline(s.mission)}</p>`;
  (s.body || []).forEach(p => h += `<p>${inline(p)}</p>`);
  if (s.strip) h += stripHTML(s.strip);
  if (s.modes) h += modesHTML(s.modes);
  (s.timeline || []).forEach(b => {
    h += `<p class="tlhead">${esc(b.head)}</p><ol class="timeline">` + b.items.map(it =>
      `<li${b.past ? ' class="past"' : ''}${it.pin ? ` data-pin="${esc(it.pin)}"` : ''}><b>${esc(it.when)}</b> ${inline(it.text)}${it.link ? ` <a href="${esc(it.link.href)}" target="_blank" rel="noopener">${esc(it.link.text)}</a>` : ''}</li>`).join('') + '</ol>';
  });
  if (s.team) h += `<ul class="team">${s.team.map(m => `<li${m.former ? ' class="former"' : ''} data-pin="${esc(m.name)}">${slipPics(m)}<b>${esc(m.name)}</b> <span class="place">${inline(m.place)}</span> ${inline(m.line)}${m.linkedin ? ` <a class="in" href="${esc(m.linkedin)}" target="_blank" rel="noopener" aria-label="LinkedIn: ${esc(m.name)}">LinkedIn</a>` : ''}</li>`).join('')}</ul>`;
  if (s.parts) h += partsHTML(s);
  if (s.note) h += `<p class="note">${inline(s.note)}</p>`;
  h += linkList(s.links);
  if (s.email) h += `<p class="dock">${s.emailLead ? `<span class="lead">${esc(s.emailLead)}</span>` : ''}<a class="mail" href="mailto:${esc(TEXT.site.email)}">${esc(TEXT.site.email)}</a></p>`;
  if (s.parts) h += `<div class="dock"><p id="partNow" aria-live="polite" data-rest="${esc(s.hint)}" data-shot="${esc(s.photos.hint)}">${esc(s.hint)}</p></div>`;
  return h + '</article>';
}
function footerHTML(f) {
  return `<div class="cols"><div><h2 id="${esc(f.id)}-h">${esc(f.title)}</h2>${linkList(f.links)}</div>` +
    `<div><h2>${esc(f.contactTitle)}</h2>${f.contact.map(p => `<p>${inline(p)}</p>`).join('')}${[].concat(f.credits).map(c => typeof c === 'string' ? `<p class="credits">${inline(c)}</p>` : `<p class="credits">${inline(c.text)}${c.link ? ` <a href="${esc(c.link.href)}" target="_blank" rel="noopener">${esc(c.link.text)}</a>` : ''}</p>`).join('')}</div></div>`;
}
const norm = el => { const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), out = []; while (w.nextNode()) { const t = w.currentNode.data.replace(/\s+/g, ' ').trim(); if (t) out.push(t) } return out.join(' ') };
function renderText() {
  // story.json wins; index.html keeps the same words for readers without JavaScript
  const swap = (el, html) => {
    const t = document.createElement('template'); t.innerHTML = html;
    const a = norm(el), b = norm(t.content);
    if (a !== b) console.warn(`index.html text differs from story.json in #${el.id}:\n  html: ${a}\n  json: ${b}`);
    // identical markup stays in place: replacing it would repaint the first card late (and delay Largest Contentful Paint)
    const squash = s => s.replace(/>\s+</g, '><').trim();
    if (squash(el.innerHTML) !== squash(t.innerHTML)) el.innerHTML = html;
  };
  // the head mirrors site.title and site.description (also in the og: tags, for link previews)
  const head = [['title', document.title], ['og:title', $('meta[property="og:title"]')?.content], ['description', $('meta[name="description"]')?.content], ['og:description', $('meta[property="og:description"]')?.content]];
  head.forEach(([k, v]) => { const want = k.endsWith('title') ? TEXT.site.title : TEXT.site.description; if (v !== want) console.warn(`index.html <head> ${k} differs from story.json site:\n  html: ${v}\n  json: ${want}`) });
  TEXT.stops.forEach((s, i) => { const sec = $(`.stop[data-stop="${i}"]`); if (sec) swap(sec, stopHTML(s, i)) });
  swap($('#papers'), footerHTML(TEXT.footer));
  $$('[data-t]').forEach(el => { const [a, b] = el.dataset.t.split('.'); el.textContent = TEXT[a][b] });
  $('#workMenu').innerHTML = TEXT.stops.slice(0, WORK).map(s => `<a href="#${esc(s.id)}">${esc(s.name)}</a>`).join('') +
    `<hr><a href="#${esc(TEXT.footer.id)}">${esc(TEXT.footer.name)}</a>`;
  $('#workMenu').setAttribute('aria-label', TEXT.nav.menuLabel); $('#navBtn').setAttribute('aria-label', TEXT.nav.button);
  const ui = TEXT.ui;
  $('#loading span').textContent = ui.loading;
  $('#alt .lbl').textContent = ui.altitude;
  $$('#alt .tape span').forEach((s, i) => s.textContent = ui.tape[i]);
  $('#next span').textContent = ui.next; $('#next').setAttribute('aria-label', ui.nextLabel);
  $('#back span').textContent = ui.back; $('#back').setAttribute('aria-label', ui.backLabel);
}
// stop ids and names: from story.json, or read back from index.html if it did not load
let IDS = [], NAMES = [];

// ---------- drawing kit (from zoom-flow.html) ----------
const mk = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, w); c.height = Math.max(1, h); return c };
const rng = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 };
// Drawing is cut into slices of a few milliseconds, so the page keeps answering on a slow phone (long tasks were what held Lighthouse back).
// tick: let the browser do its own work first. breathe: the same, but only once this slice has used its time; it also waits out camera moves.
const ticks = [], chan = new MessageChannel(); let sliceT = performance.now();
chan.port1.onmessage = () => { sliceT = performance.now(); ticks.shift()() };
const tick = () => new Promise(r => { ticks.push(r); chan.port2.postMessage(0) });
// Once a visitor has asked for a page that is not drawn yet, the slices grow: getting there comes first.
const breathe = async () => { if (performance.now() - sliceT < (pending != null || waiting ? 45 : 9)) return; await tick(); while (anim) await late(50) };
const sm = (a, b, t) => { t = Math.min(1, Math.max(0, (t - a) / (b - a))); return t * t * (3 - 2 * t) };
function noise(n, seed, alpha, lo = 0, hi = 255) {        // rng() written out, and whole pixels at a time: this runs before the first picture
  const c = mk(n, n), g = c.getContext('2d'), d = g.createImageData(n, n), px = new Uint32Array(d.data.buffer), a = Math.round(alpha * 255) << 24; let s = seed | 0;
  for (let i = 0; i < px.length; i++) { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; const v = lo + ((t ^ t >>> 14) >>> 0) / 4294967296 * (hi - lo) + .5 | 0; px[i] = a | v << 16 | v << 8 | v }
  g.putImageData(d, 0, 0); return c;
}
const GRAIN = noise(256, 41, .08, 120);
function grain(g, W, H) { g.save(); g.globalCompositeOperation = 'source-atop'; g.fillStyle = g.createPattern(GRAIN, 'repeat'); g.fillRect(0, 0, W, H); g.restore() }
function makeKraft() {
  const n = 512, c = mk(n, n), g = c.getContext('2d', { willReadFrequently: true }), r = rng(5);   // kept in ordinary memory: it is saved as the page background, and reading it back from the graphics chip stalls the page
  g.fillStyle = '#c9a27a'; g.fillRect(0, 0, n, n); g.drawImage(noise(n, 3, .18, 60, 230), 0, 0);
  for (let i = 0; i < 900; i++) { const x = r() * n, y = r() * n, l = 4 + r() * 18, a = r() * Math.PI; g.strokeStyle = r() < .5 ? 'rgba(90,60,30,.18)' : 'rgba(255,240,210,.18)'; g.lineWidth = .6 + r() * .8; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a) * l / 2 + r() * 3, y + Math.sin(a) * l / 2, x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke() }
  for (let y = 0; y < n; y += 6) { g.fillStyle = 'rgba(80,50,20,.05)'; g.fillRect(0, y, n, 3) } return c
}
const KRAFT = makeKraft();
let W = 0, H = 0, DPR = 1, u = 1, F = null;
const sh = (g, b, ox, oy, a = .5) => { g.shadowColor = `rgba(30,18,8,${a})`; g.shadowBlur = b * u; g.shadowOffsetX = ox * u; g.shadowOffsetY = oy * u };
const kraftOver = (g, W, H, path, a) => { g.save(); g.clip(path); g.globalCompositeOperation = 'multiply'; g.globalAlpha = a; g.fillStyle = g.createPattern(KRAFT, 'repeat'); g.fillRect(0, 0, W, H); g.restore() };
const card = (g, W, H, path, col, s, a = .5) => { g.save(); sh(g, ...s); g.fillStyle = col; g.fill(path); g.restore(); kraftOver(g, W, H, path, a) };
function tag(g, t, x, y, rot = 0, side = 1, size = 14, paper = '#f3ead7') {
  if (!t) return; g.save(); g.font = `700 ${size * u}px "Courier Prime","Courier New",monospace`; const tw = g.measureText(t).width + 16 * u, x0 = side > 0 ? 0 : -tw; if (x + x0 < 4 * u) x = 4 * u - x0; else if (x + x0 + tw > W - 4 * u) x = W - 4 * u - tw - x0; g.translate(x, y); g.rotate(rot);
  g.shadowColor = 'rgba(40,22,8,.4)'; g.shadowBlur = 4 * u; g.shadowOffsetY = 2 * u; g.fillStyle = paper; g.fillRect(x0, -12 * u * size / 14, tw, 24 * u * size / 14); g.shadowColor = 'transparent'; g.fillStyle = '#2a2118'; g.textBaseline = 'middle'; g.fillText(t, x0 + 8 * u, 0); g.restore();
  return [x + x0, y - 12 * u * size / 14, tw, 24 * u * size / 14];   // where it ended up (unrotated), for hit areas
}
function pin(g, x, y, col = '#e3b62c') { g.save(); sh(g, 4, 3, 4); g.fillStyle = col; g.beginPath(); g.arc(x, y, 7 * u, 0, 7); g.fill(); g.restore(); g.save(); g.fillStyle = 'rgba(255,255,255,.55)'; g.beginPath(); g.arc(x - 2.2 * u, y - 2.2 * u, 2.3 * u, 0, 7); g.fill(); g.restore() }
function drawSat(g, x, y, s = 1, rot = -.35, ghost = false) {
  if (ghost) { // a pencil outline: the satellite seen through the card, behind the globe
    g.save(); g.translate(x, y); g.rotate(rot); g.scale(s, s); g.strokeStyle = '#2a2118'; g.lineWidth = 1.6 * u / s; g.setLineDash([4 * u / s, 2.5 * u / s]);
    g.strokeRect(-46 * u, -9 * u, 32 * u, 18 * u); g.strokeRect(14 * u, -9 * u, 32 * u, 18 * u); g.strokeRect(-10 * u, -11 * u, 20 * u, 22 * u);
    g.beginPath(); g.moveTo(-14 * u, 0); g.lineTo(-10 * u, 0); g.moveTo(10 * u, 0); g.lineTo(14 * u, 0); g.stroke(); g.restore(); return
  }
  g.save(); g.translate(x, y); g.rotate(rot); g.scale(s, s); g.shadowColor = 'rgba(30,18,8,.5)'; g.shadowBlur = 4 * u; g.shadowOffsetX = 3 * u; g.shadowOffsetY = 4 * u;
  g.fillStyle = '#2f6d9c'; g.fillRect(-46 * u, -9 * u, 32 * u, 18 * u); g.fillRect(14 * u, -9 * u, 32 * u, 18 * u); g.fillStyle = '#efe2c4'; g.fillRect(-14 * u, -1 * u, 28 * u, 2 * u); g.fillStyle = '#f2c230'; g.fillRect(-10 * u, -11 * u, 20 * u, 22 * u); g.restore()
}
const wire = (g, p, w = 1.5) => { g.save(); sh(g, 2, 3, 4, .45); g.strokeStyle = '#2e2a26'; g.lineWidth = w * u; g.stroke(p); g.restore() };

// ---------- world data (assets/data/world-simple.js sets window.WORLD) ----------
const D2R = Math.PI / 180, xyz = (lon, lat) => { const l = lon * D2R, p = lat * D2R; return [Math.cos(p) * Math.cos(l), Math.cos(p) * Math.sin(l), Math.sin(p)] };
const COUNTRIES = [];
let ARCLL = [], USE = new Uint8Array(0);   // shared arcs, and how many countries use each (2 = an inner border, to score)
function* worldSteps() {
  const WT = window.WORLD, [qsx, qsy] = WT.transform.scale, [qtx, qty] = WT.transform.translate, arcs = [], list = [];
  for (const a of WT.arcs) { let x = 0, y = 0; arcs.push(a.map(([s, t]) => { x += s; y += t; return [x * qsx + qtx, y * qsy + qty] })); yield }
  const use = new Uint8Array(arcs.length);
  const thin = arcs.map(a => { const out = [a[0]]; let [x, y] = a[0]; for (let i = 1; i < a.length - 1; i++) { const p = a[i]; if (Math.abs(p[0] - x) + Math.abs(p[1] - y) > .3) { out.push(p); x = p[0]; y = p[1] } } if (a.length > 1) out.push(a[a.length - 1]); return out });
  const join = (r, from) => { const out = []; for (const i of r) { const a = i < 0 ? from[~i].slice().reverse() : from[i]; for (let k = out.length ? 1 : 0; k < a.length; k++) out.push(a[k]) } return out };
  yield;
  for (const g of WT.objects.countries.geometries) {
    const ps = g.type === 'Polygon' ? [g.arcs] : g.type === 'MultiPolygon' ? g.arcs : [], rings = []; ps.forEach(p => p.forEach(r => { r.forEach(i => use[i < 0 ? ~i : i]++); rings.push(r) }));
    list.push({ name: (g.properties || {}).name || '', rings: rings.map(r => join(r, arcs)), small: rings.map(r => join(r, thin)) });
    yield;
  }
  COUNTRIES.length = 0; COUNTRIES.push(...list); ARCLL = arcs; USE = use;
}
async function readWorldCalmly() { for (const _ of worldSteps()) await breathe() }
const RWC = [29.88, -1.94], NWP = [29.55, -1.80]; // [lon,lat]: Rwanda's middle; a point in the western hills

// A satellite at phase t (0..1) along sampled orbit points, placed smoothly between samples.
// Going behind the globe it fades from solid card to a faint pencil outline and back, instead of vanishing.
function satOnGlobe(g, V, pts, t, s) {
  const n = pts.length - 1, f = ((t % 1) + 1) % 1 * n, i = Math.floor(f), w = f - i, a = pts[i], b = pts[Math.min(n, i + 1)];
  const [X, Y, z, x, y] = V.P(a[0] + (b[0] - a[0]) * w, a[1] + (b[1] - a[1]) * w, a[2] + (b[2] - a[2]) * w);
  const vis = Math.max(sm(-.15, .15, z), sm(.97, 1.12, Math.hypot(x, y))); // in front, or beside the disc
  const base = g.globalAlpha;
  if (vis < .999) { g.globalAlpha = base * (1 - vis) * .7; drawSat(g, X, Y, s, -.35, true) }
  if (vis > .001) { g.globalAlpha = base * vis; drawSat(g, X, Y, s) }
  g.globalAlpha = base;
  return [X, Y, vis];
}

// ---------- card globe (shared by the orbit and earth levels) ----------
function ViewC(cx, cy, R, l0, p0) {
  const l = l0 * D2R, p = p0 * D2R, e = [-Math.sin(l), Math.cos(l), 0], n = [-Math.sin(p) * Math.cos(l), -Math.sin(p) * Math.sin(l), Math.cos(p)], v = [Math.cos(p) * Math.cos(l), Math.cos(p) * Math.sin(l), Math.sin(p)];
  return { cx, cy, R, axes: [e, n, v], P(x, y, z) { const a = x * e[0] + y * e[1] + z * e[2], b = x * n[0] + y * n[1] + z * n[2]; return [cx + R * a, cy - R * b, x * v[0] + y * v[1] + z * v[2], a, b] } }
}
function ringVec(ring) {
  const n = ring.length, v = new Float64Array(n * 3);
  for (let i = 0; i < n; i++) { const l = ring[i][0] * D2R, p = ring[i][1] * D2R, c = Math.cos(p); v[i * 3] = c * Math.cos(l); v[i * 3 + 1] = c * Math.sin(l); v[i * 3 + 2] = Math.sin(p) }
  return v;
}
function landRing(V, p, P) {
  const e = V.axes[0], n = V.axes[1], v = V.axes[2], e0 = e[0], e1 = e[1], n0 = n[0], n1 = n[1], n2 = n[2], v0 = v[0], v1 = v[1], v2 = v[2], R = V.R, cx = V.cx, cy = V.cy, xy = new Float64Array(p.length / 3 * 2);
  let any = false, k = 0, x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
  for (let i = 0; i < p.length; i += 3) {
    const x = p[i], y = p[i + 1], z = p[i + 2]; let a = x * e0 + y * e1, b = x * n0 + y * n1 + z * n2;
    if (x * v0 + y * v1 + z * v2 > 0) any = true; else { const m = Math.sqrt(a * a + b * b) || 1; a /= m; b /= m }
    const X = cx + R * a, Y = cy - R * b; 
    xy[k++] = X; xy[k++] = Y; if (X < x0) x0 = X; if (X > x1) x1 = X; if (Y < y0) y0 = Y; if (Y > y1) y1 = Y;
  }
  if (!any || k < 6 || x1 < -40 || y1 < -40 || x0 > W + 40 || y0 > H + 40) return;       // behind the globe, too small to see, or off the screen
  P.moveTo(xy[0], xy[1]); for (let i = 2; i < k; i += 2) P.lineTo(xy[i], xy[i + 1]); P.closePath();
}
function landOf(V, c, P) { const vec = V.R < 300 ? c.vecS || (c.vecS = c.small.map(ringVec)) : c.vec || (c.vec = c.rings.map(ringVec)); for (let i = 0; i < vec.length; i++) landRing(V, vec[i], P) }
function split(V, pts) {
  const Fp = new Path2D(), Bk = new Path2D(); let prev = null; for (const q of pts) {
    const [X, Y, z, x, y] = V.P(q[0], q[1], q[2]), f = z >= 0 || x * x + y * y > 1, P = f ? Fp : Bk;
    if (prev && prev.f === f) P.lineTo(X, Y); else { P.moveTo(prev ? prev.X : X, prev ? prev.Y : Y); P.lineTo(X, Y) } prev = { f, X, Y }
  } return { F: Fp, B: Bk }
}
function orbitPts(inc, raan, r) { const i = inc * D2R, O = raan * D2R, a = [Math.cos(O), Math.sin(O), 0], b = [-Math.sin(O) * Math.cos(i), Math.cos(O) * Math.cos(i), Math.sin(i)]; return Array.from({ length: 361 }, (_, k) => { const t = k / 360 * 2 * Math.PI; return [0, 1, 2].map(d => r * (Math.cos(t) * a[d] + Math.sin(t) * b[d])) }) }
function front(V, pts, idx) { const p = new Path2D(); let pen = false; idx.forEach(j => { const [X, Y, z] = V.P(...pts[j]); if (z < 0) { pen = false; return } pen ? p.lineTo(X, Y) : p.moveTo(X, Y); pen = true }); return p }
const VLON = 22, VLAT = 14;
// drawn in slices: see breathe
let globeMs = 0;                                         // time spent drawing globes, without the waits in between: how fast is this device?
async function globeCalmly(...a) { const it = globeSteps(...a); for (;;) { const t = performance.now(), s = it.next(); globeMs += performance.now() - t; if (s.done) return s.value; await breathe() } }
function* globeSteps(R, onRw, o = {}) {
  let V = ViewC(0, 0, R, VLON, VLAT); const off = V.P(...xyz(...RWC));
  const cx = onRw ? F.cx - off[0] : F.cx, cy = onRw ? F.cy - off[1] : F.cy; V = ViewC(cx, cy, R, VLON, VLAT);
  const c = mk(W, H), g = c.getContext('2d'), disc = new Path2D(); disc.arc(cx, cy, R, 0, 7);
  card(g, W, H, disc, '#4f7f96', [16, 6, 10], .45);
  yield; const land = new Path2D(); for (const c of COUNTRIES) { landOf(V, c, land); yield }
  g.save(); g.clip(disc); g.save(); g.translate(-.9 * u, -.9 * u); g.fillStyle = '#e3c9a0'; g.fill(land); g.restore(); yield; card(g, W, H, land, '#c9a27a', [4, 2, 3], .55); yield;
  const gr = g.createRadialGradient(cx - R * .3, cy - R * .3, R * .2, cx, cy, R); gr.addColorStop(0, 'rgba(255,240,210,.12)'); gr.addColorStop(1, 'rgba(40,25,10,.25)'); g.fillStyle = gr; g.fill(disc);
  const rwanda = COUNTRIES.find(k => k.name === 'Rwanda');
  if (o.outline && rwanda) {
    const p = new Path2D(); rwanda.rings.forEach(r => { r.forEach(([lo, la], j) => { const [X, Y] = V.P(...xyz(lo, la)); j ? p.lineTo(X, Y) : p.moveTo(X, Y) }); p.closePath() });
    g.setLineDash([5 * u, 4 * u]); g.strokeStyle = 'rgba(42,33,24,.55)'; g.lineWidth = 1.3 * u; g.stroke(p); g.setLineDash([])
  }
  g.restore();
  const [ax, ay] = V.P(...xyz(...RWC)), lab = kit.labels.rwanda;
  if (o.pin) { pin(g, ax, ay); tag(g, lab, ax - 14 * u, ay + 14 * u, -.03, -1) }
  if (o.label) tag(g, lab, ax + R * .02 + 40 * u, ay - 30 * u, .03, 1);
  grain(g, W, H);
  const a = V.P(...xyz(RWC[0] - .5, RWC[1])), b = V.P(...xyz(RWC[0] + .5, RWC[1]));
  return { img: c, V, R, disc, unit: Math.hypot(b[0] - a[0], b[1] - a[1]), A: { rw: [ax, ay], c: [cx, cy] } }
}

// what the levels get: the kit, and the stage as it is when they are built
const kit = {
  reduce, mk, rng, tick, breathe, sm, sh, grain, card, kraftOver, tag, pin, drawSat, satOnGlobe, wire,
  D2R, xyz, RWC, NWP, COUNTRIES, ViewC, split, orbitPts, front, globeCalmly, KRAFT,
  noise, flatFrame: (...a) => flatFrame(...a), flatLayer: o => flatLayer(o), cardMap: (name, o) => flatLayer({ ...mapFit(name), ...o }), mapArea: () => mapArea(), LONDON: [-0.128, 51.507],
  get story() { return TEXT }, get at() { return anim || !ready || hold ? -1 : stop },
  get ARCLL() { return ARCLL }, get USE() { return USE }, paint: () => paint(),
  get W() { return W }, get H() { return H }, get u() { return u }, get F() { return F },
  get labels() { return (TEXT && TEXT.labels) || {} },
};

// ---------- placeholders for stops 2 to 6: a plain kraft card with the stop name, on the real zoom path ----------
const placeholder = (name, rect) => { let c = null; return { get img() { return c || (c = drawPlaceholder(name, rect)) } } };
function drawPlaceholder(name, rect) {
  const c = mk(W, H), g = c.getContext('2d'), p = new Path2D(); p.rect(...rect);
  card(g, W, H, p, '#c9a27a', [10, 4, 6], .55);
  g.save(); g.font = '700 100px "Stardos Stencil","Courier New",monospace'; const t = (name || '').toUpperCase(), k = Math.min(64 * u, 100 * rect[2] * .8 / Math.max(1, g.measureText(t).width));
  g.font = `700 ${k}px "Stardos Stencil","Courier New",monospace`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = 'rgba(44,61,36,.82)'; g.fillText(t, rect[0] + rect[2] / 2, rect[1] + rect[3] / 2); g.restore();
  tag(g, kit.labels.placeholder, rect[0] + 16 * u, rect[1] + 26 * u, -.02, 1, 12);
  grain(g, W, H); return c;
}
// ---------- flat card maps for stops 5 to 7 (flatLayer from zoom-flow.html) ----------
// The frame: the map's box fitted into `box` (default: the prototype's 92% x 90% of the scene frame).
const LONDON = [-0.128, 51.507];
function flatFrame(b, cos, box, off = 0) {
  const k = typeof cos === 'number' ? cos : cos ? Math.cos((b.s + b.n) / 2 * D2R) : 1, asp = (b.e - b.w) * k / (b.n - b.s);
  const [bx, by, bw, bh] = box || [F.cx - F.w * .46, F.cy - F.h * .45, F.w * .92, F.h * .9];
  let mw = bw, mh = mw / asp; if (mh > bh) { mh = bh; mw = mh * asp }
  const x0 = bx + (bw - mw) / 2, y0 = by + (bh - mh) / 2, X = lon => x0 + (lon - b.w) / (b.e - b.w) * mw, Y = lat => y0 + (b.n - lat) / (b.n - b.s) * mh;
  return { rect: [x0, y0, mw, mh], X, Y, unit: mw / (b.e - b.w), off, A: { rw: [X(RWC[0]) - off, Y(RWC[1])], uk: [X(LONDON[0]) - off, Y(LONDON[1])], c: [F.cx, F.cy] } }
}
// Kraft land on blue card, inner borders scored (a light edge and a faint crease), raised pieces, pins with tags.
// bleed: the sea fills the whole screen under the bar, whatever the map's own box; frame: the sea is this rectangle
// o: { b: bounds, cos, box, bleed, frame, raise: [country names], pins: [{ ll: [lat, lon], t, side, dy }] }
const mapWide = o => o.wide || W;
async function flatLayer(o, W = mapWide(o)) {               // o.wide: a picture wider than the screen, to slide along (stop 7 on phones)
  const fr = flatFrame(o.b, o.cos, o.box, o.off), { X, Y } = fr, [x0, y0, mw, mh] = fr.rect, c = mk(W, H), g = c.getContext('2d');
  const off = pts => { let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const [lo, la] of pts) { if (lo < x0) x0 = lo; if (lo > x1) x1 = lo; if (la < y0) y0 = la; if (la > y1) y1 = la } return X(x1) < -40 || X(x0) > W + 40 || Y(y0) < -40 || Y(y1) > H + 40 };   // wholly off the screen
  // a coast that crosses the 180 degree line (Russia, Fiji) is followed across it, and drawn on both edges of the map
  const ringPath = (P, ring) => {
    let add = 0, lo0 = 1e9, lo1 = -1e9; const pts = ring.map(([lo, la], k) => { if (k) { const d = lo - ring[k - 1][0]; if (d > 180) add -= 360; else if (d < -180) add += 360 } lo += add; if (lo < lo0) lo0 = lo; if (lo > lo1) lo1 = lo; return [lo, la] });
    for (const by of [0, lo1 > 180 ? -360 : lo0 < -180 ? 360 : 0]) { const r = by ? pts.map(([lo, la]) => [lo + by, la]) : pts; if (!off(r)) { r.forEach(([lo, la], k) => k ? P.lineTo(X(lo), Y(la)) : P.moveTo(X(lo), Y(la))); P.closePath() } if (lo1 <= 180 && lo0 >= -180) return }
  };
  const sea = new Path2D(); o.bleed ? sea.rect(-20, F.y - 20, W + 40, H) : sea.rect(...(o.frame || [x0, y0, mw, mh])); card(g, W, H, sea, '#4f7f96', [14, 5, 8], .45);
  const land = new Path2D(), pieces = {}; await breathe();
  for (const cn of [...COUNTRIES]) { if ((o.bleed || o.frame) && cn.name === 'Antarctica') continue; const p = new Path2D(); for (const r of cn.rings) { ringPath(p, r); await breathe() } land.addPath(p); pieces[cn.name] = p }
  g.save(); g.clip(sea); g.save(); g.translate(-.9 * u, -.9 * u); g.fillStyle = '#e3c9a0'; g.fill(land); g.restore(); await breathe(); card(g, W, H, land, '#c9a27a', [4, 2, 3], .55); await breathe();
  const inner = new Path2D(), arcs = ARCLL; for (let i = 0; i < arcs.length; i++) { const a = arcs[i]; if (USE[i] < 2 || off(a)) continue; await breathe(); a.forEach(([lo, la], j) => { j && Math.abs(lo - a[j - 1][0]) < 180 ? inner.lineTo(X(lo), Y(la)) : inner.moveTo(X(lo), Y(la)) }) }
  await breathe();
  g.save(); g.translate(.7 * u, .7 * u); g.strokeStyle = 'rgba(255,242,220,.45)'; g.lineWidth = .9 * u; g.stroke(inner); g.restore(); g.strokeStyle = 'rgba(42,26,10,.32)'; g.lineWidth = .8 * u; g.stroke(inner); await breathe();
  (o.raise || []).forEach(nm => { const p = pieces[nm]; if (!p) return; g.save(); sh(g, 4, 2, 3, .55); g.fillStyle = '#a9865c'; g.fill(p); g.restore(); g.save(); g.translate(-1.6 * u, -1.6 * u); g.fillStyle = '#d8b588'; g.fill(p); kraftOver(g, W, H, p, .4); g.strokeStyle = 'rgba(42,26,10,.45)'; g.lineWidth = .7 * u; g.stroke(p); g.restore() });
  g.restore();
  (o.pins || []).forEach(t => { const x = X(t.ll[1]), y = Y(t.ll[0]); pin(g, x, y); tag(g, t.t, x + t.side * 14 * u, y + (t.dy || 14) * u, t.side * .03, t.side, 14) });
  grain(g, W, H);
  return Object.assign(fr, { img: c, note: [x0 + mw * .03, y0 + mh * .08] });
}
// Stops 5 to 7: one card map at three framings. The region named here always fits the free space; land and sea carry on round it.
// Wide screens: the map fills the screen and runs on behind the panel, a strip along the bottom (css: "stops 5 to 7").
// Phones and narrow tablets: a framed card map above the card.
const PANEL = 320, MAPS = {
  plan: { w: -30, e: 160, s: -39, n: 63 },              // Harwell to Sydney
  team: { w: -8, e: 27, s: 37, n: 63, cos: true },      // Europe, where the team works
  join: { w: -150.12, e: 209.88, s: -57, n: 50 },       // Rwanda in the middle, the far north cropped, cut in the empty Pacific
};
const wideMap = () => innerWidth >= 900;
// the space the photos and labels can use: above the panel, or the whole framed card
function mapArea() { return wideMap() ? [0, F.y, W, Math.max(H * .3, H - F.y - PANEL * DPR)] : [F.x + F.w * .03, F.y + F.h * .04, F.w * .94, F.h * .92] }
function mapFit(name) {
  const area = mapArea(), [x, y, w, h] = area; let b = MAPS[name], box = area;
  if (name === 'join') {                                // always the full width. cos stretches it north to south to fill tall screens
    const px = w / (b.e - b.w), span = b.n - b.s;
    if (!wideMap()) {                                  // phones: edge to edge at its true shape, about two screens wide, Rwanda in the middle; a drag slides it (join.js)
      const n = 58, s = -44, cos = .85, wide = Math.max(w, Math.round(F.h / (n - s) * cos * (b.e - b.w)));
      return { b: { ...b, n, s }, cos, box: [0, F.y, wide, F.h], bleed: true, wide, off: (RWC[0] - b.w) / (b.e - b.w) * wide - W / 2 };
    }
    const cos = Math.min(1, Math.max(.75, px * span / h)), d = h * cos / px, n = d >= span ? b.n + (d - span) / 2 : 47;    // short screens: the far south goes behind the panel
    return { b: { ...b, n, s: n - d }, cos, box: area, bleed: true };
  }
  if (!wideMap()) box = name === 'team' ? [x, y + h * .36, w, h * .27] : [x + w * .02, y + h * .04, w * .96, h * .92];
  return { b, cos: b.cos, box, ...(wideMap() ? { bleed: true } : { frame: area }) };
}
const mapFrame = name => { const o = mapFit(name); return flatFrame(o.b, o.cos, o.box, o.off) };

// ---------- stage ----------
const cv = $('#scene'), ctx = cv.getContext('2d');
const KEYS = ['g0', 'g1', 'ga', 'gb', 'rw', 'ca', 'sen', 'rw2', 'plan', 'team', 'join'];
const STOPK = [0, 1, 4, 5, 6, 8, 9, 10, 10];               // stop -> picture; stop 8 is the sheet over the last map
const ALT = [0, .3, .42, .52, .62, 1, 1, .62, .5, .42, .3];   // 0 = top of the tape (orbit), 1 = ground
// Stops 5 to 7 (js/levels/plan.js, team.js, join.js), the team photos and, on full-quality devices, the detailed coastlines are fetched
// after the first screen. Each picture is drawn once, complete and out of sight; a move to a stop that is not drawn yet waits for it.
let LATER = null, fetchP = null, laterP = null, waiting = false, coast = 0;    // coast: 0 simplified, 1 detailed
const late = ms => new Promise(r => setTimeout(r, ms));
const still = async () => { while (anim || !ready) await late(80) };            // nothing is moving or being rebuilt
function loadCoast() {                                 // 756 KB, 236 KB zipped; given up after 6 s, for good
  if (!detailed || coast) return null;
  const s = document.createElement('script'), got = new Promise(r => { s.onload = () => r(true); s.onerror = () => r(false) });
  s.src = 'assets/data/world-50m.js'; document.head.append(s);
  return Promise.race([got, late(6000)]).then(async ok => { if (ok) { await readWorldCalmly(); coast = 1 } else console.warn('Detailed coastlines did not load in time: the simplified ones stay.') });
}
function fetchLater() {
  return fetchP || (fetchP = Promise.all([import('./levels/plan.js'), import('./levels/team.js'), import('./levels/join.js'), import('./levels/sensor.js').then(async s => { await Promise.race([s.load(), late(5000)]); return s }), loadCoast()]).then(async ([p, t, j, s]) => {
    const photos = t.loadPhotos(kit).then(() => true);
    if (!await Promise.race([photos, late(5000)])) photos.then(redrawTeam);     // photos this late are the one thing drawn in afterwards
    return [p.default, t.default, j.default, s.default];
  }).catch(err => { fetchP = null; throw err }));
}
function wantLater() {
  return laterP || (laterP = fetchLater().then(async fs => {
    while (!LATER) {
      await still(); const at = LAY, o = {};
      for (const f of fs) { await still(); if (LAY !== at) break; Object.assign(o, await f(kit)); await tick() }
      await still(); if (LAY !== at) continue;           // the window changed size meanwhile: draw them again
      LATER = fs; Object.assign(at, o); edges(at); camD = CW[STOPK[stop]]; paint();
    }
  }).catch(err => { laterP = null; console.warn('Stops 5 to 7 did not load: placeholders stay.', err) }));
}
async function redrawTeam() {
  while (!LATER) await late(200); await still();
  const at = LAY, t = await LATER[1](kit); await still(); if (LAY === at) { Object.assign(at, t); edges(at); paint() }     // a new size draws them anyway
}
async function maps(L) {
  if (LATER) { for (const f of LATER) Object.assign(L, await f(kit)); return }
  const S = n => (TEXT ? TEXT.stops[n].name : NAMES[n]);
  const plan = mapFrame('plan'), eu = mapFrame('team'), world = mapFrame('join');
  L.sen = Object.assign(placeholder(S(SENSOR), [F.x, F.y + F.h * .1, F.w, F.h * .8]), { A: { c: [F.cx, F.cy] }, unit: 1 });
  L.plan = Object.assign(placeholder(S(5), plan.rect), plan);
  L.team = Object.assign(placeholder(S(6), eu.rect), eu);
  L.join = Object.assign(placeholder(S(7), world.rect), world);
}
function edges(L) {
  const e = (a, b, fa, fb, ratio) => ({ a, b, fa: L[KEYS[a]].A[fa], fb: L[KEYS[b]].A[fb], ratio: ratio || L[KEYS[b]].unit / L[KEYS[a]].unit });
  // plan, team and join are one map at three framings: the camera goes in to Europe for the team and back out (nest: see render)
  EDGES = [e(0, 1, 'c', 'c', L.g1.R / L.g0.R), e(1, 2, 'rw', 'rw'), e(2, 3, 'rw', 'rw'), e(3, 4, 'rw', 'rw'), e(4, 5, 'nw', 'c', 8), e(5, 6, 'n', 'c', 6), e(6, 7, 'c', 'nw', 1 / 8), e(7, 8, 'rw', 'rw'), e(8, 9, 'uk', 'uk'), e(9, 10, 'uk', 'uk')];
  Object.defineProperty(EDGES[5], 'fa', { get: () => L.ca.A.n });      // the camera goes in to a sensor on the ground, wherever the toggle put it
  EDGES[8].nest = EDGES[9].nest = true;
  EW = EDGES.map(E => Math.max(.6, Math.abs(Math.log(E.ratio)))); CW = [0]; EW.forEach((x, i) => CW.push(CW[i] + x));
}
let LAY = null, EDGES = null, EW = [], CW = [], ready = false, building = 0;

// How many canvas pixels per CSS pixel: exactly the screen's own number, so every edge and letter lands on whole pixels
// (any other number, even a higher one, is resampled by the browser and looks soft). Every picture is a canvas of this size,
// so very big screens stay under a pixel budget.
// Light or full is chosen once, before anything is shown, and kept for the whole visit: pictures are never drawn again in front of the
// visitor. Every device starts on full and gets light only if the first picture takes too long to draw (Devin, Dec 2026: see SLOW_MS and
// build()). Full also gets the detailed coastlines, unless the
// connection is slow or metered. Add ?quality=light or ?quality=full to the address to compare them.
const asked = new URLSearchParams(location.search).get('quality'), mem = navigator.deviceMemory || 4, net = navigator.connection;
let light = asked === 'light', hold = false, buildMs = 0, firstMs = 0;
let detailed = !light && (!net || !net.saveData && (!net.effectiveType || net.effectiveType === '4g'));
function sharpness(cw, ch) {
  const d = devicePixelRatio || 1; if (light) return Math.min(1.5, d);
  const budget = cw < 900 ? 5e6 : mem >= 8 ? 10e6 : 7e6;
  return Math.min(d, Math.max(Math.min(1.5, d), Math.sqrt(budget / (cw * ch))));
}
const SLOW_MS = 150;                                     // the first globe takes about 10 to 15 ms on a laptop, 50 to 80 on a slow phone
async function build() {
  const my = ++building, began = performance.now();
  hold = !!LAY;                                          // while pictures are redrawn the last frame stays up (sizes change under it)
  const cw = innerWidth, ch = innerHeight;
  DPR = sharpness(cw, ch);
  const bar = $('#bar').offsetHeight, root = document.documentElement.style;
  const w = Math.round(cw * DPR), h = Math.round(ch * DPR), desk = cw >= 900;
  let f, ftop = 0;
  if (desk) f = { x: 150 * DPR, y: bar * DPR, w: w * .64 - 150 * DPR, h: h - bar * DPR };
  else { const rest = ch - bar, fh = Math.max(rest * .42, Math.min(rest * .5, rest - 300)); f = { x: 0, y: bar * DPR, w, h: fh * DPR }; ftop = bar + fh }
  f.cx = f.x + f.w / 2; f.cy = f.y + f.h / 2;
  W = w; H = h; u = DPR * Math.min(1, Math.max(.72, cw / 1400)); F = f;
  const first = !LAY, L = first ? (LAY = {}) : {};
  if (first) { cv.width = W; cv.height = H; root.setProperty('--bar', bar + 'px'); if (ftop) root.setProperty('--ftop', ftop + 'px') }
  globeMs = 0; Object.assign(L, await buildOrbit(kit)); if (my !== building) return;
  if (first) {
    firstMs = globeMs;
    // a busy moment is not a slow device: a slow first go is timed again, and the best of three counts
    for (let i = 0; i < 2 && !light && !asked && firstMs > SLOW_MS; i++) { await late(120); globeMs = 0; await buildOrbit(kit); firstMs = Math.min(firstMs, globeMs) }
    if (my !== building) return;
    if (!light && !asked && firstMs > SLOW_MS) { light = true; detailed = false; LAY = null; return build() }     // a slow device: start again, light, still behind the loading label
    paint();
  }
  await tick(); if (my !== building) return;
  Object.assign(L, await buildEarth(kit)); if (first) paint(); await tick(); if (my !== building) return;
  Object.assign(L, await buildRwanda(kit)); await tick(); if (my !== building) return;   // terrain comes later: wantTerrain()
  Object.assign(L, await buildCatchment(kit, L.rw)); await tick(); if (my !== building) return;
  if (terrainWanted || stop >= 1) { terrainWanted = true; await Promise.race([L.rw.load(), late(4000)]); if (my !== building) return }   // part of the picture, not a later swap
  if (first && stop >= SENSOR) { await fetchLater().then(fs => { LATER = fs; laterP = Promise.resolve() }).catch(err => console.warn('Stops 5 to 7 did not load: placeholders stay.', err)); if (my !== building) return }
  await maps(L); await tick(); if (my !== building) return;
  edges(L);
  if (!first) { cv.width = W; cv.height = H; root.setProperty('--bar', bar + 'px'); if (ftop) root.setProperty('--ftop', ftop + 'px') }
  cv.style.width = W / DPR + 'px'; cv.style.height = H / DPR + 'px';
  LAY = L; hold = false; anim = null; camD = CW[STOPK[stop]]; buildMs = performance.now() - began;
  $('#loading').hidden = true; ready = true; paint(); updateMore();
  if (stop >= 1) wantLater(); else if (!light) setTimeout(() => { wantTerrain(); wantLater() }, 1200);     // full quality: get the rest ready while the first screen is read
  if (pending != null) { const n = pending; pending = null; go(n, { from: 'click' }) }
}

// ---------- camera: a timed, eased move along the zoom path, then it catches and holds ----------
let stop = 0, camD = 0, anim = null, queued = null, pending = null;
const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
function at(d) { for (let k = 0; k < EW.length; k++) if (d <= CW[k + 1] + 1e-9) return { k, t: Math.min(1, Math.max(0, (d - CW[k]) / EW[k])) }; return { k: EW.length - 1, t: 1 } }
const ID = { s: 1, ox: 0, oy: 0 };
function drawLayer(key, Tr, alpha, now) {
  const L = LAY && LAY[key]; if (!L || alpha <= .003) return; ctx.setTransform(Tr.s, 0, 0, Tr.s, Tr.ox, Tr.oy); ctx.globalAlpha = alpha;
  if (L.draw) L.draw(ctx, now, Tr.s); else { if (L.under) L.under(ctx, now, Tr.s); ctx.drawImage(L.img, 0, 0); if (L.over) L.over(ctx, now, Tr.s) } ctx.globalAlpha = 1
}
// Stops 5 and 6: pointing at a pin or a photo lights up its part of the card (li[data-pin]), and pointing at the card lights up the map.
// Stop 7: pointing at a red pin shows the country's name (hits with a name). A click or a tap keeps it lit until the next one.
// The pictures list what can be picked: hits: [{ id, boxes: [[x, y, w, h], ...] }], in canvas pixels. Pointer only: the card says it all in text.
let sel = null, held = null;       // sel: lit now; held: kept by a click or a tap
const hitsNow = () => (!anim && LAY && LAY[KEYS[STOPK[stop]]] && LAY[KEYS[STOPK[stop]]].hits) || [];
function pick(id, scroll = true) {
  if ((id || null) === sel) return;
  sel = id || null;
  $$('.stop li[data-pin]').forEach(li => li.classList.toggle('hl', !!sel && li.dataset.pin === sel));
  const li = $('.stop.on li.hl'), c = li && li.closest('.card');
  if (scroll && c && c.scrollHeight > c.clientHeight + 2) { const a = li.getBoundingClientRect(), b = c.getBoundingClientRect(); if (a.top < b.top + 8 || a.bottom > b.bottom - 8) c.scrollBy({ top: a.top - b.top - 24, behavior: reduce ? 'auto' : 'smooth' }) }
  paint();
}
function hitAt(e) {
  if (!(e.target instanceof Element) || e.target.closest('.card,.bar,.ctl,.sheet.on,.papers-tab')) return null;
  const x = e.clientX * W / innerWidth, y = e.clientY * H / innerHeight, m = 7 * DPR;
  // the closest one wins: on phones the red pins' tap areas overlap
  const far = ([a, b, w, k]) => Math.hypot(Math.max(a - x, 0, x - a - w), Math.max(b - y, 0, y - b - k)) * 1e4 + Math.hypot(a + w / 2 - x, b + k / 2 - y);
  const near = hitsNow().map(h => [h, Math.min(...h.boxes.map(far))]).sort((p, q) => p[1] - q[1])[0];
  return near && near[1] < (m + 1) * 1e4 ? near[0] : null;
}
let popped = null, popAt = 0;                              // the pin springs up a little past its size, then settles
function popIn(id) { const now = performance.now(); if (id !== popped) { popped = id; popAt = now } const t = reduce ? 1 : Math.min(1, (now - popAt) / 260), q = t - 1; return .4 + .6 * (1 + 2.7 * q * q * q + 1.7 * q * q) }
function drawSel() {
  if (!sel) popped = null;
  const h = sel && hitsNow().find(k => k.id === sel); if (!h) return;
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.strokeStyle = '#f2c230'; ctx.lineWidth = 3.5 * u; ctx.lineJoin = 'round'; ctx.shadowColor = 'rgba(30,18,8,.55)'; ctx.shadowBlur = 5 * u;
  const { pin: [px, py], col, k = 1, thread, label } = h.pop;
  if (thread) {                                          // a person: their thread, behind the other photos, and a frame round theirs
    const all = new Path2D(); all.rect(0, 0, W, H); hitsNow().forEach(o => o.boxes.forEach(b => all.rect(...b)));
    ctx.save(); ctx.clip(all, 'evenodd'); ctx.lineWidth = 3 * u; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(px, py); ctx.quadraticCurveTo(...thread); ctx.stroke(); ctx.restore();
    h.boxes.forEach(([x, y, w, k]) => ctx.strokeRect(x - 5 * u, y - 5 * u, w + 10 * u, k + 10 * u));
  }
  ctx.shadowColor = 'transparent'; ctx.shadowBlur = 0;
  if (label) tag(ctx, ...label, '#f6dc8a');              // a place on the plan: its label lights up like its step on the card
  const big = 1.6 * k * popIn(h.id); ctx.save(); ctx.translate(px, py); ctx.scale(big, big); pin(ctx, 0, 0, col); ctx.restore();
  if (h.name) { const left = px > W * .6, gap = 11 * u * k + 9 * u; tag(ctx, h.name.toUpperCase(), left ? px - gap : px + gap, py, 0, left ? -1 : 1, innerWidth < 900 ? 13 : 14) }
}
document.addEventListener('click', e => {
  if (stop === SENSOR - 1 && !anim && !pulled && hitAt(e)) return go(SENSOR, { from: 'click' });      // a sensor on the ground: see it up close
  if (stop < WORK || stop > WORK + 2 || anim || e.target.closest('a,button')) return;
  const li = e.target.closest('.stop.on li[data-pin]'), id = li ? li.dataset.pin : hitAt(e)?.id;
  if (!li && e.target.closest('.card,.bar,.ctl')) return;
  held = !id || id === held ? null : id; pick(held);
});
document.addEventListener('pointermove', e => {
  if (e.pointerType !== 'mouse' || stop < SENSOR - 1 || stop === SENSOR || stop > WORK + 2 || anim) return;
  const li = e.target instanceof Element && e.target.closest('.stop.on li[data-pin]'), h = li ? null : hitAt(e);
  document.documentElement.classList.toggle('canpick', !!h); pick(li ? li.dataset.pin : h ? h.id : held, !li);
}, { passive: true });
document.documentElement.addEventListener('pointerleave', () => pick(held));
const mark = $('#mark'), read = $('#read'), whereEl = $('#where'), loadingEl = $('#loading');
let lastAlt = -1;
// the height read-out: story.json ui.tapeKm gives the approximate height at each name on the tape (Devin's readings from the
// same views in Google Earth); between them it slides evenly in proportion, rounded to two figures
const TAPE = [0, .3, .62, 1];
function heightAt(alt) {
  const km = TEXT?.ui.tapeKm || [25000, 25000, 600, 2]; let i = 0; while (i < 2 && alt > TAPE[i + 1]) i++;
  const t = Math.min(1, Math.max(0, (alt - TAPE[i]) / (TAPE[i + 1] - TAPE[i]))), v = km[i] * Math.pow(km[i + 1] / km[i], t);
  return '~' + String(Number(v.toPrecision(2))).replace(/\B(?=(\d{3})+$)/g, ',') + ' km';
}
function render(now) {
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, W, H); ctx.imageSmoothingQuality = 'high';
  let alt;
  if (!EDGES) { const key = STOPK[stop]; drawLayer(KEYS[key], ID, 1, now); alt = ALT[key]; if (LAY[KEYS[key]]) loadingEl.hidden = true }
  else {
    const { k, t } = at(camD);
    if (t < 1e-4 || t > 1 - 1e-4) { const key = t < .5 ? k : k + 1; drawLayer(KEYS[key], ID, 1, now); drawSel(); alt = ALT[key] }
    else {
      const E = EDGES[k], s = Math.pow(E.ratio, t), Px = E.fa[0] + (E.fb[0] - E.fa[0]) * t, Py = E.fa[1] + (E.fb[1] - E.fa[1]) * t, s2 = s / E.ratio;
      const A = { s, ox: Px - E.fa[0] * s, oy: Py - E.fa[1] * s }, B = { s: s2, ox: Px - E.fb[0] * s2, oy: Py - E.fb[1] * s2 };
      // nest: both are the same map, so the wider picture stays solid and the closer one fades over it as it nears full size
      if (E.nest) { const inn = E.ratio >= 1; drawLayer(KEYS[inn ? E.a : E.b], inn ? A : B, 1, now); drawLayer(KEYS[inn ? E.b : E.a], inn ? B : A, sm(.5, .92, inn ? s2 : s), now) }
      else if (E.ratio >= 1) { drawLayer(KEYS[E.a], A, 1 - sm(.8, 1, t), now); drawLayer(KEYS[E.b], B, sm(.35, .85, t), now) }
      else { drawLayer(KEYS[E.b], B, sm(0, .45, t), now); drawLayer(KEYS[E.a], A, 1 - sm(.4, .9, t), now) }
      alt = ALT[E.a] + (ALT[E.b] - ALT[E.a]) * t
    }
  }
  if (Math.abs(alt - lastAlt) > .001) { lastAlt = alt; mark.style.top = (alt * 100).toFixed(1) + '%'; read.textContent = heightAt(alt) }
}
// frame-time record of the last move, for checking smoothness: KURINDA.lastMove()
let mv = null, lastMoveStats = null;
function frame(ms) {
  if (!reduce) requestAnimationFrame(frame);
  const now = ms / 1000;
  if (anim) {
    const p = Math.min(1, (ms - anim.t0) / anim.dur);
    camD = anim.d0 + (anim.d1 - anim.d0) * ease(p);
    if (mv) { if (mv.last) mv.dts.push(ms - mv.last); mv.last = ms }
    if (p >= 1) { anim = null; arrive() }
  }
  if (LAY && !hold && (ready || pending == null)) { render(reduce ? 7 : now); const cl = LAY[KEYS[STOPK[stop]]]; if (cl && cl.cardFrame) cl.cardFrame(now) }
}
function paint() { if (reduce) frame(performance.now()) }
// Stop 2's terrain image is fetched only once the visitor leaves the first screen (or arrives deeper in)
let terrainWanted = false, rwTried = false;
function wantTerrain() { terrainWanted = true; if (EDGES && LAY.rw && LAY.rw.load) LAY.rw.load() }

// ---------- stops, cards and the sheet ----------
const secs = $$('.stop'), sheet = $('#papers'), live = $('#live');
let timers = [];
const visCard = n => Math.min(n, SHEET - 1);
function swapCards(a, b, dur) {
  timers.forEach(clearTimeout); timers = [];
  secs.forEach(s => s.classList.remove('peel', 'tape'));
  const A = secs[visCard(a)], B = secs[visCard(b)];
  if (A === B) return;
  const top = () => B.querySelector('.card').scrollTop = 0; // only takes once the card is displayed
  if (!dur) { A.classList.remove('on'); B.classList.add('on'); top(); updateMore(); return }
  A.classList.remove('on'); A.classList.add('peel'); timers.push(setTimeout(() => A.classList.remove('peel'), 420));
  timers.push(setTimeout(() => { B.classList.add('on', 'tape'); top(); updateMore(); timers.push(setTimeout(() => B.classList.remove('tape'), 600)) }, Math.max(0, dur - 560)));
}
// Papers and hardware is one step past stop 7, and a bookmark at the bottom left pulls it up over any stop and lets it drop again (pulled)
const tab = $('#papersTab'); let pulled = false;
function setSheet(open) {
  sheet.classList.toggle('on', open); sheet.inert = !open; if (open) sheet.scrollTop = 0;
  document.documentElement.style.setProperty('--pull', open ? -sheet.offsetHeight + 'px' : '0px'); tab.setAttribute('aria-expanded', String(open)); tab.classList.toggle('up', open);
}
function pull(on) { if (stop === SHEET) { if (!on) go(SHEET - 1, { from: 'click' }); return } if (on === pulled || on && anim) return; pulled = on; setSheet(on); document.documentElement.classList.toggle('pulled', on); if (!on && sheet.contains(document.activeElement)) tab.focus() }
function go(n, { push = true, from = 'gesture' } = {}) {
  if (pulled) { const down = n > stop; if (from === 'gesture' && down) return; pull(false); if (from === 'gesture') return }   // with the bookmark up, a swipe back only lets it drop
  n = Math.max(0, Math.min(SHEET, n));
  closeMenu();
  if (!ready) { if (from !== 'gesture' || hold) { pending = n; setTimeout(() => { if (!ready && pending != null) $('#loading').hidden = false }, 250) } return }   // asked for too early: the satellite shows it is on its way
  if (anim) { if (from === 'click' || from === 'history') queued = { n, push }; return }
  if (n === stop || waiting) return;
  const rwLate = (n === 2 || n === 3) && !LAY.rw.terrain && !rwTried;
  if (rwLate || n >= SENSOR && !LATER) {                 // that picture is not ready yet: wait for it, then go
    waiting = true; const say = setTimeout(() => $('#loading').hidden = false, 250);
    (rwLate ? Promise.race([(terrainWanted = true, LAY.rw.load()), late(4000)]).then(() => { rwTried = true }) : wantLater())
      .finally(() => { clearTimeout(say); $('#loading').hidden = true; waiting = false; if (n < SENSOR || LATER) go(n, { push, from: 'click' }) });
    return;
  }
  held = null; pick(null); document.documentElement.classList.remove('canpick');
  const a = stop; stop = n;
  const d1 = CW[STOPK[n]], same = Math.abs(d1 - camD) < 1e-6;
  const dur = reduce ? 0 : same ? 700 : Math.min(1600, 1250 + 120 * Math.abs(n - a));
  if (dur) { anim = { d0: camD, d1, t0: performance.now(), dur }; mv = { dts: [], last: 0, from: a, to: n } } else camD = d1;
  swapCards(a, n, dur); setSheet(n === SHEET);
  if (push) history.pushState({ stop: n }, '', '#' + IDS[n]);
  updateUI();
  if (!dur) arrive();
}
function arrive() {
  if (mv) { const d = mv.dts.slice(1), avg = d.reduce((x, y) => x + y, 0) / Math.max(1, d.length); lastMoveStats = { from: mv.from, to: mv.to, frames: d.length + 1, avgMs: +avg.toFixed(2), fps: +(1000 / avg).toFixed(1), worstMs: +Math.max(0, ...d).toFixed(1), over20ms: d.filter(x => x > 20).length }; mv = null; }
  live.textContent = NAMES[stop];
  if (stop >= 1) { wantTerrain(); wantLater() }       // the visitor has left the first screen
  paint(); updateMore();
  if (queued) { const q = queued; queued = null; go(q.n, { push: q.push, from: 'click' }) }
}
const navMap = n => n < WORK || n === SHEET ? 'work' : ['plan', 'team', 'join'][n - WORK];
function updateUI() {
  $('#alt').classList.toggle('off', stop >= SENSOR);   // the altimeter belongs to the views in "Our work"; the sensor needs the room
  $('#back').disabled = stop === 0; $('#next').disabled = stop === SHEET;
  whereEl.textContent = stop === SHEET ? NAMES[stop] : `${stop} · ${NAMES[stop]}`;
  $$('.bar a[href^="#"]').forEach(a => a.removeAttribute('aria-current'));
  const cur = $(`#workMenu a[href="#${IDS[stop]}"]`); if (cur) cur.setAttribute('aria-current', 'true');
  const tops = navMap(stop) === 'work' ? [$('#workBtn')] : $$('.bar a[href="#' + IDS[stop] + '"]').filter(a => !a.closest('#workMenu'));    // Work with us is there twice: in the nav and, on phones, on the bar
  tops.forEach(a => a.setAttribute('aria-current', 'true'));
}
// a card taller than its space scrolls inside itself first
const panel = () => stop === SHEET || pulled ? sheet : secs[visCard(stop)].querySelector('.card');
const canScroll = (el, dir) => dir > 0 ? el.scrollTop + el.clientHeight < el.scrollHeight - 2 : el.scrollTop > 1;
function updateMore() { secs.forEach(s => { const c = s.querySelector('.card'); s.classList.toggle('more', s.classList.contains('on') && canScroll(c, 1)) }) }
document.addEventListener('scroll', e => { if (e.target.classList && e.target.classList.contains('card')) updateMore() }, { capture: true, passive: true });
const busy = () => !!anim || waiting;

// ---------- input: one gesture, one stop ----------
// Wheel: a gesture starts after a quiet gap, or when the deltas jump up again (a new flick during momentum).
// Only the start of a gesture can move the camera; the rest of it, and all momentum after a move, is ignored.
const GAP = 220, TH = 40;
let wLast = 0, wArmed = true, wSum = 0, wHist = [];
addEventListener('wheel', e => {
  if (e.ctrlKey) return;                               // pinch zoom
  if (e.target instanceof Element && e.target.closest('#workMenu,.bar.open nav')) return;
  const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? innerHeight : 1, dy = e.deltaY * unit, dx = e.deltaX * unit;
  e.preventDefault();
  const now = performance.now(), gap = now - wLast; wLast = now;
  const a = Math.abs(dy), prevMax = wHist.length ? Math.max(...wHist) : 0; wHist.push(a); if (wHist.length > 4) wHist.shift();
  if (gap > GAP || (a > 40 && prevMax > 0 && a > prevMax * 2.5)) { wArmed = true; wSum = 0 }
  if (Math.abs(dx) > a || !dy) return;
  if (busy()) { wArmed = false; return }
  const dir = Math.sign(dy), p = panel();
  if (canScroll(p, dir)) { p.scrollBy({ top: dy, behavior: a >= 50 && !reduce ? 'smooth' : 'auto' }); wArmed = false; return }
  if (!wArmed) return;
  wSum += dy; if (Math.abs(wSum) >= TH) { wArmed = false; go(stop + Math.sign(wSum)) }
}, { passive: false });
// Touch: one swipe, one stop, decided when the finger lifts.
let tY = null, tX = 0, tScroll = 0, tIn = false;
addEventListener('touchstart', e => {
  if (e.touches.length !== 1) { tY = null; return }
  if (e.target.closest('.bar.open,.papers-tab')) { tY = null; tIn = true; return }   // a swipe inside the open phone menu scrolls the menu
  const p = panel(); tY = e.touches[0].clientY; tX = e.touches[0].clientX; tScroll = p.scrollTop; tIn = p.contains(e.target) || !!e.target.closest('.bar');
}, { passive: true });
addEventListener('touchmove', e => { if (!tIn && e.cancelable) e.preventDefault() }, { passive: false });
addEventListener('touchend', e => {
  if (tY === null) return; const t = e.changedTouches[0], dy = tY - t.clientY, dx = tX - t.clientX; tY = null;
  if (Math.abs(dy) < 50 || Math.abs(dx) > Math.abs(dy) || busy()) return;
  const dir = Math.sign(dy), p = panel();
  if (p.scrollTop !== tScroll) return;                 // this swipe scrolled the card
  if (canScroll(p, dir)) { p.scrollBy({ top: dir * p.clientHeight * .8, behavior: reduce ? 'auto' : 'smooth' }); return }
  go(stop + dir);
}, { passive: true });
addEventListener('touchcancel', () => tY = null, { passive: true });
// Keys
addEventListener('keydown', e => {
  if (e.altKey || e.ctrlKey || e.metaKey) return;
  if (e.key === 'Escape') { if (pulled || stop === SHEET) pull(false); else if (navOpen()) { setNav(false); $('#navBtn').focus() } else if (menuOpen()) { closeMenu(); $('#workBtn').focus() } return }
  const tg = e.target instanceof Element ? e.target : document.body;
  if (tg.closest('input,textarea,select')) return;
  let dir = 0, big = false, to = null;
  switch (e.key) {
    case 'ArrowDown': case 'ArrowRight': dir = 1; break;
    case 'ArrowUp': case 'ArrowLeft': dir = -1; break;
    case 'PageDown': dir = 1; big = true; break;
    case 'PageUp': dir = -1; big = true; break;
    case ' ': if (tg.closest('button,a')) return; dir = e.shiftKey ? -1 : 1; big = true; break;
    case 'Home': to = 0; break;
    case 'End': to = SHEET; break;
    default: return;
  }
  if (menuOpen() && tg.closest('#workMenu,#workBtn') || navOpen() && tg.closest('.bar')) return;
  e.preventDefault();
  if (e.repeat || busy()) return;
  if (to !== null) return go(to);
  const p = panel();
  if (canScroll(p, dir)) { p.scrollBy({ top: dir * (big ? p.clientHeight * .85 : 60), behavior: reduce ? 'auto' : 'smooth' }); return }
  go(stop + dir);
});
// Buttons and links: a click made during a move waits for the camera to catch, then goes
$('#next').addEventListener('click', () => go(stop + 1, { from: 'click' }));
$('#back').addEventListener('click', () => go(stop - 1, { from: 'click' }));
const idxOf = hash => { const i = IDS.indexOf(decodeURIComponent(hash.replace(/^#/, ''))); return i < 0 ? null : i };
document.addEventListener('click', e => {
  const a = e.target.closest('a[href^="#"]'); if (!a || a.id === 'workBtn' || a.classList.contains('skip')) return;
  const i = idxOf(a.getAttribute('href')); if (i === null) return;
  e.preventDefault(); setNav(false); if (i === SHEET && stop < SHEET) { closeMenu(); pull(true) } else go(i, { from: 'click' });
});
// the bookmark: a click, or a drag up or down
let tabY = null, dragged = false;
tab.addEventListener('pointerdown', e => { tabY = e.clientY; dragged = false; tab.setPointerCapture(e.pointerId) });
tab.addEventListener('pointerup', e => { if (tabY === null) return; const dy = e.clientY - tabY; tabY = null; if (Math.abs(dy) > 16) { dragged = true; pull(dy < 0) } });
tab.addEventListener('click', () => { if (dragged) { dragged = false; return } pull(!(pulled || stop === SHEET)) });
document.addEventListener('pointerdown', e => { if (pulled && !e.target.closest('.sheet,.papers-tab,.bar')) pull(false) });
addEventListener('popstate', () => go(idxOf(location.hash) ?? 0, { push: false, from: 'history' }));
addEventListener('hashchange', () => go(idxOf(location.hash) ?? 0, { push: false, from: 'history' }));
// Phones: the three-bar button opens the whole nav as one list, with the "Our work" stops listed under it (css: .bar.open)
const PHONE = matchMedia('(max-width:600px)'), navOpen = () => $('#bar').classList.contains('open');
function setNav(on) { $('#bar').classList.toggle('open', on); $('#navBtn').setAttribute('aria-expanded', String(on)) }
$('#navBtn').addEventListener('click', () => setNav(!navOpen()));
document.addEventListener('pointerdown', e => { if (navOpen() && !e.target.closest('.bar')) setNav(false) });
const navMode = () => { setNav(false); closeMenu(); if (PHONE.matches) $('#workBtn').removeAttribute('aria-expanded') };
// "Our work" jumps to stop 0 and opens its small menu
const menuOpen = () => $('.drop').classList.contains('open');
function closeMenu() { $('.drop').classList.remove('open'); $('#workBtn').setAttribute('aria-expanded', 'false') }
$('#workBtn').addEventListener('click', e => {
  e.preventDefault();
  if (PHONE.matches) { setNav(false); go(0, { from: 'click' }); return }   // its stops are already listed under it
  if (menuOpen()) { closeMenu(); return }
  go(0, { from: 'click' });
  $('.drop').classList.add('open'); $('#workBtn').setAttribute('aria-expanded', 'true');
});
document.addEventListener('pointerdown', e => { if (menuOpen() && !e.target.closest('.drop')) closeMenu() });
PHONE.addEventListener('change', navMode); navMode();
$('.skip').addEventListener('click', e => { e.preventDefault(); const c = panel(); c.setAttribute('tabindex', '-1'); c.focus() });

// ---------- start ----------
(async function start() {
  try { const r = await fetch('content/story.json'); if (!r.ok) throw new Error(r.status); TEXT = await r.json() }
  catch (err) { console.warn('content/story.json did not load; using the text in index.html.', err) }
  if (TEXT) { renderText(); IDS = TEXT.stops.map(s => s.id).concat(TEXT.footer.id); NAMES = TEXT.stops.map(s => s.name).concat(TEXT.footer.name) }
  else { IDS = secs.map(s => s.id).concat(sheet.id); NAMES = secs.map(s => norm(s.querySelector('h1,h2')) || s.querySelector('h1 img').alt).concat(norm(sheet.querySelector('h2'))) }
  await breathe();
  if (window.WORLD) await readWorldCalmly(); else console.warn('World data did not load: the globe is drawn without land.');
  wireModes(kit);
  // the board texture: encoded off the main thread (toBlob), applied when ready; the board colour shows until then
  KRAFT.toBlob(b => { if (!b) return; const kurl = `url(${URL.createObjectURL(b)})`; document.body.style.backgroundImage = kurl; $('#sceneBox').style.backgroundImage = kurl }, 'image/jpeg', .8);
  $('#sceneBox').hidden = false; $('#alt').hidden = false; $('#ctl').hidden = false; tab.hidden = false; tab.firstElementChild.textContent = NAMES[SHEET];
  stop = idxOf(location.hash) ?? 0;
  secs[visCard(stop)].classList.add('on'); setSheet(stop === SHEET); updateUI();
  scrollTo(0, 0);
  if (!reduce) requestAnimationFrame(frame);
  // the canvas labels need the fonts: the font stylesheet loads without blocking the page (index.html #fontcss),
  // so wait for it and for the three families, at most 3 s, then draw anyway
  const fcss = $('#fontcss');
  if (fcss && fcss.rel !== 'stylesheet') await Promise.race([new Promise(r => { fcss.addEventListener('load', r, { once: true }); fcss.addEventListener('error', r, { once: true }) }), late(3000)]);
  if (document.fonts) await Promise.race([Promise.all(['700 16px "Stardos Stencil"', '700 14px "Courier Prime"', '400 16px Jost'].map(f => document.fonts.load(f).catch(() => null))), late(3000)]);
  await build();
  let lw = innerWidth, lh = innerHeight, tm;
  addEventListener('resize', () => {
    updateMore(); clearTimeout(tm);
    tm = setTimeout(() => { if (innerWidth === lw && Math.abs(innerHeight - lh) < 120) return; lw = innerWidth; lh = innerHeight; ready = false; build() }, 250);
  });
})();

// for checking in the browser console
window.KURINDA = { go: n => go(n, { from: 'click' }), get stop() { return stop }, lastMove: () => lastMoveStats, busy: () => hold, sel: () => sel, quality: () => ({ drawn: DPR, screen: devicePixelRatio, coast, light, detailed, buildMs: Math.round(buildMs), firstMs: Math.round(firstMs) }), sensor: () => LAY.sen, hits: () => hitsNow().map(h => ({ id: h.id, boxes: h.boxes.map(b => b.map(v => v * innerWidth / W)) })) };
