// Stop 4, "Our sensor": V1.1 as a turning model drawn on the shared canvas (no 3D library, no 3D file).
// Shapes and positions, in mm from the board's top left corner, come from ProjectKurinda_PCB.kicad_pcb (V1.1) and the small part models
// in the same repository; the front is Kurinda's photo of the real board, the back is drawn from the KiCad layers. Heights of small parts are approximate.
// It rests on its front, turns over, rests on its back. A click on a part (or its line on the card) turns to it and moves in; a drag turns the
// sensor (a finger: sideways only, up and down still moves to the next stop). A photo picked on the card opens whole in the model's place.
const STOP = 4, $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
let kit = { at: null }, g = null;                        // until the model is built, no page is "this" page: the mouse can arrive first
const img = n => { const i = new Image(); i.src = 'assets/img/sensor/' + n; return i };
let FRONT, BACK, PROBE;
export function load() { [FRONT, BACK, PROBE] = ['front.webp', 'back.webp', 'probe.webp'].map(img); return Promise.all([FRONT, BACK, PROBE].map(i => i.decode().catch(() => console.warn(i.src + ' did not load')))) }
const has = i => i && i.complete && i.naturalWidth > 0, pic = (i, ...a) => { if (has(i)) g.drawImage(i, ...a); else { g.fillStyle = '#14543a'; g.fillRect(...a) } };

const rect = (x, y, w, h, r = 0) => { const p = new Path2D(); r ? p.roundRect(x, y, w, h, r) : p.rect(x, y, w, h); return p };
const poly = pts => { const p = new Path2D(); pts.forEach(([x, y], i) => i ? p.lineTo(x, y) : p.moveTo(x, y)); p.closePath(); return p };
const photo = () => pic(FRONT, 0, -2, 30, 107);
const flat = c => () => { g.fillStyle = c; g.fillRect(-5, -5, 45, 205) };
const print = (t, x, y, s, c = '#e9ebe2') => { g.save(); g.translate(x, y); g.scale(-1, 1); g.fillStyle = c; g.font = `700 ${s}px "Courier Prime",monospace`; g.textAlign = 'center'; g.fillText(t, 0, 0); g.restore() };   // reads right from the back
const BLACK = '#17191c', METAL = '#8f897c';
// one raised piece: outline, from z0 to z1 (front of the board = 0, back = -1.6), side colour, what is on its outer face
const S = (path, z0, z1, side, face) => ({ path, z0, z1, side, face });
const chip = (x, y, w, h, z, back = true) => [S(rect(x - w / 2, y - h / 2, w, h), -1.6, -1.6 - z, '#b9b4a6', () => { flat('#cfcabc')(); g.fillStyle = '#26221f'; w > h ? g.fillRect(x - w / 2 + .4, y - h, w - .8, h * 2) : g.fillRect(x - w, y - h / 2 + .4, w * 2, h - .8) })];

