// Characters, toys, ornaments and fish, all built from simple rounded shapes.
import * as T from '../vendor/three.js';
import { C, V, mat, shiny, gold, ballSnowMat, snowMat, mesh, sph, cyl, cone, box, cap, tor, tube, group, glow, bake, canvasTex, pick, PCOL } from './world.js';

const dark = () => mat(C.coal, { r: .25 });
export function face(r, { eye = .09, gap = .32, y = .12, cheeks = true, smile = true, z = 1 } = {}) {
  const g = new T.Group(), on = (x, yy, k = 1) => V(x, yy, Math.sqrt(Math.max(.05, 1 - x * x - yy * yy)) * z).multiplyScalar(r * k).toArray();
  g.eyes = [];
  for (const s of [-1, 1]) {
    const e = group(sph(eye * r, dark(), [0, 0, 0], [1, 1.15, .6]), sph(eye * r * .34, mat(0xffffff, { e: .8 }), [eye * r * .28, eye * r * .4, eye * r * .5]));
    e.position.set(...on(s * gap, y)); g.add(e); g.eyes.push(e);
    if (cheeks) { const c = mesh(new T.CircleGeometry(r * .13, 20), new T.MeshBasicMaterial({ color: 0xff8d95, transparent: true, opacity: .55, depthWrite: false }), on(s * (gap + .2), y - .24, 1.02)); c.lookAt(c.position.clone().multiplyScalar(2)); c.castShadow = false; g.add(c); }
  }
  if (smile) { const m = tor(r * .16, r * .025, dark(), on(0, y - .22, 1.0), [0, 0, Math.PI], Math.PI); g.add(m); }
  g.blink = t => { const k = (t % 3.7) < .13 ? .12 : 1; g.eyes.forEach(e => { e.scale.y = k; }); };
  return g;
}
export function santaHat(s = 1, color = C.red) {
  const pts = [[0, 0, 0], [0, .35, 0], [.1, .62, 0], [.34, .74, 0], [.52, .6, 0]];
  const geo = new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p => V(...p))), 28, 1, 18), p = geo.attributes.position, c = new T.CatmullRomCurve3(pts.map(q => V(...q)));
  for (let i = 0; i <= 28; i++) { const ctr = c.getPointAt(i / 28), r = .5 * (1 - i / 28) ** .8 + .05; for (let j = 0; j <= 18; j++) { const k = i * 19 + j, v = V(p.getX(k), p.getY(k), p.getZ(k)).sub(ctr).multiplyScalar(r).add(ctr); p.setXYZ(k, v.x, v.y, v.z); } }
  geo.computeVertexNormals();
  const g = group(mesh(geo, color), tor(.5, .13, 0xffffff, [0, .02, 0], [Math.PI / 2, 0, 0]), sph(.15, 0xffffff, [.54, .52, 0])); g.scale.setScalar(s); return g;
}
export function topHat(s = 1) { const g = group(cyl(.62, .62, .08, 0x2f2b3c, [0, .04, 0]), cyl(.4, .38, .62, 0x2f2b3c, [0, .36, 0]), cyl(.41, .4, .15, C.red, [0, .16, 0]), sph(.06, C.red, [.24, .27, .33]), sph(.06, C.red, [.33, .24, .28]), box(.2, .05, .1, C.green, [.15, .3, .36], [0, .5, .4]), mesh(new T.SphereGeometry(.4, 20, 8, 0, 7, 0, 1.5), snowMat(), [0, .66, 0], [1, .22, 1])); g.scale.setScalar(s); return g; }
export function scarf(r, color, stripe = C.cream) {
  const g = new T.Group(); g.add(tor(r, r * .24, color, [0, 0, 0], [Math.PI / 2, 0, 0]));
  const t = group(box(r * .48, r * 1.15, r * .16, color, [0, -r * .55, 0]), box(r * .5, r * .13, r * .18, stripe, [0, -r * .75, 0]), box(r * .5, r * .13, r * .18, stripe, [0, -r * .98, 0])); t.position.set(r * .42, 0, r * .95); t.rotation.set(-.12, .2, .12); g.add(t); g.tail = t; return g;
}
export const carrot = (s = 1) => { const g = group(cone(.13, .72, C.orange, [0, 0, .32], [Math.PI / 2, 0, 0]), tor(.09, .012, 0xd9702c, [0, 0, .2]), tor(.06, .012, 0xd9702c, [0, 0, .38])); g.scale.setScalar(s); return g; };
export const twig = (side) => { const g = group(tube([[0, 0, 0], [.4 * side, .16, 0], [.95 * side, .5, .05]], .045, C.darkWood), tube([[.62 * side, .28, 0], [.72 * side, .55, 0]], .03, C.darkWood), tube([[.72 * side, .36, 0], [1.02 * side, .34, .06]], .028, C.darkWood)); const m = group(sph(.16, C.red, [0, .06, 0]), sph(.07, C.red, [-.13 * side, .06, .02]), cyl(.12, .12, .09, C.cream, [-.03 * side, -.09, 0])); m.position.set(1.0 * side, .56, .05); m.rotation.z = -.9 * side; g.add(m); return g; };

