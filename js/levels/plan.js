// Stop 4, "Our plan" (zoom out): the flat card world map across the whole screen, the one stops 5 and 6 use too, in the
// same place, so the three flow into each other. Pinned: where we have been (green, like "So far" on the card: Seoul,
// Sydney, Antalya) and what comes next (yellow: Harwell, Rwanda). A pencilled line joins them in the timeline's order.
// The UK and Rwanda are raised. The timeline itself stays on the card (story.json). Nothing here moves.

const PLACES = [                             // in the timeline's order. ll: [lat, lon]; side and dy (phone: dy on phones) place the tag beside its pin
  { ll: [37.57, 126.98], t: 'seoul', side: -1, dy: -17, phone: -58, past: true },
  { ll: [-33.87, 151.21], t: 'sydney', side: -1, dy: 18, past: true },
  { ll: [36.9, 30.7], t: 'antalya', side: 1, dy: 16, past: true },
  { ll: [51.575, -1.315], t: 'harwell', side: -1, dy: -12 },
  { ll: [-1.94, 29.88], t: 'rwTrial', side: -1, dy: 22 },
];

export default function buildPlan(kit) {
  const { u, pin, tag } = kit, phone = innerWidth < 600, T = kit.labels, plan = kit.worldMap({ raise: ['United Kingdom', 'Rwanda'] }), g = plan.img.getContext('2d');
  const at = PLACES.map(p => [plan.X(p.ll[1]), plan.Y(p.ll[0])]);
  g.save(); g.setLineDash([7 * u, 6 * u]); g.lineCap = 'round'; g.strokeStyle = 'rgba(42,33,24,.7)'; g.lineWidth = 1.6 * u; g.beginPath();
  at.forEach(([x, y], i) => {
    if (!i) { g.moveTo(x, y); return }
    const [a, b] = at[i - 1], k = .16;      // each leg bows a little to one side
    g.quadraticCurveTo((a + x) / 2 - (y - b) * k, (b + y) / 2 + (x - a) * k, x, y);
  });
  g.stroke(); g.restore();
  // on phones a tag lifted clear of the others gets a thin line down to its pin
  if (phone) PLACES.forEach((p, i) => { if (!p.phone) return; g.save(); g.strokeStyle = 'rgba(42,33,24,.7)'; g.lineWidth = 1.2 * u; g.beginPath(); g.moveTo(...at[i]); g.lineTo(at[i][0] - 20 * u, at[i][1] + p.phone * u); g.stroke(); g.restore() });
  PLACES.forEach((p, i) => tag(g, T[p.t], at[i][0] + p.side * 13 * u, at[i][1] + (phone && p.phone || p.dy) * u, p.side * .02, p.side, 13));
  PLACES.forEach((p, i) => pin(g, ...at[i], p.past ? '#5d7d4c' : '#e3b62c'));
  return { plan };
}
