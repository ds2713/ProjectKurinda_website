// Stop 6, "Work with us": the world map in card. Planned: calm shading of places with the same gap
// (floods and landslides faster than satellite revisits), from a cited published dataset. No dataset is
// approved yet, so the map is unshaded and carries a TODO tag. No pings or alert-like motion, ever, and
// never worded as expansion plans. Rwanda is pinned as the first case study. The email is on the card.
// Drawn with flatLayer from js/scene.js (from prototypes/zoom-flow.html). Nothing here moves.

export default function buildJoin(kit) {
  const T = kit.labels, [lon, lat] = kit.RWC, u = kit.u;
  const join = kit.flatLayer({ b: kit.MAPS.world, pins: [{ ll: [lat, lon], t: T.rwCase, side: -1, dy: 22 }] });
  const [x0, y0] = join.rect;
  kit.tag(join.img.getContext('2d'), T.gapTodo, x0 + 10 * u, y0 + 20 * u, -.01, 1, 12);
  return { join };
}
