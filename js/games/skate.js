import * as T from '../../vendor/three.js';
import { Stage, V, rand, pick, clamp, damp, lerp, sky, moon, forest, cabin, lamp, snowfall, duskLight, lightString, glow, blob, at, sph, box, mesh, group, ease, C, PCOL, mat, snowMat, canvasTex, tor } from '../world.js';
import { kid, blades, star5, snowman, penguin, reindeer, gift } from '../models.js';
import { decoratedPine } from './village.js';
const R = 13, LANE = 2.5, POSES = ['up', 'wing', 'one', 'heart'];
export const POSE_NAME = { up: '雙手舉高,轉圈圈!', wing: '雙手張開,像小鳥滑翔!', one: '舉起一隻手,優雅旋轉!', heart: '雙手在頭上比愛心,跳!' };

export default class Skate extends Stage {
  constructor(ctx) {
    super(ctx); const s = this.scene; s.fog = new T.Fog(0x7f7cc4, 22, 80); this.sk = sky(s, { aurora: 1.15, low: 0xe39cb8, mid: 0x5560b4 }); moon(s, [-30, 40, -110], 6); this.sun = duskLight(s, { span: 9, power: 1.4, amb: 1.1, pos: [-6, 13, 8] }); this.camera.fov = 40;
    const scr = canvasTex('scratch', 1024, 1024, (g, w) => { g.fillStyle = '#000'; g.fillRect(0, 0, w, w); g.strokeStyle = '#fff'; for (let i = 0; i < 230; i++) { g.globalAlpha = rand(.05, .3); g.lineWidth = rand(.6, 1.8); g.beginPath(); g.arc(rand(0, w), rand(0, w), rand(60, 500), rand(0, 6), rand(0, 6) + rand(.1, .6)); g.stroke(); } }, { data: true, repeat: [3, 3] });
    const ice = this.ice = new T.Reflector(new T.CircleGeometry(19, 72), { textureWidth: 768, textureHeight: 768, multisample: 2, clipBias: .003, shader: {
      name: 'Ice', uniforms: { color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null }, scr: { value: scr } },
      vertexShader: 'uniform mat4 textureMatrix; varying vec4 u; varying vec2 w; void main(){ u=textureMatrix*vec4(position,1.); w=position.xy/19.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: `uniform sampler2D tDiffuse,scr; varying vec4 u; varying vec2 w; void main(){ vec2 q=u.xy/u.w; vec3 r=vec3(0.); for(int i=-2;i<=2;i++) for(int j=-1;j<=1;j++) r+=texture2D(tDiffuse,q+vec2(float(i)*.0016,float(j)*.0034)).rgb; r/=15.;
        float s=texture2D(scr,w*3.).r; float e=smoothstep(.7,1.,length(w)); vec3 ice=mix(vec3(.36,.55,.80),vec3(.78,.86,.97),e); gl_FragColor=vec4(mix(ice,r,.52*(1.-e*.7))+s*.28,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` } }); ice.rotation.x = -Math.PI / 2; s.add(ice);
    const shore = new T.RingGeometry(17.6, 60, 90, 24).rotateX(-Math.PI / 2), p = shore.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), r = Math.hypot(x, z), a = Math.atan2(z, x), k = T.MathUtils.smoothstep(r, 17.8, 21); p.setY(i, -.12 + k * (.75 + Math.sin(a * 9) * .12) + T.MathUtils.smoothstep(r, 24, 46) * (3 + Math.sin(a * 5) * 1.6)); } shore.computeVertexNormals(); const sh = mesh(shore, snowMat()); sh.castShadow = false; s.add(sh);
    const isl = mesh(new T.SphereGeometry(3.6, 36, 12, 0, 7, 0, 1.2), snowMat(), [0, -1.05, 0], [1, .5, 1]); const tr = decoratedPine(2.35); at(tr, 0, .5, 0); s.add(isl, tr); this.ticks.push(tr.tick); for (let i = 0; i < 9; i++) { const a = i * .7; s.add(at(gift(1, .8, 1, i), Math.cos(a) * 2, .42, Math.sin(a) * 2, .62, a)); } const tg = glow(0xffcf80, 13, .35); tg.position.y = 4; s.add(tg);
    const tl = []; for (let i = 0; i < 90; i++) { const a = rand(0, 6.283), r = rand(25, 44); tl.push({ x: Math.cos(a) * r, z: Math.sin(a) * r, y: .7 + Math.max(0, r - 26) * .13, s: rand(1.1, 2.3) }); } const H = 7; s.add(forest(tl.filter(q => { const a = (Math.atan2(q.z, q.x) + 6.283) % (6.283 / H); return Math.hypot(q.x, q.z) > 31 || Math.abs(a - 3.1416 / H) > .16; })));
    for (let i = 0; i < H; i++) { const a = (i + .5) / H * 6.283, h = cabin({ wall: pick([0xb9734a, 0xc98f63, 0xa9705a]), roof: [0x8d3b3f, 0x3f6d62, 0x4d5a8f][i % 3], door: [C.green, C.red, C.gold][i % 3] }); at(h, Math.cos(a) * 25, .72, Math.sin(a) * 25, 1.45, -a - Math.PI / 2); s.add(h); this.ticks.push(h.tick); }
    const N = 14, lp = Array.from({ length: N }, (_, i) => { const a = i / N * 6.283; return V(Math.cos(a) * 19.4, .3, Math.sin(a) * 19.4); }); lp.forEach((q, i) => { s.add(at(lamp(), q.x, q.y, q.z, 1.05)); const n = lp[(i + 1) % N], l = lightString(q.clone().add(V(0, 2.7, 0)), n.clone().add(V(0, 2.7, 0)), .75, 14, { size: .34 }); s.add(l); this.ticks.push(l.tick); });
    this.crowd = [snowman(), penguin({ color: C.green }), reindeer(), penguin({ color: C.red }), snowman({ hat: 'santa', color: C.green }), penguin({ color: C.gold })].map((o, i) => { const a = i / 6 * 6.283 + .35; at(o, Math.cos(a) * 18.7, .1, Math.sin(a) * 18.7, .95, -a - Math.PI / 2); s.add(o); return o; });
    this.k = (this.duo ? [0, 1] : [0]).map(p => { const g = kid(p, ctx.faces[p].tex); blades(g); const sh = blob(.75, .42); sh.position.y = .015; s.add(g, sh); return { p, g, sh, lane: 0, base: this.duo ? (p ? 1.15 : -1.15) : 0, mv: null, mt: 0, hold: 0, ok: false, L: [-.6, -.5], R: [.6, .5] }; });
    this.stars = []; this.a = 0; this.w = 0; this.time = 70; this.nextStar = 1.5; this.nextPose = 5; this.good = 0; this.snow = snowfall(600, [26, 16, 26], .7); s.add(this.snow); ctx.ui.onPose = p => { if (this.k[p]) this.k[p].tap = true; }; this.view = { w: 6, h: 5, at: V(0, 1.2, 0), dir: V(0, .1, 1) };
  }
  start() { this.playing = true; this.ctx.ui.hint(this.ctx.input.camera ? '左右移動收集星星,看到動作卡就跟著做!' : '按住左右滑動收集星星,看到動作卡就點它!'); }
  onDispose() { this.ctx.ui.pose(null); this.ice.dispose(); }
  at(a, off, y = 0) { return V(Math.cos(a) * (R + off), y, Math.sin(a) * (R + off)); }
  move(s, kind) {
    s.mv = kind; s.mt = 0; this.sfx(kind === 'heart' ? 'jump' : 'spin'); this.add(5, s.p); this.good++; const p = s.g.position.clone().add(V(0, 1.3, 0)); this.pop(p.clone().add(V(0, .9, 0)), pick(['好美!', '太棒了!', '完美!', '漂亮!']), s.p);
    this.fx.emit(p, { n: 34, type: kind === 'heart' ? 3 : 1, colors: kind === 'heart' ? [0xff8fa8, 0xffc2d0] : [0xffe08a, 0xffffff, 0xaee3ff], size: .2, speed: 3, up: 1.6, life: 1.5 });
  }
  fireworks(n = 5) { for (let i = 0; i < n; i++) this.after(.05 + i * .3, () => { const p = this.at(this.a - rand(.9, 1.4), rand(-5, 5), rand(5, 7.5)), c = pick([[0xffe08a, 0xfff4cf], [0xff8fa0, 0xffd0d6], [0x9be8bd, 0xe5ffe9], [0x9ccfff, 0xe3f3ff]]); this.fx.emit(p, { n: 46, colors: c, size: .34, speed: 5, up: .5, g: 1.6, life: 1.6, spread: .05, type: 1 }); }); }
  update(dt, t) {
    this.sk.update(t, this.camera); this.w = damp(this.w, this.playing || this.end ? .30 : .12, 1.2, dt); this.a += this.w * dt; const a = this.a;
    this.crowd.forEach((o, i) => { o.f?.blink(t + i); o.position.y = .1 + Math.abs(Math.sin(t * 4 + i)) * .12; });
    if (this.playing) {
      this.time -= dt; this.ctx.ui.timer(this.time, 70); this.nextStar -= dt; if (this.nextStar < 0 && this.time > 4) { this.nextStar = rand(1.1, 1.8); const ln = this.duo ? pick([-1, 1]) * rand(.2, 1.15) * 1.7 : rand(-1, 1) * LANE * .9; for (let i = 0; i < 3; i++) { const o = group(star5(.24, mat(0xffd257, { r: .3, m: .3, e: .5 }), .08), glow(0xffd257, 1.2, .5)); this.scene.add(o); this.stars.push({ o, a: a + .62 + i * .055, off: ln }); } }
      if (!this.card) { this.nextPose -= dt; if (this.nextPose < 0 && this.time > 6) { let k; do k = pick(POSES); while (k === this.lastPose); this.lastPose = k; this.card = { k, t: 0, d: 5.2 }; this.k.forEach(s => { s.hold = 0; s.ok = false; s.tap = false; }); this.sfx('bell', { vol: .6 }); } }
      else {
        const c = this.card; c.t += dt; for (const s of this.k) { if (s.ok) continue; const b = this.ctx.input.bodies[s.p], m = b.pose === c.k || (c.k === 'up' && b.pose === 'heart') || (c.k === 'heart' && b.pose === 'up' && s.hold > .3); s.hold = clamp(s.hold + (m ? dt / .55 : -dt * .7), 0, 1); if (s.tap || s.hold >= 1) { s.ok = true; s.hold = 1; s.tap = false; this.move(s, c.k); if (this.duo && this.k.every(q => q.ok)) { this.after(.5, () => { this.sfx('success'); this.pop(this.at(a, 0, 3.1), '同步!+5'); this.add(5, 0); this.add(5, 1); }); this.fireworks(4); } } }
        this.ctx.ui.pose(c.k, this.k.map(s => s.hold), 1 - c.t / c.d, POSE_NAME[c.k]); if (c.t > c.d || (this.k.every(s => s.ok) && (c.end = (c.end || 0) + dt) > .7)) { this.card = null; this.nextPose = rand(2.6, 3.8); this.ctx.ui.pose(null); }
      }
      if (this.time <= 0) { this.playing = false; this.end = t; this.card = null; this.ctx.ui.pose(null); this.sfx('fanfare'); this.fireworks(9); const s = this.score[0] + this.score[1], n = this.duo ? 1.9 : 1; this.after(4.6, () => this.ctx.finish({ stars: s > 55 * n ? 3 : s > 25 * n ? 2 : 1, title: this.duo ? '最有默契的冰上搭檔!' : '冰上小舞者!', detail: `完成 ${this.good} 個漂亮動作` })); }
    }
    for (const s of this.k) {
      const b = this.ctx.input.bodies[s.p], g = s.g, reach = this.duo ? 1.5 : LANE, prev = s.lane; s.lane = damp(s.lane, this.end ? 0 : b.steer * reach, 4.5, dt); const vx = (s.lane - prev) / Math.max(dt, .004), off = s.base + s.lane, p = this.at(a, off), stride = Math.sin(t * 2.6 + s.p); g.position.copy(p); let ry = -a, y = 0, L = [-.75 + stride * .16, -.6], Rr = [.75 + stride * .16, .6], legB = 0;
      if (b.present) { L = b.armL; Rr = b.armR; } if (this.end) { L = [-2.5 + Math.sin(t * 7) * .2, -2.7]; Rr = [2.5 + Math.sin(t * 7) * .2, 2.7]; }
      if (s.mv) { s.mt += dt; const D = { up: 1.5, one: 1.7, wing: 2.1, heart: 1.2 }[s.mv], k = s.mt / D, e = ease.inOut(Math.min(1, k)); if (s.mv === 'up') { ry += e * 6.283 * 4; L = [-2.9, -3.05]; Rr = [2.9, 3.05]; } if (s.mv === 'one') { ry += e * 6.283 * 2; L = [-1.5, -1.5]; Rr = [2.9, 3]; legB = Math.sin(k * Math.PI) * .6; } if (s.mv === 'wing') { L = [-1.6, -1.65]; Rr = [1.6, 1.65]; legB = Math.sin(k * Math.PI) * 1.35; } if (s.mv === 'heart') { y = Math.sin(k * Math.PI) * 1.35; ry += e * 6.283; L = [-2.5, -3.7]; Rr = [2.5, 3.7]; } if (Math.random() < dt * 30) this.fx.emit(p.clone().add(V(0, 1 + y, 0)), { n: 1, type: 1, colors: [0xffe08a, 0xffffff], size: .13, speed: 1, life: .9, spread: .6 }); if (k >= 1) s.mv = null; }
      const q = 1 - Math.exp(-dt * 14); for (const [arr, to] of [[s.L, L], [s.R, Rr]]) { arr[0] += (to[0] - arr[0]) * q; arr[1] += (to[1] - arr[1]) * q; } g.aL.rotation.z = s.L[0]; g.aL.l.rotation.z = s.L[1] - s.L[0]; g.aR.rotation.z = s.R[0]; g.aR.l.rotation.z = s.R[1] - s.R[0]; g.aL.rotation.x = g.aR.rotation.x = -.18;
      g.position.y = y + .1; g.rotation.y = ry; g.body.rotation.z = clamp(-vx * .09, -.35, .35) + stride * .05 * (s.mv ? 0 : 1); g.body.rotation.x = legB * .42; g.lL.rotation.x = s.mv ? legB : Math.max(0, stride) * .5; g.lR.rotation.x = s.mv ? 0 : Math.max(0, -stride) * .5; g.lL.l.rotation.x = Math.max(0, stride) * .35; g.lL.rotation.z = -.06; g.lR.rotation.z = .06; g.lR.l.rotation.x = Math.max(0, -stride) * .35; g.scarf.tail.rotation.x = -.5 + Math.sin(t * 5) * .12; s.sh.position.set(p.x, .02, p.z); s.sh.material.opacity = .42 * (1 - y * .4);
      if (Math.random() < dt * 7) this.fx.emit(p.clone().add(V(0, .08, 0)), { n: 2, colors: [0xffffff, 0xd9efff], size: .1, speed: .6, up: .8, life: .5 });
      for (const q of this.stars) if (Math.abs(q.a - a) < .035 && Math.abs(q.off - off) < .72) { q.got = true; this.add(1, s.p); this.sfx('star', { up: (this.cb = (t - (this.lt ?? -9) < .8 ? (this.cb || 0) + 1 : 0)) * 2 - 3, vol: .8 }); this.lt = t; this.fx.emit(q.o.position, { n: 12, type: 1, colors: [0xffe08a, PCOL[s.p]], size: .15, speed: 2 }); }
    }
    for (const q of [...this.stars]) { q.o.position.copy(this.at(q.a, q.off, 1.05 + Math.sin(t * 3 + q.a * 20) * .08)); q.o.rotation.y = t * 2.2; q.o.scale.setScalar(clamp((q.o.position.distanceTo(this.camera.position) - 1.6) / 1.6, .001, 1)); if (q.got || q.a < a - .5) { this.scene.remove(q.o); this.stars.splice(this.stars.indexOf(q), 1); } }
    const asp = clamp(1.33 / this.camera.aspect, 1, 1.75), ahead = ((this.duo ? 7.4 : 6.4) * asp) / R, c = this.at(a + ahead * .9, -.25, 1.75 + Math.sin(t * .3) * .12), lk = this.at(a, 0, 1.32); this.camera.position.copy(c); this.camera.lookAt(lk); const m = this.at(a, 0); this.sun.position.set(m.x - 6, 13, m.z + 8); this.sun.target.position.copy(m); this.snow.tick(t, this.camera);
  }
  fit(a) { this.camera.aspect = a; this.camera.updateProjectionMatrix(); }
}
