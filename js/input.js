// Turns camera landmarks and touches into the same two things every game uses:
//   hands  – cursors with position, speed and "grab"
//   bodies – one per player: steer (-1..1), arms, pose
import { clamp } from './world.js';
const D = (a, b, r) => Math.hypot((a[0] - b[0]) * r, a[1] - b[1]);
let nid = 1;
const mkBody = p => ({ player: p, steer: 0, raw: 0, up: false, jump: false, pose: null, present: false, seen: -9, neutral: null, armL: [-.5, 0], armR: [.5, 0], face: null, touch: null });

export class Input {
  constructor(video) {
    this.video = video; this.hands = []; this.bodies = [mkBody(0), mkBody(1)]; this.players = 1; this.keys = new Set(); this.camera = false; this.now = 0; this.lastSeen = 0;
    addEventListener('pointerdown', e => this.ptr(e, 'd'), { passive: false }); addEventListener('pointermove', e => this.ptr(e, 'm')); addEventListener('pointerup', e => this.ptr(e, 'u')); addEventListener('pointercancel', e => this.ptr(e, 'u'));
    addEventListener('keydown', e => { this.keys.add(e.code); }); addEventListener('keyup', e => this.keys.delete(e.code)); addEventListener('blur', () => this.keys.clear());
  }
  zone(x) { return this.players === 2 && x > .5 ? 1 : 0; }
  ptr(e, k) {
    const x = e.clientX / innerWidth, y = e.clientY / innerHeight, id = 'p' + e.pointerId; let h = this.hands.find(q => q.id === id);
    if (k === 'd') {
      if (e.target.closest?.('button,a,.hit')) return;
      if (!h) this.hands.push(h = this.mk(id, 'touch', x, y)); h.player = this.zone(x); h.grab = true; h.t0 = performance.now(); h.x0 = x; h.y0 = y; h.x = h.tx = x; h.y = h.ty = y;
    } else if (k === 'm') { if (!h && e.pointerType === 'mouse') this.hands.push(h = this.mk(id, 'touch', x, y)); if (h) { h.tx = x; h.ty = y; if (!h.grab) h.player = this.zone(x); } }
    else if (h) { if (h.grab && this.mode === 'body') { const b = this.bodies[h.player], dt = performance.now() - h.t0; if (dt < 450 && (h.y0 - y > .08 || (dt < 220 && Math.hypot(x - h.x0, y - h.y0) < .02))) b.tap = true; } h.grab = false; h.gone = e.pointerType !== 'mouse'; }
  }
  mk(id, src, x, y) { return { id, src, x, y, tx: x, ty: y, vx: 0, vy: 0, speed: 0, grab: false, prev: false, down: false, up: false, still: 0, age: 0, player: this.zone(x), data: {} }; }