const PARTS = [
  { id: 'esp', side: 1, at: [15, 13], row: -1, solids: [
    S(rect(5.9, 1.2, 18.2, 22.5), 0, 1.2, BLACK, photo), S(rect(10.3, -1.2, 8.9, 7.6, .6), 1.2, 4.4, METAL, photo), S(rect(9.5, 8.5, 4.7, 2.8), 1.2, 2.7, METAL, photo), S(rect(15, 8.5, 4.7, 2.8), 1.2, 2.7, METAL, photo),
    S(poly([[15.4, 11.6], [19.2, 15.4], [15.4, 19.2], [11.6, 15.4]]), 1.2, 2.1, '#222428', photo), S(rect(11.3, 20.9, 7, 2.3), 1.2, 2.3, '#7c1d1a', photo)] },
  { id: 'sd', side: 1, at: [20.5, 39.3], row: 1, solids: [S(rect(.8, 29.6, 28.2, 19.4, 1.4), 0, 1.2, BLACK, photo), S(rect(13.2, 32.1, 14.8, 14.8), 1.2, 3.1, METAL, photo)] },
  { id: 'rtc', side: 1, at: [15, 61], row: -1, solids: [S(poly([[5.4, 53], [10, 53], [11.6, 51.1], [24.4, 51.1], [24.4, 70.6], [11.6, 70.6], [11, 69], [5.4, 69]]), 0, 1.6, BLACK, photo), S(poly([[19.4, 58.5], [23, 58], [24, 59.4], [24, 61.6], [23, 63], [19.4, 62.6], [18.3, 60.6]]), 1.6, 3.4, METAL, photo)] },
  { id: 'sht', side: 1, at: [12, 80.2], row: 1, solids: [S(rect(3.1, 73, 17.2, 14.2), 0, 1, BLACK, photo), S(rect(17.1, 78.4, 2, 3), 1, 2, '#222428', photo)] },
  { id: 'bat', side: -1, at: [15, 6], row: -1, solids: [S(rect(11, 2.4, 8, 7.6, .3), -1.6, -6.4, '#c9c0a4', () => { flat('#e6dec6')(); g.fillStyle = '#c9c0a4'; g.fillRect(12.2, 7.4, 5.6, 1.4) })] },
  { id: 'pow', side: -1, at: [16.25, 18.4], row: 1, solids: [S(rect(14.9, 17.7, 2.8, 1.4), -1.6, -2.6, '#222428', flat('#26282c')), ...chip(16.25, 15.45, 2.2, 1.25, .5), ...chip(12.95, 16.6, 1.25, 2.2, .5)] },
  { id: 'acc', side: -1, at: [15, 78], row: -1, solids: [S(rect(7.5, 68, 15, 20, .6), -1.6, -2.8, BLACK, () => {
    flat('#1b1d21')(); [74.2, 76.75, 79.3, 81.8].forEach(y => [9.6, 21].forEach(x => { g.fillStyle = '#cfa64a'; g.beginPath(); g.arc(x, y, .85, 0, 7); g.fill(); g.fillStyle = '#d9d6cb'; g.beginPath(); g.arc(x, y, .5, 0, 7); g.fill() }));
    print('LIS2DW12', 15.2, 71.8, 2.1); print('accelerometer', 15.2, 85.8, 1.3) }), S(rect(14.2, 77, 2.2, 2.2), -2.8, -3.7, '#33363b', flat('#3a3d42'))] },
  { id: 'soil', side: 0, at: [15, 150], row: 0, solids: [S(poly([[3.5, 90.6], [26.5, 90.6], [26.5, 110.6], [25.3, 111.8], [25.3, 114.8], [26.5, 116], [26.5, 181.5], [25, 184.2], [15, 194.5], [5, 184.2], [3.5, 181.5], [3.5, 116], [4.7, 114.8], [4.7, 111.8], [3.5, 110.6]]), -2, -3.6, '#2b2d33', side => { flat('#141519')(); if (side > 0) pic(PROBE, 3.5, 104.9, 23, 89.8); else { g.fillStyle = 'rgba(255,255,255,.05)'; g.fillRect(6, 119, 8, 62); g.fillRect(16, 119, 8, 62) } })] },
];
const SMALL = [...chip(26, 3.1, 2.2, 1.25, .5), ...chip(26, 5.64, 2.2, 1.25, .5), ...chip(26.91, 9.75, 1.25, 2.2, .7), ...chip(26, 20.88, 2.2, 1.25, .7), ...chip(25.05, 24.09, 1.25, 2.2, .5), ...chip(16.59, 27, 2.2, 1.25, .5), ...chip(16.59, 29.25, 2.2, 1.25, .5)];
const BOARD = S((() => { const p = rect(0, 0, 30, 105, 3); [3, 27].forEach(x => { p.moveTo(x + 1.6, 101.5); p.arc(x, 101.5, 1.6, 0, 7) }); return p })(), -1.6, 0, '#0c3b2a', side => side > 0 ? photo() : pic(BACK, 0, 0, 30, 105));


