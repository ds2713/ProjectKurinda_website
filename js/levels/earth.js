// Stop 1, Earth: the larger card globe with Rwanda pinned. One satellite goes round a near-polar
// wire orbit and pencils its ground track; Earth turns underneath, so each new track lands further west.
// Satellite passes only: no papers, no research route, no team locations. The globe stays plain.
// Also the two views on the way down to stop 2: Africa, then East Africa with Rwanda pencilled in.
// From prototypes/zoom-flow.html (g1Live and the ga/gb layers).
const PER = 7, DL = 25, NP = 4; // seconds per pass, degrees Earth turns between passes, passes shown

export default async function buildEarth(kit) {
  const { F, globeLayer, split, orbitPts, front, wire, satOnGlobe, tag, reduce, tick } = kit;
  const m = Math.min(F.w, F.h), R = m * .34;

  const g1 = globeLayer(R, false, { pin: true });
  const ps = [...Array(NP)].map((_, k) => {
    const o = orbitPts(98.2, 29.9 - DL * k, 1.16), tr = o.map(p => { const n = Math.hypot(...p); return p.map(v => v / n) }), idx = [];
    for (let j = 270; j <= 450; j++) idx.push(j % 360);
    return { o, tr, s: split(g1.V, o), full: front(g1.V, tr, idx) };
  });
  const state = now => { const tt = reduce ? 7 * 2.3 : now, p = (((tt / PER) % 1 - .3) % 1 + 1) % 1; return { k: Math.floor(tt / PER) % NP, i: Math.floor(p * 360), p } };
  g1.under = (g, now) => wire(g, ps[state(now).k].s.B);
  g1.over = (g, now) => {
    const { k, i, p } = state(now), cur = Math.min(((i - 270) + 360) % 360, 180), idx = [];
    for (let j = 0; j <= cur; j++) idx.push((270 + j) % 360);
    const u = kit.u;
    g.save(); g.clip(g1.disc); g.setLineDash([6 * u, 5 * u]); g.lineWidth = 1.4 * u;
    g.strokeStyle = 'rgba(42,33,24,.35)'; for (let j = 0; j < k; j++) g.stroke(ps[j].full);   // earlier tracks, further east
    g.strokeStyle = 'rgba(42,33,24,.8)'; g.stroke(front(g1.V, ps[k].tr, idx)); g.restore();   // this pass, being pencilled
    wire(g, ps[k].s.F);
    satOnGlobe(g, g1.V, ps[k].o, p, .85); // smooth; fades to an outline behind the globe
    const L = kit.labels; tag(g, k ? L.earthTurns : L.onePass, F.x + F.w * .04, F.y + F.h * .07, -.015, 1);
  };
  await tick();
  const ga = globeLayer(R * 5, true, { pin: true });                  // Africa
  await tick();
  const gb = globeLayer(R * 25, true, { outline: true, label: true }); // East Africa, Rwanda pencilled in
  return { g1, ga, gb };
}
