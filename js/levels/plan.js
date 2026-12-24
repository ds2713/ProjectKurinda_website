// Stop 4, "Our plan" (zoom out): the card globe of stop 0 again, with its wire orbits and satellites, and five places
// pinned: where we have been (green, like "So far" on the card: Seoul, Sydney, Antalya) and what comes next (yellow:
// Harwell, Rwanda). The globe turns gently between two views and rests on each: HOME, the view of stops 0 and 1, with
// Harwell, Rwanda and Antalya; and ALL, further east, where all five face the viewer. It turns only while the camera
// rests here, starting from HOME, and holds still during a move; the points the camera zooms through follow it.
// Reduced motion: one still picture, ALL.
import { ORBITS } from './orbit.js';

const HOME = [22, 14], ALL = [95, 20];       // [lon, lat] at the middle of the globe
const REST = 5, TURN = 3;                    // seconds
const PLACES = [                             // ll: [lat, lon]; side and dy place the tag beside its pin
  { ll: [51.575, -1.315], t: 'harwell', side: -1, dy: -20 },
  { ll: [36.9, 30.7], t: 'antalya', side: 1, dy: -4, past: true },
  { ll: [-1.94, 29.88], t: 'rwTrial', side: 1, dy: 22 },
  { ll: [37.57, 126.98], t: 'seoul', side: 1, dy: 18, past: true },
  { ll: [-33.87, 151.21], t: 'sydney', side: 1, dy: 20, past: true },
];

// every country ring as unit vectors, worked out once
let RINGS = null;
const rings = kit => RINGS || (RINGS = kit.COUNTRIES.flatMap(c => c.rings.map(r => { const a = new Float32Array(r.length * 3); r.forEach(([lo, la], i) => a.set(kit.xyz(lo, la), i * 3)); return a })));

