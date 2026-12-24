// Stop 0, Orbit: the small card globe with three wire orbits and satellites going round.
// From prototypes/zoom-flow.html (g0Live).
const ORBITS = [[98.2, 95, 1.45, 11], [52, -10, 1.62, 15], [97, 150, 1.3, 13]]; // inclination, node, radius, seconds per lap

export default async function buildOrbit(kit) {
  const { F, globeCalmly, split, orbitPts, wire, satOnGlobe, reduce } = kit;
  const m = Math.min(F.w, F.h);
  const L = await globeCalmly(m * .25, false);
  const pts = ORBITS.map(o => orbitPts(o[0], o[1], o[2])), sp = pts.map(p => split(L.V, p));
  L.under = g => sp.forEach(s => wire(g, s.B));
  L.over = (g, now) => {
    sp.forEach(s => wire(g, s.F));
    ORBITS.forEach((o, i) => {
      const t = reduce ? [.05, .62, .9][i] : now / o[3] + i * .31;
      satOnGlobe(g, L.V, pts[i], t, .6); // smooth between samples; fades to an outline behind the globe
    });
  };
  return { g0: L };
}