  onresult(r, now) { (r.mode === 'hands' ? this.gotHands : this.gotBodies).call(this, r.list, now / 1000); }
  gotHands(list, now) {
    const ar = (this.video.videoWidth || 4) / (this.video.videoHeight || 3), free = this.hands.filter(h => h.src === 'cam'), used = new Set();
    for (const l of list) {
      const size = Math.max(.02, D(l[0], l[9], ar)), cx = (l[0][0] + l[5][0] + l[17][0] + l[9][0]) / 4, cy = (l[0][1] + l[5][1] + l[17][1] + l[9][1]) / 4;
      if (size < .045) continue;                                   // someone far behind the players
      const x = clamp((.5 - cx) * 1.28 + .5, -.03, 1.03), y = clamp((cy - .5) * 1.5 + .47, -.03, 1.03);
      const pinch = D(l[4], l[8], ar) / size, curl = [8, 12, 16, 20].reduce((s, i) => s + D(l[i], l[0], ar), 0) / 4 / size;
      let h = null, bd = .28; for (const q of free) if (!used.has(q)) { const d = Math.hypot(q.tx - x, q.ty - y); if (d < bd) { bd = d; h = q; } }
      if (!h) { this.hands.push(h = this.mk('c' + nid++, 'cam', x, y)); }
      used.add(h); h.tx = x; h.ty = y; h.seen = now; h.lm = l;
      const want = h.want ? (pinch < .52 || curl < 1.38) : (pinch < .34 || curl < 1.18);      // hysteresis keeps the grip steady
      if (want === h.want) h.cnt = (h.cnt || 0) + 1; else { h.want = want; h.cnt = 1; }
      if (h.cnt >= 2) h.grab = want; this.lastSeen = now;
    }
  }
  gotBodies(list, now) {
    const ar = (this.video.videoWidth || 4) / (this.video.videoHeight || 3);
    let P = list.map(l => ({ l, x: 1 - l[0][0], w: Math.abs(l[11][0] - l[12][0]) })).filter(p => p.w > .05).sort((a, b) => b.w - a.w).slice(0, this.players).sort((a, b) => a.x - b.x);
    const slots = this.players === 1 ? [0] : P.length === 2 ? [0, 1] : P.length ? [Math.abs(P[0].x - (this.bodies[0].hx ?? .25)) < Math.abs(P[0].x - (this.bodies[1].hx ?? .75)) ? 0 : 1] : [];
    P.forEach((p, i) => {
      const b = this.bodies[slots[i]]; if (!b) return; const l = p.l; b.present = true; b.seen = this.lastSeen = now; b.hx = p.x;
      const sw = Math.max(.06, D(l[11], l[12], ar)); b.neutral ??= p.x; if (this.calib) b.neutral += (p.x - b.neutral) * .25;
      const tilt = Math.atan2(l[8][1] - l[7][1], (l[7][0] - l[8][0]) * ar || 1e-3);              // head tilt adds a little
      b.raw = clamp((p.x - b.neutral) * ar / sw * 1.25 + clamp(-tilt, -.6, .6) * .55, -1, 1);
      // image left shoulder(11)/right shoulder(12): mirrored so the avatar behaves like a reflection
      const arm = (s, e, w) => { const vis = l[e][2] > .3, up = [-(l[e][0] - l[s][0]) * ar, l[e][1] - l[s][1]], lo = [-(l[w][0] - l[e][0]) * ar, l[w][1] - l[e][1]]; return vis ? [Math.atan2(up[0], up[1]), l[w][2] > .3 ? Math.atan2(lo[0], lo[1]) : Math.atan2(up[0], up[1])] : null; };
      b.armL = arm(11, 13, 15) || b.armL; b.armR = arm(12, 14, 16) || b.armR;
      const ny = l[0][1], sy = (l[11][1] + l[12][1]) / 2, w = [l[15], l[16]], hi = w.map(q => q[2] > .3 && q[1] < ny + sw * .1), out = [[15, 11], [16, 12]].map(([a, s]) => l[a][2] > .3 && Math.abs(l[a][0] - l[s][0]) * ar > sw * .75 && Math.abs(l[a][1] - sy) < sw * .62);
      const together = Math.hypot((w[0][0] - w[1][0]) * ar, w[0][1] - w[1][1]) < sw * .62;
      b.pose = hi[0] && hi[1] ? (together ? 'heart' : 'up') : out[0] && out[1] ? 'wing' : hi[0] !== hi[1] ? 'one' : null;
      b.up = hi[0] && hi[1];
      if (this.wrists) w.forEach((q, k) => {                       // on menus the wrists become cursors, scaled to the player's own reach
        const dy = (q[1] - sy) / sw; if (q[2] < .4 || dy > 1.5) return; const two = this.players === 2, mid = (l[11][0] + l[12][0]) / 2;
        const x = clamp((two ? .27 + b.player * .46 : .5) - (q[0] - mid) * ar / sw * (two ? .13 : .2), -.03, 1.03), y = clamp(.42 + dy * .26, -.03, 1.03), id = `w${b.player}${k}`;
        let h = this.hands.find(o => o.id === id); if (!h) this.hands.push(h = this.mk(id, 'cam', x, y)); h.tx = x; h.ty = y; h.seen = now; h.player = b.player;
      });
      // face crop box (video pixels, 0..1), used for the avatar and score badges
      const fw = Math.max(sw * .62, D(l[7], l[8], ar) * 1.35) , f = { x: l[0][0], y: l[0][1] - fw * .04, w: fw / ar, h: fw }; const o = b.face; b.face = o ? { x: f.x, y: f.y, w: o.w + (f.w - o.w) * .2, h: o.h + (f.h - o.h) * .2 } : f;
    });
  }
  recenter() { this.bodies.forEach(b => { b.neutral = null; b.tap = false; }); }