export function snowman({ hat = 'top', color = C.red } = {}) {
  const g = new T.Group(), f = face(.55, { eye: .1, gap: .34, y: .15 }); f.position.y = 2.72;
  g.add(sph(1, ballSnowMat(), [0, .88, 0], [1, .94, 1]), sph(.74, ballSnowMat(), [0, 1.94, 0]), sph(.55, ballSnowMat(), [0, 2.72, 0]), f);
  const n = carrot(.75); n.position.set(0, 2.72, .5); const s = scarf(.5, color); s.position.y = 2.34;
  const h = hat === 'top' ? topHat(.82) : santaHat(.98, color); h.position.y = hat === 'top' ? 3.17 : 3.02; h.rotation.z = -.12;
  const L = twig(-1), R = twig(1); L.position.set(-.62, 2.0, 0); R.position.set(.62, 2.0, 0);
  [[2.05, .735], [1.75, .71], [1.2, .95]].forEach(([y, z]) => g.add(sph(.075, dark(), [0, y, z]))); g.add(n, s, h, L, R); Object.assign(g, { L, R, f, hat: h }); return bake(g, f.eyes);
}
export function penguin({ color = C.red, hat = true } = {}) {
  const navy = 0x36405f, g = new T.Group(), body = group(sph(.6, navy, [0, .72, 0], [1, 1.18, .95]), sph(.5, 0xfbfbff, [0, .66, .17], [.92, 1.12, .84]), sph(.46, navy, [0, 1.42, 0]), sph(.36, 0xfbfbff, [0, 1.36, .16], [1.05, .92, .85]));
  const f = face(.46, { eye: .11, gap: .36, y: .1, smile: false }); f.position.set(0, 1.42, .03); body.add(f, cone(.1, .22, C.orange, [0, 1.36, .52], [Math.PI / 2, 0, 0]));
  const wing = s => { const w = group(cap(.12, .5, navy, [0, -.3, 0])); w.position.set(s * .56, 1.05, 0); w.rotation.z = s * .5; return w; }, L = wing(-1), R = wing(1);
  const s = scarf(.4, color); s.position.y = 1.08; body.add(L, R, s); if (hat) { const h = santaHat(.78, color); h.position.set(0, 1.72, 0); h.rotation.z = -.15; body.add(h); }
  g.add(body, sph(.18, C.orange, [-.24, .07, .22], [1, .45, 1.5]), sph(.18, C.orange, [.24, .07, .22], [1, .45, 1.5])); Object.assign(g, { body, L, R, f }); bake(body, [L, R, ...f.eyes]); return g;
}
export function reindeer() {
  const b = 0xa8704a, g = group(sph(.56, b, [0, .62, 0], [1, 1.1, .9]), sph(.36, 0xe9cba6, [0, .56, .26], [1, 1.1, .7]), sph(.46, b, [0, 1.44, 0]), sph(.27, 0xe9cba6, [0, 1.28, .32], [1.1, .85, .9]), sph(.11, mat(0xe83a3a, { r: .2, e: .5 }), [0, 1.38, .58]));
  const f = face(.46, { eye: .11, gap: .34, y: .28, smile: false }); f.position.y = 1.4; g.add(f);
  for (const s of [-1, 1]) { g.add(sph(.15, b, [s * .5, 1.62, 0], [1.5, .75, .6], [0, 0, s * .4]), tube([[s * .2, 1.8, 0], [s * .38, 2.1, 0], [s * .36, 2.45, 0]], .05, 0x7a4c2f), tube([[s * .36, 2.08, 0], [s * .62, 2.3, 0]], .042, 0x7a4c2f)); }
  const s = scarf(.4, C.green); s.position.y = 1.04; const gl = glow(0xff5a4a, .9, .5); gl.position.set(0, 1.38, .66); g.add(s, gl); g.f = f; return bake(g, f.eyes);
}
export function santa({ gold: gd = false } = {}) {
  const red = gd ? gold() : C.red, sk = 0xf6cba6, g = group(sph(.66, red, [0, .72, 0], [1, 1.08, .95]), tor(.62, .09, 0x2f2b3c, [0, .66, 0], [Math.PI / 2, 0, 0]), box(.26, .2, .08, gold(), [0, .66, .66]), sph(.44, sk, [0, 1.52, 0]), sph(.4, 0xffffff, [0, 1.32, .16], [1.08, .95, .8]), sph(.09, 0xf0a08a, [0, 1.5, .44]));
  for (const s of [-1, 1]) g.add(sph(.13, 0xffffff, [s * .11, 1.41, .44], [1.3, .55, .6], [0, 0, -s * .3]));
  const f = face(.44, { eye: .1, gap: .34, y: .18, smile: false }); f.position.y = 1.52; const h = santaHat(.86, gd ? C.gold : C.red); h.position.set(0, 1.76, 0); g.add(f, h); g.f = f; return bake(g, f.eyes);
}
export function elf() {
  const g = group(sph(.5, C.green, [0, .6, 0], [1, 1.1, .92]), tor(.44, .07, 0x2f2b3c, [0, .55, 0], [Math.PI / 2, 0, 0]), box(.18, .15, .06, gold(), [0, .55, .5]), sph(.45, 0xf8d2b0, [0, 1.38, 0]), tor(.36, .12, C.red, [0, 1.02, 0], [Math.PI / 2, 0, 0]));
  for (const s of [-1, 1]) g.add(cone(.12, .42, 0xf8d2b0, [s * .55, 1.45, 0], [0, 0, -s * 1.3]));
  const f = face(.45, { eye: .11, gap: .34, y: .08 }); f.position.y = 1.38; const h = santaHat(.84, C.green); h.position.set(0, 1.66, 0); g.add(f, h, sph(.06, 0xf0a890, [0, 1.36, .45])); g.f = f; return bake(g, f.eyes);
}

