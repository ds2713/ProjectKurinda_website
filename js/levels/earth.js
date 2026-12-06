// Stop 1, Earth: the larger card globe with Rwanda pinned. One satellite goes smoothly round one
// near-polar wire orbit over Rwanda, pencilling the strip of ground it images; the strip fades behind it.
// Nothing switches or resets, so the loop never jumps. The revisit gap itself is told on stop 2.
// Satellite passes only: no papers, no research route, no team locations. The globe stays plain.
// Also the two views on the way down to stop 2: Africa, then East Africa with Rwanda pencilled in.
// From prototypes/zoom-flow.html (g1Live and the ga/gb layers), simplified.
const LAP = 12, TRAIL = 80, CHUNKS = 16; // seconds per lap; degrees of strip behind the satellite; fade steps

export default async function buildEarth(kit) {
  const { F, globeLayer, split, orbitPts, wire, satOnGlobe, tag, reduce, tick } = kit;
  const m = Math.min(F.w, F.h), R = m * .34;

  const g1 = globeLayer(R, false, { pin: true });
  const o = orbitPts(98.2, 29.9, 1.16), s = split(g1.V, o);                    // over Rwanda near index 358
  const gp = o.map(p => { const n = Math.hypot(...p); return p.map(v => v / n) }); // the ground point under it
  const at = deg => { const f = ((deg % 360) + 360) % 360, i = Math.floor(f), w = f - i, a = gp[i], b = gp[i + 1]; return [a[0] + (b[0] - a[0]) * w, a[1] + (b[1] - a[1]) * w, a[2] + (b[2] - a[2]) * w] };
  const phase = now => reduce ? 352 / 360 : (now / LAP + .72) % 1;

  g1.under = g => wire(g, s.B);
  g1.over = (g, now) => {
    const u = kit.u, p = phase(now), head = p * 360;
    g.save(); g.clip(g1.disc); g.lineCap = 'round'; g.lineJoin = 'round';
    for (let c = 0; c < CHUNKS; c++) {                 // oldest chunk first, faintest
      const a0 = head - TRAIL * (1 - c / CHUNKS), a1 = head - TRAIL * (1 - (c + 1) / CHUNKS), path = new Path2D(); let pen = false;
      for (let k = 0; k <= 5; k++) { const [X, Y, z] = g1.V.P(...at(a0 + (a1 - a0) * k / 5)); if (z < 0) { pen = false; continue } pen ? path.lineTo(X, Y) : path.moveTo(X, Y); pen = true }
      const al = (c + 1) / CHUNKS;
      g.strokeStyle = `rgba(243,234,215,${.28 * al})`; g.lineWidth = 16 * u; g.stroke(path);   // the imaged strip
      g.strokeStyle = `rgba(42,33,24,${.75 * al})`; g.lineWidth = 1.5 * u; g.stroke(path);       // pencilled track
    }
    g.restore();
    wire(g, s.F);
    satOnGlobe(g, g1.V, o, p, .85);                  // smooth; fades to an outline behind the globe
    tag(g, kit.labels.onePass, F.x + F.w * .04, F.y + F.h * .07, -.015, 1);
  };
  await tick();
  const ga = globeLayer(R * 5, true, { pin: true });                  // Africa
  await tick();
  const gb = globeLayer(R * 25, true, { outline: true, label: true }); // East Africa, Rwanda pencilled in
  return { g1, ga, gb };
}
