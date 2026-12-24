// Stop 3, "Sensors on the ground": a made-up valley cut in stacked card with a river, tilted to the
// viewer and labelled ILLUSTRATION. No trial site is chosen yet, so it never stands for
// a real hillside. Sensor nodes are linked by radio to a ground station. A toggle on the card shows three
// scales: Field trial (planned, 3 nodes on one slope), One catchment (illustration) and Across Rwanda
// (an illustration of scale, not a plan, drawn on the stop 2 map). Toggle text lives in story.json.
// Drawing code from prototypes/zoom-flow.html (caLayer, caLive, node, station).

let MODE = 'trial', PREV = 'trial', T0 = -9;
const FADE = .45, NODE = { trial: 1.25, catch: 1.05 };          // sensors are drawn a little larger than the station, so their shape reads

// a sensor, cut in card with V1.1's real outline: a bamboo tube, the green board on its front, the black soil probe going into the ground, an antenna
function node(g, x, y, s, sh) {
  const piece = (col, pts) => { g.fillStyle = col; g.beginPath(); pts.forEach(([a, b], i) => i ? g.lineTo(x + a * s, y + b * s) : g.moveTo(x + a * s, y + b * s)); g.closePath(); g.fill() };
  const box = (col, a, b, w, h) => { g.fillStyle = col; g.fillRect(x + a * s, y + b * s, w * s, h * s) };
  g.save(); g.fillStyle = 'rgba(30,18,8,.28)'; g.beginPath(); g.ellipse(x + 4 * s, y + 1 * s, 13 * s, 3.6 * s, 0, 0, 7); g.fill();
  sh(g, 3, 2, 3, .5); box('#26221f', 7, -47, 5, 2.6); piece('#26221f', [[10, -44], [10.6, -78], [13.4, -78], [14, -44]]);      // antenna
  piece('#dcbf74', [[-8.5, 0], [-8, -57], [8, -57], [8.5, 0]]); g.restore();                                                       // bamboo
  box('rgba(255,244,205,.5)', -6.6, -55, 2.2, 54); box('rgba(110,74,24,.28)', 5.2, -56, 3, 55); box('#a98543', -8.4, -51.6, 16.8, 1.3);
  g.fillStyle = '#efdca6'; g.beginPath(); g.ellipse(x, y - 57 * s, 8 * s, 2.3 * s, 0, 0, 7); g.fill(); g.fillStyle = '#8a6a33'; g.beginPath(); g.ellipse(x, y - 57 * s, 5.4 * s, 1.35 * s, 0, 0, 7); g.fill();
  g.save(); sh(g, 1.5, 1, 1.5, .45); piece('#1a1b1f', [[-4, -20], [4, -20], [4, 0], [0, 5], [-4, 0]]); box('#14543a', -5.4, -47, 10.8, 28); g.restore();   // probe, board
  box('#22252a', -3.4, -44.5, 6.8, 7); box('#d5d1c4', -1.6, -46.4, 3.2, 3); box('#c9c4b4', -1, -35.8, 5, 4.8); box('#22252a', -3.6, -29.4, 6.6, 4.4); box('#22252a', -4, -23.8, 5.6, 3);
  return [x + 12 * s, y - 78 * s];
}
function station(g, x, y, s, sh) {
  g.save(); g.fillStyle = 'rgba(30,18,8,.25)'; g.beginPath(); g.ellipse(x + 4 * s, y + 2 * s, 40 * s, 8 * s, 0, 0, 7); g.fill(); sh(g, 4, 3, 4, .5); g.fillStyle = '#efe2c4'; g.fillRect(x - 30 * s, y - 38 * s, 60 * s, 38 * s); g.fillStyle = '#3b5230'; g.beginPath(); g.moveTo(x - 37 * s, y - 36 * s); g.lineTo(x, y - 62 * s); g.lineTo(x + 37 * s, y - 36 * s); g.closePath(); g.fill(); g.restore();
  g.strokeStyle = '#2a2118'; g.lineWidth = 2 * s; g.beginPath(); g.moveTo(x + 20 * s, y - 42 * s); g.lineTo(x + 20 * s, y - 118 * s); g.stroke(); return [x + 20 * s, y - 118 * s];
}

