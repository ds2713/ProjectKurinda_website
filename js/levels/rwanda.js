// Stop 2, Rwanda, "Between passes": Rwanda in stacked card (one sheet per 250 m) on a flat card map of
// the region, the neighbours' borders scored into the sheet. A calm loop, labelled ILLUSTRATION: a pass
// leaves its imaged strip; paper clouds and rain move over the western hills; a flash flood or landslide
// lasts hours and is over before the next pass, about five days later (Sentinel-1: IAC 2026 paper,
// Table 1 and section 2.3). The clock tag on the map and the time strip on the card follow the loop.
// No alert-like motion: things fade in and out, nothing blinks or pulses.
// Drawing code from prototypes/zoom-flow.html (rwLayer, rwLive, cloud).
// The terrain is one small baked image (assets/data/rwanda-elev.png, see assets/data/terrain-rwanda),
// fetched only when the visitor leaves the first screen. Until it arrives Rwanda is one flat card piece
// on the same map, so the camera path never changes.

const Z = 9, TX0 = 297, TY0 = 257, NW = 256 * 2 ** Z;
const CROP = { X0: 4, Y0: 108, w: 762, h: 693, half: 2 };     // as baked by assets/data/terrain-rwanda/bake.ps1
const ELEV_URL = 'assets/data/rwanda-elev.png';
const STEP = 250, BASE = 1250;                                  // one sheet per 250 m
const REGION = { w: 25, e: 35, s: -7, n: 4 };                   // neighbours' borders scored within this box
const KIGALI = [30.0619, -1.9441], KIVU = [29.18, -2.0];
const mx = lon => (lon + 180) / 360 * NW - TX0 * 256 - CROP.X0; // zoom-9 pixels in the crop
const my = lat => { const s = Math.sin(lat * Math.PI / 180); return (.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * NW - TY0 * 256 - CROP.Y0 };

// ---------- the loop (seconds), and the days it stands for ----------
// One pass per round: the "next pass" at the end of day 5 is the first pass of the next round, so the satellite crosses once.
const LOOP = 13.5;
const DAYS = [[0, 0], [3, .15], [5, 2.5], [11, 2.96], [12.5, 4.7], [LOOP, 5]]; // [t, day]
const dayAt = t => { for (let i = 1; i < DAYS.length; i++) if (t <= DAYS[i][0]) { const [t0, d0] = DAYS[i - 1], [t1, d1] = DAYS[i]; return d0 + (d1 - d0) * (t - t0) / (t1 - t0) } return 5 };
const PASS = 3;                                                 // the sweep takes 3 s from the start of a round
const STILL = 8;                                                // reduced motion: one still frame, mid-event
// the card's time strip: day 1 to day 5 across 4%..94%; the event 15:00-20:00 on day 3 (illustration)
export const STRIP = { x0: 4, w: 90, days: 5, ev: [2 + 15 / 24, 2 + 20 / 24] };
const RAIN = [2 + 13 / 24, 2 + 21 / 24];

// ---------- the baked terrain: fetched once, kept across rebuilds ----------
let ELEV = null, fetching = null;
function fetchElev() {
  if (!fetching) fetching = new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error(ELEV_URL)); i.src = ELEV_URL })
    .then(img => {
      const c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
      const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0);
      const d = g.getImageData(0, 0, img.width, img.height).data, n = img.width * img.height, E = new Float32Array(n), wat = new Uint8Array(n);
      for (let i = 0; i < n; i++) { const v = d[i * 4]; wat[i] = v === 0; E[i] = v ? 900 + (v - 1) * 16 : 1400 } // lakes sit on the first sheet
      return ELEV = { E, wat, w: img.width, h: img.height };
    })
    .catch(err => { fetching = null; throw err });
  return fetching;
}

