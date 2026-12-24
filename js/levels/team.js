// Stop 6, "Our team" (zoom in): the card map again, closer in on Europe, where everyone works (cardMap in js/scene.js). A pin
// at each city; each person's polaroid (striped until its photo has loaded, or if there is none), with the name typed on
// its white strip, hangs clear of the others out over the Atlantic and to the east and south, tied to the pin by a thread. Sandhra George, the
// former member, is greyed like her slip on the card. Names come from the team card (story.json, or index.html).
// Pointing at or clicking a photo lights up that person's slip on the card, their thread and their pin (hits).

const CITY = { // [lat, lon]
  London: [51.507, -0.128], Oxford: [51.752, -1.258], Harwell: [51.575, -1.315], Glasgow: [55.864, -4.252],
  Geneva: [46.204, 6.143], Tallinn: [59.437, 24.754], Rome: [41.903, 12.496],
};
// where each polaroid hangs: [middle, top] as fractions of kit.mapArea(), on wide screens and on phones
const WIDE = { Glasgow: [.265, .05], Oxford: [.10, .05], Harwell: [.10, .53], London: [.265, .53], Geneva: [.415, .60], Tallinn: [.80, .08], Rome: [.70, .53] };
const TALL = { Glasgow: [.13, .03], Oxford: [.375, .10], Geneva: [.61, .03], Tallinn: [.845, .10], Harwell: [.18, .69], London: [.49, .69], Rome: [.81, .69] };
// low, wide screens (most laptops): one row instead, on either side of the pins, because the photos come out about twice as big
const ROW = [['Oxford', 'Harwell', 'London', 'Glasgow'], ['Geneva', 'Tallinn', 'Rome']];

