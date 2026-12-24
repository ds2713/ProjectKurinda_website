// Stop 5, "Our team" (zoom out): the map board. The card map of Europe is pinned to a corkboard, with a
// pin at each city, a small polaroid beside it (striped until its photo has loaded, or if there is none) and a
// typed name tag. The UK pins (London, Oxford, Harwell, Glasgow) sit close together, so their polaroids
// fan out to the west onto the cork, each tied to its pin by a thread. Sandhra George, the former member,
// is greyed like her slip on the card. Names come from the team card (story.json, or index.html).
// The map itself is flatLayer from js/scene.js; nothing on the board moves.

const CITY = { // [lat, lon]
  London: [51.507, -0.128], Oxford: [51.752, -1.258], Harwell: [51.575, -1.315], Glasgow: [55.864, -4.252],
  Geneva: [46.204, 6.143], Tallinn: [59.437, 24.754], Rome: [41.903, 12.496],
};
// where each polaroid starts, in polaroid widths from its pin (the UK ones go to a column on the cork)
const NEAR = { Geneva: [-.2, -2.1], Rome: [1.15, -.25], Tallinn: [-.25, 1.3] };

function people(kit) {
  const s = kit.story && kit.story.stops[5] && kit.story.stops[5].team;
  if (s) return s.map(m => ({ name: m.name, city: m.place.split(',')[0].trim(), photo: m.photo, former: !!m.former }));
  return [...document.querySelectorAll('#our-team ul.team li')].map(li => ({
    name: li.querySelector('b').textContent.trim(), city: li.querySelector('.place').textContent.split(',')[0].trim(), photo: li.querySelector('.ph img')?.getAttribute('src'), former: li.classList.contains('former'),
  }));
}

// photos for the polaroids, the same files as the card's; js/scene.js draws the board again when they are in
const PHOTOS = {};
export function loadPhotos(kit) {
  return Promise.all(people(kit).filter(p => p.photo).map(async p => {
    const im = new Image(); im.src = p.photo;
    try { await im.decode(); PHOTOS[p.photo] = im } catch { console.warn('Team photo did not load:', p.photo) }
  }));
}

function makeCork(kit) {
  const n = 256, c = kit.mk(n, n), g = c.getContext('2d'), r = kit.rng(23);
  g.fillStyle = '#b98a57'; g.fillRect(0, 0, n, n); g.drawImage(kit.noise(n, 29, .12, 40, 220), 0, 0);
  for (let i = 0; i < 2200; i++) {
    const dark = r() < .55; g.fillStyle = dark ? `rgba(92,60,30,${.25 + r() * .3})` : `rgba(236,200,150,${.2 + r() * .3})`;
    g.beginPath(); g.ellipse(r() * n, r() * n, .5 + r() * 1.6, .4 + r() * 1.1, r() * 3, 0, 7); g.fill();
  }
  return c;
}

function polaroid(kit, g, x, top, P, PH, rot, grey, photo) {
  const { u, sh } = kit, m = P * .08;
  g.save(); g.translate(x, top + PH / 2); g.rotate(rot); if (grey) g.globalAlpha *= .55;
  g.save(); sh(g, 6, 2, 4, .5); g.fillStyle = '#fbf8f0'; g.fillRect(-P / 2, -PH / 2, P, PH); g.restore();
  const px = -P / 2 + m, py = -PH / 2 + m, pw = P - 2 * m;
  g.save(); g.beginPath(); g.rect(px, py, pw, pw); g.clip(); g.fillStyle = grey ? '#d6d2ca' : '#d9ccb0'; g.fillRect(px, py, pw, pw);
  g.strokeStyle = grey ? '#c6c1b8' : '#cbbd9e'; g.lineWidth = 3 * u; g.beginPath();
  for (let k = -pw; k < pw; k += 6 * u) { g.moveTo(px + k, py + pw); g.lineTo(px + k + pw, py) } g.stroke();
  if (photo) { g.imageSmoothingQuality = 'high'; g.drawImage(photo, px, py, pw, pw) } g.restore();
  g.fillStyle = 'rgba(236,226,196,.85)'; g.save(); g.rotate(.05); g.fillRect(-P * .22, -PH / 2 - P * .06, P * .44, P * .13); g.restore();
  g.restore();
}