// A cloud of cut paper: three sheets stacked like the hills, each one smaller, lower and lighter, with its own soft shadow. Drawn once, then only moved.
const PUFFS = [
  ['#dfd5be', [[0, 0, 1], [-.9, .2, .7], [.9, .25, .75], [-.4, -.45, .75], [.45, -.4, .7], [1.6, .4, .5], [-1.5, .45, .5]]],
  ['#eee6d4', [[-.15, .2, .8], [-.95, .4, .52], [.75, .42, .58], [.3, -.08, .6], [1.35, .58, .33], [-1.4, .62, .3]]],
  ['#fdf9ef', [[-.35, .48, .5], [.3, .42, .56], [-.88, .64, .3], [.88, .66, .3]]],
];
function paperCloud(r, { mk, sh, grain, u }) {
  const w = Math.ceil(r * 5.2), h = Math.ceil(r * 3.8), c = mk(w, h), g = c.getContext('2d');
  PUFFS.forEach(([col, puffs], i) => {
    const p = new Path2D(); puffs.forEach(([dx, dy, s]) => { const x = w / 2 + dx * r, y = h * .46 + dy * r; p.moveTo(x + s * r, y); p.arc(x, y, s * r, 0, 7) });
    g.save(); i ? sh(g, 5, 1, 2.5, .4) : sh(g, 10, 4, 9, .45); g.fillStyle = col; g.fill(p); g.restore();
  });
  grain(g, w, h); return c;
}
function cloud(g, img, x, y, k, a) { g.save(); g.globalAlpha *= a; g.drawImage(img, x - img.width * k / 2, y - img.height * k * .46, img.width * k, img.height * k); g.restore() }
const fmt = (s, o) => (s || '').replace(/\{(\w+)\}/g, (_, k) => o[k]);