// ---------- the player's avatar: puffy suit with their own (live) face in the hood ----------
export function drawnFace(g, w, tone = '#f8d3b3') {
  g.fillStyle = tone; g.fillRect(0, 0, w, w); const e = (x, y, a, b, c) => { g.fillStyle = c; g.beginPath(); g.ellipse(x * w, y * w, a * w, b * w, 0, 0, 7); g.fill(); };
  e(.5, .04, .5, .2, '#6b4229'); e(.3, .16, .2, .1, '#6b4229'); e(.24, .66, .1, .065, '#f7a1a0'); e(.76, .66, .1, .065, '#f7a1a0'); e(.33, .5, .055, .075, '#2a2530'); e(.67, .5, .055, .075, '#2a2530'); e(.35, .475, .02, .025, '#fff'); e(.69, .475, .02, .025, '#fff');
  g.strokeStyle = '#a4483f'; g.lineWidth = w * .025; g.lineCap = 'round'; g.beginPath(); g.arc(w / 2, w * .62, w * .12, .35, Math.PI - .35); g.stroke();
}
export function kid(p, faceTex) {
  const c = PCOL[p], c2 = [0xb52d3a, 0x26794f][p], g = new T.Group(), body = new T.Group(); g.add(body);
  body.add(cap(.4, .36, c, [0, 1.0, 0]), tor(.41, .05, c2, [0, .92, 0], [Math.PI / 2, 0, 0]), tor(.40, .05, c2, [0, 1.14, 0], [Math.PI / 2, 0, 0]), box(.05, .62, .06, C.cream, [0, 1.02, .39]));
  const head = new T.Group(); head.position.y = 1.72; body.add(head);
  const fur = tor(.36, .1, 0xffffff, [0, 0, .24]); const m = new T.MeshBasicMaterial({ map: faceTex, toneMapped: false });
  const fg = new T.RingGeometry(0, .37, 40, 7), fp = fg.attributes.position; for (let i = 0; i < fp.count; i++) fp.setZ(i, Math.sqrt(.27 - fp.getX(i) ** 2 - fp.getY(i) ** 2) - .36); const fm = mesh(fg, m, [0, 0, .27]); fm.castShadow = fm.receiveShadow = false;
  head.add(sph(.5, c, [0, .02, -.13], [1, 1, .9]), fur, fm, sph(.13, 0xffffff, [0, .55, -.14]));
  for (let i = 0; i < 18; i++) { const a = i / 18 * 6.283; head.add(sph(.085, 0xffffff, [Math.cos(a) * .37, Math.sin(a) * .37, .27])); }
  bake(head, [fm]);
  const s = scarf(.33, [0xfff3dc, 0xffd67a][p], c); s.position.y = 1.37; body.add(s);
  const arm = sd => { const u = new T.Group(); u.position.set(sd * .38, 1.27, 0); u.add(cap(.135, .22, c, [0, -.16, 0])); const l = new T.Group(); l.position.y = -.34; u.add(l); l.add(cap(.125, .18, c, [0, -.13, 0]), cyl(.14, .14, .08, 0xffffff, [0, -.28, 0]), sph(.14, C.cream, [0, -.38, 0]), sph(.06, C.cream, [-sd * .1, -.34, .05])); u.rotation.z = sd * .5; body.add(u); u.l = l; return u; };
  const leg = sd => { const u = new T.Group(); u.position.set(sd * .19, .68, 0); const l = new T.Group(); l.position.y = -.28; u.add(cap(.16, .16, 0x3d4a74, [0, -.12, 0]), l); l.add(cap(.145, .14, 0x3d4a74, [0, -.1, 0]), sph(.17, C.cream, [0, -.27, .05], [1, .75, 1.35])); body.add(u); u.l = l; return u; };
  Object.assign(g, { body, head, aL: arm(-1), aR: arm(1), lL: leg(-1), lR: leg(1), scarf: s }); return g;
}
export function skis(g) {
  for (const l of [g.lL, g.lR]) { const s = group(box(.2, .05, 1.7, C.gold, [0, 0, .1], null, .02), box(.2, .05, .32, C.gold, [0, .08, 1.02], [-.5, 0, 0], .02), box(.21, .055, .3, C.red, [0, 0, .5], null, .02)); s.position.set(0, -.39, 0); l.l.add(s); }
  for (const a of [g.aL, g.aR]) { const p = group(cyl(.025, .025, 1.2, 0xe6e9f5, [0, -.3, 0]), tor(.09, .015, C.coal, [0, -.8, 0], [Math.PI / 2, 0, 0])); p.position.y = -.38; p.rotation.x = .9; a.l.add(p); }
}
export function blades(g) { for (const l of [g.lL, g.lR]) l.l.add(box(.04, .1, .5, mat(0xdfe8f5, { r: .15, m: .8 }), [0, -.42, .05], null, .02)); }