  update(dt) {
    this.now = performance.now() / 1000; const k = 1 - Math.exp(-dt * 20);
    for (const h of this.hands) {
      if (h.src === 'cam' && this.now - h.seen > .45) { h.gone = true; h.grab = false; }
      const px = h.x, py = h.y; if (h.src === 'cam') { const d = Math.hypot(h.tx - h.x, h.ty - h.y), q = 1 - Math.exp(-dt * (7 + Math.min(1, d * 9) * 22)); h.x += (h.tx - h.x) * q; h.y += (h.ty - h.y) * q; } else { h.x = h.tx; h.y = h.ty; }
      const vx = (h.x - px) / Math.max(dt, .008), vy = (h.y - py) / Math.max(dt, .008); h.vx += (vx - h.vx) * k; h.vy += (vy - h.vy) * k; h.speed = Math.hypot(h.vx, h.vy); h.dx = h.x - px; h.dy = h.y - py;
      h.still = h.speed < .16 ? h.still + dt : 0; h.age += dt; h.down = h.grab && !h.prev; h.up = !h.grab && h.prev; h.prev = h.grab;
    }
    for (const b of this.bodies) {
      let s = null; const t = this.hands.find(h => h.src === 'touch' && h.grab && h.player === b.player);
      if (t) { const w = this.players === 2 ? .5 : 1; s = clamp(((t.x - b.player * .5 * (this.players - 1)) / w - .5) * 2.6, -1, 1); }
      const K = b.player === 0 ? ['ArrowLeft', 'ArrowRight', 'ArrowUp'] : ['KeyA', 'KeyD', 'KeyW'], kx = this.keys.has(K[1]) - this.keys.has(K[0]); if (kx) s = kx;
      if (this.now - b.seen > 1) { b.present = false; b.raw *= 1 - Math.min(1, dt * 2); b.up = false; b.pose = null; }
      const goal = s ?? (b.present ? b.raw : b.steer * .985); b.steer += (goal - b.steer) * (1 - Math.exp(-dt * 9));
      const up = b.up || this.keys.has(K[2]); b.jump = (up && !b.wasUp) || !!b.tap; b.tap = false; b.wasUp = up; b.manual = s != null;
    }
  }
  // a hand held up high: used on the result screen to play again
  raised() {
    if (this.mode === 'body') return this.bodies.some(b => b.present && b.player < this.players && ['one', 'up', 'heart'].includes(b.pose));
    return this.hands.some(h => h.src === 'cam' && !h.gone && !h.grab && h.y < .36 && h.speed < .8 && (!h.lm || h.lm[12][1] < h.lm[0][1]));
  }
  sweep() { this.hands = this.hands.filter(h => !h.gone); }       // after the frame, so games still see the release
  // the hand a one-handed game follows: a touching finger, then a camera hand, then a hovering mouse.
  // It only swaps to the player's other hand once the current one rests.
  nearest(p) {
    const L = this.hands.filter(h => h.player === p && !h.gone), rank = h => h.src === 'cam' ? 1 : h.grab ? 2 : 0, top = Math.max(-1, ...L.map(rank)), C = L.filter(h => rank(h) === top); this.fav ??= [];
    let f = C.includes(this.fav[p]) ? this.fav[p] : C[0]; if (f && f.still > .5) { const o = C.find(h => h !== f && h.speed > .6); if (o) f = o; } return this.fav[p] = f;
  }
}
