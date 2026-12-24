import * as T from '../../vendor/three.js';
import { Stage, V, rand, pick, clamp, damp, lerp, sky, moon, forest, cabin, lamp, snowfall, duskLight, lightString, fairy, glow, blob, at, sph, box, mesh, group, ease, C, PCOL, mat, snowMat, cyl, shiny } from '../world.js';
import { kid, skis, star5, gift, snowman, ORNAMENTS, penguin, santa, reindeer } from '../models.js';
import { decoratedPine } from './village.js';
const L = 760, HALF = 4.3, _q = new T.Quaternion(), _x = V(1, 0, 0);
const cx = d => Math.sin(d * .021) * 7 * Math.min(1, d / 60) + Math.sin(d * .053) * 2.2 * Math.min(1, d / 60);
const hy = d => -.17 * d + Math.sin(d * .055) * .9 + Math.sin(d * .13) * .22;
const ground = (x, d) => { const o = Math.abs(x - cx(d)), k = Math.max(0, o - 5.4); return hy(d) + Math.min(6, k * k * .055) + Math.sin(x * .7 + d * .3) * .05 + (k > 0 ? Math.sin(x * .5) * Math.cos(d * .21) * Math.min(.6, k * .12) : 0); };

export default class Ski extends Stage {
  constructor(ctx) {
    super(ctx); const s = this.scene; s.fog = new T.Fog(0xb795be, 34, 125); this.sk = sky(s, { low: 0xffb48f, mid: 0x7a6bb5 }); this.sun = duskLight(s, { span: 13, power: 1.8, pos: [-8, 13, 9] }); this.camera.fov = 52;
    // the whole slope, in strips so far ones are culled
    const m = snowMat(); for (let a = -40; a < L + 110; a += 50) { const g = new T.PlaneGeometry(64, 50, 40, 32).rotateX(-Math.PI / 2), p = g.attributes.position, mid = cx(a + 25); for (let i = 0; i < p.count; i++) { const d = a + 25 - p.getZ(i), x = p.getX(i) + mid; p.setXYZ(i, x, ground(x, d), -d); } g.computeVertexNormals(); const o = mesh(g, m); o.castShadow = false; s.add(o); }
    const tr = []; for (let d = -30; d < L + 100; d += 2.1) for (const sd of [-1, 1]) if (Math.random() < .8) { const x = cx(d) + sd * (7.2 + Math.random() ** 1.6 * 20); if (d > L + 18 && d < L + 56 && Math.abs(x - cx(d)) < 17) continue; tr.push({ x, z: -d + rand(-1, 1), y: ground(x, d) - .1, s: rand(1, 2.1) }); }
    for (let i = 0; i < tr.length; i += 90) { const f = forest(tr.slice(i, i + 90)); f.frustumCulled = true; f.computeBoundingSphere(); s.add(f); }
    for (let d = 45, i = 0; d < L; d += 58, i++) { const sd = i % 2 ? 1 : -1, x = cx(d) + sd * 9.2, k = i % 4, o = k === 0 ? cabin({ wall: pick([0xb9734a, 0xc98f63]), roof: pick([0x8d3b3f, 0x3f6d62]) }) : k === 1 ? snowman({ hat: pick(['top', 'santa']) }) : k === 2 ? decoratedPine(1.8) : reindeer(); at(o, x, ground(x, d) - .1, -d, k === 2 ? 1.8 : 1.3, -sd * 1.1); s.add(o); if (o.tick) this.ticks.push(o.tick); }
    // candy-cane poles with little flags mark the run
    const n = Math.floor((L + 40) / 11), pole = new T.InstancedMesh(new T.CylinderGeometry(.06, .06, 1.7, 8), mat(0xffffff), n * 2), flag = new T.InstancedMesh(new T.ConeGeometry(.24, .62, 3).rotateZ(-Math.PI / 2).scale(1, 1, .12), mat(0xffffff, { r: .6 }), n * 2), ob = new T.Object3D(), pts = [];
    for (let i = 0; i < n * 2; i++) { const d = 6 + (i >> 1) * 11, sd = i % 2 ? 1 : -1, x = cx(d) + sd * 5.6, y = ground(x, d); ob.position.set(x, y + .8, -d); ob.rotation.set(0, 0, 0); ob.updateMatrix(); pole.setMatrixAt(i, ob.matrix); ob.position.set(x + .3, y + 1.42, -d); ob.updateMatrix(); flag.setMatrixAt(i, ob.matrix); flag.setColorAt(i, new T.Color(sd > 0 ? C.green : C.red)); pts.push(V(x, y + 1.75, -d)); }
    pole.castShadow = flag.castShadow = true; pole.frustumCulled = flag.frustumCulled = false; const fl = fairy(pts, { size: .55 }); s.add(pole, flag, fl); this.ticks.push(fl.tick);
    this.items = []; this.layout(); this.arch(0, '起點'); this.arch(L, '終點');
    { const e = L + 40, y = d => hy(d) - .1, tree = decoratedPine(2.6); at(tree, cx(e) - 5, y(e), -e, 2.6); s.add(tree); this.ticks.push(tree.tick); for (const [x, d, ry, r] of [[-11, L + 30, .9, 0x8d3b3f], [9.5, L + 31, -.8, 0x3f6d62], [5, L + 45, -.2, 0x4d5a8f]]) { const h = cabin({ roof: r }); at(h, cx(d) + x, y(d), -d, 1.7, ry); s.add(h); this.ticks.push(h.tick); } const str = lightString(V(cx(L + 26) - 9, y(L + 26) + 5.4, -L - 26), V(cx(L + 26) + 9, y(L + 26) + 5.4, -L - 26), 1.3, 30, { size: .6 }); s.add(str); this.ticks.push(str.tick); }
    this.k = (this.duo ? [0, 1] : [0]).map(p => { const g = kid(p, ctx.faces[p].tex); skis(g); s.add(g); return { p, g, lane: this.duo ? (p ? .4 : -.4) : 0, y: 0, vy: 0, air: false, hurt: 0, lean: 0, turn: 0, vx: 0, trail: 0 }; });
    this.d = 0; this.v = 0; this.turn = 1; this.snow = snowfall(900, [30, 18, 34], 1.3); s.add(this.snow); this.got = 0;
    this.view = { w: 8, h: 6.4, at: V(0, 1.2, 0), dir: V(0, .3, 1) }; this.pose(0, 0);
  }
  arch(d, txt) {
    const g = at(new T.Group(), cx(d), hy(d), -d), n = 26; for (const sd of [-1, 1]) for (let i = 0; i < 8; i++) g.add(cyl(.2, .2, .58, i % 2 ? 0xffffff : C.red, [sd * 5.2, .3 + i * .57, 0]));
    const bn = document.createElement('canvas'); bn.width = 1024; bn.height = 160; const c = bn.getContext('2d'); c.fillStyle = '#b52d3a'; c.beginPath(); c.roundRect(4, 4, 1016, 152, 60); c.fill(); c.strokeStyle = '#fff3dc'; c.lineWidth = 7; c.beginPath(); c.roundRect(16, 16, 992, 128, 50); c.stroke(); c.fillStyle = '#fff3dc'; c.font = '86px Huninn, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(txt, 512, 84);
    const t = new T.CanvasTexture(bn); t.colorSpace = T.SRGBColorSpace; const b = mesh(new T.PlaneGeometry(10.8, 1.7), new T.MeshStandardMaterial({ map: t, transparent: true, side: T.DoubleSide, roughness: .7 }), [0, 5.0, 0]); g.add(b, box(11, .3, .5, snowMat(), [0, 5.92, 0], null, .15)); const l = lightString(V(-5.2, 4.2, .2), V(5.2, 4.2, .2), .5, n, { size: .5 }); g.add(l); this.ticks.push(l.tick); this.scene.add(g);
  }
  put(type, d, lane, up = 0) {
    let o; if (type === 'star') { o = group(star5(.34, mat(0xffd257, { r: .3, m: .3, e: .45 }), .1), glow(0xffd257, 1.5, .45)); o.position.y = .95; } else if (type === 'cane') { o = group(ORNAMENTS[2]()); o.scale.setScalar(2.1); o.position.y = 1.05; } else if (type === 'gift') { o = group(gift(.75, .65, .75, (Math.random() * 7) | 0), glow(0xffe2a0, 2.6, .5)); o.position.y = .5; }
    else if (type === 'log') { o = group(cyl(.3, .3, 1.7, C.wood, [0, .28, 0], [0, 0, Math.PI / 2]), box(1.6, .14, .42, snowMat(), [0, .56, 0], null, .07)); } else if (type === 'mound') { o = group(sph(.75, snowMat(), [0, .15, 0], [1.25, .85, .9]), cyl(.02, .02, .8, C.wood, [0, 1.0, 0]), box(.42, .26, .03, C.red, [.21, 1.24, 0], null, .01)); }
    else if (type === 'peng') { o = penguin({ color: C.gold }); o.scale.setScalar(.8); o.rotation.y = 0; } else { o = group(mesh(new T.BoxGeometry(2.6, .1, 2.6), mat(0x7cc3ee, { r: .2 }), [0, .42, 0], null, [.34, 0, 0]), box(.14, .5, 2.6, 0xffffff, [-1.3, .4, 0], [.34, 0, 0]), box(.14, .5, 2.6, 0xffffff, [1.3, .4, 0], [.34, 0, 0])); for (let i = 0; i < 3; i++) for (const k of [-1, 1]) o.add(box(.14, .02, .72, mat(0xffffff, { e: .35 }), [k * .24, .3 + i * .235, .62 - i * .66], [.34, k * .8, 0], .01)); }
    const x = cx(d) + lane * HALF, root = at(group(o), x, ground(x, d) + up, -d); if (type !== 'star') root.rotation.y = 0; root.rotation.x = ['ramp', 'log', 'mound'].includes(type) ? -Math.atan(.17) : 0; root.visible = false; this.scene.add(root); this.items.push({ type, d, lane, up, o: root, in: o, off: o.position.y });
  }
  layout() {
    let d = 40; const line = () => { const a = rand(-.7, .7), b = rand(-.7, .7), n = 7; for (let i = 0; i < n; i++) this.put(i === n - 1 ? 'cane' : 'star', d + i * 3.4, lerp(a, b, ease.inOut(i / (n - 1)))); d += n * 3.4; };
    while (d < L - 40) {
      const r = Math.random(); if (r < .36) line(); else if (r < .62) { const l = pick([-.55, 0, .55]); this.put('ramp', d, l); for (let i = 0; i < 4; i++) this.put(i === 3 ? 'gift' : 'star', d + 5 + i * 3.2, l, [1.4, 2.1, 1.8, .7][i]); d += 20; } else if (r < .86) { const g = pick([-.7, 0, .7]); for (const l of [-.75, 0, .75]) if (l !== (g || 0) && Math.abs(l - g) > .2) this.put(pick(['mound', 'log', 'peng']), d + 4, l); this.put('gift', d + 5, g); d += 9; } else { for (const l of [-.8, -.4, 0, .4, .8]) this.put('star', d, l); d += 4; } d += rand(7, 11);
    }
  }
  start() { this.playing = true; this.ctx.ui.hint(this.ctx.input.camera ? '身體左右傾斜轉彎,雙手舉高跳躍!' : '按住左右滑動轉彎,輕點一下跳躍!'); this.tween(1.1, k => { this.turn = 1 - k; }); this.sfx('spin'); }
  pose(dt, t) {
    for (const s of this.k) {
      const b = this.ctx.input.bodies[s.p], g = s.g, tgt = this.end ? (this.duo ? (s.p ? .35 : -.35) : 0) : b.steer, prev = s.lane; if (this.playing || this.end) s.lane = damp(s.lane, tgt, s.hurt > 0 ? 1.5 : 5.5, dt || .016); s.vx = damp(s.vx, dt ? (s.lane - prev) / dt : 0, 10, dt || .016);
      const x = cx(this.d) + s.lane * HALF + (this.duo && !this.playing && !this.end ? 0 : 0), gy = ground(x, this.d); s.x = x;
      if (this.playing && b.jump && !s.air && s.hurt <= 0) { s.vy = 6.4; s.air = true; this.sfx('jump', { vol: .7 }); }
      if (s.air) { s.vy -= 13 * dt; s.y += s.vy * dt; if (s.y <= 0) { s.y = 0; s.air = false; s.spinOn = false; this.fx.emit(V(x, gy + .1, -this.d), { n: 22, speed: 2.4, up: 1.4, size: .3, colors: [0xffffff, 0xeaf0ff] }); } }
      s.hurt = Math.max(0, s.hurt - dt); g.position.set(x, gy + s.y + .1, -this.d); const back = Math.PI * (1 - this.turn); g.rotation.set(0, back + (s.spinOn ? (s.spin += dt * 9) : 0) - s.vx * .55, 0); if (s.hurt > 0) g.rotation.y += Math.sin((1 - s.hurt) * 6.28) * 2.2; g.quaternion.premultiply(_q.setFromAxisAngle(_x, s.pitch = damp(s.pitch || 0, Math.atan(hy(this.d + .6) - hy(this.d - .6)) / 1.2 + (s.air ? .12 : 0), 9, dt || 1)));
      const crouch = this.playing && !s.air ? .5 : 0; s.lean = damp(s.lean, clamp(s.vx * .4, -.3, .3), 9, dt || .016); const face = 1 - this.turn; g.body.rotation.set(crouch * .32, 0, s.lean * (face > .5 ? 1 : -1)); g.body.position.y = -.1 * crouch; for (const l of [g.lL, g.lR]) { l.rotation.x = -crouch * .9 - .02; l.l.rotation.x = crouch * 1.1; } g.head.rotation.x = -crouch * .3;
      const wave = this.turn > .5; const air = s.air ? 1 : 0; g.aL.rotation.set(-.5 * crouch, 0, -(.45 + air * 1.3 + (b.present && wave ? 0 : 0))); g.aR.rotation.set(-.5 * crouch, 0, .45 + air * 1.3 + (wave ? 1.9 + Math.sin(t * 8 + s.p) * .25 : 0)); if (b.present && wave) { g.aL.rotation.z = b.armL[0]; g.aL.l.rotation.z = b.armL[1] - b.armL[0]; g.aR.rotation.z = b.armR[0]; g.aR.l.rotation.z = b.armR[1] - b.armR[0]; } else { g.aL.l.rotation.z = g.aR.l.rotation.z = 0; } g.scarf.tail.rotation.x = -.12 + (this.v > 1 ? -1.1 + Math.sin(t * 12) * .2 : 0);
      s.trail += this.v * dt; if (s.trail > .55 && !s.air && this.v > 2) { s.trail = 0; this.fx.emit(V(x, gy + .1, -this.d + .9), { n: 3 + Math.min(6, Math.abs(s.vx) * 5 | 0), speed: .9, up: 1.1 + Math.abs(s.vx), size: .24, life: .7, colors: [0xffffff, 0xe6eeff], dir: V(-s.vx * 1.5, 0, 1) }); }
    }
  }
  update(dt, t) {
    const goal = this.playing ? 13.2 * (this.k.every(s => s.hurt > 0) ? .5 : 1) + (this.d > L * .6 ? 1.6 : 0) : 0; this.v = damp(this.v, goal, this.end ? 1.1 : 1.2, dt); this.d += this.v * dt; this.pose(dt, t);
    for (const i of this.items) {
      const r = i.d - this.d; i.o.visible = !i.got && r > -6 && r < 85; if (!i.o.visible) continue; const spin = ['star', 'cane', 'gift'].includes(i.type); if (spin) { i.in.rotation.y = t * 2 + i.d; i.in.position.y = i.off + Math.sin(t * 2.5 + i.d) * .08; } if (i.type === 'peng') i.in.body.rotation.z = Math.sin(t * 5 + i.d) * .12;
      if (!this.playing) continue; for (const s of this.k) {
        const dx = Math.abs(i.lane - s.lane) * HALF; if (Math.abs(r) > .75) continue;
        if (spin) { if (dx < 1.05 && Math.abs(s.y - i.up) < 1.5) { if (!i.got) this.got++; i.got = true; const n = { star: 1, cane: 2, gift: 4 }[i.type], p = i.o.position.clone().add(V(0, 1.1, 0)); this.add(n, s.p); s.combo = (t - (s.last ?? -9) < 1 ? (s.combo || 0) + 1 : 0); s.last = t; this.sfx(i.type === 'gift' ? 'success' : 'star', { up: [0, 2, 4, 7, 9, 12][Math.min(5, s.combo)] - 5, vol: .8 }); this.fx.emit(p, { n: i.type === 'gift' ? 24 : 9, type: 1, colors: [0xffe08a, 0xffffff, PCOL[s.p]], size: .2, speed: 2.4, dir: V(0, 0, -this.v * .7) }); if (n > 1) this.pop(p, '+' + n, s.p); } }     // both skiers score when they reach it together
        else if (i.type === 'ramp') { if (dx < 1.45 && !s.air) { s.vy = 8.6; s.air = true; s.spinOn = true; s.spin = 0; this.sfx('jump'); } } else if (dx < 1.0 && s.y < .75 && s.hurt <= 0) { s.hurt = 1; i.got = i.type !== 'log'; this.sfx('oops'); this.pop(i.o.position.clone().add(V(0, 1.6, 0)), '哎呀!', s.p); this.fx.emit(i.o.position.clone().add(V(0, .6, 0)), { n: 34, speed: 3.4, up: 2, size: .36, colors: [0xffffff, 0xe6eeff], dir: V(0, 0, -5) }); }
      }
    }
    this.ctx.ui.meter(0, clamp(this.d / L, 0, 1), this.playing ? '滑回聖誕村' : '');
    if (this.playing && this.d >= L) { this.playing = false; this.end = t; this.sfx('fanfare'); this.tween(1.2, k => { this.turn = k; }, { delay: 1.5 }); for (let i = 0; i < 9; i++) this.after(.2 + i * .42, () => this.fx.emit(V(cx(this.d) + rand(-5, 5), hy(this.d) + rand(2.5, 6), -this.d + rand(-5, 0)), { n: 32, type: pick([1, 2]), colors: [0xffe08a, 0xff7f8c, 0x8fe3b4, 0x8cc6ff], size: .28, speed: 4.5, life: 1.8 })); const s = this.score[0] + this.score[1], n = this.duo ? 1.25 : 1; this.after(5.4, () => this.ctx.finish({ stars: s > 85 * n ? 3 : s > 40 * n ? 2 : 1, title: '安全滑回村子!', detail: `一路收集了 ${this.got} 個寶物` })); }
    // camera: behind while skiing, in front of the faces before and after
    const m = this.k.reduce((a, s) => a + s.x, 0) / this.k.length, f = this.turn, c = this.camera, asp = clamp(1.33 / c.aspect, 1, 1.7), bx = cx(this.d), px = lerp(lerp(m, bx, .45), m, f), dist = lerp(8.2, this.duo ? 6.6 : 5.6, f) * asp, D = this.d - dist, up = lerp(3.5, 1.9, f);
    const lift = this.k.reduce((a, s) => a + s.y, 0) / this.k.length * .75; this.cp ??= V(px, hy(D) + up, -D); const want = V(px, Math.max(hy(D) + up, ground(px, D) + 1) + lift * (1 - f), -D); this.cp.x = damp(this.cp.x, want.x, 5, dt); this.cp.y = damp(this.cp.y, want.y, 9, dt); this.cp.z = want.z; c.position.copy(this.cp); const la = lerp(5.5, 0, f); c.lookAt(lerp(px, cx(this.d + la), .5), hy(this.d + la) + lerp(.9, 1.35, f), -(this.d + la));
    this.sun.position.set(px - 8, hy(this.d) + 13, -this.d + 5); this.sun.target.position.set(px, hy(this.d), -this.d - 5); this.sk.update(t, c); this.snow.tick(t, c);
  }
  fit(a) { this.camera.aspect = a; this.camera.updateProjectionMatrix(); this.cp = null; }
}