// ---------- gifts ----------
export function ribbonTex(a, b, kind) {
  return canvasTex(`wrap${a}${b}${kind}`, 256, 256, (g, w) => {
    const A = '#' + new T.Color(a).getHexString(), B = '#' + new T.Color(b).getHexString(); g.fillStyle = A; g.fillRect(0, 0, w, w); g.fillStyle = B; g.strokeStyle = B;
    if (kind === 0) for (let y = 0; y < 5; y++) for (let x = 0; x < 5; x++) { g.beginPath(); g.arc(x * 51 + 26 + (y % 2) * 25, y * 51 + 26, 10, 0, 7); g.fill(); }
    if (kind === 1) { g.lineWidth = 20; for (let i = -6; i < 12; i++) { g.beginPath(); g.moveTo(i * 51, 0); g.lineTo(i * 51 + w, w); g.stroke(); } }
    if (kind === 2) { g.lineWidth = 4; g.lineCap = 'round'; for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { g.save(); g.translate(x * 64 + 32, y * 64 + 32); for (let k = 0; k < 6; k++) { g.rotate(Math.PI / 3); g.beginPath(); g.moveTo(0, 0); g.lineTo(0, 20); g.moveTo(-6, 17); g.lineTo(0, 11); g.lineTo(6, 17); g.stroke(); } g.restore(); } }
    if (kind === 3) for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { const X = x * 64 + 32, Y = y * 64 + 14; g.beginPath(); g.moveTo(X, Y); g.lineTo(X + 17, Y + 34); g.lineTo(X - 17, Y + 34); g.fill(); g.fillRect(X - 3, Y + 34, 6, 8); }
    if (kind === 4) for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { g.beginPath(); for (let k = 0; k < 10; k++) { const r = k % 2 ? 9 : 21, an = k * Math.PI / 5 - Math.PI / 2; g.lineTo(x * 64 + 32 + Math.cos(an) * r, y * 64 + 32 + Math.sin(an) * r); } g.fill(); }
  });
}
export const WRAPS = [[C.red, 0xfff3dc, 0, C.gold], [0x2f7a5a, 0xf4dca0, 3, C.red], [0x4a6fb5, 0xf3f7ff, 2, 0xf3f7ff], [0xfff3dc, C.red, 1, C.green], [0x8a5aa8, 0xffe09a, 4, C.gold], [0xf08fa0, 0xfff3dc, 0, 0xffffff], [0xf4bd4f, 0xb52d3a, 4, C.red]];
export function bow(color, s = 1) {
  const g = new T.Group(), m = mat(color, { r: .4, d: 1 });
  for (const [a, k] of [[.45, 1], [-.45 + Math.PI, 1], [1.2, .7], [Math.PI - 1.2, .7]]) { const l = mesh(new T.TorusGeometry(.22, .075, 10, 26), m, [Math.cos(a) * .26 * k, .1 + Math.sin(a) * .2 * k, 0], [1.25 * k, .8 * k, 1.5], [0, 0, a]); g.add(l); }
  g.add(sph(.12, m, [0, .1, .05])); g.scale.setScalar(s); return g;
}
export function gift(w = 1, h = 1, d = 1, k = 0) {
  const [a, b, kind, r] = WRAPS[k % WRAPS.length], m = new T.MeshStandardMaterial({ map: ribbonTex(a, b, kind), roughness: .5 }), rm = mat(r, { r: .35 });
  const bo = bow(r, Math.min(w, d) * .85); bo.position.y = h; return bake(group(box(w, h, d, m, [0, h / 2, 0], null, .05), box(w * .16, h * 1.015, d * 1.02, rm, [0, h / 2, 0], null, .02), box(w * 1.02, h * 1.015, d * .16, rm, [0, h / 2, 0], null, .02), bo));
}

