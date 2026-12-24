// Stop 5, "Our plan" (zoom out): a flat card map from Harwell to Sydney (cardMap in js/scene.js; stops 6 and 7 are the same
// map, closer in and further out). Pinned: where we have been (green, like "So far" on the card: Seoul, Sydney, Antalya)
// and what comes next (yellow: Harwell, Rwanda). A pencilled line joins them in the timeline's order, with an arrowhead on each leg. The UK and Rwanda are
// raised. The timeline itself is on the card (story.json); pointing at or clicking a pin makes it pop up and lights up its label and its step there (hits).

const PLACES = [      // in the timeline's order. id: the step's "pin" in story.json; ll: [lat, lon]; side and dy place the tag beside its pin (small: on phones)
  { id: 'seoul', ll: [37.57, 126.98], t: 'seoul', side: -1, dy: -17, past: true },
  { id: 'sydney', ll: [-33.87, 151.21], t: 'sydney', side: -1, dy: 10, past: true },
  { id: 'antalya', ll: [36.9, 30.7], t: 'antalya', side: 1, dy: 16, past: true },
  { id: 'harwell', ll: [51.575, -1.315], t: 'harwell', side: -1, dy: -12, small: { side: 1, dy: -20 } },
  { id: 'rwanda', ll: [-1.94, 29.88], t: 'rwTrial', side: -1, dy: 22 },
];

export default async function buildPlan(kit) {
  const { u, pin, tag } = kit, T = kit.labels, small = innerWidth < 900, plan = await kit.cardMap('plan', { raise: ['United Kingdom', 'Rwanda'] }), g = plan.img.getContext('2d');
  const at = PLACES.map(p => [plan.X(p.ll[1]), plan.Y(p.ll[0])]);
  const legs = [];
  g.save(); g.setLineDash([7 * u, 6 * u]); g.lineCap = 'round'; g.strokeStyle = 'rgba(42,33,24,.7)'; g.lineWidth = 1.6 * u; g.beginPath();
  at.forEach(([x, y], i) => {
    if (!i) { g.moveTo(x, y); return }
    const [a, b] = at[i - 1], k = .16, cx = (a + x) / 2 - (y - b) * k, cy = (b + y) / 2 + (x - a) * k;      // each leg bows a little to one side
    legs.push([a, b, cx, cy, x, y]); g.quadraticCurveTo(cx, cy, x, y);
  });
  g.stroke(); g.restore();
  const tags = PLACES.map((p, i) => { const { side, dy } = small && p.small || p; p.label = [T[p.t], at[i][0] + side * 13 * u, at[i][1] + dy * u, side * .02, side, small ? 13 : 14]; return tag(g, ...p.label) });
  // the arrowheads, which way we are heading: each as near the middle of its leg as it can be without touching a tag, a pin or another arrow
  const s = (small ? 11 : 13) * u, taken = [...tags.filter(Boolean), ...at.map(([x, y]) => [x - 9 * u, y - 16 * u, 18 * u, 25 * u])];
  legs.forEach(([a, b, cx, cy, x, y]) => {
    const on = t => [(1 - t) ** 2 * a + 2 * t * (1 - t) * cx + t * t * x, (1 - t) ** 2 * b + 2 * t * (1 - t) * cy + t * t * y];
    const free = t => { const [X, Y] = on(t); return taken.every(([l, m, w, h]) => X < l - s || X > l + w + s || Y < m - s || Y > m + h + s) };
    const t = [0, 1, -1, 2, -2, 3, -3, 4, -4, 5, -5, 6, -6].map(n => .54 + n * .05).find(free) ?? .54, [X, Y] = on(t), [X0, Y0] = on(t - .02), [X1, Y1] = on(t + .02);
    g.save(); g.translate(X, Y); g.rotate(Math.atan2(Y1 - Y0, X1 - X0)); g.beginPath(); g.moveTo(s * .6, 0); g.lineTo(-s * .5, -s * .5); g.lineTo(-s * .22, 0); g.lineTo(-s * .5, s * .5); g.closePath();
    g.lineJoin = 'round'; g.lineWidth = 2.5 * u; g.strokeStyle = '#f3ead7'; g.stroke(); g.fillStyle = '#2a2118'; g.fill(); g.restore(); taken.push([X - s / 2, Y - s / 2, s, s]);
  });
  PLACES.forEach((p, i) => pin(g, ...at[i], p.past ? '#5d7d4c' : '#e3b62c'));
  plan.hits = PLACES.map((p, i) => ({ id: p.id, boxes: [tags[i], [at[i][0] - 8 * u, at[i][1] - 8 * u, 16 * u, 16 * u]].filter(Boolean), pop: { pin: at[i], col: p.past ? '#5d7d4c' : '#e3b62c', label: p.label } }));
  return { plan };
}
