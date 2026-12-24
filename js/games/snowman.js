import * as T from '../../vendor/three.js';
import { Stage, V, rand, clamp, damp, lerp, sky, moon, hills, cabin, lamp, snowfall, duskLight, lightString, glow, at, sph, group, ease, C, PCOL, ballSnowMat, mat, snowMat, mesh, cyl } from '../world.js';
import { face, topHat, santaHat, scarf, carrot, twig, penguin, gift } from '../models.js';
import { backdrop, decoratedPine } from './village.js';
const R = [1, .74, .55], Y = [.88, 1.94, 2.72];

export default class Snowman extends Stage {
  constructor(ctx) {
    super(ctx); const s = this.scene; s.fog = new T.Fog(0xa48cc0, 18, 70);
    this.sk = sky(s, { low: 0xf6ad9c }); moon(s, [-40, 42, -110], 6); duskLight(s, { span: 10, power: 1.7, pos: [-7, 10, 9] }); s.add(hills(90, 70, 1.3, 9));
    for (const [x, z, ry, k, w] of [[-8.2, -6.5, .5, 1.25, 0xb9734a], [8.6, -7, -.5, 1.3, 0xc98f63]]) { const h = cabin({ wall: w, roof: x < 0 ? 0x8d3b3f : 0x3f6d62 }); s.add(at(h, x, 0, z, k, ry)); this.ticks.push(h.tick); }
    const tr = decoratedPine(1.35); s.add(at(tr, 0, 0, -8)); this.ticks.push(tr.tick); s.add(backdrop(this, { trees: 40, r0: 12.5 }));
    for (const x of [-5.6, 5.6]) s.add(at(lamp(), x, 0, -2.2)); const l = lightString(V(-5.6, 2.9, -2.2), V(5.6, 2.9, -2.2), .7, 24, { size: .34 }); s.add(l); this.ticks.push(l.tick);
    this.pal = penguin({ color: C.gold }); s.add(at(this.pal, this.duo ? 0 : 4.1, 0, -.9, .8, this.duo ? 0 : -.5));
    this.snow = snowfall(700, [30, 18, 26], .8); s.add(this.snow);
    this.view = { w: this.duo ? 12.4 : 10.6, h: 7.2, at: V(0, 2.05, 0), dir: V(0, .2, 1) };
    this.b = (this.duo ? [-3.15, 3.15] : [0]).map((x, p) => this.builder(x, p));
  }
  builder(cx, p) {
    const g = at(new T.Group(), cx, 0, 0); this.scene.add(g); const b = { cx, p, g, k: 0, r: .24, x: 0, on: [], items: [], phase: 'roll', w: this.duo ? 2.7 : 4.2, spin: 0 };
    b.ghost = R.map((r, i) => { const m = sph(r, new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .13, depthWrite: false }), [0, Y[i], 0], [1, i ? 1 : .94, 1]); m.castShadow = false; m.receiveShadow = false; g.add(m); return m; });
    b.halo = glow(0xfff0cc, 3, .35); g.add(b.halo); this.newBall(b); return b;
  }
  newBall(b) { b.ball = sph(1, ballSnowMat(), [b.x, .24, 1.9], .24); b.ball.material = ballSnowMat(); b.r = .24; b.g.add(b.ball); }
  start() { this.playing = true; this.ctx.ui.hint('左右揮揮手,把雪球滾大!'); }
  roll(b, dt) {
    const h = this.ctx.input.nearest(b.p); let tx = b.x;
    if (h && this.playing) { tx = clamp(this.onPlane(h, 1.9).x - b.cx, -b.w, b.w); }
    const nx = damp(b.x, tx, 9, dt), dx = nx - b.x; b.x = nx; const goal = R[b.k];
    if (Math.abs(dx) > .002) {
      b.r = Math.min(goal, b.r + Math.abs(dx) * .066 * (b.k ? .8 : 1)); b.ball.rotateOnWorldAxis(V(0, 0, 1), -dx / b.r); b.spin += Math.abs(dx);
      if (b.spin > .5) { b.spin = 0; this.fx.emit(V(b.cx + b.x - Math.sign(dx) * b.r * .6, .12, 2), { n: 7, speed: 1.1, up: 1, size: .2, life: .7, colors: [0xffffff, 0xe6eeff], dir: V(-Math.sign(dx), 0, 0) }); this.sfx('tick', { vol: .35, up: Math.round((b.r / goal) * 7) }); }
    }
    b.ball.scale.setScalar(b.r); b.ball.position.set(b.x, b.r * .95, 1.9); b.halo.position.set(0, Y[b.k], .3); b.halo.material.opacity = .2 + .12 * Math.sin(this.t * 3); b.ghost.forEach((q, i) => { q.visible = i >= b.k; q.material.opacity = i === b.k ? .24 : .1; });
    this.ctx.ui.meter(b.p, (b.k + b.r / goal) / 3, `雪球 ${b.k + 1} / 3`);
    if (b.r >= goal - 1e-4) this.stack(b);
  }
  stack(b) {
    b.phase = 'hop'; const m = b.ball, from = m.position.clone(), i = b.k, to = V(0, Y[i], 0); this.sfx('jump');
    this.tween(.75, k => { m.position.lerpVectors(from, to, k); m.position.y += Math.sin(k * Math.PI) * 1.6; m.scale.set(R[i], R[i] * (i ? 1 : .94), R[i]); }, { e: ease.inOut, done: () => {
      b.ghost[i].visible = false; this.sfx('success'); this.fx.emit(V(b.cx, Y[i], .8), { n: 26, colors: [0xffffff, 0xffe9a8], type: 1, size: .17, speed: 3 }); this.fx.emit(V(b.cx, Y[i] - R[i] * .8, .5), { n: 16, speed: 1.8, size: .24 });
      this.tween(.35, k => m.scale.set(R[i] * (1 + .12 * Math.sin(k * Math.PI)), R[i] * (i ? 1 : .94) * (1 - .14 * Math.sin(k * Math.PI)), R[i])); this.add(5, b.p);
      if (++b.k < 3) { this.newBall(b); b.phase = 'roll'; } else this.dress(b);
    } });
  }
  dress(b) {
    b.phase = 'dress'; b.halo.visible = false; const col = PCOL[b.p], coal = () => mat(C.coal, { r: .25 });
    const eyes = () => { const f = face(.55, { eye: .11, gap: .34, y: .15 }); const g = group(f); f.position.z = -.5; g.f = f; return g; };
    const btn = () => group(...[[.3, .735], [0, .71], [-.55, .95]].map(([y, z]) => sph(.085, coal(), [0, y, z - .72])));
    const defs = [
      ['紅蘿蔔鼻子', () => carrot(.78), [0, 2.72, .5]], ['笑瞇瞇的臉', eyes, [0, 2.72, .5]], ['圍巾', () => { const s = scarf(.52, col); return s; }, [0, 2.33, 0]],
      [b.p ? '聖誕帽' : '紳士帽', () => b.p ? santaHat(1, col) : topHat(.85), [0, b.p ? 3.02 : 3.16, 0], -.12], ['鈕扣', btn, [0, 1.75, .72]], ['左手', () => twig(-1), [-.62, 2.0, 0]], ['右手', () => twig(1), [.62, 2.0, 0]]];
    const n = defs.length, span = this.duo ? 5.6 : 9.0;
    defs.sort(() => Math.random() - .5).forEach(([name, mk, pos, rz], i) => {
      const o = mk(), off = new T.Box3().setFromObject(o).getCenter(V()), hold = new T.Group(), x = (i / (n - 1) - .5) * span; hold.add(o); hold.position.set(x, .62 + (this.duo ? (i % 2) * .75 : 0), 2.9); hold.scale.setScalar(.01); const gl = glow(0xffe2a0, 1.6, .4); hold.add(gl);
      this.scene.add(hold); hold.position.x += b.cx; const it = { name, o, hold, gl, home: hold.position.clone(), to: V(b.cx + pos[0], pos[1], pos[2]), rz: rz || 0, s: this.duo ? .62 : .8, ph: rand(0, 6), off }; b.items.push(it);
      this.tween(.5, k => { hold.scale.setScalar(it.s * k); }, { delay: i * .08, e: ease.back });
    });
    this.ctx.ui.hint('抓起飄浮的裝扮,幫雪人穿戴!');
  }
  wear(b, it) {
    b.items.splice(b.items.indexOf(it), 1); it.held = null; const f = it.hold.position.clone(), s0 = it.hold.scale.x; it.gl.visible = false; this.sfx('place'); 
    this.tween(.28, k => { it.hold.position.lerpVectors(f, it.to, k); it.hold.scale.setScalar(lerp(s0, 1, k)); it.hold.rotation.set(0, 0, it.rz * k); it.o.position.set(0, 0, 0); }, { done: () => {
      const g = b.g; g.attach(it.hold); if (it.o.f) b.f = it.o.f; b.on.push(it); this.fx.emit(it.to.clone().add(V(0, 0, .5)), { n: 18, type: 1, colors: [0xffe08a, 0xffffff, 0xffa7b5], size: .15 }); this.add(3, b.p); this.pop(it.to, it.name + '!', b.p);
      if (!b.items.length) this.alive(b);
    } });
    this.ctx.ui.meter(b.p, 1 - b.items.length / 7, `裝扮 ${7 - b.items.length} / 7`);
  }
  alive(b) {
    b.phase = 'alive'; b.t = this.t; this.sfx('fanfare'); this.add(10, b.p); for (let i = 0; i < 4; i++) this.after(i * .35 + .01, () => this.fx.emit(V(b.cx + rand(-1, 1), rand(2, 4), .8), { n: 26, type: [1, 3][i % 2], colors: [0xffe08a, 0xff8fa0, 0xffffff, 0x9be8bd], size: .22, speed: 3.4, life: 1.6 }));
    this.ctx.ui.hint('雪人活過來了!'); if (this.b.every(q => q.phase === 'alive') && !this.over) { this.over = true; this.after(5.5, () => this.ctx.finish({ stars: 3, title: this.duo ? '兩個雪人變成好朋友了!' : '雪人跟你說聖誕快樂!' })); }
    else this.ctx.ui.hint('好棒!等等另一位朋友完成雪人');
  }
  update(dt, t) {
    this.sk.update(t, this.camera); this.snow.tick(t, this.camera); this.pal.f.blink(t); this.pal.body.rotation.z = Math.sin(t * 2.4) * .07; this.pal.position.y = this.over ? Math.abs(Math.sin(t * 5)) * .35 : 0;
    for (const b of this.b) {
      if (b.phase === 'roll') this.roll(b, dt);
      if (b.phase === 'dress') {
        for (const it of [...b.items]) {
          const h = it.held; it.o.position.copy(it.off).multiplyScalar(-1); it.hold.rotation.y = h ? 0 : Math.sin(t * .9 + it.ph) * .3;
          if (h && this.ctx.input.hands.includes(h) && (h.grab || h.src === 'cam')) {
            const q = this.onPlane(h, 2.2); it.hold.position.lerp(V(q.x, q.y, 2.2), 1 - Math.exp(-dt * 18)); it.hold.scale.setScalar(damp(it.hold.scale.x, 1, 8, dt)); it.gl.material.opacity = .75; h.carry = true;
            const a = this.toScreen(it.to), asp = this.camera.aspect; if (Math.hypot((a.x - h.x) * asp, a.y - h.y) < .13) { h.data.item = null; h.carry = false; this.wear(b, it); }
          } else { if (h) { h.data.item = null; h.carry = false; it.held = null; } it.hold.position.lerp(V(it.home.x, it.home.y + Math.sin(t * 1.6 + it.ph) * .07, it.home.z), 1 - Math.exp(-dt * 6)); if (it.hold.scale.x > .5) it.hold.scale.setScalar(damp(it.hold.scale.x, it.s, 8, dt)); it.gl.material.opacity = .3 + .1 * Math.sin(t * 2 + it.ph); }
        }
        for (const h of this.ctx.input.hands) if (h.player === b.p && !h.data.item) {
          let best = null, bd = .1; for (const it of b.items) if (!it.held) { const s = this.toScreen(it.hold.position), d = Math.hypot((s.x - h.x) * this.camera.aspect, s.y - h.y); if (d < bd) { bd = d; best = it; } }
          h.hover = !!best; if (best && h.data.over === best) h.dwell = (h.dwell || 0) + dt / .65; else h.dwell = 0; h.data.over = best;
          if (best && (h.down || (h.src === 'cam' && (h.grab || h.dwell >= 1)))) { best.held = h; h.data.item = best; h.dwell = 0; this.sfx('grab'); }
        }
      }
      if (b.phase === 'alive') { const q = t - b.t; b.g.rotation.z = Math.sin(q * 3.6) * .09; b.g.position.y = Math.abs(Math.sin(q * 3.6)) * .22; b.g.rotation.y = Math.sin(q * 1.8) * .45; b.f?.blink(t); }
    }
  }
}
