import * as T from '../../vendor/three.js';
import { Stage, V, rand, pick, clamp, damp, lerp, sky, moon, forest, cabin, lamp, snowfall, duskLight, glow, at, sph, mesh, group, box, C, PCOL, mat, snowMat, cone } from '../world.js';
import { sleigh, flyDeer, gift, star5, snowman } from '../models.js';
import { decoratedPine } from './village.js';
const SPEED = 5.2, LEN = 440;

export default class Sleigh extends Stage {
  constructor(ctx) {
    super(ctx); const s = this.scene; s.fog = new T.Fog(0x5a5a9e, 26, 80); this.sk = sky(s, { top: 0x101a4c, mid: 0x3d4796, low: 0xc98bb4, aurora: 1.2, stars: 600 }); this.sun = duskLight(s, { span: 13, power: 1.35, amb: .95, key: 0xffd2a8, pos: [-6, 14, 12] });
    this.moonG = new T.Group(); s.add(this.moonG); moon(this.moonG, [14, 24, -120], 15);
    const g = new T.PlaneGeometry(LEN + 60, 60, 260, 24).rotateX(-Math.PI / 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); p.setY(i, Math.sin(x * .4) * .08 + (z < -6 ? (-z - 6) * .1 * (1 + Math.sin(x * .13) * .5) : 0)); } g.computeVertexNormals(); const gr = mesh(g, snowMat(), [LEN / 2, 0, -14]); gr.castShadow = false; s.add(gr);
    for (let c = -1; c < LEN / 34 + 1; c++) { const l = []; for (let i = 0; i < 22; i++) { const z = rand(-34, -4.5); l.push({ x: c * 34 + rand(0, 34), z, y: z < -20 ? (-z - 20) * .1 : 0, s: rand(.9, 1.8) }); } const f = forest(l); f.frustumCulled = true; f.computeBoundingSphere(); s.add(f); }
    const kinds = [[0xb9734a, 0x8d3b3f, C.green], [0xc98f63, 0x3f6d62, C.red], [0xa9705a, 0x4d5a8f, C.gold], [0xc98f63, 0x5a4a7f, C.blue]].map(([wall, roof, door]) => { const h = cabin({ wall, roof, door }); this.ticks.push(h.tick); return h; }), tree = decoratedPine(1.25), lm = lamp(), sm = snowman(); this.ticks.push(tree.tick);
    this.houses = []; for (let x = 11, i = 0; x < LEN - 30; x += rand(6.4, 8.6), i++) {
      const k = rand(1, 1.2), h = at(kinds[i % 4].clone(), x, 0, rand(-.5, .1), k); s.add(h); const m = V(x + .9 * k, 3.62 * k, h.position.z - .35 * k), mark = group(glow(0xffd873, 2.4, .7), (() => { const a = group(cone(.24, .34, mat(0xffd257, { e: .6 }), [0, .05, 0], [Math.PI, 0, 0]), box(.16, .32, .16, mat(0xffd257, { e: .6 }), [0, .34, 0], null, .03)); a.position.y = .55; return a; })()); mark.position.copy(m); s.add(mark); this.houses.push({ x, m, mark, h, got: [false, false] });
      const e = pick([tree, lm, sm]).clone(); at(e, x + 3.6, 0, rand(-.6, .6), e.scale.x * (i % 2 ? .8 : .7)); s.add(e);
    }
    const puff = mat(0xc9cdf2, { a: .82, r: 1 }); for (let x = 0; x < LEN; x += rand(9, 16)) { const c = group(...Array.from({ length: 4 }, (_, i) => sph(rand(.7, 1.2), puff, [i * 1.05, rand(-.15, .3), 0], [1.2, .62, .7]))); c.traverse(o => { o.castShadow = false; }); s.add(at(c, x, rand(7.4, 11), rand(-13, -6), rand(.8, 1.5))); }
    this.stars = []; for (let x = 18; x < LEN - 40; x += rand(10, 15)) { const y = rand(5.6, 8.2), a = rand(-.9, .9), sg = mat(0xffd257, { r: .3, m: .3, e: .5 }); for (let i = 0; i < 4; i++) { const o = group(star5(.24, sg, .08), glow(0xffd257, 1.1, .45)); o.position.set(x + i * 1.15, y + Math.sin(i * .9) * a, 0); s.add(o); this.stars.push(o); } }
    this.k = (this.duo ? [0, 1] : [0]).map(p => {
      const g = new T.Group(), sl = sleigh(p); g.add(sl); const deer = (this.duo ? [2.7] : [2.7, 4.6]).map((x, i, A) => { const d = flyDeer(i === A.length - 1); d.position.set(x, .35, i ? 0 : .05); d.scale.setScalar(.82); g.add(d); return d; });
      for (const z of [-.2, .2]) g.add(new T.Line(new T.BufferGeometry().setFromPoints([V(.85, 1.02, z), V(2.4, .75, z), ...deer.map(d => V(d.position.x + .5, .72, z * .8))]), new T.LineBasicMaterial({ color: 0xf4bd4f })));
      g.scale.setScalar(this.duo ? .82 : .95); s.add(g); return { p, g, sl, deer, base: this.duo ? (p ? 1.6 : -4.4) : -2.4, x: 0, y: 6.6, vy: 0, cool: 0, tr: 0 };
    });
    this.d = -3; this.v = SPEED * .6; this.time = 65; this.gifts = []; this.sent = 0; this.snow = snowfall(700, [32, 18, 24], .8); s.add(this.snow); this.view = { w: 13, h: 9.8, at: V(0, 4.75, 0), dir: V(0, .06, 1) };
  }
  start() { this.playing = true; this.ctx.ui.hint(this.ctx.input.camera ? '手上下移動飛行,到煙囪上方握拳丟禮物!' : '上下拖曳飛行,到煙囪上方點一下丟禮物!', 5, true); }
  drop(k) {
    if (k.cool > 0) return; k.cool = .55; const from = k.g.position.clone().add(V(-.5, -.3, .1)), o = gift(.5, .46, .5, (Math.random() * 7) | 0); o.position.copy(from); this.scene.add(o); this.sfx('throw', { vol: .6 });
    const h = this.houses.filter(q => !q.got[k.p] && q.m.x - from.x > -1.3 && q.m.x - from.x < 3.7).sort((a, b) => Math.abs(a.m.x - from.x - .9) - Math.abs(b.m.x - from.x - .9))[0]; if (h) h.got[k.p] = true;
    this.gifts.push({ o, from, to: h ? h.m.clone() : V(from.x + 1.9, .1, .9), h, p: k.p, t: 0, d: .45 + (from.y - (h ? h.m.y : 0)) * .09 });
  }
  land(g) {
    if (!g.h) { this.fx.emit(g.to, { n: 16, speed: 1.6, size: .24 }); this.sfx('tick', { vol: .4 }); return; }
    this.scene.remove(g.o); this.sent++; this.add(3, g.p); this.pop(g.to.clone().add(V(0, .9, 0)), '送到了 +3', g.p); this.sfx('success'); this.fx.emit(g.to, { n: 26, type: 3, colors: [0xff8fa8, 0xffc2d0], size: .24, speed: 2, up: 2.6, life: 1.5 }); this.fx.emit(g.to, { n: 16, type: 1, colors: [0xffe08a, 0xffffff], size: .2, speed: 2.6, up: 2 }); if (g.h.got.slice(0, this.players).every(Boolean)) g.h.mark.visible = false; const h = g.h.h, s0 = h.scale.x; this.tween(.5, k => { h.scale.set(s0 * (1 + .05 * Math.sin(k * 6.28)), s0 * (1 - .06 * Math.sin(k * 6.28)), s0); }, { done: () => h.scale.setScalar(s0) });
  }
  update(dt, t) {
    this.v = damp(this.v, this.playing ? SPEED : this.end ? SPEED * 1.3 : 1.6, 1.4, dt); this.d += this.v * dt; const c = this.camera, h0 = this.camHome; c.position.set(this.d + h0.x, h0.y + Math.sin(t * .5) * .1, h0.z); c.updateMatrixWorld(); this.moonG.position.x = this.d; this.sun.position.x = this.d - 6; this.sun.target.position.x = this.d; this.sk.update(t, c); this.snow.tick(t, c);
    if (this.playing) { this.time -= dt; this.ctx.ui.timer(this.time, 65); if (this.time <= 0) { this.playing = false; this.end = t; this.sfx('fanfare'); const n = this.duo ? 1.7 : 1; for (let i = 0; i < 7; i++) this.after(.2 + i * .5, () => this.fx.emit(V(this.d + rand(-5, 5), rand(5, 9), -1), { n: 34, type: 1, colors: pick([[0xffe08a, 0xffffff], [0xff8fa0, 0xffd0d6], [0x9ccfff, 0xffffff]]), size: .28, speed: 4, up: .5, g: 1.5, life: 1.7 })); this.after(4.8, () => this.ctx.finish({ stars: this.sent >= 20 * n ? 3 : this.sent >= 9 * n ? 2 : 1, title: '每個家都收到禮物了!', detail: `一共送出 ${this.sent} 份聖誕禮物` })); } }
    for (const k of this.k) {
      k.cool = Math.max(0, k.cool - dt); const h = this.playing && this.ctx.input.nearest(k.p); let ty = 6.6 + Math.sin(t * .9 + k.p) * .4, tx = 0; if (h) { const q = this.onPlane(h, 0); ty = clamp(q.y - .3, 4.95, 8.5); tx = clamp(((h.x - (this.duo ? k.p * .5 + .25 : .5)) * (this.duo ? 6 : 5)), -1.8, 1.8); } if (this.end) { ty = 7 + (t - this.end) * .6; tx = (t - this.end) * 1.1; }
      const py = k.y; k.y = damp(k.y, ty, 5, dt); k.x = damp(k.x, tx, 3.5, dt); k.vy = damp(k.vy, (k.y - py) / Math.max(dt, .004), 8, dt); k.g.position.set(this.d + k.base + k.x, k.y + Math.sin(t * 2.2 + k.p) * .1, 0); k.g.rotation.z = clamp(k.vy * .07, -.35, .35) + Math.sin(t * 1.7) * .02; k.deer.forEach((d, i) => { d.run(t + i * .25); d.position.y = .35 + Math.sin(t * 4.5 + i * 1.3) * .08; }); k.sl.st.f.blink(t);
      if (this.playing) for (const q of this.ctx.input.hands) if (q.player === k.p) { if (q.down || (q.src === 'cam' && q.vy > 1.5 && !q.fl)) { q.fl = true; this.drop(k); } if (q.vy < .4) q.fl = false; }
      k.tr -= dt; if (k.tr < 0) { k.tr = .045; this.fx.emit(k.g.position.clone().add(V(-1.3, -.1, rand(-.3, .3))), { n: 1, type: Math.random() < .4 ? 1 : 0, colors: [0xffe08a, 0xfff4cf, 0xbfe0ff], size: .16, speed: .4, up: -.1, g: .5, life: 1.5 }); }
      for (const o of this.stars) if (o.visible && !o.by?.[k.p] && Math.abs(o.position.x - k.g.position.x - 1.2) < 1.7 * k.g.scale.x + .3 && Math.abs(o.position.y - k.g.position.y - .5) < .95) { (o.by ??= [])[k.p] = true; o.visible = this.duo && !(o.by[0] && o.by[1]); o.scale.setScalar(.72); this.add(1, k.p);     // one sleigh flies ahead, so each star waits for both
        this.sfx('star', { up: (this.cb = (t - (this.lt ?? -9) < .8 ? (this.cb || 0) + 1 : 0)) * 2 - 3, vol: .8 }); this.lt = t; this.fx.emit(o.position, { n: 10, type: 1, colors: [0xffe08a, PCOL[k.p]], size: .17, speed: 2, dir: V(3, 0, 0) }); }
    }
    this.stars.forEach((o, i) => { if (o.visible) o.rotation.y = t * 2 + i * .4; }); this.houses.forEach((h, i) => { if (h.mark.visible) { h.mark.children[1].position.y = .55 + Math.abs(Math.sin(t * 3 + i)) * .28; h.mark.children[0].material.opacity = .5 + .25 * Math.sin(t * 4 + i); } });
    for (const g of [...this.gifts]) { if (g.done) continue; g.t += dt / g.d; const q = Math.min(1, g.t); g.o.position.set(lerp(g.from.x, g.to.x, q), lerp(g.from.y, g.to.y, q * q), lerp(g.from.z, g.to.z, q)); g.o.rotation.z = q * 5 * (g.h ? 1 : .0); g.o.scale.setScalar(g.h && q > .85 ? 1 - (q - .85) * 4 : 1); if (q >= 1) { g.done = true; this.land(g); } }
  }
}