export default async function buildRwanda(kit) {
  const { F, W, H, u, mk, rng, breathe, sm, sh, card, grain, tag, pin, drawSat, COUNTRIES, ARCLL, USE, KRAFT, RWC, NWP, reduce } = kit;
  const T = kit.labels; let puff = null;
  const k = Math.min(F.w * .74 / CROP.w, F.h * .74 / CROP.h);
  const ox = F.cx - mx(RWC[0]) * k, oy = F.cy - my(RWC[1]) * k;
  const geo = (lon, lat) => [ox + mx(lon) * k, oy + my(lat) * k];
  const sx = F.x + F.w * .035, sy = F.y + F.h * .035, sw = F.w * .93, shh = F.h * .93, sheetP = new Path2D(); sheetP.rect(sx, sy, sw, shh);
  const ringsPath = rings => { const p = new Path2D(); rings.forEach(r => { r.forEach(([lo, la], j) => { const [x, y] = geo(lo, la); j ? p.lineTo(x, y) : p.moveTo(x, y) }); p.closePath() }); return p };
  const rwC = COUNTRIES.find(c => c.name === 'Rwanda'), rwP = rwC ? ringsPath(rwC.rings) : null;
  const rx0 = Math.floor(ox), ry0 = Math.floor(oy), RWp = Math.ceil(CROP.w * k), RHp = Math.ceil(CROP.h * k), lift = Math.max(1, RWp / 560 * 1.6);
  const keep = [[sx, sy, 340 * u, 76 * u]]; // clock tags

  // neighbours' names, pencilled where each country has most room on the sheet
  async function neighbours(g) {
    const names = T.neighbours || {}, list = COUNTRIES.filter(c => names[c.name]).map(c => ({ t: names[c.name], p: ringsPath(c.rings) }));
    const n = 30, cw = sw / n, ch = shh / n, own = new Int8Array(n * n).fill(-1);
    for (let j = 0; j < n; j++) { await breathe(); for (let i = 0; i < n; i++) {
      const x = sx + (i + .5) * cw, y = sy + (j + .5) * ch;
      if (keep.some(([a, b, c, d]) => x > a && x < a + c && y > b && y < b + d)) continue;
      list.forEach((c, q) => { if (g.isPointInPath(c.p, x, y)) own[j * n + i] = q });
    } }
    g.save(); g.font = `700 ${13 * u}px "Courier Prime","Courier New",monospace`; g.textAlign = 'center'; g.textBaseline = 'middle';
    for (const [q, c] of list.entries()) {
      let best = 0, bi = -1;
      for (let a = 0; a < n * n; a++) {
        if (a % n === 0) await breathe();
        if (own[a] !== q) continue; const i = a % n, j = (a - i) / n;
        let d = Math.min(i + .5, n - i - .5, (j + .5) * ch / cw, (n - j - .5) * ch / cw);
        for (let b = 0; b < n * n && d > best; b++) if (own[b] !== q) { const i2 = b % n, j2 = (b - i2) / n; d = Math.min(d, Math.hypot(i - i2, (j - j2) * ch / cw)) }
        if (d > best) { best = d; bi = a }
      }
      const tw = g.measureText(c.t).width; if (bi < 0 || best * cw < tw / 2 + 8 * u) continue;
      const x = sx + (bi % n + .5) * cw, y = sy + (Math.floor(bi / n) + .5) * ch;
      g.fillStyle = 'rgba(255,242,220,.5)'; g.fillText(c.t, x + .8 * u, y + .8 * u); g.fillStyle = 'rgba(42,26,10,.55)'; g.fillText(c.t, x, y);
    }
    g.restore();
  }
  async function base(g) {
    card(g, W, H, sheetP, '#c9a27a', [10, 4, 6], .55); await breathe();
    g.save(); g.clip(sheetP);
    const inner = new Path2D(); ARCLL.forEach((a, i) => { if (USE[i] < 2) return; let pen = false; a.forEach(([lo, la]) => { if (lo < REGION.w || lo > REGION.e || la < REGION.s || la > REGION.n) { pen = false; return } const [x, y] = geo(lo, la); pen ? inner.lineTo(x, y) : inner.moveTo(x, y); pen = true }) });
    g.save(); g.translate(.7 * u, .7 * u); g.strokeStyle = 'rgba(255,242,220,.5)'; g.lineWidth = 1 * u; g.stroke(inner); g.restore();
    g.strokeStyle = 'rgba(42,26,10,.35)'; g.lineWidth = .9 * u; g.stroke(inner);
    await neighbours(g);
    g.restore();
  }
  // before the terrain arrives: Rwanda as one flat piece of card
  function flat(g) {
    if (!rwP) return;
    g.save(); sh(g, 12, 5, 8, .5); g.fillStyle = '#7d5a3a'; g.fill(rwP); g.restore();
    g.save(); g.translate(-.8 * u, -.8 * u); g.fillStyle = '#e3c9a0'; g.fill(rwP); g.restore();
    card(g, W, H, rwP, '#c9a27a', [0, 0, 0, 0], .55);
  }
  // the stack, worked out in a box around Rwanda only (rwLayer in the prototype)
  async function stack(g) {
    const { E, wat: WT, w: ew, h: eh } = ELEV, idx = new Int8Array(RWp * RHp).fill(-1), wat = new Uint8Array(RWp * RHp); let top = 0;
    for (let Yy = 0; Yy < RHp; Yy++) {
      if (Yy % 8 === 0) await breathe();
      const gy = (Yy + ry0 - oy) / k / CROP.half; if (gy < 0 || gy >= eh - 1) continue; const y0 = gy | 0, fy = gy - y0;
      for (let Xx = 0; Xx < RWp; Xx++) {
        const gx = (Xx + rx0 - ox) / k / CROP.half; if (gx < 0 || gx >= ew - 1) continue; const x0 = gx | 0, fx = gx - x0, i = y0 * ew + x0;
        const e = (E[i] * (1 - fx) + E[i + 1] * fx) * (1 - fy) + (E[i + ew] * (1 - fx) + E[i + ew + 1] * fx) * fy, v = e < BASE ? 0 : 1 + Math.floor((e - BASE) / STEP);
        idx[Yy * RWp + Xx] = v; if (v > top) top = v; wat[Yy * RWp + Xx] = WT[Math.round(gy) * ew + Math.round(gx)];
      }
    }
    const mask = async (test, col) => {
      const m = mk(RWp, RHp), mg = m.getContext('2d'), d = mg.createImageData(RWp, RHp), p = d.data;
      for (let i = 0; i < RWp * RHp; i++) { if (i % 16384 === 0) await breathe(); if (test(i)) { p[i * 4] = col[0]; p[i * 4 + 1] = col[1]; p[i * 4 + 2] = col[2]; p[i * 4 + 3] = 255 } }
      mg.putImageData(d, 0, 0); if (rwP) { mg.globalCompositeOperation = 'destination-in'; mg.translate(-rx0, -ry0); mg.fill(rwP) } return m;
    };
    const sheet = (m, lv) => { const s = mk(RWp, RHp), sg = s.getContext('2d'); sg.fillStyle = sg.createPattern(KRAFT, 'repeat'); sg.fillRect(0, 0, RWp, RHp); sg.fillStyle = lv % 2 ? 'rgba(255,236,200,.10)' : 'rgba(70,40,15,.06)'; sg.fillRect(0, 0, RWp, RHp); sg.globalCompositeOperation = 'destination-in'; sg.drawImage(m, 0, 0); return s };
    const tint = (m, col) => { const t = mk(RWp, RHp), tg = t.getContext('2d'); tg.drawImage(m, 0, 0); tg.globalCompositeOperation = 'source-in'; tg.fillStyle = col; tg.fillRect(0, 0, RWp, RHp); return t };
    for (let lv = 0; lv <= top; lv++) {
      const m = await mask(i => idx[i] >= lv, [227, 201, 160]); await breathe(); const side = tint(m, lv % 2 ? '#8d6844' : '#7d5a3a'), dy = ry0 - lv * lift;
      g.save(); g.shadowColor = 'rgba(40,22,8,.5)'; g.shadowBlur = (lv ? 6 : 12) * u; g.shadowOffsetX = (lv ? 3 : 5) * u; g.shadowOffsetY = (lv ? 4 : 8) * u; g.drawImage(side, rx0, dy + lift); g.restore();
      for (let s = lift - 1; s > 0; s -= 1) g.drawImage(side, rx0, dy + s);
      await breathe(); g.drawImage(m, rx0 - .8 * u, dy - .8 * u); g.drawImage(sheet(m, lv), rx0, dy);
      if (lv === 1) { const lm = await mask(i => wat[i] && idx[i] === 1, [79, 127, 150]); g.save(); g.globalAlpha = .9; g.drawImage(lm, rx0, dy); g.restore() }
      await breathe();
    }
    const at = (x, y) => { const i = Math.round(y - ry0) * RWp + Math.round(x - rx0); return i >= 0 && i < idx.length ? Math.max(0, idx[i]) : 0 };
    const onTop = (lon, lat) => { const [x, y] = geo(lon, lat); return [x, y - at(x, y) * lift] };
    // dots for the "across Rwanda" illustration on stop 3: on the hills, on a jittered grid
    const r = rng(7), sp = RWp / 22, dots = [];
    for (let yy = sp / 2; yy < RHp; yy += sp) for (let xx = sp / 2; xx < RWp; xx += sp) {
      const X = rx0 + xx + (r() - .5) * sp * .7, Y = ry0 + yy + (r() - .5) * sp * .7;
      if (idx[Math.round(Y - ry0) * RWp + Math.round(X - rx0)] >= 2 && r() < .6 && (!rwP || g.isPointInPath(rwP, X, Y))) dots.push([X, Y - at(X, Y) * lift]);
    }
    return { onTop, dots };
  }
  function labels(g, onTop) {
    let [x, y] = onTop(...KIGALI); pin(g, x, y); tag(g, T.kigali, x + 14 * u, y + 12 * u, .05, 1);
    [x, y] = geo(...KIVU); tag(g, T.lakeKivu, x - 60 * u, y + 40 * u, -.08, 1);
  }

  const a = geo(RWC[0] - .5, RWC[1]), b = geo(RWC[0] + .5, RWC[1]);
  const L = { img: null, geo, sheet: [sx, sy, sw, shh], dots: [], ev: geo(...NWP), unit: b[0] - a[0], A: { rw: geo(...RWC), nw: geo(...NWP), c: [F.cx, F.cy] } };
  { const c = mk(W, H), g = c.getContext('2d'); await base(g); await breathe(); flat(g); labels(g, geo); grain(g, W, H); L.img = c }
  let loading = null;
  L.load = () => loading || (loading = fetchElev().then(async () => {
    const c = mk(W, H), g = c.getContext('2d'); await base(g); const { onTop, dots } = await stack(g); labels(g, onTop); grain(g, W, H);
    L.img = c; L.dots = dots; L.ev = onTop(...NWP); L.terrain = true; kit.paint();
  }).catch(err => { loading = null; console.warn('Rwanda terrain did not load: Rwanda stays one flat piece of card.', err) }));

  // ---------- the live loop (rwLive in the prototype) ----------
  const [x0] = geo(28.75, -2), [x1] = geo(31.0, -2), [, yT] = geo(30, -.85), [, yB] = geo(30, -3.0), Rw = x1 - x0, tilt = .1, mid = (x0 + x1) / 2;
  const drops = (() => { const r = rng(3); return Array.from({ length: 34 }, () => [(r() - .55) * .3, -.05 + r() * .09]) })();
  const hh = d => String(Math.floor((d % 1) * 24)).padStart(2, '0');
  const clock = (t, d) => t < 3.5 ? fmt(T.clockPass, { d: 1 }) : d >= 4.7 ? fmt(T.clockNext, { d: 5 }) : Math.floor(d) === 2 ? fmt(T.clockHour, { d: 3, h: hh(d) }) : fmt(T.clockDay, { d: Math.min(5, Math.floor(d) + 1) });
  // the example hillside: pinned all the time, because stop 3 zooms in here (anchor 'nw'). Same size on screen at any zoom.
  // During the event its label gives way to the event's; it never names a real place, as no trial site is chosen.
  const hill = (g, base, label, s = 1) => {
    g.save(); g.translate(...L.ev); g.scale(1 / s, 1 / s); g.globalAlpha = base; pin(g, 0, 0);
    if (label > .003) { g.globalAlpha = base * label; tag(g, T.hillside, 14 * u, -16 * u, -.02, 1) } g.restore();
  };
  L.over = (g, now, s) => {
    if (Math.abs(Math.log(s)) > .3) { hill(g, g.globalAlpha, 0, s); return }
    const t = reduce ? STILL : now % LOOP, d = dayAt(t), base = g.globalAlpha, [ex, ey] = L.ev;
    // during the event the hillside's label gives way to the event's; both the pin and the label lie under the satellite and the clouds
    const ea = reduce ? 1 : sm(STRIP.ev[0], STRIP.ev[0] + .045, d) * (1 - sm(12.2, 13.2, t));
    hill(g, base, 1 - ea);
    // the pass: the satellite sweeps north to south and leaves its imaged strip, which fades
    if (!reduce && t <= PASS + 2) {
      const p = Math.min(1, t / PASS), fade = t > PASS ? 1 - (t - PASS) / 2 : 1, ys = yT + (yB - yT) * p;
      g.save(); g.globalAlpha = base * .32 * fade; g.fillStyle = '#f3ead7'; g.beginPath(); g.moveTo(x0, yT); g.lineTo(x1, yT); g.lineTo(x1 + (ys - yT) * tilt, ys); g.lineTo(x0 + (ys - yT) * tilt, ys); g.closePath(); g.fill();
      g.globalAlpha = base * .75 * fade; g.setLineDash([6 * u, 5 * u]); g.strokeStyle = '#2a2118'; g.lineWidth = 1.3 * u; g.beginPath(); g.moveTo(x0, yT); g.lineTo(x0 + (ys - yT) * tilt, ys); g.moveTo(x1, yT); g.lineTo(x1 + (ys - yT) * tilt, ys); g.stroke(); g.restore();
      if (t <= PASS) { const yy = yT - 30 * u + (yB - yT + 60 * u) * p, xx = mid + (yy - yT) * tilt; drawSat(g, xx, yy, 1.05, .1); tag(g, T.pass, xx + 56 * u, yy - 14 * u, -.02, 1) }
    }
    // paper clouds and rain over the western hills
    const cl = reduce ? 1 : t < 4.5 ? 0 : t < 6 ? sm(4.5, 6, t) : t < 10 ? 1 : 1 - sm(10, 11.5, t);
    if (cl > 0) {
      const drift = reduce ? 0 : (t - 6) * 10 * u, ra = reduce ? 1 : sm(RAIN[0] - .02, RAIN[0] + .02, d) * (1 - sm(RAIN[1] - .02, RAIN[1] + .02, d));
      if (ra > 0) {
        const off = reduce ? 0 : (now * 90 * u) % (26 * u); g.save(); g.globalAlpha = base * cl * ra * .8; g.strokeStyle = '#2f6d9c'; g.lineWidth = 1.4 * u; g.lineCap = 'round'; g.beginPath();
        drops.forEach(([dx, dy]) => { const rx = ex + dx * Rw + drift, ry = ey + dy * Rw + off; g.moveTo(rx, ry); g.lineTo(rx - 4 * u, ry + 10 * u) }); g.stroke(); g.restore();
      }
      [[-.1, -.1, 1], [.03, -.15, .8], [.12, -.07, .9]].forEach(([dx, dy, sc], j) => cloud(g, puff || (puff = paperCloud(Rw * .055, kit)), ex + dx * Rw + drift * (1 + j * .25), ey + dy * Rw, sc, cl));
    }
    // the event: hours long, between the passes; over before the next one
    if (ea > .003) { const over = d > STRIP.ev[1]; g.save(); g.globalAlpha = base * ea; pin(g, ex, ey, over ? '#8c7b66' : '#a33b2b'); tag(g, over ? T.eventOver : T.event, ex + 14 * u, ey + 18 * u, .03, 1); g.restore() }
    tag(g, `${T.time || ''} · ${clock(t, d)}`, sx + 16 * u, sy + 26 * u, -.02, 1, 15);
    tag(g, T.illustration, sx + 16 * u, sy + 58 * u, .01, 1, 12);
  };
  // the time strip on the card follows the same loop
  let cur = null;
  L.cardFrame = now => {
    if (!cur || !cur.isConnected) cur = document.querySelector('[data-strip] .cur'); if (!cur) return;
    const t = reduce ? STILL : now % LOOP;
    cur.style.left = (STRIP.x0 + dayAt(t) / STRIP.days * STRIP.w).toFixed(2) + '%';
    cur.style.opacity = reduce ? '1' : Math.min(sm(0, .35, t), 1 - sm(LOOP - .35, LOOP, t)).toFixed(2);
  };
  const rw2 = { get img() { return L.img }, unit: L.unit, A: L.A, over: (g, now, s) => hill(g, g.globalAlpha, 0, s) };  // the way back out from stop 3: the same map, still
  return { rw: L, rw2 };
}