// ---------- toys ----------
export const TOYS = {
  '泰迪熊'() { const b = 0xc08552, l = 0xf0d3a8, g = group(sph(.5, b, [0, .5, 0], [1, 1.05, .9]), sph(.33, l, [0, .48, .25], [1, 1.1, .7]), sph(.42, b, [0, 1.25, 0]), sph(.18, l, [0, 1.16, .34], [1.15, .85, .8]), sph(.055, dark(), [0, 1.23, .49])); for (const s of [-1, 1]) g.add(sph(.15, b, [s * .33, 1.58, 0]), sph(.09, l, [s * .33, 1.58, .09]), sph(.17, b, [s * .5, .7, .12], [.85, 1.4, .85], [0, 0, s * .7]), sph(.2, b, [s * .33, .14, .35], [1, 1, 1.2]), sph(.11, l, [s * .33, .16, .54], [1, 1, .5])); const f = face(.42, { eye: .1, gap: .33, y: .18, smile: false }); f.position.y = 1.25; const w = bow(C.red, .75); w.position.set(0, .88, .36); g.add(f, w); return g; },
  '小火車'() { const g = group(box(1.7, .16, .72, 0x2f2b3c, [0, .3, 0]), cyl(.32, .32, .95, C.red, [-.22, .72, 0], [0, 0, Math.PI / 2]), box(.6, .95, .7, C.green, [.5, .86, 0]), box(.74, .12, .84, C.gold, [.5, 1.38, 0]), cyl(.13, .09, .42, 0x2f2b3c, [-.46, 1.18, 0]), cyl(.16, .16, .08, gold(), [-.46, 1.4, 0]), sph(.13, gold(), [-.06, 1.06, 0]), cyl(.11, .11, .1, mat(0xffe39a, { e: 1 }), [-.72, .76, 0], [0, 0, Math.PI / 2]), box(.3, .34, .72, mat(0xffe7a6, { e: .7 }), [.5, 1.02, 0])); for (const x of [-.52, 0, .52]) for (const z of [-.38, .38]) g.add(cyl(.24, .24, .1, C.gold, [x, .24, z], [Math.PI / 2, 0, 0]), cyl(.08, .08, .14, C.red, [x, .24, z], [Math.PI / 2, 0, 0])); g.add(cone(.3, .32, 0x2f2b3c, [-.95, .22, 0], [0, 0, 1.57], 4)); return g; },
  '火箭'() { const g = group(cap(.36, .75, 0xfbf6ee, [0, .95, 0]), mesh(new T.SphereGeometry(.37, 28, 14, 0, 7, 0, 1.1), C.red, [0, 1.36, 0], [1, 1.35, 1]), tor(.18, .045, gold(), [0, 1.1, .33]), sph(.16, mat(0x8fd3f5, { r: .1 }), [0, 1.1, .27]), cyl(.24, .3, .16, 0x5a5f7a, [0, .32, 0]), tor(.36, .035, C.red, [0, .72, 0], [Math.PI / 2, 0, 0])); for (let i = 0; i < 3; i++) { const a = i * 2.094 + .52, f = box(.42, .5, .08, C.red, [Math.cos(a) * .42, .42, Math.sin(a) * .42], [0, -a, .35], .04); g.add(f); } const l = glow(0xffa53c, 1.1, .9); l.position.y = .1; g.add(l); return g; },
  '雪花水晶球'() { const g = group(cyl(.62, .72, .32, C.darkWood, [0, .16, 0]), tor(.64, .05, gold(), [0, .32, 0], [Math.PI / 2, 0, 0]), mesh(new T.SphereGeometry(.68, 28, 10, 0, 7, 1.9, 1.3), snowMat(), [0, .9, 0], .96)); const c = snowman({ hat: 'santa' }); c.scale.setScalar(.26); c.position.set(-.16, .5, .05); const t = new T.Mesh(new T.ConeGeometry(.22, .6, 18), mat(C.pine)); t.position.set(.3, .82, -.12); g.add(c, t, mesh(new T.SphereGeometry(.7, 36, 24), new T.MeshStandardMaterial({ color: 0xdff1ff, transparent: true, opacity: .2, roughness: .03, metalness: .1, envMapIntensity: 3, depthWrite: false }), [0, .9, 0])); g.children.at(-1).castShadow = false; return g; },
  '胡桃鉗士兵'() { const g = group(cyl(.3, .33, .62, C.red, [0, .82, 0]), cyl(.26, .26, .34, 0xf6cba6, [0, 1.3, 0]), box(.34, .16, .1, 0xffffff, [0, 1.2, .24], null, .04), cyl(.29, .27, .46, 0x2f2b3c, [0, 1.68, 0]), box(.16, .16, .05, gold(), [0, 1.66, .28]), box(.62, .08, .3, gold(), [0, 1.1, 0]), cyl(.34, .34, .08, 0x2f2b3c, [0, .62, 0]), box(.62, .12, .5, C.green, [0, .05, 0])); for (const s of [-1, 1]) g.add(cyl(.12, .13, .5, 0x3f5d9c, [s * .15, .34, 0]), cap(.09, .4, C.red, [s * .4, .85, 0], [0, 0, s * .12]), sph(.09, 0xf6cba6, [s * .44, .57, 0]), sph(.045, dark(), [s * .1, 1.36, .25]), sph(.05, 0xff9b98, [s * .17, 1.28, .22]), box(.04, .5, .03, gold(), [s * .1, .86, .31])); return g; },
  '薑餅屋'() { const b = 0xc98750, g = group(box(1.2, .8, .95, b, [0, .4, 0])); const s = new T.Shape(); s.moveTo(-.6, 0); s.lineTo(.6, 0); s.lineTo(0, .62); g.add(mesh(new T.ExtrudeGeometry(s, { depth: .93, bevelEnabled: false }), b, [0, .8, -.465])); for (const k of [-1, 1]) { g.add(box(.96, .1, 1.2, 0xb8703f, [k * .33, 1.13, 0], [0, 0, -k * .8]), box(1, .07, 1.24, 0xffffff, [k * .345, 1.2, 0], [0, 0, -k * .8], .03)); for (let i = 0; i < 6; i++) g.add(sph(.075, pick([C.red, C.green, C.gold, C.pink, C.blue]), [k * (.16 + (i % 3) * .2), 1.4 - (i % 3) * .205, i < 3 ? .5 : .1])); g.add(box(.22, .24, .04, mat(0xffe39a, { e: .8 }), [k * .37, .46, .48])); const c = tube([[k * .66, 0, .5], [k * .66, .55, .5], [k * .56, .68, .5], [k * .46, .55, .5]], .045, C.red); g.add(c); } g.add(box(.28, .46, .05, 0x7a4526, [0, .23, .49]), sph(.03, C.gold, [.08, .24, .53]), tor(.12, .03, 0xffffff, [0, 1.02, .48]), box(1.7, .06, 1.4, 0xffffff, [0, 0, .05])); return g; },
  '小麋鹿'() { const r = reindeer(); r.scale.setScalar(.68); return group(r); },
  '機器人'() { const c = 0x7fc1d9, g = group(box(.85, .8, .6, c, [0, .72, 0], null, .12), box(.72, .54, .55, c, [0, 1.44, 0], null, .14), box(.54, .28, .06, 0x2c3a5a, [0, 1.46, .27], null, .1), cyl(.03, .03, .22, 0x7a8299, [0, 1.8, 0]), sph(.08, mat(C.red, { e: .8 }), [0, 1.93, 0]), cyl(.17, .17, .05, C.gold, [0, .76, .31], [Math.PI / 2, 0, 0])); for (const s of [-1, 1]) g.add(sph(.065, mat(0x9dffe0, { e: 1.2 }), [s * .13, 1.47, .3]), cap(.1, .32, 0x5a7ea0, [s * .56, .72, 0], [0, 0, s * .3]), sph(.13, C.gold, [s * .65, .45, 0]), cyl(.13, .17, .32, 0x5a7ea0, [s * .22, .17, .02]), sph(.06, [C.red, C.green][(s + 1) / 2], [s * .26, .96, .3])); return g; },
};

