import * as T from '../../vendor/three.js';
import { Stage, V, rand, pick, clamp, damp, sky, moon, hills, cabin, lamp, snowfall, duskLight, lightString, glow, at, sph, box, mesh, group, ease, C, PCOL, ballSnowMat, snowMat, mat, cyl, bake } from '../world.js';
import { snowman, penguin, reindeer, santa, elf, star5 } from '../models.js';
import { backdrop, decoratedPine } from './village.js';
const KINDS = [['企鵝', 1, () => penguin({ color: C.blue })], ['企鵝', 1, () => penguin({ color: C.red })], ['精靈', 2, elf], ['麋鹿', 2, reindeer], ['聖誕老人', 3, santa], ['黃金聖誕老人', 6, () => santa({ gold: true })]];

export default class Snowball extends Stage {
  constructor(ctx) {
    super(ctx); const s = this.scene; s.fog = new T.Fog(0x8f88c6, 20, 74);
    this.sk = sky(s, { low: 0xf5a9a5, mid: 0x5663b0 }); moon(s, [30, 44, -110], 6); duskLight(s, { span: 13, power: 1.6, pos: [8, 12, 8] }); s.add(hills(100, 80, 1.6, 13));
    for (const [x, z, ry, k, r] of [[-10.5, -11, .5, 1.5, 0x3f6d62], [10.5, -12, -.5, 1.5, 0x8d3b3f]]) { const h = cabin({ roof: r }); s.add(at(h, x, 0, z, k, ry)); this.ticks.push(h.tick); }
    const tr = decoratedPine(2); s.add(at(tr, 0, 0, -13)); this.ticks.push(tr.tick); s.add(backdrop(this, { trees: 44, r0: 16 }));
    const l = lightString(V(-8, 4.4, -7), V(8, 4.4, -7), 1, 30, { size: .4 }); s.add(l, at(lamp(), -8, 0, -7, 1.6), at(lamp(), 8, 0, -7, 1.6)); this.ticks.push(l.tick);
    this.slots = [];
    [[1.3, [-3.9, 0, 3.9], 1.0], [-2.2, [-5, -1.9, 1.9, 5], 1.12], [-5.4, [-5.4, 0, 5.4], 1.35]].forEach(([z, xs, k]) => xs.forEach(x => { this.fort(x, z, k); this.slots.push({ x, z, k, c: null }); }));
    this.snow = snowfall(700, [34, 20, 30], .8); s.add(this.snow); this.balls = []; this.foes = []; this.time = 60; this.next = 0; this.shot = 4; this.hits = 0;
    this.view = { w: 11.6, h: 7.4, at: V(0, 2.1, -1), dir: V(0, .2, 1) };
  }
  fort(x, z, k) {
    const g = new T.Group(); for (let r = 0; r < 2; r++) for (let i = 0; i < 4 - r; i++) g.add(box(.66, .44, .6, snowMat(), [(i - (3 - r) / 2) * .64, .22 + r * .42, 0], [0, rand(-.05, .05), rand(-.03, .03)], .16));
    g.add(sph(.2, ballSnowMat(), [-1.2, .16, .35]), sph(.17, ballSnowMat(), [1.22, .13, .3])); this.scene.add(at(bake(g), x, 0, z + .8, k));
  }
  start() { this.playing = true; this.ctx.ui.hint(this.ctx.input.camera ? '瞄準後握拳再張開,或停一下自動丟雪球!' : '看到夥伴探出頭,就點一下丟雪球!'); }
  spawn() {
    const free = this.slots.filter(s => !s.c); if (!free.length) return; const s = pick(free), r = Math.random(), k = r < .22 ? 0 : r < .44 ? 1 : r < .64 ? 2 : r < .82 ? 3 : r < .95 ? 4 : 5, [name, pts, mk] = KINDS[k], o = mk(); o.scale.setScalar(s.k * .98); at(o, s.x, -2.6, s.z); this.scene.add(o);
    const c = s.c = { s, o, name, pts, t: 0, up: rand(2.6, 4.4) - (k === 5 ? 1.2 : 0), side: 0, state: 'up', ph: rand(0, 6) }; this.foes.push(c); if (k === 5) { const g = glow(0xffdb70, 4, .6); g.position.y = 1; o.add(g); this.sfx('bell', { vol: .5 }); }
  }
  throwAt(h) {
    if (h.cool > 0) return; h.cool = .38; h.dwell = 0; const asp = this.camera.aspect; let best = null, bd = .15;
    for (const c of this.foes) if (c.state === 'up' && c.o.position.y > -1) { const s = this.toScreen(c.o.position.clone().add(V(0, 1.15 * c.s.k, .3))), d = Math.hypot((s.x - h.x) * asp, s.y - h.y); if (d < bd) { bd = d; best = c; } }
    let to; if (best) to = best.o.position.clone().add(V(0, 1.1 * best.s.k, .3)); else { to = this.onPlane(h, -6); if (to.y < .1) to = this.onPlane(h, 0); to.y = Math.max(.1, to.y); }
    const from = this.onPlane({ x: clamp(h.x * .5 + (this.duo ? h.player * .5 : .25), .1, .9), y: 1.08 }, this.camera.position.z - 3), m = sph(.24, ballSnowMat()); m.position.copy(from); this.scene.add(m); this.sfx('throw', { vol: .55 }); this.balls.push({ m, from, to, t: 0, d: .5, c: best, p: h.player });
  }
  hit(c, p) {
    c.state = 'hit'; const at0 = c.o.position.clone().add(V(0, 1.2 * c.s.k, .5)); this.hits++; this.add(c.pts, p); this.pop(at0, '+' + c.pts, p); this.sfx('hit', { up: c.pts > 3 ? 7 : 0 }); this.fx.emit(at0, { n: 30, speed: 3, up: 1.4, size: .32, colors: [0xffffff, 0xe3ecff] }); this.fx.emit(at0, { n: c.pts * 4 + 5, type: 1, size: .2, colors: [0xffe08a, PCOL[p]], speed: 3 });
    const caps = group(mesh(new T.SphereGeometry(.42, 20, 10, 0, 7, 0, 1.4), snowMat(), [0, 1.72, .02], [1, .6, 1]), sph(.12, ballSnowMat(), [.2, 1.35, .42], [1, .8, .5]), sph(.15, ballSnowMat(), [-.18, .9, .5], [1, .8, .5])); c.o.add(caps);
    this.tween(.9, k => { c.o.rotation.y = k * 9; c.o.position.y = Math.sin(k * Math.PI) * .35 - Math.max(0, k - .55) * 6.5; }, { e: ease.lin, done: () => this.gone(c) });
  }
  gone(c) { this.scene.remove(c.o); c.s.c = null; this.foes.splice(this.foes.indexOf(c), 1); }
  incoming() {
    const c = pick(this.foes.filter(f => f.state === 'up' && f.o.position.y > -.1)); if (!c) return; const m = sph(.26, ballSnowMat()), from = c.o.position.clone().add(V(.4, 1.5, .4)), g = glow(0xffffff, 1.2, .35); m.add(g); m.position.copy(from); this.scene.add(m);
    const sx = this.duo ? pick([rand(.16, .36), rand(.64, .84)]) : rand(.25, .75), sy = rand(.32, .6), to = this.onPlane({ x: sx, y: sy }, this.camera.position.z - 1.7); this.balls.push({ m, from, to, t: 0, d: 1.9, foe: true, sx, sy }); c.wave = this.t;
  }
  update(dt, t) {
    this.sk.update(t, this.camera); this.snow.tick(t, this.camera);
    if (this.playing) {
      this.time -= dt; this.ctx.ui.timer(this.time, 60); this.next -= dt; if (this.next < 0 && this.time > 1.5) { this.spawn(); this.next = rand(.45, 1) * (this.time < 20 ? .7 : 1); if (this.foes.length < 3) this.next = .25; }
      this.shot -= dt; if (this.shot < 0 && this.time > 4) { this.incoming(); this.shot = rand(3.4, 5.2); }
      if (this.time <= 0) { this.playing = false; const s = this.score[0] + this.score[1], n = this.duo ? 1.5 : 1; this.sfx('fanfare'); this.after(1.3, () => this.ctx.finish({ stars: s > 38 * n ? 3 : s > 18 * n ? 2 : 1, title: this.duo ? (this.score[0] === this.score[1] ? '平手!再來一場?' : `${this.score[0] > this.score[1] ? '紅隊' : '綠隊'}是雪球大王!`) : '神準雪球手!', detail: `一共打中 ${this.hits} 次` })); }
      for (const h of this.ctx.input.hands) {
        h.cool = Math.max(0, (h.cool || 0) - dt); const asp = this.camera.aspect;
        h.hover = this.foes.some(c => { if (c.state !== 'up' || c.o.position.y < -.8) return false; const s = this.toScreen(c.o.position.clone().add(V(0, 1.15 * c.s.k, .3))); return Math.hypot((s.x - h.x) * asp, s.y - h.y) < .12; });
        if (h.src === 'cam') { h.pk = Math.max((h.pk || 0) * Math.exp(-dt * 5), h.speed); h.dwell = h.hover && !h.cool ? (h.dwell || 0) + dt / .55 : 0; if (h.up || h.dwell >= 1 || (h.pk > 2 && h.speed < h.pk * .4)) { if (h.pk > 2) h.pk = 0; this.throwAt(h); } }
        else if (h.down) this.throwAt(h);
      }
    }
    for (const c of [...this.foes]) {
      if (c.state === 'hit') continue; c.t += dt; const vis = clamp(Math.min(c.t / .35, (c.up - c.t) / .35), 0, 1); c.o.position.y = -2.6 * c.s.k * (1 - ease.out(vis)) + .2 * c.s.k + Math.abs(Math.sin(t * 3 + c.ph)) * .1; c.o.rotation.z = Math.sin(t * 2.6 + c.ph) * .07; c.o.f?.blink(t + c.ph); if (c.o.R) c.o.R.rotation.z = .5 + (t - (c.wave ?? -9) < .5 ? 2 : .3 + Math.sin(t * 7) * .3); if (c.t > c.up) this.gone(c);
    }
    for (const b of [...this.balls]) {
      b.t += dt / b.d; const k = Math.min(1, b.t); if (b.c && b.c.state === 'up') b.to.copy(b.c.o.position).add(V(0, 1.1 * b.c.s.k, .3)); b.m.position.lerpVectors(b.from, b.to, b.foe ? k ** 1.25 : k); b.m.position.y += Math.sin(k * Math.PI) * (b.foe ? 1.1 : .9); b.m.rotation.x += dt * 9;
      const end = () => { this.scene.remove(b.m); this.balls.splice(this.balls.indexOf(b), 1); };
      if (b.foe && k > .5) { const s = this.toScreen(b.m.position), h = this.ctx.input.hands.find(q => Math.hypot((s.x - q.x) * this.camera.aspect, s.y - q.y) < .13 && (q.src === 'cam' || q.grab)); if (h) { this.add(2, h.player); this.pop(b.m.position, '擋住了 +2', h.player); this.sfx('star'); this.fx.emit(b.m.position, { n: 26, speed: 2, size: .12, colors: [0xffffff] }); this.fx.emit(b.m.position, { n: 10, type: 1, size: .07, colors: [0xffe08a], speed: 1.6 }); end(); continue; } }
      if (k >= 1) { if (b.foe) { this.ctx.ui.splat(b.sx, b.sy); this.sfx('oops', { vol: .6 }); } else if (b.c && b.c.state === 'up') this.hit(b.c, b.p); else { this.fx.emit(b.to, { n: 14, speed: 1.6, size: .24 }); this.sfx('tick', { vol: .4 }); } end(); }
    }
  }
}