function people(kit) {
  const s = kit.story && kit.story.stops.find(s => s.team)?.team;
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

const EDGE = .06, LINE = 1.12, FONT = px => `700 ${px}px "Courier Prime","Courier New",monospace`;
// how big the polaroids can be, at most `most` wide and `room` high with the name. The name is always on two lines
// (first name, surname), at a readable size (d = canvas pixels per screen pixel), a little smaller where a polaroid is narrow
const split = n => { const i = n.lastIndexOf(' '); return [n.slice(0, i), n.slice(i + 1)] };
function size(g, names, most, room, d) {
  g.font = FONT(100); const w = Math.max(...names.flatMap(split).map(t => g.measureText(t).width)) / 100;
  let fs = (innerWidth >= 1200 && innerHeight >= 800 ? 15 : innerWidth >= 700 ? 13 : 11) * d, P = 0;
  for (let i = 0; i < 4; i++) { P = Math.min(most, (room - fs * (2 * LINE + .7)) / (1 - EDGE)); fs = Math.min(fs, P * (1 - EDGE) / w) }
  return { P, PH: P * (1 - EDGE) + fs * (2 * LINE + .7), fs };
}

function polaroid(kit, g, x, top, P, PH, rot, grey, photo, lines, fs) {
  const { u, sh } = kit, m = P * EDGE;
  g.save(); g.translate(x, top + PH / 2); g.rotate(rot); if (grey) g.globalAlpha *= .55;
  g.save(); sh(g, 6, 2, 4, .5); g.fillStyle = '#fbf8f0'; g.fillRect(-P / 2, -PH / 2, P, PH); g.restore();
  const px = -P / 2 + m, py = -PH / 2 + m, pw = P - 2 * m;
  g.save(); g.beginPath(); g.rect(px, py, pw, pw); g.clip(); g.fillStyle = grey ? '#d6d2ca' : '#d9ccb0'; g.fillRect(px, py, pw, pw);
  g.strokeStyle = grey ? '#c6c1b8' : '#cbbd9e'; g.lineWidth = 3 * u; g.beginPath();
  for (let k = -pw; k < pw; k += 6 * u) { g.moveTo(px + k, py + pw); g.lineTo(px + k + pw, py) } g.stroke();
  if (photo) { g.imageSmoothingQuality = 'high'; g.drawImage(photo, px, py, pw, pw) } g.restore();
  g.font = FONT(fs); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#2a2118'; const mid = (py + pw + PH / 2) / 2;
  lines.forEach((t, i) => g.fillText(t, 0, mid + (i - (lines.length - 1) / 2) * fs * LINE));
  g.fillStyle = 'rgba(236,226,196,.85)'; g.save(); g.rotate(.05); g.fillRect(-P * .22, -PH / 2 - P * .06, P * .44, P * .13); g.restore();
  g.restore();
}

export default async function buildTeam(kit) {
  const { F, W, H, u, mk, pin, LONDON } = kit, wide = innerWidth >= 900;
  const c = mk(W, H), g = c.getContext('2d'), r = kit.rng(9), map = await kit.cardMap('team'); g.drawImage(map.img, 0, 0);
  const [bx, by, bw, bh] = kit.mapArea(), team = people(kit).filter(p => CITY[p.city]);
  const foot = wide ? 26 * W / innerWidth : 6 * u;                // kept clear of the card below and the tape on it
  const d = W / innerWidth, names = team.map(p => p.name);
  let { P, PH, fs } = size(g, names, bw * (wide ? .105 : .22), wide ? (bh * .95 - foot) / 2 - 7 * u : bh * .31, d), row = null; const low = () => by + bh - foot - PH;
  team.forEach(p => { const [lat, lon] = CITY[p.city]; p.px = map.X(lon); p.py = map.Y(lat) });
  if (wide) {
    const xs = team.map(p => p.px), zones = [[bx + 10 * d, Math.min(...xs) - 22 * d], [Math.max(...xs) + 22 * d, bx + bw - 10 * d]];
    const one = size(g, names, Math.min(...zones.map(([a, b], i) => (b - a) / ROW[i].length)) - 12 * d, bh - foot - 26 * d, d);
    if (one.P > P) { ({ P, PH, fs } = one); row = {}; zones.forEach(([a, b], i) => ROW[i].forEach((city, k, l) => row[city] = [a + (b - a) * (k + .5) / l.length, k % 2])) }
  }
  const items = team.map(p => {
    const [fx, fy] = (wide ? WIDE : TALL)[p.city], top = by + 16 * d;
    return Object.assign(p, row ? { x: row[p.city][0], y: row[p.city][1] ? Math.min(low(), top + 24 * d) : top } : { x: bx + fx * bw, y: Math.min(by + fy * bh, low()) }, { rot: (r() - .5) * .09 });
  });
  // threads first: from the pin to the nearest side of the polaroid, or to its foot when it hangs above the pin
  items.forEach(p => {
    const bottom = p.y + PH, dx = p.px - p.x; let tx = p.x, ty = p.y + 3 * u;
    if (bottom < p.py) ty = bottom - 4 * u; else if (Math.abs(dx) > P && p.y < p.py + P) { tx = p.x + Math.sign(dx) * P * .48; ty = p.y + PH * .5 }
    g.save(); if (p.former) g.globalAlpha = .5; g.strokeStyle = 'rgba(42,33,24,.7)'; g.lineWidth = 1.2 * u; g.beginPath(); g.moveTo(p.px, p.py);
    p.thread = [(p.px + tx) / 2, (p.py + ty) / 2 + 14 * u, tx, ty]; g.quadraticCurveTo(...p.thread); g.stroke(); g.restore();
  });
  items.forEach(p => {
    polaroid(kit, g, p.x, p.y, P, PH, p.rot, p.former, PHOTOS[p.photo], split(p.name), fs);
    p.boxes = [[p.x - P / 2, p.y, P, PH]];
  });
  // small pins: Oxford, Harwell and London almost touch
  items.forEach(p => { g.save(); g.translate(p.px, p.py); g.scale(.62, .62); pin(g, 0, 0, p.former ? '#9c9284' : '#e3b62c'); g.restore() });
  return { team: { img: c, unit: map.unit, A: { uk: [map.X(LONDON[0]), map.Y(LONDON[1])], c: [F.cx, F.cy] }, hits: items.map(p => ({ id: p.name, boxes: p.boxes, pop: { pin: [p.px, p.py], thread: p.thread, col: p.former ? '#9c9284' : '#e3b62c' } })) } };
}
