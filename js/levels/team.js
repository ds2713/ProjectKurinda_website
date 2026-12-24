// Stop 5, "Our team" (zoom out): the flat card world map across the whole screen, with a pin at each city and each
// person's polaroid (striped until its photo has loaded, or if there is none) and typed name tag spread out over it,
// tied to the pin by a thread. Everyone is in Europe, so the photos sit out over the oceans and the emptier land.
// Sandhra George, the former member, is greyed like her slip on the card. Names come from the team card (story.json,
// or index.html). Stop 6 uses the same map in the same place, so the photos lift off and the map stays.

const CITY = { // [lat, lon]
  London: [51.507, -0.128], Oxford: [51.752, -1.258], Harwell: [51.575, -1.315], Glasgow: [55.864, -4.252],
  Geneva: [46.204, 6.143], Tallinn: [59.437, 24.754], Rome: [41.903, 12.496],
};
// where each polaroid hangs: [middle, top] as fractions of the space above the card, on wide screens and on phones
const WIDE = { Glasgow: [.365, .035], Oxford: [.235, .12], Harwell: [.235, .53], London: [.365, .46], Tallinn: [.70, .05], Geneva: [.70, .50], Rome: [.545, .54] };
const TALL = { Glasgow: [.14, .02], Oxford: [.375, .10], Tallinn: [.845, .10], Geneva: [.605, .02], Harwell: [.18, .70], London: [.48, .70], Rome: [.79, .70] };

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
  const { F, W, H, u, mk, tag, pin, LONDON } = kit, wide = innerWidth >= 900;
  const c = mk(W, H), g = c.getContext('2d'), r = kit.rng(9), map = kit.worldMap({}); g.drawImage(map.img, 0, 0);
  const [bx, by, bw, bh] = kit.worldBox(), P = wide ? Math.min(bw * .078, bh * .195) : Math.min(bw * .15, bh * .16), PH = P * 1.2;
  const fs = wide ? 13 : 11, th = 24 * u * fs / 14, gap = 5 * u;
  g.font = `700 ${fs * u}px "Courier Prime","Courier New",monospace`;
  const items = people(kit).filter(p => CITY[p.city]).map(p => {
    const [lat, lon] = CITY[p.city], [fx, fy] = (wide ? WIDE : TALL)[p.city], tw = g.measureText(p.name).width + 16 * u;
    return Object.assign(p, { px: map.X(lon), py: map.Y(lat), x: bx + fx * bw, y: by + fy * bh, tw, rot: (r() - .5) * .09 });
  });
  // threads first: from the pin to the nearest side of the polaroid, or to its tag when it hangs above the pin
  items.forEach(p => {
    const bottom = p.y + PH + gap + th, dx = p.px - p.x; let tx = p.x, ty = p.y + 3 * u;
    if (bottom < p.py) ty = bottom - 4 * u; else if (Math.abs(dx) > P && p.y < p.py + P) { tx = p.x + Math.sign(dx) * P * .48; ty = p.y + PH * .5 }
    g.save(); if (p.former) g.globalAlpha = .5; g.strokeStyle = 'rgba(42,33,24,.7)'; g.lineWidth = 1.2 * u; g.beginPath(); g.moveTo(p.px, p.py);
    g.quadraticCurveTo((p.px + tx) / 2, (p.py + ty) / 2 + 14 * u, tx, ty); g.stroke(); g.restore();
  });
  items.forEach(p => {
    polaroid(kit, g, p.x, p.y, P, PH, p.rot, p.former, PHOTOS[p.photo]);
    g.save(); if (p.former) g.globalAlpha = .7; tag(g, p.name, p.x - p.tw / 2, p.y + PH + gap + th / 2, -p.rot * .5, 1, fs); g.restore();
  });
  // small pins: at world scale the four UK cities almost touch
  items.forEach(p => { g.save(); g.translate(p.px, p.py); g.scale(.62, .62); pin(g, 0, 0, p.former ? '#9c9284' : '#e3b62c'); g.restore() });
  return { team: { img: c, unit: map.unit, ratioIn: .7, A: { uk: [map.X(LONDON[0]), map.Y(LONDON[1])], c: [F.cx, F.cy] }, items } };
}
