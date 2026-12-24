import * as T from '../../vendor/three.js';
import { Stage, V, rand, clamp, damp, lerp, room, glow, at, sph, box, mesh, group, ease, C, PCOL, mat } from '../world.js';
import { TOYS, WRAPS, ribbonTex, bow, gift } from '../models.js';
import { decoratedPine } from './village.js';
const W = 2.3, H = 1.9;

export default class Gifts extends Stage {
  constructor(ctx) {
    super(ctx); this.room = room(this.scene); const s = this.scene;
    const tr = this.duo ? null : decoratedPine(1.55); if (tr) { s.add(at(tr, 3.9, 0, -2.3)); this.ticks.push(tr.tick); }
    [[4.9, .1, .9, 2], [3.0, -.9, .7, 0], [5.4, -1.4, .8, 4]].forEach(([x, z, k, w]) => !this.duo && s.add(at(gift(1, .8, 1, w), x, 0, z, k, rand(-.4, .4))));
    this.view = { w: this.duo ? 11.4 : 10, h: 7.7, at: V(0, 2.1, 0), dir: V(0, .24, 1) }; this.total = this.duo ? 4 : 5;
    const names = Object.keys(TOYS).sort(() => Math.random() - .5); this.names = names;
    this.b = (this.duo ? [-2.7, 2.7] : [0]).map((x, p) => ({ cx: x, p, n: 0, phase: 'wait', toys: [] })); this.b.forEach(b => this.next(b));
  }
  start() { this.playing = true; this.hintFor(); }
  hintFor() { const b = this.b[0]; this.ctx.ui.hint({ bow: '抓住蝴蝶結,往上拉開!', wrap: '左右揮手,撕開包裝紙!', lid: '兩手往上抬,打開盒蓋!' }[b.phase] || ''); }
  next(b) {
    const k = (b.n * 2 + b.p * 3 + (this.seed ??= (Math.random() * 7) | 0)) % WRAPS.length, [a, bb, kind, r] = WRAPS[k], g = b.g = at(new T.Group(), b.cx, 7, 1), card = mat(0xd9a870), rm = mat(r, { r: .35 });
    const base = box(W, H, W * .82, card, [0, H / 2, 0], null, .04); b.lid = group(box(W * 1.05, .34, W * .87, card, [0, .1, 0], null, .05)); b.lid.position.y = H; g.add(base, b.lid); b.base = base;
    const tex = ribbonTex(a, bb, kind); b.strips = []; const N = 6;
    for (let i = 0; i < N; i++) { const t = tex.clone(); t.repeat.set(1 / N, 1); t.offset.set(i / N, 0); t.wrapS = t.wrapT = T.RepeatWrapping; const m = new T.MeshStandardMaterial({ map: t, roughness: .45 }), w = W * 1.06 / N, s = group(box(w * 1.01, H + .32, .05, m, [0, 0, W * .435], null, .015), box(w * 1.01, .05, W * .88, m, [0, H / 2 + .16, 0], null, .015)); s.position.set((i - (N - 1) / 2) * w, H / 2 + .13, .0); g.add(s); b.strips.push(s); }
    b.rib = group(box(.3, H + .4, .06, rm, [0, H / 2 + .13, W * .47], null, .02), box(W * 1.1, .3, .06, rm, [0, H / 2, W * .47], null, .02), box(.3, .06, W * .94, rm, [0, H + .34, 0], null, .02)); b.bow = bow(r, 1.5); b.bow.position.set(0, H + .3, .3); b.hal = glow(0xffe2a0, 2.6, .4); b.bow.add(b.hal); g.add(b.rib, b.bow); this.scene.add(g); b.k = k; b.colors = [a, bb, r];
    this.tween(.9, q => { g.position.y = 6 * (1 - q); }, { e: ease.bounce, delay: .1, done: () => { b.phase = 'bow'; this.sfx('place'); if (this.playing) this.hintFor(); } }); b.phase = 'drop'; b.swipe = 0; this.ctx.ui.meter(b.p, b.n / this.total, `禮物 ${b.n + 1} / ${this.total}`);
  }
  untie(b) {
    b.phase = 'wrap'; this.sfx('jump'); const bw = b.bow, rb = b.rib, p0 = bw.position.clone(); this.fx.emit(V(b.cx, H + .6, 1.6), { n: 22, type: 1, colors: [0xffe08a, 0xffffff], size: .16 }); b.hal.visible = false;
    this.tween(.7, k => { bw.position.set(p0.x + k * 3 * (b.dir || 1), p0.y + Math.sin(k * 2.4) * 2, 1 + k); bw.rotation.z = k * 7; bw.scale.setScalar(1.5 * (1 - k)); rb.position.y = k * 1.2; rb.position.z = k * 1.6; rb.scale.set(1 + k * .5, 1 - k, 1); rb.rotation.z = k * 1.4; }, { e: ease.out, done: () => { b.g.remove(bw, rb); } }); this.hintFor();
  }
  rip(b, dir) {
    const s = dir > 0 ? b.strips.shift() : b.strips.pop(); if (!s) return; this.scene.attach(s); const p0 = s.position.clone(), r = rand(-1, 1); this.sfx('throw', { vol: .7, up: 6 - b.strips.length }); this.fx.emit(p0.clone().add(V(0, .4, 1)), { n: 14, type: 2, colors: b.colors, size: .2, speed: 2.6, up: 2, life: 1.3 });
    this.tween(.95, k => { s.position.set(p0.x + dir * k * 4.6, p0.y + Math.sin(k * 2.7) * 1.7 - k * k * 3.4, p0.z + k * 1.6); s.rotation.set(k * 3 * r, k * 2, -dir * k * 5); s.scale.set(1, 1 - k * .55, 1); }, { e: ease.lin, done: () => this.scene.remove(s) }); this.add(1, b.p);
    this.tween(.25, k => { b.g.rotation.z = Math.sin(k * Math.PI) * .05 * dir; }); if (!b.strips.length) { b.phase = 'lid'; b.lift = 0; this.hintFor(); }
  }
  open(b) {
    b.phase = 'show'; this.sfx('success'); const lid = b.lid, y0 = lid.position.y; this.tween(.8, k => { lid.position.set(k * 1.9, y0 + Math.sin(k * 2.2) * 2.2, -k * 1.5); lid.rotation.z = -k * 2.4; }, { e: ease.out });
    const name = this.names[(b.n + b.p * 4) % this.names.length], toy = TOYS[name](), piv = group(toy); piv.scale.setScalar(.01); piv.position.set(b.cx, .6, 1); this.scene.add(piv); const beam = glow(0xffe6a8, 6, 0); beam.position.set(b.cx, 2.6, .4); this.scene.add(beam);
    const top = V(b.cx, 2.55, 2.1); this.tween(1.1, k => { piv.position.lerpVectors(V(b.cx, .6, 1), top, k); piv.scale.setScalar(.01 + 1.12 * k); beam.material.opacity = .85 * k; }, { e: ease.back, delay: .25, done: () => { b.toy = piv; this.ctx.ui.banner(name, b.cx / this.view.w + .5); } });
    this.after(.45, () => { this.sfx('fanfare', { vol: .7 }); for (let i = 0; i < 3; i++) this.after(.01 + i * .22, () => this.fx.emit(V(b.cx, 2.4, 1.6), { n: 34, type: [2, 1, 3][i], colors: [0xffe08a, 0xff7f8c, 0x8fe3b4, 0x8cc6ff, 0xffffff], size: .23, speed: 4.4, up: 3, life: 1.9 })); this.add(5, b.p); });
    this.after(3.7, () => {
      b.toy = null; const i = b.n, sx = this.duo ? b.cx + (i - 1.5) * 1.05 : (i - 2) * 1.75, home = V(sx, .02, 2.75), a = piv.position.clone(); const r0 = piv.rotation.y % 6.283;
      this.tween(.8, k => { piv.position.lerpVectors(a, home, k); piv.position.y += Math.sin(k * Math.PI) * .8; piv.scale.setScalar(lerp(1.13, this.duo ? .5 : .62, k)); piv.rotation.y = lerp(r0, 0, k); beam.material.opacity = .85 * (1 - k); b.g.scale.setScalar(Math.max(.001, 1 - k)); }, { done: () => { this.scene.remove(beam, b.g); b.toys.push(piv); this.sfx('pop'); if (++b.n < this.total) this.next(b); else { b.phase = 'done'; this.ctx.ui.meter(b.p, 1, '全部拆完了!'); this.check(); } } });
    });
  }
  check() { if (this.over || !this.b.every(b => b.phase === 'done')) return; this.over = true; this.sfx('fanfare'); for (let i = 0; i < 6; i++) this.after(i * .3 + .01, () => this.fx.emit(V(rand(-4, 4), rand(2.5, 5), 1), { n: 34, type: 2, colors: [0xffe08a, 0xff7f8c, 0x8fe3b4, 0x8cc6ff], size: .22, speed: 3.6, life: 2 })); this.after(3.6, () => this.ctx.finish({ stars: 3, title: '好多好多禮物!', detail: `一起拆開了 ${this.total * this.players} 個驚喜` })); }
  update(dt, t) {
    this.room.update(t);
    for (const b of this.b) {
      b.toys.forEach((o, i) => { o.position.y = .02 + Math.max(0, Math.sin(t * 3 + i * 1.3)) * .07; o.rotation.y = Math.sin(t * .8 + i) * .3; }); if (b.toy) { b.toy.rotation.y += dt * 1.7; b.toy.position.y = 2.55 + Math.sin(t * 2.4) * .08; }
      if (b.phase === 'bow') { b.bow.scale.setScalar(1.5 + .07 * Math.sin(t * 4)); b.hal.material.opacity = .4 + .2 * Math.sin(t * 4); }
      if (!this.playing) continue; const hs = this.ctx.input.hands.filter(h => h.player === b.p); b.cd = Math.max(0, (b.cd || 0) - dt);
      if (b.phase === 'bow') for (const h of hs) {
        const s = this.toScreen(V(b.cx, H + .5, 1.3)), near = Math.hypot((s.x - h.x) * this.camera.aspect, s.y - h.y) < .15; h.hover = near;
        if (h.data.bow === b) { const q = this.onPlane(h, 1.3), o = V(b.cx, H + .3, 1.3), d = V(q.x - o.x, q.y - o.y, 0); if (h.src === 'touch' && !h.grab) { h.data.bow = null; b.bow.position.set(0, H + .3, .3); continue; } b.bow.position.set(clamp(d.x, -1, 1) * .6, H + .3 + clamp(d.y, -.3, 1) * .6, .5); if (d.length() > 1.0) { b.dir = Math.sign(d.x) || 1; h.data.bow = null; h.dwell = 0; this.untie(b); break; } }
        else { h.dwell = near && h.src === 'cam' ? (h.dwell || 0) + dt / .5 : 0; if (near && (h.down || (h.src === 'cam' && (h.grab || h.dwell >= 1)))) { h.data.bow = b; h.dwell = 0; this.sfx('grab'); } }
      }
      else if (b.phase === 'wrap') for (const h of hs) { if (h.src === 'touch' && !h.grab) continue; const q = this.onPlane(h, 2); if (Math.abs(q.x - b.cx) < 2.5 && q.y > -.6 && q.y < 3.6) { h.sw = (h.sw || 0) * Math.exp(-dt * 2) + (h.dx || 0) * this.camera.aspect; if (Math.abs(h.sw) > .13 && !b.cd) { this.rip(b, Math.sign(h.sw)); h.sw = 0; b.cd = .2; break; } } }
      else if (b.phase === 'lid') { for (const h of hs) if ((h.src === 'cam' || h.grab) && h.dy < 0) b.lift += -h.dy; b.lift = Math.max(0, b.lift - dt * .03); b.lid.position.y = H + Math.min(.7, b.lift * 1.4) + Math.sin(t * 18) * .015; b.lid.rotation.z = Math.sin(t * 9) * .03; if (b.lift > .34) this.open(b); }
    }
  }
}