// ---------- the view: mm -> screen, in CSS px (D canvas px each). The long side lies across the screen; spin turns the sensor about it ----------
let D = 1, box = [0, 0, 0, 0], small = false;
let spin = -.35, yaw = .32, tilt = -.1, zoom = 1, look = [15, 95], M = null;          // where the model is now
let sel = null, shot = null, shotIn = 0, hover = null, drag = null, freeUntil = 0, t0 = 0, names = {};
const K0 = () => small ? Math.min((box[2] - 16) / 168, (box[3] - 60) / 140) : Math.min((box[2] - 30) / 186, (box[3] - 130) / 56);
function matrix() {
  const cs = Math.cos(spin), ss = Math.sin(spin), cy = Math.cos(yaw), sy = Math.sin(yaw), cr = Math.cos(tilt), sr = Math.sin(tilt);
  const v = (x, y, z) => { const X = y, Y = -x, Y1 = Y * cs - z * ss, Z1 = Y * ss + z * cs, X2 = X * cy + Z1 * sy, Z2 = -X * sy + Z1 * cy; return [X2 * cr - Y1 * sr, X2 * sr + Y1 * cr, Z2] };
  const k = K0() * zoom, a = v(1, 0, 0), b = v(0, 1, 0), n = v(0, 0, 1), c = v(look[0], look[1], 0), ox = box[0] + box[2] / 2, oy = box[1] + box[3] / 2;
  M = { a, b, n, k, at: (x, y, z) => [ox + (a[0] * x + b[0] * y + n[0] * z - c[0]) * k, oy + (a[1] * x + b[1] * y + n[1] * z - c[1]) * k, a[2] * x + b[2] * y + n[2] * z] };
}
const plane = z => { const [e, f] = M.at(0, 0, z), k = M.k * D; g.setTransform(M.a[0] * k, M.a[1] * k, M.b[0] * k, M.b[1] * k, e * D, f * D) };
function solid(s, lit) {                                                              // stacked thin layers from the far face to the near one, like the site's card
  const near = M.n[2] > 0 ? Math.max(s.z0, s.z1) : Math.min(s.z0, s.z1), far = s.z0 + s.z1 - near, len = Math.abs(near - far) * M.k * D * Math.hypot(M.n[0], M.n[1]), n = Math.max(1, Math.ceil(len / .8));
  for (let i = 0; i < n; i++) { plane(far + (near - far) * i / n); g.fillStyle = s.side; g.fill(s.path, 'evenodd') }
  plane(near); g.save(); g.clip(s.path, 'evenodd'); s.face(M.n[2] > 0 ? 1 : -1);
  const l = .5 + .5 * Math.abs(M.n[2]); g.fillStyle = `rgba(20,12,4,${(.5 * (1 - l)).toFixed(3)})`; g.fillRect(-5, -8, 45, 210); g.restore();
  if (lit) { g.strokeStyle = '#f2c230'; g.lineWidth = 2.6 / M.k; g.lineJoin = 'round'; g.stroke(s.path) }
}
const facing = p => p.side === 0 || (M.n[2] > 0) === (p.side > 0);
function model() {
  matrix(); const front = M.n[2] > 0, probe = PARTS.find(p => p.id === 'soil'), on = p => p.id === (hover || sel);
  // one soft shadow on the table
  g.save(); g.shadowColor = 'rgba(25,14,5,.5)'; g.shadowBlur = 26 * D; g.shadowOffsetX = 12 * D; g.shadowOffsetY = 26 * D; plane(-1.6); g.fillStyle = '#0c1a14'; g.fill(BOARD.path, 'evenodd'); plane(-2.8); g.fill(probe.solids[0].path); g.restore();
  const depth = p => M.at(p.at[0], p.at[1], 0)[2], side = s => PARTS.filter(p => p.side === s).sort((a, b) => depth(a) - depth(b)), put = p => p.solids.forEach((s, i) => solid(s, on(p) && i === 0 && facing(p)));
  if (front) { side(-1).forEach(put); put(probe); solid(BOARD); side(1).forEach(put) }
  else { side(1).forEach(put); solid(BOARD); put(probe); SMALL.forEach(s => solid(s)); side(-1).forEach(put) }
  g.setTransform(D, 0, 0, D, 0, 0); labels();
}
// a photo from the card, whole, as a print lying on the table. The photo of the two boards lies on its side, like the model.
const prints = {};
function print1() {
  const el = $(`[data-shot="${shot}"] img`); if (!el) return;
  const i = prints[shot] || (prints[shot] = Object.assign(new Image(), { src: el.getAttribute('src'), onload: () => kit.paint() })), lie = el.closest('[data-shot]').hasAttribute('data-lie');
  const iw = +el.getAttribute('width'), ih = +el.getAttribute('height'), a = lie ? ih : iw, b = lie ? iw : ih, k = Math.min((box[2] - 44) / a, (box[3] - (small ? 34 : 56)) / b), s = k * (.94 + .06 * shotIn), pad = 8;
  g.setTransform(D, 0, 0, D, (box[0] + box[2] / 2) * D, (box[1] + box[3] / 2) * D); g.rotate(-.012); const al = g.globalAlpha; g.globalAlpha = al * shotIn;
  g.save(); g.shadowColor = 'rgba(25,14,5,.55)'; g.shadowBlur = 18 * D; g.shadowOffsetX = 5 * D; g.shadowOffsetY = 10 * D; g.fillStyle = '#fdfaf2'; g.fillRect(-a * s / 2 - pad, -b * s / 2 - pad, a * s + pad * 2, b * s + pad * 2); g.restore();
  if (has(i)) { g.save(); if (lie) g.rotate(-Math.PI / 2); g.imageSmoothingQuality = 'high'; g.drawImage(i, -iw * s / 2, -ih * s / 2, iw * s, ih * s); g.restore() }
  const names = (el.closest('[data-shot]').dataset.tags || '').split('|').filter(Boolean), px = small ? 12 : 14; g.font = `700 ${px}px "Courier Prime","Courier New",monospace`; g.textBaseline = 'middle';
  names.forEach((t, n) => { const w = g.measureText(t).width + 16, x = a * s / 2 - w - 8, y = (n - (names.length - 1) / 2) * b * s / names.length - b * s * .17; g.fillStyle = '#f3ead7'; g.fillRect(x, y - px, w, px * 2); g.fillStyle = '#2a2118'; g.fillText(t, x + 8, y + 1) });
  g.globalAlpha = al;
}
// name tags on threads, only for parts on the side that faces you
let tags = [];
function labels() {
  tags = []; const size = small ? 12 : 13, vis = Math.min(1, Math.max(0, (Math.abs(M.n[2]) - .35) / .25)); if (!vis) return;
  g.font = `700 ${size}px "Courier Prime","Courier New",monospace`;
  const list = PARTS.filter(facing).map(p => { const z = p.side < 0 ? -3 : p.side > 0 ? 1.5 : -2, [x, y] = M.at(p.at[0], p.at[1], z), i = PARTS.indexOf(p) + 1, t = small ? String(i) : `${i} · ${names[p.id] || ''}`.toUpperCase(); return { p, x, y, t, w: g.measureText(t).width + 16, row: p.row || (M.n[2] > 0 ? -1 : 1) } }).filter(l => l.x > box[0] - 30 && l.x < box[0] + box[2] + 30);
  for (const row of [-1, 1]) {
    const L = list.filter(l => l.row === row).sort((a, b) => a.x - b.x); let end = box[0] + 6;
    L.forEach(l => { l.lx = Math.max(end, Math.min(box[0] + box[2] - l.w - 6, l.x - l.w / 2 + row * 0)); end = l.lx + l.w + 10 });
    for (let i = L.length - 1, lim = box[0] + box[2] - 6; i >= 0; i--) { L[i].lx = Math.min(L[i].lx, lim - L[i].w); lim = L[i].lx - 10 }
    const reach = 17 * M.k * Math.hypot(M.a[0], M.a[1]) + (small ? 26 : 40);
    L.forEach(l => { l.ly = Math.max(box[1] + 18, Math.min(box[1] + box[3] - 18, l.y + row * reach)) });
  }
  g.globalAlpha = vis;
  list.forEach(l => { g.strokeStyle = 'rgba(243,234,215,.9)'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(l.x, l.y); g.lineTo(l.lx + l.w / 2, l.ly); g.stroke(); g.fillStyle = '#e3b62c'; g.strokeStyle = '#2a2118'; g.lineWidth = 1; g.beginPath(); g.arc(l.x, l.y, 4, 0, 7); g.fill(); g.stroke() });
  list.forEach(l => { const lit = l.p.id === (hover || sel); g.save(); g.shadowColor = 'rgba(30,18,8,.5)'; g.shadowBlur = 5 * D; g.shadowOffsetY = 2 * D; g.fillStyle = lit ? '#e3b62c' : '#f3ead7'; g.fillRect(l.lx, l.ly - size, l.w, size * 2); g.restore(); g.fillStyle = '#2a2118'; g.textBaseline = 'middle'; g.fillText(l.t, l.lx + 8, l.ly + 1); tags.push([l.p.id, l.lx, l.ly - size, l.w, size * 2]) });
  g.globalAlpha = 1;
}