export default function buildPlan(kit) {
  const { F, u, mk, sm, sh, card, grain, pin, tag, wire, split, orbitPts, satOnGlobe, ViewC, xyz, reduce } = kit, T = kit.labels;
  const R = Math.min(F.w, F.h) * .28, pad = 30 * u, n = Math.ceil(2 * (R + pad)), m = n / 2;
  const x0 = F.cx - m, y0 = F.cy - m;
  const layer = () => { const c = mk(n, n); return [c, c.getContext('2d')] };
  const disc = new Path2D(); disc.arc(m, m, R, 0, 7);
  // what never changes: the blue disc with its shadow, and the shade over the land
  const [sea, sg] = layer(); card(sg, n, n, disc, '#4f7f96', [16, 6, 10], .45);
  const [shade, hg] = layer(), gr = hg.createRadialGradient(m - R * .3, m - R * .3, R * .2, m, m, R);
  gr.addColorStop(0, 'rgba(255,240,210,.12)'); gr.addColorStop(1, 'rgba(40,25,10,.25)'); hg.fillStyle = gr; hg.fill(disc);
  // the land's card colour with the kraft fibres already in it, so a turning frame is two fills and no clipping to the land
  const tile = mk(kit.KRAFT.width, kit.KRAFT.height), tg = tile.getContext('2d'); tg.fillStyle = '#c9a27a'; tg.fillRect(0, 0, tile.width, tile.height);
  tg.globalCompositeOperation = 'multiply'; tg.globalAlpha = .55; tg.drawImage(kit.KRAFT, 0, 0);
  const [globe, g0] = layer(), kraft = g0.createPattern(tile, 'repeat'), data = rings(kit);

  function land(V) {
    const P = new Path2D(), [ex, ey, ez, nx, ny, nz, vx, vy, vz] = V.axes;
    for (const a of data) {
      let any = false; for (let i = 0; i < a.length; i += 3) if (a[i] * vx + a[i + 1] * vy + a[i + 2] * vz > 0) { any = true; break }
      if (!any) continue;
      for (let i = 0; i < a.length; i += 3) {
        let x = a[i] * ex + a[i + 1] * ey + a[i + 2] * ez, y = a[i] * nx + a[i + 1] * ny + a[i + 2] * nz;
        if (a[i] * vx + a[i + 1] * vy + a[i + 2] * vz <= 0) { const k = Math.hypot(x, y) || 1; x /= k; y /= k }   // behind: pull to the rim
        i ? P.lineTo(m + R * x, m - R * y) : P.moveTo(m + R * x, m - R * y);
      }
      P.closePath();
    }
    return P;
  }
  const view = q => {
    const lon = HOME[0] + (ALL[0] - HOME[0]) * q, lat = HOME[1] + (ALL[1] - HOME[1]) * q, V = ViewC(F.cx, F.cy, R, lon, lat);
    const col = i => { const p = V.P(i === 0 ? 1 : 0, i === 1 ? 1 : 0, i === 2 ? 1 : 0); return [p[3], p[4], p[2]] }, [a, b, c] = [0, 1, 2].map(col);
    V.axes = [a[0], b[0], c[0], a[1], b[1], c[1], a[2], b[2], c[2]]; return V;
  };
  let drawn = -1, V = null;
  const A = { rw: [0, 0], uk: [0, 0], c: [F.cx, F.cy] };   // the camera's anchors: changed in place, the edges keep these arrays
  const spot = (to, [lon, lat]) => { const p = V.P(...xyz(lon, lat)); to[0] = p[0]; to[1] = p[1] };
  function turnTo(q) {                                 // redraws the globe only when it has moved
    if (Math.abs(q - drawn) < 1e-5) return; drawn = q; V = view(q); spot(A.rw, kit.RWC); spot(A.uk, kit.LONDON);
    g0.clearRect(0, 0, n, n); g0.drawImage(sea, 0, 0);
    const P = land(V); g0.save(); g0.clip(disc);
    g0.save(); g0.translate(-.9 * u, -.9 * u); g0.fillStyle = '#e3c9a0'; g0.fill(P); g0.restore();
    sh(g0, 4, 2, 3); g0.fillStyle = kraft; g0.fill(P); g0.restore();
    g0.drawImage(shade, 0, 0); grain(g0, n, n);
  }

  // the orbits hang still in front of the viewer, as on stop 0; the globe turns inside them
  const still = view(0), pts = ORBITS.map(o => orbitPts(o[0], o[1], o[2])), sp = pts.map(p => split(still, p));
  const wires = side => { const c = mk(kit.W, kit.H), g = c.getContext('2d'); sp.forEach(s => wire(g, s[side])); return c }, back = wires('B'), front = wires('F');
  const ease = t => t * t * (3 - 2 * t);
  let q = reduce ? 1 : 0, clock = 0, last = null;
  function step(now) {
    if (reduce) return;
    const gap = last === null ? 9 : now - last; last = now;
    if (gap > .5 || gap < 0) { clock = q = 0; return }  // the visitor has just come here: start from HOME
    if (kit.restingAt !== 4) return;                     // the camera is moving: hold still
    clock = (clock + Math.min(.1, gap)) % (2 * (REST + TURN));
    const c = clock; q = c < REST ? 0 : c < REST + TURN ? ease((c - REST) / TURN) : c < 2 * REST + TURN ? 1 : 1 - ease((c - 2 * REST - TURN) / TURN);
  }
  turnTo(q);

  function draw(g, now) {
    step(now); turnTo(q);
    const base = g.globalAlpha;
    g.drawImage(back, 0, 0); g.drawImage(globe, x0, y0); g.drawImage(front, 0, 0);
    ORBITS.forEach((o, i) => satOnGlobe(g, still, pts[i], reduce ? [.05, .62, .9][i] : now / o[3] + i * .31, .6));
    const seen = PLACES.map(p => { const [X, Y, z] = V.P(...xyz(p.ll[1], p.ll[0])); return { p, X, Y, a: sm(.02, .16, z) } }).filter(s => s.a > .01);
    seen.forEach(({ p, X, Y, a }) => { g.globalAlpha = base * a; tag(g, T[p.t], X + p.side * 13 * u, Y + p.dy * u, p.side * .02, p.side, 13) });
    seen.forEach(({ p, X, Y, a }) => { g.globalAlpha = base * a; pin(g, X, Y, p.past ? '#5d7d4c' : '#e3b62c') });
    g.globalAlpha = base;
  }
  // the zoom from Rwanda is scaled to the HOME view
  const at = (lon, lat) => still.P(...xyz(lon, lat)).slice(0, 2), [lon, lat] = kit.RWC, a = at(lon - .5, lat), b = at(lon + .5, lat);
  return { plan: { draw, R, unit: Math.hypot(b[0] - a[0], b[1] - a[1]), A } };
}
