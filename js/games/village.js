// The snowy village behind the title screen and menu.
import * as T from '../../vendor/three.js';
import { Stage, V, rand, sky, moon, hills, forest, cabin, lamp, snowfall, duskLight, lightString, fairy, glow, at, mesh, sph, group, C, mat, FAIRY, pineGeo, pineMat } from '../world.js';
import { snowman, penguin, reindeer, gift, star5 } from '../models.js';

export function decoratedPine(s = 1, star = true) {
  const g = new T.Group(), m = new T.Mesh(pineGeo(), pineMat()); m.castShadow = m.receiveShadow = true; g.add(m); const pts = [];
  for (let i = 0; i < 90; i++) { const k = i / 90, y = .65 + k * 2.55, r = (1 - k) * 1.02 + .1, a = i * .62; pts.push(V(Math.cos(a) * r, y, Math.sin(a) * r)); }
  const f = fairy(pts, { size: .2 }); g.add(f); if (star) { const st = star5(.24, mat(0xffe08a, { e: .9 }), .06); st.position.y = 3.55; const gl = glow(0xffd873, 1.8, .85); gl.position.y = 3.55; g.add(st, gl); }
  g.tick = f.tick; g.scale.setScalar(s); g.on = f.on; return g;
}
export function backdrop(st, { trees = 46, r0 = 10, r1 = 30, front = false, keep = () => true } = {}) {
  const list = []; let guard = 0;
  while (list.length < trees && guard++ < 2000) { const x = rand(-30, 30), z = rand(-32, front ? 12 : -5), r = Math.hypot(x, z); if (r < r0 || r > r1 + 10 || !keep(x, z) || list.some(q => Math.hypot(q.x - x, q.z - z) < 1.9)) continue; list.push({ x, z, y: rand(-.1, .5) + (r > 14 ? 1.2 : 0), s: rand(.9, 1.9) }); }
  return forest(list);
}
export default class Village extends Stage {
  constructor(ctx) {
    super(ctx); const s = this.scene; s.fog = new T.Fog(0x9b86bd, 18, 80);
    const sk = sky(s, {}); moon(s, [34, 40, -110], 6); duskLight(s, { span: 13, pos: [-10, 12, 9] }); s.add(hills(110, 90, 1.5, 9, 80));
    const home = [[-6.3, -2.6, .55, 0xb9734a, 0x8d3b3f, C.green, 1.05], [5.6, -4.2, -.45, 0xc98f63, 0x3f6d62, C.red, 1.12], [-1.2, -9.5, .1, 0xa9705a, 0x4d5a8f, C.gold, 1.15], [11.8, -9.5, -.6, 0xb9734a, 0x8d3b3f, C.blue, 1.2], [-13, -9, .6, 0xc98f63, 0x5a4a7f, C.red, 1.2]];
    for (const [x, z, ry, wall, roof, door, k] of home) { const h = cabin({ wall, roof, door }); at(h, x, 0, z, k, ry); s.add(h); this.ticks.push(h.tick); }
    const tree = decoratedPine(1.75); tree.position.set(1.1, 0, -2.4); s.add(tree); this.ticks.push(tree.tick);
    const f = backdrop(this, { trees: 60, r0: 13.5 }); s.add(f);
    for (const [x, z] of [[-3.3, .6], [4.6, .9], [-9.6, 1.6]]) { const l = lamp(); at(l, x, 0, z); s.add(l); }
    for (const [a, b] of [[[-9.6, 3.1, 1.6], [-3.3, 2.7, .6]], [[-3.3, 2.7, .6], [1.1, 5.2, -2.4]], [[1.1, 5.2, -2.4], [4.6, 2.7, .9]], [[4.6, 2.7, .9], [11, 3.4, 1.5]]]) { const l = lightString(V(...a), V(...b), .9, 16, { size: .3 }); s.add(l); this.ticks.push(l.tick); }
    const sm = this.sm = snowman(); at(sm, -1.4, 0, .9, .62, .35); const p = this.p = penguin({}); at(p, 3.1, 0, 1.5, .72, -.5); const p2 = this.p2 = penguin({ color: C.green }); at(p2, 2.05, 0, 1.9, .56, -.1); const r = this.r = reindeer(); at(r, -4.9, 0, 1.3, .78, .5); s.add(sm, p, p2, r);
    [[1.9, -1, .5, 0], [.2, -.9, .42, 1], [1.2, -.6, .36, 3], [2.5, -1.4, .4, 2], [-.4, -1.5, .5, 5]].forEach(([x, z, k, w]) => s.add(at(gift(1, .85, 1, w), x, 0, z, k * 1.3, rand(-.5, .5))));
    this.snow = snowfall(800, [36, 20, 30], .9); s.add(this.snow); this.sk = sk;
    this.view = { w: 13.5, h: 8.4, at: V(0, 3.1, 0), dir: V(0, .13, 1) };
  }
  update(dt, t) {
    this.sk.update(t, this.camera); this.snow.tick(t, this.camera); const c = this.camHome;
    this.camera.position.set(c.x + Math.sin(t * .11) * 1.1, c.y + Math.sin(t * .17) * .2, c.z); this.camera.lookAt(this.view.at);
    this.sm.rotation.z = Math.sin(t * 1.3) * .03; this.sm.f.blink(t); [this.p, this.p2].forEach((p, i) => { p.body.rotation.z = Math.sin(t * 2.6 + i * 1.7) * .07; p.position.y = Math.max(0, Math.sin(t * 5.2 + i * 1.7)) * .06; p.f.blink(t + i * 1.4); p.R.rotation.z = .9 + Math.sin(t * 5.2 + i) * .5; }); this.r.f.blink(t + 2); this.r.rotation.z = Math.sin(t * 1.1) * .025;
  }
}
