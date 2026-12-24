// Stop 6, "Work with us": the world map in card. Planned: calm shading of places with the same gap
// (floods and landslides faster than satellite revisits), from a cited published dataset. No dataset is
// approved yet, so the map is unshaded and carries a TODO tag. No pings or alert-like motion, ever, and
// never worded as expansion plans. Rwanda is pinned as the first case study. The email is on the card.
// The map is the one the team's photos were on at stop 5, in the same place (worldMap in js/scene.js). Nothing here moves.

export default function buildJoin(kit) {
  const T = kit.labels, [lon, lat] = kit.RWC, u = kit.u;
  const join = kit.worldMap({ pins: [{ ll: [lat, lon], t: T.rwCase, side: -1, dy: 22 }] });
  const [x0, y0] = kit.worldBox();
  kit.tag(join.img.getContext('2d'), T.gapTodo, x0 + 10 * u, y0 + 20 * u, -.01, 1, 12);
  return { join };
}