// ---------- movement ----------
const TURN = 20, ease = x => x * x * (3 - 2 * x), MS = () => performance.now();
const autoSpin = s => { const t = s % TURN, q = t < 7 ? 0 : t < 10 ? ease((t - 7) / 3) : t < 17 ? 1 : 1 + ease((t - 17) / 3); return -.35 + Math.PI * (q + 2 * Math.floor(s / TURN)) };
const near = (a, b) => a - Math.round((a - b) / (2 * Math.PI)) * 2 * Math.PI;      // the same angle, the short way round
let last = 0;
function step() {
  const ms = MS(), dt = Math.min(.05, (ms - last) / 1000); last = ms; const f = kit.reduce ? 1 : 1 - Math.exp(-dt * 4.5), p = PARTS.find(q => q.id === sel), s = kit.reduce ? 0 : (ms - t0) / 1000;
  if (!drag && ms > freeUntil) {
    const want = p ? (p.side < 0 ? Math.PI - .3 : -.3) : autoSpin(Math.max(0, s));
    spin += (near(want, spin) - spin) * f; yaw = near(yaw, 0); yaw += ((p ? .14 : .32 + (kit.reduce ? 0 : .12 * Math.sin(s * .5))) - yaw) * f;
  }
  zoom += ((p ? (p.id === 'soil' ? 1.15 : small ? 1.7 : 1.6) : 1) - zoom) * f; const to = p ? [15, Math.max(30, Math.min(165, p.at[1]))] : [15, 95]; look = look.map((v, i) => v + (to[i] - v) * f);
  shotIn = shot ? Math.min(1, shotIn + (kit.reduce ? 1 : dt * 4)) : 0;
}
const paintAll = () => { if (shot) { tags = []; print1() } else model() };
// while the camera flies the sensor is one still picture; a fresh visit starts on the front, and that picture is drawn ahead (see build)
let snap = null, snapped = '';     // what the still picture shows: '' out of date, 'now' the sensor as it was left, 'start' the front
const rest = () => { spin = -.35; yaw = .32; zoom = 1; look = [15, 95]; freeUntil = 0; hover = drag = null };
function still(what) {
  if (!snap || snap.width !== kit.W || snap.height !== kit.H) snap = kit.mk(kit.W, kit.H);
  g = snap.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, snap.width, snap.height); paintAll(); snapped = what;
}
function fresh() { if (sel) choose(null); if (shot) show(null); rest(); still('start') }
function draw(ctx) {
  if (kit.at === STOP) {
    if (snapped) { if (snapped === 'start') t0 = MS(); snapped = ''; last = MS() }
    g = ctx; step(); g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.beginPath(); g.rect(small ? 0 : box[0] * D, box[1] * D, small ? kit.W : (box[0] + box[2]) * D + 12 * D, box[3] * D); g.clip(); paintAll(); g.restore(); return;
  }
  if (!snapped) {
    if (MS() - last < 400) { still('now'); setTimeout(() => { if (kit.at !== STOP) fresh() }, 2500) }      // leaving: as it is, then the front again for the next visit
    else fresh();
  }
  ctx.drawImage(snap, 0, 0);
}