// ---------- ornaments ----------
const cane = () => { const pts = [[0, -.32, 0], [0, .1, 0], [.03, .24, 0], [.13, .3, 0], [.23, .24, 0], [.25, .12, 0]]; const m = new T.MeshStandardMaterial({ roughness: .25, map: canvasTex('cane', 128, 32, (g, w, h) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.fillStyle = '#d63a45'; for (let i = -1; i < 9; i++) { g.beginPath(); g.moveTo(i * 16, 0); g.lineTo(i * 16 + 8, 0); g.lineTo(i * 16 + 24, h); g.lineTo(i * 16 + 16, h); g.fill(); } }) }); const g = group(tube(pts, .058, m)); g.children[0].position.x = -.11; return g; };
export function star5(r, m, depth = .12) { const s = new T.Shape(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 + Math.PI / 2, q = i % 2 ? r * .48 : r; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q); } s.closePath(); return mesh(new T.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelSize: r * .1, bevelThickness: r * .12, bevelSegments: 3 }).translate(0, 0, -depth / 2), m); }
const ballOrn = (c, dec) => { const g = group(sph(.24, shiny(c)), cyl(.06, .06, .07, gold(), [0, .25, 0]), tor(.04, .01, gold(), [0, .31, 0])); if (dec) g.add(tor(.238, .022, dec === 1 ? C.cream : gold(), [0, .05, 0], [Math.PI / 2, 0, 0]), tor(.238, .022, dec === 1 ? C.cream : gold(), [0, -.05, 0], [Math.PI / 2, 0, 0])); return g; };
const snowflake = () => { const g = new T.Group(), m = mat(0xeaf6ff, { r: .2, m: .3, e: .25 }); for (let i = 0; i < 6; i++) { const a = new T.Group(); a.rotation.z = i * Math.PI / 3; a.add(box(.035, .3, .035, m, [0, .15, 0], null, .01), box(.03, .12, .03, m, [.045, .22, 0], [0, 0, -.8], .01), box(.03, .12, .03, m, [-.045, .22, 0], [0, 0, .8], .01)); g.add(a); } return g; };
const bell = () => { const pts = [[0, .26], [.08, .25], [.13, .16], [.16, 0], [.23, -.14], [.25, -.17], [.22, -.17]].map(p => new T.Vector2(...p)); const m = gold().clone(); m.side = T.DoubleSide; return group(mesh(new T.LatheGeometry(pts, 28), m), sph(.055, gold(), [0, -.18, 0]), (() => { const b = bow(C.red, .5); b.position.set(0, .2, .08); return b; })()); };
export function ginger(s = 1) { const c = 0xc17c45, w = mat(0xffffff), g = group(sph(.17, c, [0, .22, 0], [1, 1, .45]), cap(.12, .14, c, [0, -.04, 0])); g.children[1].scale.z = .6; for (const k of [-1, 1]) g.add(cap(.06, .14, c, [k * .17, .02, 0], [0, 0, k * 1.1]), cap(.066, .14, c, [k * .09, -.24, 0], [0, 0, k * .25]), sph(.02, dark(), [k * .06, .25, .075]), box(.09, .02, .03, w, [k * .23, .05, .05], [0, 0, k * -.4], .008), box(.09, .02, .03, w, [k * .115, -.32, .05], [0, 0, k * .25], .008)); g.add(tor(.06, .012, w, [0, .2, .078], [0, 0, Math.PI], Math.PI), sph(.022, C.red, [0, .03, .075]), sph(.022, C.green, [0, -.06, .075])); g.scale.setScalar(s); return g; }
export const ORNAMENTS = [() => ballOrn(0xd42f3f, 1), () => ballOrn(0xf0b13c, 0), cane, () => ballOrn(0x2f9a70, 2), ginger, bell, () => ballOrn(0x4f86dd, 1), snowflake, () => ballOrn(0xd66fa8, 2), () => { const g = gift(.32, .32, .32, 1); g.position.y = -.2; return group(g); }];