export default function buildTeam(kit) {
  const { F, W, H, u, mk, sh, grain, tag, pin, MAPS, LONDON } = kit;
  const c = mk(W, H), g = c.getContext('2d'), r = kit.rng(9);
  // the corkboard
  const bx = F.x + F.w * .03, by = F.y + F.h * .04, bw = F.w * .94, bh = F.h * .92, board = new Path2D(); board.rect(bx, by, bw, bh);
  g.save(); sh(g, 16, 6, 10, .5); g.fillStyle = g.createPattern(makeCork(kit), 'repeat'); g.fill(board); g.restore();
  g.save(); g.strokeStyle = '#6e4d2e'; g.lineWidth = 5 * u; g.strokeRect(bx + 2.5 * u, by + 2.5 * u, bw - 5 * u, bh - 5 * u);
  g.strokeStyle = 'rgba(255,230,190,.25)'; g.lineWidth = 1 * u; g.strokeRect(bx + 5.5 * u, by + 5.5 * u, bw - 11 * u, bh - 11 * u); g.restore();
  // the card map, pinned at its corners; room on the left for the UK polaroids
  const P = Math.min(bw * .12, bh * .15), PH = P * 1.2, fs = P > 90 ? 13 : 11;
  const eu = kit.flatLayer({ b: MAPS.europe, cos: true, box: [bx + 2.5 * P, by + .35 * P, bw - 2.85 * P, bh - .7 * P] });
  g.drawImage(eu.img, 0, 0);
  const [mx, my, mw, mh] = eu.rect; [[mx, my], [mx + mw, my], [mx, my + mh], [mx + mw, my + mh]].forEach(([x, y]) => pin(g, x + (x > mx ? -9 : 9) * u, y + (y > my ? -9 : 9) * u, '#cfc6b2'));
  // each person: pin, polaroid box (polaroid with its name tag under it)
  g.font = `700 ${fs * u}px "Courier Prime","Courier New",monospace`;
  const th = 24 * u * fs / 14, gap = 5 * u, pad = .18 * P;
  const items = people(kit).filter(p => CITY[p.city]).map(p => {
    const [lat, lon] = CITY[p.city], tw = g.measureText(p.name).width + 16 * u, w = Math.max(P, tw), h = PH + gap + th;
    return Object.assign(p, { px: eu.X(lon), py: eu.Y(lat), uk: lon < 2 && lat > 49, w, h, tw, rot: (r() - .5) * .09 });
  });
  const uk = items.filter(p => p.uk).sort((a, b) => a.py - b.py), wmax = Math.max(0, ...uk.map(p => p.w)), step = PH + gap + th + pad;
  const top0 = Math.min(by + bh - uk.length * step - .1 * P, Math.max(by + .15 * P, uk.reduce((s, p) => s + p.py, 0) / Math.max(1, uk.length) - uk.length * step / 2));
  uk.forEach((p, i) => { p.x = bx + .2 * P + wmax / 2; p.y = top0 + i * step + p.h / 2 });
  items.filter(p => !p.uk).forEach(p => { const [ox, oy] = NEAR[p.city] || [1, 0]; p.x = p.px + ox * P; p.y = p.py + oy * P + p.h / 2 });
  // fan out: push overlapping boxes apart (and off every pin), keep them on the board
  const pins = items.map(p => ({ x: p.px, y: p.py, w: 18 * u, h: 18 * u, fixed: true }));
  const clamp = p => { p.x = Math.min(bx + bw - p.w / 2 - 8 * u, Math.max(bx + p.w / 2 + 8 * u, p.x)); p.y = Math.min(by + bh - p.h / 2 - 8 * u, Math.max(by + p.h / 2 + 8 * u, p.y)) };
  for (let it = 0; it < 160; it++) {
    const all = items.concat(pins);
    for (let i = 0; i < items.length; i++) for (let j = i + 1; j < all.length; j++) {
      const a = all[i], b = all[j], dx = b.x - a.x, dy = b.y - a.y, ox = (a.w + b.w) / 2 + pad - Math.abs(dx), oy = (a.h + b.h) / 2 + pad - Math.abs(dy);
      if (ox <= 0 || oy <= 0) continue;
      const k = b.fixed ? 1 : .5, ax = ox < oy ? 'x' : 'y', d = (ax === 'x' ? (dx >= 0 ? 1 : -1) * ox : (dy >= 0 ? 1 : -1) * oy) * k;
      a[ax] -= d; if (!b.fixed) b[ax] += d;   // a moves away from b (b stays put if it is a pin)
    }
    items.forEach(clamp);
  }
  // threads, then polaroids and tags, then the pins on top
  items.forEach(p => {
    const top = p.y - p.h / 2, tx = p.x, ty = top + 4 * u; if (Math.hypot(tx - p.px, ty - p.py) < P * .9) return;
    g.save(); if (p.former) g.globalAlpha = .45; g.strokeStyle = 'rgba(42,33,24,.6)'; g.lineWidth = 1.1 * u; g.beginPath(); g.moveTo(p.px, p.py);
    g.quadraticCurveTo((p.px + tx) / 2, Math.max(p.py, ty) + 12 * u, tx, ty); g.stroke(); g.restore();
  });
  items.forEach(p => {
    const top = p.y - p.h / 2; polaroid(kit, g, p.x, top, P, PH, p.rot, p.former, PHOTOS[p.photo]);
    g.save(); if (p.former) g.globalAlpha = .55; tag(g, p.name, p.x - p.tw / 2, top + PH + gap + th / 2, -p.rot * .5, 1, fs); g.restore();
  });
  items.forEach(p => pin(g, p.px, p.py, p.former ? '#9c9284' : '#e3b62c'));
  grain(g, W, H);
  return { team: { img: c, unit: eu.unit, ratioIn: .7, A: { uk: [eu.X(LONDON[0]), eu.Y(LONDON[1])], c: [F.cx, F.cy] }, items } };
}