// ---------- the card and the pointer ----------
function say() {
  const n = $('#partNow'), b = sel && $(`[data-part="${sel}"]`); if (!n) return;
  n.textContent = b ? b.querySelector('.more').textContent : shot ? n.dataset.shot : n.dataset.rest;
}
function choose(id) {
  sel = id && id !== sel ? id : null; if (sel) show(null); freeUntil = 0; if (!sel) t0 = MS() - (Math.cos(spin) * Math.cos(yaw) > 0 ? 0 : 10000);
  $$('[data-part]').forEach(b => { const on = b.dataset.part === sel; b.setAttribute('aria-pressed', on); if (!on) return; const c = b.closest('.card'), a = b.getBoundingClientRect(), q = c.getBoundingClientRect(); if (a.top < q.top + 8 || a.bottom > q.bottom - 90) c.scrollBy({ top: a.top - q.top - 60, behavior: kit.reduce ? 'auto' : 'smooth' }) });
  say(); kit.paint();
}
function show(id) {
  shot = id && id !== shot ? id : null; shotIn = 0; if (shot && sel) { const s = shot; choose(null); shot = s } if (!shot) t0 = MS();
  $$('[data-shot]').forEach(b => b.setAttribute('aria-pressed', b.dataset.shot === shot)); say(); kit.paint();
}
const under = e => {
  if (shot) return null; const x = e.clientX, y = e.clientY, t = tags.find(([, a, b, w, h]) => x > a - 5 && x < a + w + 5 && y > b - 6 && y < b + h + 6); if (t) return t[0];
  const P = PARTS.filter(facing).reverse(); for (const p of [...P.filter(p => p.side), ...P.filter(p => !p.side)]) { g.save(); plane(p.side < 0 ? -2.8 : p.side > 0 ? 1.2 : -2.8); const hit = g.isPointInPath(p.solids[0].path, x * D, y * D); g.restore(); if (hit) return p.id } return null;
};
const onTable = e => kit.at === STOP && e.target instanceof Element && !!e.target.closest('#sceneBox') && !document.documentElement.classList.contains('pulled');
document.addEventListener('click', e => { const b = e.target.closest('[data-part],[data-shot]'); if (!b || kit.at !== STOP) return; if (b.dataset.part) choose(b.dataset.part); else show(b.dataset.shot) });
document.addEventListener('pointerover', e => { if (e.pointerType !== 'mouse' || kit.at !== STOP || drag) return; const b = e.target instanceof Element && e.target.closest('[data-part]'), h = b ? b.dataset.part : null; if (h !== hover) { hover = h; kit.paint() } });
document.addEventListener('pointerdown', e => { if (onTable(e) && e.isPrimary && !e.button) drag = { x: e.clientX, y: e.clientY, spin, yaw, moved: false, touch: e.pointerType !== 'mouse' } }, true);
document.addEventListener('pointermove', e => {
  const c = $('#scene');
  if (!drag) { if (!onTable(e) || e.pointerType !== 'mouse') { c.style.cursor = ''; return } const h = under(e); if (h !== hover) { hover = h; kit.paint() } c.style.cursor = h || shot ? 'pointer' : 'grab'; return }
  const dx = e.clientX - drag.x, dy = e.clientY - drag.y; if (Math.hypot(dx, dy) > 6) drag.moved = true; if (!drag.moved || shot || drag.touch && Math.abs(dy) > Math.abs(dx)) return;
  if (!drag.touch) { spin = drag.spin - dy * .011; c.style.cursor = 'grabbing' } yaw = drag.yaw + dx * (drag.touch ? .012 : .007); kit.paint();
});
document.addEventListener('pointerup', e => {
  const d = drag; drag = null; if (!d || kit.at !== STOP) return;
  if (d.moved) { freeUntil = MS() + 5000; t0 = freeUntil - (Math.cos(spin) * Math.cos(yaw) > 0 ? 0 : 10000); return }
  if (shot) return show(null); const id = under(e); if (id || sel) choose(id || sel);
});
document.addEventListener('pointercancel', () => drag = null);

export default function build(k) {
  kit = k; D = k.W / innerWidth; small = innerWidth < 900; tilt = small ? -.55 : -.1; $$('[data-part]').forEach(b => names[b.dataset.part] = b.dataset.short);
  const top = k.F.y / D; box = small ? [0, top, innerWidth, k.F.h / D] : [16, top, innerWidth * .96 - Math.min(410, innerWidth * .34) - 40, innerHeight - top - 30];
  if (kit.at === STOP) snapped = ''; else fresh();
  return { sen: { img: null, A: { c: [(box[0] + box[2] / 2) * D, (box[1] + box[3] / 2) * D] }, unit: 1, draw, tags: () => tags, pose: (a, b) => { spin = a; yaw = b; freeUntil = MS() + 1e6 }, state: () => ({ sel, shot, spin, yaw }) } };
}