// ---------- under the ice ----------
function fishy(c, { belly, stripe, l = 1.35, h = .85, tail = c } = {}) {
  const g = new T.Group(), r = .36, body = sph(r, c, [0, 0, 0], [l, h, .62]); g.add(body, sph(r * .82, belly ?? c, [.02, -.05, 0], [l, h * .92, .62]));
  if (stripe) for (const x of [-.18, .12]) { const rr = r * h * Math.sqrt(1 - (x / (r * l)) ** 2); g.add(mesh(new T.TorusGeometry(rr, .03, 8, 26), stripe, [x, 0, 0], [.72, 1, 1], [0, Math.PI / 2, 0])); }
  const t = new T.Group(); t.position.x = -r * l + .03; for (const s of [-1, 1]) t.add(sph(.16, tail, [-.15, s * .1, 0], [1.25, .55, .18], [0, 0, -s * .6])); g.add(t);
  g.add(sph(.15, tail, [-.02, r * h, 0], [1.4, .55, .16], [0, 0, -.25])); const fin = sph(.1, tail, [.05, -.08, .22], [1.2, .6, .2], [.4, .3, .5]), fin2 = sph(.1, tail, [.05, -.08, -.22], [1.2, .6, .2], [-.4, -.3, .5]); g.add(fin, fin2);
  for (const z of [-1, 1]) g.add(sph(.075, 0xffffff, [.27, .06, z * .15]), sph(.048, dark(), [.3, .065, z * .19]), sph(.015, mat(0xffffff, { e: 1 }), [.32, .09, z * .225]), sph(.05, mat(0xff9aa0, { a: .7 }), [.2, -.06, z * .19], [1, .7, .3])); g.tail = t; return g;
}
export const FISH = {
  clown: { n: '小丑魚', p: 1, f: () => fishy(0xf5863a, { stripe: 0xffffff }) },
  blue: { n: '藍寶石魚', p: 1, f: () => fishy(0x4a90e2, { belly: 0xbfe2ff, tail: 0xffd35a, h: .95 }) },
  pink: { n: '草莓魚', p: 1, f: () => fishy(0xf48fb1, { belly: 0xffe1ea, tail: 0xe85d8a, l: 1.2, h: .95 }) },
  santa: { n: '聖誕帽魚', p: 3, f: () => { const g = fishy(0x5dbb8b, { belly: 0xe6ffd9, tail: C.red }), h = santaHat(.36); h.position.set(.14, .28, 0); h.rotation.set(0, Math.PI, .25); g.add(h); return g; } },
  puffer: { n: '河豚寶寶', p: 2, f: () => { const g = fishy(0xf7cf5a, { belly: 0xfffbe9, l: 1.05, h: 1.05, tail: 0xe8a63a }); for (let i = 0; i < 22; i++) { const v = V(Math.cos(i * 2.4) * Math.sqrt(1 - (i / 11 - 1) ** 2), i / 11 - 1, Math.sin(i * 2.4) * Math.sqrt(1 - (i / 11 - 1) ** 2)); const s = cone(.025, .1, 0xe8a63a, v.clone().multiply(V(.39, .39, .24)).toArray(), null, 6); s.quaternion.setFromUnitVectors(V(0, 1, 0), v); g.add(s); } return g; } },
  octo: { n: '小章魚', p: 2, f: () => { const c = 0xb07ce0, g = group(sph(.3, c, [0, .1, 0], [1, 1.05, 1])); for (let i = 0; i < 6; i++) { const a = i / 6 * 6.28; g.add(tube([[Math.cos(a) * .16, -.08, Math.sin(a) * .16], [Math.cos(a) * .3, -.26, Math.sin(a) * .3], [Math.cos(a) * .4, -.24, Math.sin(a) * .4]], .055, c, 14)); } const f = face(.3, { eye: .13, gap: .32, y: .1 }); f.position.y = .1; g.add(f); g.flat = true; return g; } },
  gold: { n: '黃金魚', p: 5, f: () => { const g = fishy(C.gold, { belly: 0xfff1b8, tail: 0xffe08a, l: 1.4 }); g.traverse(o => { if (o.isMesh && [C.gold, 0xffe08a].includes(o.material.color.getHex())) o.material = shiny(C.gold); }); const l = glow(0xffd96a, 2, .7); g.add(l); return g; } },
  gift: { n: '海底禮物', p: 4, f: () => { const g = gift(.5, .45, .5, (Math.random() * 7) | 0); g.position.y = -.25; const o = group(g); o.flat = true; return o; } },
  boot: { n: '聖誕老人的靴子', p: 1, f: () => { const g = group(cyl(.15, .16, .4, 0x4a3b45, [0, .1, 0]), sph(.17, 0x4a3b45, [.12, -.13, 0], [1.45, .75, 1]), tor(.16, .06, 0xffffff, [0, .3, 0], [Math.PI / 2, 0, 0]), box(.12, .1, .05, gold(), [.05, .02, .15])); g.flat = true; return g; } },
};

