import * as T from '../../vendor/three.js';
import { Stage, V, rand, clamp, damp, lerp, room, glow, at, sph, box, mesh, group, ease, C, PCOL, mat, pineMat, fairy, cyl } from '../world.js';
import { ORNAMENTS, star5, gift } from '../models.js';
const TOP = 5.35;
// lush layered tree for close-ups: tiers of drooping needle tufts
function bigTree() {
  const g = new T.Group(), n = 1500, geo = new T.ConeGeometry(.12, .62, 5).rotateX(Math.PI / 2).translate(0, 0, .2), im = new T.InstancedMesh(geo, new T.MeshStandardMaterial({ roughness: .85 }), n), d = new T.Object3D(), c = new T.Color();
  for (let i = 0; i < n; i++) {
    const k = Math.pow(i / n, .72), y = .75 + (1 - k) * 0 + k * 4.35, tier = (y * 1.55) % 1, base = radius(y), a = i * 2.39996, r = base * (.80 + .2 * (1 - tier)) * rand(.86, 1.02);
    d.position.set(Math.cos(a) * r, y - (1 - tier) * .12, Math.sin(a) * r); d.rotation.set(.42 + rand(-.18, .3), Math.PI / 2 - a, rand(-.5, .5), 'YXZ'); d.scale.setScalar(lerp(1.35, .8, k) * rand(.8, 1.15)); d.updateMatrix(); im.setMatrixAt(i, d.matrix); c.setHSL(.41 + rand(-.025, .02), .52, .095 + tier * -.03 + rand(0, .075)); im.setColorAt(i, c);
  }
  im.castShadow = im.receiveShadow = true; const core = mesh(new T.ConeGeometry(1.75, 4.7, 32), 0x17402f, [0, 2.95, 0]); g.add(im, core, cyl(.26, .3, .9, C.darkWood, [0, .45, 0])); g.add(cyl(.62, .5, .5, C.red, [0, .25, 0]), group(mesh(new T.TorusGeometry(.62, .06, 10, 36), mat(C.gold, { r: .3, m: .7 }), [0, .5, 0], null, [Math.PI / 2, 0, 0]))); return g;
}
const radius = y => Math.max(.06, (TOP - .1 - y) * .485);