// the toggle on the stop 3 card: buttons [data-mode], notes [data-mode-note]
export function wireModes(kit) {
  const sync = () => {
    document.querySelectorAll('[data-mode]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.mode === MODE)));
    document.querySelectorAll('[data-mode-note]').forEach(n => n.classList.toggle('on', n.dataset.modeNote === MODE));
  };
  document.addEventListener('click', e => {
    const b = e.target instanceof Element && e.target.closest('[data-mode]'); if (!b || b.dataset.mode === MODE) return;
    PREV = MODE; MODE = b.dataset.mode; T0 = performance.now() / 1000; sync(); kit.paint();
  });
  sync();
}

export default async function buildCatchment(kit, rw) {
  const { F, W, H, u, mk, rng, breathe, sm, sh, grain, tag, KRAFT, reduce } = kit;
  const T = kit.labels;
  // ---------- caLayer ----------
  const c = mk(W, H), g = c.getContext('2d'), r = rng(11), n = 12, vals = Float32Array.from({ length: n * n }, () => r());
  const vn = (x, y) => { const xi = Math.floor(x), yi = Math.floor(y), s = t => t * t * (3 - 2 * t), sx = s(x - xi), sy = s(y - yi), a = (i, j) => vals[((j % n + n) % n) * n + ((i % n + n) % n)]; return (a(xi, yi) * (1 - sx) + a(xi + 1, yi) * sx) * (1 - sy) + (a(xi, yi + 1) * (1 - sx) + a(xi + 1, yi + 1) * sx) * sy };
  const fbm = (x, y) => vn(x, y) * .6 + vn(x * 2.1 + 5, y * 2.1 + 3) * .3 + vn(x * 4.3 + 1, y * 4.3 + 7) * .1;
  const xr = v => .5 + .12 * Math.sin(v * 3.1 + .4) + .035 * Math.sin(v * 8.3 + 1);   // the river
  const hgt = (a, v) => { const d = Math.abs(a - xr(v)), q = Math.min(1, d * 5); return Math.pow(Math.min(1, Math.max(0, d - .035) * 2.4), .85) + .1 * (1 - v) + .32 * fbm(a * 3.2, v * 2.6) * q + .06 * Math.sin(v * 11 + a * 5) * q };
  let lo = 1e9, hi = -1e9; for (let j = 0; j <= 60; j++) for (let i = (j % 8 || await breathe(), 0); i <= 60; i++) { const h = hgt(i / 60, j / 60); if (h < lo) lo = h; if (h > hi) hi = h }
  const N = 11; let bw = F.w * .94, bh = bw * .5; if (bh > F.h * .56) { bh = F.h * .56; bw = bh / .5 }
  const BW = Math.ceil(bw), BH = Math.ceil(bh), lift = Math.max(3, bw / 105), thick = lift * 4, bx = Math.round(F.cx - bw / 2), by = Math.round(F.cy - bh / 2 + lift * N * .35);
  // built in slices with a yield between them, so no single task blocks the page for long on a slow phone
  const LV = new Int8Array(BW * BH); for (let y = 0; y < BH; y++) { for (let x = 0; x < BW; x++) LV[y * BW + x] = Math.min(N - 1, Math.floor((hgt(x / BW, y / BH) - lo) / (hi - lo) * N)); if (y % 4 === 3) await breathe() }
  const lvl = (a, v) => LV[Math.min(BH - 1, Math.max(0, Math.round(v * BH))) * BW + Math.min(BW - 1, Math.max(0, Math.round(a * BW)))];
  const pos = (a, v) => [bx + a * bw, by + v * bh - lvl(a, v) * lift];
  const mask = lv => { const m = mk(BW, BH), mg = m.getContext('2d'), d = mg.createImageData(BW, BH), p = d.data; for (let i = 0; i < BW * BH; i++) if (LV[i] >= lv) { p[i * 4] = 227; p[i * 4 + 1] = 201; p[i * 4 + 2] = 160; p[i * 4 + 3] = 255 } mg.putImageData(d, 0, 0); return m };
  const sheet = (m, lv) => { const s = mk(BW, BH), sg = s.getContext('2d'); sg.fillStyle = sg.createPattern(KRAFT, 'repeat'); sg.fillRect(0, 0, BW, BH); sg.fillStyle = lv % 2 ? 'rgba(255,236,200,.10)' : 'rgba(70,40,15,.07)'; sg.fillRect(0, 0, BW, BH); sg.globalCompositeOperation = 'destination-in'; sg.drawImage(m, 0, 0); return s };
  const tint = (m, col) => { const t = mk(BW, BH), tg = t.getContext('2d'); tg.drawImage(m, 0, 0); tg.globalCompositeOperation = 'source-in'; tg.fillStyle = col; tg.fillRect(0, 0, BW, BH); return t };
  // base slab, its front face showing the card layers
  g.save(); sh(g, 16, 6, 12, .5); g.fillStyle = '#7d5a3a'; g.fillRect(bx, by, BW, BH + thick); g.restore();
  for (let i = 1; i < 4; i++) { g.fillStyle = i % 2 ? 'rgba(255,230,190,.12)' : 'rgba(40,20,5,.12)'; g.fillRect(bx, by + BH + i * lift - lift, BW, lift) }
  for (let lv = 0; lv < N; lv++) {
    const m = mask(lv), dy = by - lv * lift; await breathe();
    if (lv) { const side = tint(m, lv % 2 ? '#8d6844' : '#7d5a3a'); g.save(); sh(g, 5, 2, 3, .45); g.drawImage(side, bx, dy + lift); g.restore(); for (let s = lift - 1; s > 0; s -= 1) g.drawImage(side, bx, dy + s); g.drawImage(m, bx - .8 * u, dy - .8 * u); await breathe() }
    g.drawImage(sheet(m, lv), bx, dy);
    if (lv === 0) {
      const p = new Path2D(); for (let j = 0; j <= 80; j++) { const v = j / 80, x = bx + xr(v) * bw, y = by + v * bh; j ? p.lineTo(x, y) : p.moveTo(x, y) }
      g.lineCap = 'round'; g.strokeStyle = '#4f7f96'; g.lineWidth = lift * 1.6; g.stroke(p); g.strokeStyle = 'rgba(255,255,255,.25)'; g.lineWidth = lift * .4; g.stroke(p);
    }
    await breathe();
  }
  // contours scored between the cut sheets: half-steps pressed into each sheet
  const half = new Path2D(), cs = 4;
  for (let y = 0; y < BH - cs; y += cs) for (let x = (await breathe(), 0); x < BW - cs; x += cs) {
    const h0 = (hgt(x / BW, y / BH) - lo) / (hi - lo) * N, h1 = (hgt((x + cs) / BW, y / BH) - lo) / (hi - lo) * N, h2 = (hgt(x / BW, (y + cs) / BH) - lo) / (hi - lo) * N;
    const f = h => Math.floor(h - .5); if (f(h0) !== f(h1) || f(h0) !== f(h2)) { const L = Math.min(N - 1, Math.floor(h0)); if (L >= 0 && LV[y * BW + x] === L) half.rect(bx + x, by + y - L * lift, 1.1 * u, 1.1 * u) }
  }
  g.fillStyle = 'rgba(42,26,10,.28)'; g.fill(half); await breathe();
  grain(g, W, H);
  const nu = bw / 1000 * 1.5, cl = a => Math.min(.95, Math.max(.05, a));
  const sets = {
    trial: { nodes: [[.42, -.12], [.5, -.2], [.58, -.28]].map(([v, o]) => pos(cl(xr(v) + o), v)), st: pos(cl(xr(.78) + .08), .78), s: 1.1 },   // 3 nodes on one slope
    catch: { nodes: [.18, .42, .66].flatMap(v => [-.28, -.14, .14, .28].map(o => pos(cl(xr(v) + o), v))), st: pos(cl(xr(.78) + .08), .78), s: .8 },
  };
  // where the sensors stand, for picking one
  const L = { img: c, A: { c: [F.cx, F.cy], get n() { if (MODE === 'rw') return this.c; const S = sets[MODE], [x, y] = S.nodes[1]; return [x, y - 28 * nu * S.s * NODE[MODE]] } }, unit: 1, get hits() { return MODE === 'rw' ? [] : sets[MODE].nodes.map(([x, y], i) => { const s = nu * sets[MODE].s * NODE[MODE]; return { id: 'node' + i, name: T.seeSensor, boxes: [[x - 9 * s, y - 60 * s, 18 * s, 64 * s]] } }) } };

  // ---------- caLive ----------
  // the map key: the two marks in T.legend are drawn in the colours they have on the map
  const legend = (g, x, y) => {
    const t = T.legend || '', [bx, by, , bh] = tag(g, t.replace(/[■▲]/g, ' '), x, y, .01, 1, 12);
    g.save(); g.font = `700 ${12 * u}px "Courier Prime","Courier New",monospace`; const cw = g.measureText('M').width;
    g.translate(bx, by + bh / 2); g.rotate(.01); g.strokeStyle = 'rgba(42,33,24,.8)'; g.lineWidth = .9 * u;
    [...t].forEach((ch, i) => {
      const cx = 8 * u + (i + .4) * cw; if (ch !== '■' && ch !== '▲') return; g.beginPath();
      if (ch === '■') { g.fillStyle = '#e3b62c'; g.rect(cx - 4.5 * u, -4.5 * u, 9 * u, 9 * u) } else { g.fillStyle = '#3b5230'; g.moveTo(cx - 5.5 * u, 4.5 * u); g.lineTo(cx, -5.5 * u); g.lineTo(cx + 5.5 * u, 4.5 * u); g.closePath() }
      g.fill(); if (ch === '■') g.stroke();
    });
    g.restore();
  };
  const drawMode = (g, m, a, now) => {
    if (a <= .003) return; const base = g.globalAlpha; g.globalAlpha = base * a;
    if (m === 'rw') {
      g.drawImage(rw.img, 0, 0); const st = [];
      rw.dots.forEach(([x, y], i) => { g.save(); sh(g, 2, 1, 2, .45); g.fillStyle = '#e3b62c'; g.fillRect(x - 3.5 * u, y - 3.5 * u, 7 * u, 7 * u); g.restore(); g.strokeStyle = 'rgba(42,33,24,.7)'; g.lineWidth = .8 * u; g.strokeRect(x - 3.5 * u, y - 3.5 * u, 7 * u, 7 * u); if (i % 11 === 5) st.push([x, y]) });
      st.forEach(([x, y]) => { g.save(); sh(g, 2, 1, 2, .45); g.fillStyle = '#3b5230'; g.beginPath(); g.moveTo(x - 7 * u, y + 5 * u); g.lineTo(x, y - 8 * u); g.lineTo(x + 7 * u, y + 5 * u); g.closePath(); g.fill(); g.restore() });
      const [sx, sy] = rw.sheet; tag(g, T.acrossRw, sx + 16 * u, sy + 26 * u, -.015, 1, 14); legend(g, sx + 16 * u, sy + 58 * u);
    } else {
      g.drawImage(c, 0, 0); const S = sets[m], s = nu * S.s, items = S.nodes.map(p => [p, 0]).concat([[S.st, 1]]).sort((a, b) => a[0][1] - b[0][1]), ants = []; let mast;
      items.forEach(([p, isSt]) => { if (isSt) mast = station(g, p[0], p[1], s, sh); else ants.push(node(g, p[0], p[1], s * NODE[m], sh)) });
      g.save(); g.setLineDash([5 * s, 6 * s]); g.lineDashOffset = reduce ? 0 : -now * 14 * s; g.strokeStyle = m === 'trial' ? 'rgba(42,33,24,.7)' : 'rgba(42,33,24,.45)'; g.lineWidth = 1.4 * s;
      ants.forEach(([x, y]) => { g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo((x + mast[0]) / 2, Math.min(y, mast[1]) - 50 * s, mast[0], mast[1]); g.stroke() }); g.restore();
      const sx = F.x + F.w * .04, sy = F.y + F.h * .07;
      if (m === 'trial') { tag(g, T.trial, sx, sy, -.015, 1, 15); const n0 = S.nodes[0], n2 = S.nodes[2]; tag(g, T.measures1, n0[0] + 18 * u, n0[1] - 112 * s, -.02, 1, 13); tag(g, T.measures2, n2[0] - 16 * u, n2[1] + 16 * u, .02, -1, 13) }
      else tag(g, T.catch, sx, sy, -.015, 1, 15);
      tag(g, T.illustration, sx, sy + 32 * u, .01, 1, 12);
      tag(g, T.station, S.st[0] + 34 * s, S.st[1] + 14 * u, .02, 1, 13); tag(g, T.radio, mast[0] + 12 * u, mast[1] - 10 * u, -.02, 1, 13);
    }
    g.globalAlpha = base;
  };
  L.draw = (g, now) => { const a = reduce ? 1 : sm(0, FADE, performance.now() / 1000 - T0); if (a < 1) drawMode(g, PREV, 1 - a, now); drawMode(g, MODE, a, now) };
  return { ca: L };
}