// ---------- Santa's sleigh team ----------
export function flyDeer(lead = false) {
  const b = 0xa8704a, g = new T.Group(), body = group(sph(.42, b, [0, 0, 0], [1.45, .92, .82]), sph(.3, 0xe9cba6, [.05, -.12, 0], [1.4, .8, .8]), cap(.17, .3, b, [.55, .34, 0], [0, 0, -.55]), sph(.3, b, [.82, .68, 0], [1.1, 1, .95]), sph(.19, 0xe9cba6, [1.07, .6, 0], [1.15, .85, .95]), sph(.09, mat(lead ? 0xff3b3b : 0x4b2f28, { r: .2, e: lead ? .7 : 0 }), [1.26, .64, 0]), sph(.13, 0xfff3dc, [-.62, .16, 0]), tor(.2, .055, C.red, [.62, .42, 0], [0, 1.2, .5]), sph(.06, gold(), [.76, .26, 0]));
  for (const z of [-1, 1]) body.add(sph(.05, dark(), [.98, .78, z * .19]), sph(.09, b, [.68, .92, z * .24], [.6, 1.4, .6], [z * .7, 0, .3]), tube([[.74, .92, z * .1], [.62, 1.25, z * .24], [.7, 1.55, z * .3]], .035, 0x7a4c2f, 14), tube([[.64, 1.2, z * .22], [.88, 1.38, z * .3]], .03, 0x7a4c2f, 8));
  g.legs = [[.38, .16], [.38, -.16], [-.38, .16], [-.38, -.16]].map(([x, z]) => { const l = new T.Group(); l.position.set(x, -.24, z); l.add(cap(.075, .36, b, [0, -.24, 0]), sph(.085, 0x4b2f28, [0, -.48, 0])); return bake(l); });
  bake(body); g.add(body, ...g.legs); if (lead) { const l = glow(0xff5a4a, 1.3, .75); l.position.set(1.3, .64, 0); g.add(l); } g.run = t => { g.legs.forEach((l, i) => { l.rotation.z = Math.sin(t * 9 + (i > 1 ? 2.2 : 0) + (i % 2) * .5) * .75; }); body.rotation.z = Math.sin(t * 9) * .05; }; return g;
}
export function sleigh(p) {
  const c = PCOL[p], g = new T.Group(), s = new T.Shape(); s.moveTo(-1.1, 1.05); s.quadraticCurveTo(-1.15, 0, -.5, 0); s.lineTo(.7, 0); s.quadraticCurveTo(1.25, .05, 1.2, .75); s.quadraticCurveTo(.95, .4, .5, .42); s.lineTo(-.25, .42); s.quadraticCurveTo(-.65, .5, -.75, 1.1); s.closePath();
  g.add(mesh(new T.ExtrudeGeometry(s, { depth: .9, bevelEnabled: true, bevelSize: .05, bevelThickness: .05, bevelSegments: 3 }).translate(0, 0, -.45), c, [0, 0, 0]));
  for (const z of [-.42, .42]) g.add(tube([[-1.15, -.3, z], [0, -.32, z], [.95, -.3, z], [1.4, -.05, z], [1.42, .3, z], [1.22, .36, z]], .05, gold()), cyl(.035, .035, .32, gold(), [-.55, -.15, z]), cyl(.035, .035, .32, gold(), [.55, -.15, z]));
  g.add(star5(.17, gold(), .04)); g.children.at(-1).position.set(0, .2, .54); const sk = group(sph(.52, 0x9a6440, [-.62, .95, 0], [.95, 1.05, .8]), tor(.2, .05, gold(), [-.58, 1.46, 0], [Math.PI / 2, 0, 0])); g.add(sk); bake(g);
  [[-.95, 1.5, .1, 0], [-.35, 1.55, -.15, 2], [-.65, 1.72, .1, 1]].forEach(([x, y, z, k]) => { const q = gift(.34, .32, .34, k); q.position.set(x, y - .1, z); q.rotation.y = x * 5; g.add(q); });
  const st = santa(); st.scale.setScalar(.72); st.position.set(.28, .3, 0); st.rotation.y = .75; g.add(st); g.st = st; const arm = group(cap(.1, .3, C.red, [.16, 0, 0], [0, 0, 1.2]), sph(.1, 0xffffff, [.38, .06, 0])); arm.position.set(.55, 1.0, .35); g.add(arm); g.arm = arm; const l = glow(0xffb350, 2.2, .5); l.position.set(1.3, .5, .2); g.add(l); return g;
}
// Santa with arms and legs for climbing; faces us
export function climber(p) {
  const g = new T.Group(), s = santa(); g.add(s); g.f = s.f; if (p) s.traverse(o => { if (o.isMesh && o.material === mat(C.red)) o.material = mat(PCOL[1]); }); const c = p ? PCOL[1] : C.red;
  const sack = group(sph(.55, 0x9a6440, [.1, 1.0, -.55], [1, 1.1, .8])); g.add(sack);
  const arm = k => { const a = new T.Group(); a.position.set(k * .52, 1.08, .05); a.add(cap(.15, .42, c, [0, .3, 0]), cyl(.17, .17, .1, 0xffffff, [0, .62, 0]), sph(.17, 0x2f7a5a, [0, .76, 0])); g.add(a); return a; };
  const leg = k => { const a = new T.Group(); a.position.set(k * .28, .3, .05); a.add(cap(.17, .22, c, [0, -.18, 0]), cyl(.19, .19, .1, 0xffffff, [0, -.36, 0]), sph(.2, 0x3a2f3d, [0, -.48, .08], [1, .8, 1.35])); g.add(a); return a; };
  g.aL = arm(-1); g.aR = arm(1); g.lL = leg(-1); g.lR = leg(1); return g;
}
export function cookie() { const g = group(cyl(.3, .3, .1, 0xc98750, null, [Math.PI / 2, 0, 0])); for (let i = 0; i < 7; i++) g.add(sph(.05, 0x5b3823, [Math.cos(i * 2.4) * .19 * (i % 3 ? 1 : .3), Math.sin(i * 2.4) * .19 * (i % 3 ? 1 : .3), .055])); return bake(g); }