export default class Tree extends Stage {
  constructor(ctx) {
    super(ctx); this.room = room(this.scene); this.g = bigTree(); this.g.position.set(0, 0, -.6); this.scene.add(this.g); this.spin = 0; this.vs = .12; this.n = 0; this.goal = this.duo ? 16 : 12;
    [[-1.9, .5, .95, 0], [2.0, .4, .8, 2], [1.4, 1.2, .55, 4], [-1.25, 1.3, .6, 3], [2.8, -.6, .8, 1]].forEach(([x, z, k, w]) => this.scene.add(at(gift(1, .85, 1, w), x, 0, z - .4, k, rand(-.4, .4))));
    const pts = []; for (let i = 0; i < 150; i++) { const k = i / 150, y = .85 + k * 4.1, a = k * 6.283 * 7.5; pts.push(V(Math.cos(a) * (radius(y) + .12), y, Math.sin(a) * (radius(y) + .12))); }
    this.lights = fairy(pts, { size: .3 }); this.lights.on.value = 0; this.g.add(this.lights); this.ticks.push(this.lights.tick);
    this.view = { w: 9.6, h: 7.9, at: V(0, 2.62, 0), dir: V(0, .12, 1) }; this.tray = [];
  }
  fit(a) { this.view.w = a < 1 ? 7.4 : 9.6; super.fit(a); const n = Math.min(10, Math.max(6, Math.round(a * 6))), z = 3, l = this.onPlane({ x: 0, y: .9 }, z), r = this.onPlane({ x: 1, y: .9 }, z); this.layout = { n, z, y: Math.max(.45, l.y), l: l.x, r: r.x }; if (!this.tray.length) this.fill(); this.tray.forEach((q, i) => q && q.home.copy(this.slot(i))); }
  slot(i) { const L = this.layout, n = L.n; let k = (i + .5) / n; k = .08 + k * .84; if (this.duo) k = i < n / 2 ? .04 + (i + .5) / (n / 2) * .42 : .54 + (i - n / 2 + .5) / (n / 2) * .42; return V(lerp(L.l, L.r, k), L.y, L.z); }
  fill() { for (let i = 0; i < this.layout.n; i++) this.stock(i); }
  stock(i) { const mk = ORNAMENTS[(i + (this.off ??= 0)) % ORNAMENTS.length], o = mk(), g = group(o), gl = glow(0xffe2a0, 1.25, .3); g.add(gl); g.position.copy(this.slot(i)); g.scale.setScalar(.01); this.scene.add(g); this.tray[i] = { g, gl, i, home: this.slot(i), mk, ph: i }; this.tween(.4, k => { if (this.tray[i]?.g === g && !this.tray[i].held) g.scale.setScalar(1.05 * k); }, { e: ease.back }); }
  start() { this.playing = true; this.ctx.ui.hint('抓起吊飾,掛到聖誕樹上!'); this.ctx.ui.meter(0, 0, `吊飾 0 / ${this.goal}`); }
  // surface point of the tree under the hand, or null
  surface(h) {
    const c = this.camera, o = c.position.clone(), d = V(h.x * 2 - 1, 1 - h.y * 2, .5).unproject(c).sub(o).normalize(), z0 = this.g.position.z; let best = null, bd = .42;
    const k0 = (z0 - o.z) / d.z, p = o.clone().addScaledVector(d, k0), y = p.y; if (y < .7 || y > TOP - .1) return null; const r = radius(y) + .1, x = p.x; if (Math.abs(x) > r + bd) return null;
    const X = clamp(x, -r * .96, r * .96); return V(X, y, z0 + Math.sqrt(Math.max(0, r * r - X * X)));
  }
  place(q, h, p) {
    this.scene.attach(q.g); q.gl.visible = false; const loc = this.g.worldToLocal(p.clone()), a = Math.atan2(loc.x, loc.z); this.g.attach(q.g); const f = q.g.position.clone(), r0 = q.g.quaternion.clone(), r1 = new T.Quaternion().setFromEuler(new T.Euler(0, a, 0)), s0 = q.g.scale.x;
    this.tween(.25, k => { q.g.position.lerpVectors(f, loc, k); q.g.quaternion.slerpQuaternions(r0, r1, k); q.g.scale.setScalar(lerp(s0, .92, k)); }, { done: () => this.tween(1.1, k => { q.g.rotation.z = Math.sin(k * 18) * .22 * (1 - k); }, { e: ease.lin }) });
    this.sfx('place', { up: [0, 2, 4, 7, 9][this.n % 5] }); this.fx.emit(p, { n: 16, type: 1, colors: [0xffe08a, 0xffffff, PCOL[h.player]], size: .14, speed: 1.8 }); this.n++; this.add(1, h.player); this.ctx.ui.meter(0, Math.min(1, this.n / this.goal), this.n < this.goal ? `吊飾 ${this.n} / ${this.goal}` : '再掛一點也可以!'); this.after(.15, () => this.stock(q.i)); if (this.n === this.goal) this.giveStar();
  }
  giveStar() {
    const s = star5(.42, mat(C.gold, { r: .3, m: .5, e: .45 }), .14), g = group(s), gl = glow(0xffd873, 3.2, .8); g.add(gl); const home = V(0, 1.25, 3); g.position.copy(home); g.scale.setScalar(.01); this.scene.add(g); this.star = { g, gl, home, star: true, ph: 0 }; this.sfx('bell'); this.tween(.6, k => g.scale.setScalar(k), { e: ease.back }); this.ctx.ui.hint('最後,把星星放到樹頂!', 2.4);
  }
  finale() {
    const g = this.star.g; this.star = null; this.done = true; this.g.attach(g); const f = g.position.clone(); this.tween(.4, k => g.position.lerpVectors(f, V(0, TOP + .12, 0), k)); this.sfx('fanfare'); this.add(10, 0); if (this.duo) this.add(10, 1); this.ctx.ui.hint(''); this.tray.forEach(q => q && this.tween(.4, k => q.g.scale.setScalar(1.05 * (1 - k) + .001)));
    const { key, hemi } = this.room, a = key.intensity, b = hemi.intensity; this.tween(1, k => { key.intensity = lerp(a, .7, k); hemi.intensity = lerp(b, .6, k); }); this.tween(1.6, k => { this.lights.on.value = k * 1.25; }, { delay: .8 }); this.pl = new T.PointLight(0xffd08a, 0, 12, 1.6); this.pl.position.set(0, 3, 2.4); this.scene.add(this.pl); this.tween(1.6, k => { this.pl.intensity = 26 * k; }, { delay: .8 }); this.r0 = this.g.rotation.y; this.t0 = this.t;
    for (let i = 0; i < 9; i++) this.after(1 + i * .45, () => this.fx.emit(V(rand(-3, 3), rand(3, 5.5), .8), { n: 26, type: [1, 2, 3][i % 3], colors: [0xffe08a, 0xff8fa0, 0xffffff, 0x9be8bd], size: .19, speed: 2.8, life: 1.8 })); this.after(6.4, () => this.ctx.finish({ stars: 3, title: '最閃亮的聖誕樹!', detail: `掛上了 ${this.n} 個吊飾` }));
  }
  update(dt, t) {
    this.room.update(t); this.vs = damp(this.vs, this.vsT ?? .0, 1.6, dt); if (this.done) this.g.rotation.y = this.r0 + Math.sin((t - this.t0) * .8) * .55; else this.g.rotation.y += this.vs * dt; const inp = this.ctx.input; if (!this.playing) return;
    const all = [...this.tray.filter(Boolean), this.star].filter(Boolean);
    for (const q of all) {
      const h = q.held; if (h && inp.hands.includes(h) && !this.done) {
        const s = q.star ? null : this.surface(h), p = s ?? this.onPlane(h, 1.8); q.g.position.lerp(p, 1 - Math.exp(-dt * 20)); q.gl.material.opacity = s ? .75 : .45; h.carry = true; h.hold = (h.hold || 0) + dt;
        const top = this.toScreen(V(0, TOP + .1, this.g.position.z)); if (q.star) { if (Math.hypot((top.x - h.x) * this.camera.aspect, top.y - h.y) < .12) { h.data.item = null; h.carry = false; this.finale(); } else if (h.src === 'touch' && !h.grab) q.held = h.data.item = null, h.carry = false; continue; }
        const drop = h.src === 'touch' ? !h.grab : (h.up || (h.hold > .5 && h.still > .55)); h.dwell = s && h.src === 'cam' ? Math.min(1, h.still / .55) : 0;
        if (drop) { h.data.item = null; h.carry = false; h.dwell = 0; h.lock = .5; q.held = null; if (s) { this.tray[q.i] = null; this.place(q, h, s); } }
      } else { if (h) { q.held = null; h.data.item = null; h.carry = false; } q.g.position.lerp(V(q.home.x, q.home.y + Math.sin(t * 1.7 + q.ph) * .05, q.home.z), 1 - Math.exp(-dt * 7)); q.g.rotation.y = Math.sin(t + q.ph) * .4; q.gl.material.opacity = q.star ? .8 : .28; }
    }
    if (this.done) return;
    for (const h of inp.hands) { h.lock = Math.max(0, (h.lock || 0) - dt); if (h.data.item || h.lock) continue; let best = null, bd = .1; for (const q of all) if (!q.held) { const s = this.toScreen(q.g.position), d = Math.hypot((s.x - h.x) * this.camera.aspect, s.y - h.y) - (q.star ? .04 : 0); if (d < bd) { bd = d; best = q; } }
      h.hover = !!best; h.dwell = best && best === h.data.over && h.src === 'cam' ? (h.dwell || 0) + dt / .55 : 0; h.data.over = best; if (best && (h.down || (h.src === 'cam' && (h.grab || h.dwell >= 1)))) { best.held = h; h.data.item = best; h.hold = 0; h.dwell = 0; this.sfx('grab'); }
      else if (!best && h.grab) { this.vs = damp(this.vs, clamp(h.vx * 5, -4, 4), 10, dt); } }
  }
}
