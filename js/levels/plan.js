// Stop 4, "Our plan" (zoom out): a flat card map framing the UK and Rwanda, kraft land on blue card,
// country borders scored, both countries raised. Pins: Harwell (testing at Magdrive, Mar 2027) and
// Rwanda (field-trial planning, after that). The timeline itself stays on the card (story.json).
// Drawn with flatLayer from js/scene.js (from prototypes/zoom-flow.html).

export default function buildPlan(kit) {
  const T = kit.labels, [lon, lat] = kit.RWC;
  const plan = kit.flatLayer({
    b: kit.MAPS.plan, cos: true, raise: ['United Kingdom', 'Rwanda'],
    pins: [{ ll: [51.575, -1.315], t: T.harwell, side: 1 }, { ll: [lat, lon], t: T.rwTrial, side: -1, dy: 22 }],
  });
  return { plan };
}
