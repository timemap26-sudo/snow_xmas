// Shared building blocks: materials, sky, snow, trees, houses, particles.
import * as T from '../vendor/three.js';

export const C = {
  red: 0xd63a45, darkRed: 0xa3202f, green: 0x2f8a5b, pine: 0x2b6b52, cream: 0xfff3dc, gold: 0xf4bd4f, snow: 0xdfe6fa,
  wood: 0x9a6440, darkWood: 0x6b4229, pink: 0xf6a5b0, blue: 0x5b8fd6, ice: 0xa9dcf2, coal: 0x2a2530, orange: 0xf08a3c, purple: 0x8b6cc9,
};
export const PCOL = [0xe0444e, 0x35a06c];         // player 1 red, player 2 green
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
export { V };
export const rand = (a, b) => a + Math.random() * (b - a);
export const pick = a => a[(Math.random() * a.length) | 0];
export const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
export const lerp = (a, b, k) => a + (b - a) * k;
export const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
export const ease = {
  out: k => 1 - (1 - k) ** 3, inOut: k => k < .5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2, lin: k => k,
  back: k => 1 + 2.7 * (k - 1) ** 3 + 1.7 * (k - 1) ** 2,
  bounce: k => { const n = 7.5625, d = 2.75; if (k < 1 / d) return n * k * k; if (k < 2 / d) return n * (k -= 1.5 / d) * k + .75; if (k < 2.5 / d) return n * (k -= 2.25 / d) * k + .9375; return n * (k -= 2.625 / d) * k + .984375; },
};

// ---------- textures ----------
const texCache = {};
export function canvasTex(key, w, h, draw, opt = {}) {
  if (key && texCache[key]) return texCache[key];
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new T.CanvasTexture(c);
  if (!opt.data) t.colorSpace = T.SRGBColorSpace;
  t.anisotropy = 4;
  if (opt.repeat) { t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(...opt.repeat); }
  if (key) texCache[key] = t;
  return t;
}
export const glowTex = () => canvasTex('glow', 128, 128, (g, w) => {
  const r = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
  r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.18, 'rgba(255,255,255,.55)');
  r.addColorStop(.45, 'rgba(255,255,255,.16)'); r.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = r; g.fillRect(0, 0, w, w);
});
const grain = (key, rep, n = 5000) => canvasTex(key, 256, 256, (g, w) => {
  g.fillStyle = '#808080'; g.fillRect(0, 0, w, w);
  for (let i = 0; i < n; i++) {
    const v = 90 + Math.random() * 130 | 0; g.fillStyle = `rgba(${v},${v},${v},.35)`;
    g.beginPath(); g.arc(Math.random() * w, Math.random() * w, rand(.6, 3.2), 0, 7); g.fill();
  }
}, { data: true, repeat: rep });
export const woodTex = (key, base, line, rep = [1, 1], planks = 6) => canvasTex(key, 512, 512, (g, w) => {
  const ph = w / planks;
  for (let i = 0; i < planks; i++) {
    const c = new T.Color(base).offsetHSL(rand(-.008, .008), rand(-.04, .04), rand(-.035, .035));
    g.fillStyle = '#' + c.getHexString(); g.fillRect(0, i * ph, w, ph);
    g.strokeStyle = line; g.globalAlpha = .13; g.lineWidth = 1.5;
    for (let k = 0; k < 9; k++) {
      const y = i * ph + rand(4, ph - 4), a = rand(1, 4), f = rand(.008, .02), o = rand(0, 6);
      g.beginPath(); for (let x = 0; x <= w; x += 12) g.lineTo(x, y + Math.sin(x * f + o) * a); g.stroke();
    }
    g.globalAlpha = .55; g.lineWidth = 3; g.beginPath(); g.moveTo(0, i * ph); g.lineTo(w, i * ph); g.stroke(); g.globalAlpha = 1;
  }
}, { repeat: rep });

// ---------- materials & meshes ----------
const mats = new Map();
export function mat(color, o = {}) {
  const k = color + JSON.stringify(o);
  if (!mats.has(k)) mats.set(k, new T.MeshStandardMaterial({ color, roughness: o.r ?? .78, metalness: o.m ?? 0, emissive: o.e ? color : 0, emissiveIntensity: o.e ?? 0, transparent: (o.a ?? 1) < 1, opacity: o.a ?? 1, side: o.d ? T.DoubleSide : T.FrontSide }));
  return mats.get(k);
}
export const shiny = c => mat(c, { r: .16, m: .55 });
export const gold = () => mat(C.gold, { r: .28, m: .75 });
let _snow;
export const snowMat = () => _snow ||= new T.MeshStandardMaterial({ color: C.snow, roughness: .92, bumpMap: grain('snowgrain', [6, 6]), bumpScale: .9 });
let _ball;
export const ballSnowMat = () => _ball ||= new T.MeshStandardMaterial({ color: 0xf1f4ff, roughness: .95, bumpMap: grain('ballgrain', [2, 1]), bumpScale: 2.2 });

export function mesh(geo, m, p, s, r) {
  const o = new T.Mesh(geo, typeof m === 'number' ? mat(m) : m);
  if (p) o.position.set(...p);
  if (s != null) Array.isArray(s) ? o.scale.set(...s) : o.scale.setScalar(s);
  if (r) o.rotation.set(...r);
  o.castShadow = o.receiveShadow = true;
  return o;
}
export const sph = (r, m, p, s, rot) => mesh(new T.SphereGeometry(r, r > .3 ? 32 : 18, r > .3 ? 24 : 14), m, p, s, rot);
export const cyl = (a, b, h, m, p, r, seg = 28) => mesh(new T.CylinderGeometry(a, b, h, seg), m, p, null, r);
export const cone = (r, h, m, p, rot, seg = 28) => mesh(new T.ConeGeometry(r, h, seg), m, p, null, rot);
export const box = (w, h, d, m, p, r, rad = .06) => mesh(new T.RoundedBoxGeometry(w, h, d, 3, Math.min(rad, w / 2.1, h / 2.1, d / 2.1)), m, p, null, r);
export const cap = (r, l, m, p, rot) => mesh(new T.CapsuleGeometry(r, l, 8, 20), m, p, null, rot);
export const tor = (R, r, m, p, rot, arc) => mesh(new T.TorusGeometry(R, r, 12, 40, arc ?? Math.PI * 2), m, p, null, rot);
export const tube = (pts, r, m, seg = 40) => mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p => V(...p))), seg, r, 10), m);
export function group(...kids) { const g = new T.Group(); g.add(...kids.filter(Boolean)); return g; }
// merge a finished prop's meshes per material: far fewer draw calls
export function bake(g, keep = []) {
  g.updateMatrixWorld(true); const inv = g.matrixWorld.clone().invert(), by = new Map(), gone = [], K = new Set(keep.filter(Boolean));
  (function walk(o) { if (K.has(o)) return; if (o.isMesh && !o.isInstancedMesh) { const k = o.material.uuid + o.castShadow; (by.get(k) || by.set(k, []).get(k)).push(o); } o.children.forEach(walk); })(g);
  for (const list of by.values()) {
    if (list.length < 2) continue;
    const geos = list.map(o => { let q = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone(); for (const n of Object.keys(q.attributes)) if (!['position', 'normal', 'uv'].includes(n)) q.deleteAttribute(n); return q.applyMatrix4(inv.clone().multiply(o.matrixWorld)); });
    const m = new T.Mesh(T.mergeGeometries(geos), list[0].material); m.castShadow = list[0].castShadow; m.receiveShadow = list[0].receiveShadow; g.add(m); gone.push(...list);
  }
  gone.forEach(o => { [...o.children].forEach(c => { if (!gone.includes(c)) g.attach(c); }); o.removeFromParent(); }); return g;
}
export function at(o, x, y, z, s, ry) { o.position.set(x, y, z); if (s) o.scale.setScalar(s); if (ry) o.rotation.y = ry; return o; }

export function glow(color, size, op = .8) {
  const s = new T.Sprite(new T.SpriteMaterial({ map: glowTex(), color, blending: T.AdditiveBlending, transparent: true, depthWrite: false, opacity: op, fog: false, toneMapped: false }));
  s.scale.setScalar(size); return s;
}
export function blob(r, op = .3) {
  const m = new T.Mesh(new T.CircleGeometry(r, 32), new T.MeshBasicMaterial({ map: glowTex(), color: 0x24305e, transparent: true, opacity: op, depthWrite: false }));
  m.rotation.x = -Math.PI / 2; return m;
}

// ---------- sky ----------
export function sky(scene, { top = 0x1a2356, mid = 0x5a5aa6, low = 0xf4b39a, aurora = .6, stars = 420 } = {}) {
  const u = { t: { value: 0 }, a: { value: new T.Color(top) }, b: { value: new T.Color(mid) }, c: { value: new T.Color(low) }, k: { value: aurora } };
  const dome = new T.Mesh(new T.SphereGeometry(180, 40, 24), new T.ShaderMaterial({
    side: T.BackSide, depthWrite: false, fog: false, uniforms: u,
    vertexShader: 'varying vec3 p; void main(){ p=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `varying vec3 p; uniform float t,k; uniform vec3 a,b,c;
      void main(){ float h=max(p.y,0.); vec3 col=mix(c,b,smoothstep(0.,.24,h)); col=mix(col,a,smoothstep(.18,.72,h));
        float x=atan(p.x,-p.z)*3.; float w=sin(x*1.3+t*.10)*.06+sin(x*2.9-t*.07)*.03;
        float band=smoothstep(.0,.05,h-.30-w)*smoothstep(.34,.04,h-.30-w); float ray=.55+.45*sin(x*17.+sin(x*5.+t*.25)*2.);
        col+=k*band*(.35+.65*ray)*mix(vec3(.08,.55,.42),vec3(.38,.20,.62),smoothstep(.3,.62,h-w))*.55;
        gl_FragColor=vec4(col,1.);\n#include <colorspace_fragment>\n
      }` }));
  dome.renderOrder = -10; dome.frustumCulled = false; scene.add(dome);
  const n = stars, pos = new Float32Array(n * 3), ph = new Float32Array(n);
  for (let i = 0; i < n; i++) { const v = V(rand(-1, 1), rand(.16, 1), rand(-1, 1)).normalize().multiplyScalar(170); pos.set([v.x, v.y, v.z], i * 3); ph[i] = Math.random(); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('ph', new T.BufferAttribute(ph, 1));
  const pts = new T.Points(g, new T.ShaderMaterial({
    transparent: true, depthWrite: false, fog: false, blending: T.AdditiveBlending, uniforms: { t: u.t, px: PX },
    vertexShader: 'attribute float ph; uniform float t,px; varying float a; void main(){ a=.35+.65*abs(sin(t*(.4+ph)+ph*40.)); gl_PointSize=(1.6+ph*ph*3.4)*px; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: 'varying float a; void main(){ float d=length(gl_PointCoord-.5); gl_FragColor=vec4(1.,.95,.86,a*smoothstep(.5,.05,d)); }' }));
  pts.frustumCulled = false; scene.add(pts);
  return { dome, pts, update(t, cam) { u.t.value = t; if (cam) { dome.position.copy(cam.position); pts.position.copy(cam.position); } } };
}
export const PX = { value: 1 };     // device pixel ratio × screen height factor, set by the renderer

export function moon(scene, p, s = 7) {
  const m = new T.Mesh(new T.CircleGeometry(s, 48), new T.MeshBasicMaterial({ color: 0xfff3d6, fog: false, toneMapped: false, map: canvasTex('moon', 256, 256, (g, w) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, w); g.fillStyle = 'rgba(214,190,170,.35)'; [[80, 90, 30], [150, 60, 18], [170, 150, 36], [95, 175, 20], [120, 120, 12]].forEach(([x, y, r]) => { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }); }) }));
  m.position.set(...p); const h = glow(0xffe2b0, s * 6, .5); h.position.set(...p).multiplyScalar(1.12); scene.add(h, m); m.lookAt(0, 0, 0); return m;
}

// ---------- falling snow ----------
export function snowfall(n = 700, size = [40, 22, 40], speed = 1) {
  const a = new Float32Array(n * 3), r = new Float32Array(n);
  for (let i = 0; i < n; i++) { a.set([Math.random(), Math.random(), Math.random()], i * 3); r[i] = Math.random(); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(a, 3)); g.setAttribute('r', new T.BufferAttribute(r, 1));
  const u = { t: { value: 0 }, box: { value: V(...size) }, c: { value: V() }, px: PX, sp: { value: speed } };
  const p = new T.Points(g, new T.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: u,
    vertexShader: `attribute float r; uniform float t,px,sp; uniform vec3 box,c; varying float a;
      void main(){ vec3 q=position*box; q.y-=t*sp*(.7+r*.9); q.x+=sin(t*(.3+r*.5)+r*40.)*.9; q.z+=cos(t*.3+r*20.)*.6;
        q=mod(q-c,box)+c-box*.5; vec4 v=viewMatrix*vec4(q,1.); float d=-v.z; a=(.35+.6*r)*smoothstep(.6,3.,d); gl_PointSize=clamp((.05+.075*r)*px*620./max(d,.5),1.,26.*px); gl_Position=projectionMatrix*v; }`,
    fragmentShader: 'varying float a; void main(){ float d=length(gl_PointCoord-.5); gl_FragColor=vec4(1.,1.,1.,a*smoothstep(.5,.12,d)); }' }));
  p.frustumCulled = false; p.renderOrder = 5;
  p.tick = (t, cam) => { u.t.value = t; u.c.value.copy(cam.position); };
  return p;
}

// ---------- fairy lights (one draw call, gently twinkling) ----------
export const FAIRY = [0xffd27a, 0xff6b6b, 0x7fe0a3, 0x7fc4ff, 0xffa6d5];
export function fairy(points, { colors = FAIRY, size = .5, twinkle = 1 } = {}) {
  const n = points.length, pos = new Float32Array(n * 3), col = new Float32Array(n * 3), ph = new Float32Array(n), c = new T.Color();
  points.forEach((p, i) => { pos.set([p.x, p.y, p.z], i * 3); c.set(p.c ?? colors[i % colors.length]); col.set([c.r, c.g, c.b], i * 3); ph[i] = Math.random() * 6.3; });
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('color', new T.BufferAttribute(col, 3)); g.setAttribute('ph', new T.BufferAttribute(ph, 1));
  const u = { t: { value: 0 }, px: PX, s: { value: size }, on: { value: 1 }, tw: { value: twinkle } };
  const o = new T.Points(g, new T.ShaderMaterial({
    transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: u, vertexColors: true,
    vertexShader: 'attribute float ph; uniform float t,px,s,on,tw; varying vec3 c; varying float a; void main(){ c=color; a=on*(1.-tw*.45+tw*.45*sin(t*1.7+ph)); vec4 v=modelViewMatrix*vec4(position,1.); gl_PointSize=min(s*px*900./-v.z,110.*px); gl_Position=projectionMatrix*v; }',
    fragmentShader: 'varying vec3 c; varying float a; void main(){ float d=length(gl_PointCoord-.5)*2.; float core=smoothstep(.24,.1,d), h=pow(max(0.,1.-d),2.6); gl_FragColor=vec4(mix(c,vec3(1.,.97,.9),core*.75)*(core+h*.75)*a,1.);\n#include <colorspace_fragment>\n }' }));
  o.tick = t => { u.t.value = t; }; o.on = u.on; return o;
}
export function lightString(a, b, sag = 1, n = 14, opt) {
  const pts = [], line = [];
  for (let i = 0; i <= n; i++) { const k = i / n, p = V().lerpVectors(a, b, k); p.y -= Math.sin(k * Math.PI) * sag; line.push(p.clone()); p.y -= .07; pts.push(p); }
  const wire = new T.Line(new T.BufferGeometry().setFromPoints(line), new T.LineBasicMaterial({ color: 0x33304a }));
  const f = fairy(pts, opt); const g = group(wire, f); g.tick = f.tick; return g;
}

// ---------- pine trees ----------
const _pine = {};
export function pineGeo(fine = 1) {
  if (_pine[fine]) return _pine[fine];
  const parts = [], paint = (g, c, c2) => {
    g = g.index ? g.toNonIndexed() : g; g.deleteAttribute('uv');
    const n = g.attributes.position.count, a = new Float32Array(n * 3), A = new T.Color(c), B = new T.Color(c2 ?? c), k = new T.Color();
    g.computeBoundingBox(); const { min, max } = g.boundingBox;
    for (let i = 0; i < n; i++) { k.lerpColors(A, B, (g.attributes.position.getY(i) - min.y) / (max.y - min.y || 1)); a.set([k.r, k.g, k.b], i * 3); }
    g.setAttribute('color', new T.BufferAttribute(a, 3)); return g;
  };
  const skirt = (r, h, y, amp, waves, drop) => {
    const g = new T.ConeGeometry(r, h, fine ? 63 : 32, fine ? 6 : 3, true), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const yy = p.getY(i) / h + .5, x = p.getX(i), z = p.getZ(i), an = Math.atan2(z, x), w = 1 - yy, f = 1 + Math.sin(an * waves) * amp * w * w;
      const curve = 1 - .22 * Math.sin(yy * Math.PI);
      p.setXYZ(i, x * f * curve, p.getY(i) + y - Math.sin(an * waves + 1.2) * drop * w * w, z * f * curve);
    }
    g.computeVertexNormals(); return g;
  };
  parts.push(paint(new T.CylinderGeometry(.13, .18, .7, 10).translate(0, .3, 0), 0x6b4229));
  [[1.2, 1.35, 1.05], [.98, 1.25, 1.68], [.74, 1.1, 2.3], [.48, .95, 2.88]].forEach(([r, h, y], i) => {
    parts.push(paint(skirt(r, h, y, .09, 9, .1), 0x1d5546, 0x3c8a68));
    parts.push(paint(skirt(r * .8, h * .8, y + h * .125, .2, 7 - (i > 2), .16), 0xcfdcf8, 0xf2f6ff));
  });
  return _pine[fine] = T.mergeGeometries(parts);
}
let _pineMat;
export const pineMat = () => _pineMat ||= new T.MeshStandardMaterial({ vertexColors: true, roughness: .88, side: T.DoubleSide });
export function forest(list) {                 // [{x,y,z,s}]
  const im = new T.InstancedMesh(pineGeo(0), pineMat(), list.length), d = new T.Object3D();
  list.forEach((p, i) => { d.position.set(p.x, p.y ?? 0, p.z); d.scale.set(p.s, p.s * rand(.92, 1.15), p.s); d.rotation.y = rand(0, 6); d.updateMatrix(); im.setMatrixAt(i, d.matrix); });
  im.castShadow = im.receiveShadow = true; im.frustumCulled = false; return im;
}
export function hills(w = 90, d = 70, amp = 1, flat = 8, seg = 70) {
  const g = new T.PlaneGeometry(w, d, seg, seg); g.rotateX(-Math.PI / 2); const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i), r = Math.hypot(x, z), k = T.MathUtils.smoothstep(r, flat, flat + 16);
    p.setY(i, k * amp * (1.6 + Math.sin(x * .21 + 1) * 1.1 + Math.sin(z * .17 + x * .08) * 1.2) + Math.sin(x * .9) * Math.cos(z * .8) * .035);
  }
  g.computeVertexNormals(); const m = mesh(g, snowMat()); m.castShadow = false; return m;
}

// ---------- lights ----------
export function duskLight(scene, { key = 0xffb98a, power = 1.55, sky: s = 0x8fa4f0, ground = 0xc79fb8, amb = 1.0, pos = [-9, 11, 10], span = 12, size = 2048 } = {}) {
  scene.add(new T.HemisphereLight(s, ground, amb));
  const d = new T.DirectionalLight(key, power); d.position.set(...pos); d.castShadow = true;
  d.shadow.mapSize.set(size, size); Object.assign(d.shadow.camera, { left: -span, right: span, top: span, bottom: -span, near: 1, far: 60 });
  d.shadow.bias = -.0004; d.shadow.normalBias = .04; d.shadow.radius = 4; scene.add(d, d.target); return d;
}

// ---------- houses & props ----------
const winMat = () => mats.get('win') || mats.set('win', new T.MeshBasicMaterial({ toneMapped: false, map: canvasTex('window', 128, 128, (g, w) => { const r = g.createRadialGradient(w / 2, w * .62, 6, w / 2, w / 2, w * .75); r.addColorStop(0, '#fff3c4'); r.addColorStop(.5, '#ffcf70'); r.addColorStop(1, '#f19a3e'); g.fillStyle = r; g.fillRect(0, 0, w, w); }) })).get('win');
export function cabin({ wall = 0xb9734a, roof = 0x8d3b3f, door = C.green, w = 3.2, d = 2.6, h = 1.7 } = {}) {
  const g = new T.Group(), wm = new T.MeshStandardMaterial({ map: woodTex('logs' + wall, wall, '#4a2716', [1, 1], 7), roughness: .85 });
  g.add(box(w, h, d, wm, [0, h / 2, 0], null, .08));
  const rh = 1.35, sl = Math.hypot(d / 2 + .3, rh), an = Math.atan2(rh, d / 2 + .3);
  const gab = new T.Shape(); gab.moveTo(-d / 2, 0); gab.lineTo(d / 2, 0); gab.lineTo(0, rh * .9); gab.closePath();
  g.add(mesh(new T.ExtrudeGeometry(gab, { depth: w - .04, bevelEnabled: false }), wm, [-w / 2 + .02, h, 0], null, [0, Math.PI / 2, 0]));
  for (const s of [-1, 1]) {
    g.add(box(w + .5, .12, sl, roof, [0, h + rh / 2 - .04, s * (d / 4 + .15)], [s * an, 0, 0], .04));
    g.add(box(w + .62, .24, sl + .06, snowMat(), [0, h + rh / 2 + .13, s * (d / 4 + .16)], [s * an, 0, 0], .12));
  }
  for (let i = 0; i < 9; i++) g.add(cone(.05, rand(.18, .42), mat(0xdff2ff, { r: .15 }), [-w / 2 - .1 + i * (w + .2) / 8, h - .2, d / 2 + .36], [Math.PI, 0, 0], 8));
  g.add(box(.45, 1.1, .45, 0x9b5b52, [w * .28, h + 1.15, -.35]), box(.6, .2, .6, snowMat(), [w * .28, h + 1.75, -.35], null, .1));
  const z = d / 2 + .02;
  g.add(box(.72, 1.18, .1, door, [0, .6, z]), sph(.05, gold(), [.24, .6, z + .08]));
  const wr = tor(.2, .07, C.pine, [0, .85, z + .08]); g.add(wr, sph(.05, C.red, [0, .67, z + .14]));
  for (const s of [-1, 1]) {
    const x = s * w * .32;
    g.add(mesh(new T.PlaneGeometry(.62, .66), winMat(), [x, .98, z + .05]));
    g.add(box(.76, .08, .1, C.cream, [x, 1.34, z + .04]), box(.82, .1, .18, C.cream, [x, .62, z + .06]), box(.8, .1, .2, snowMat(), [x, .7, z + .07], null, .05), box(.08, .76, .1, C.cream, [x - .34, .98, z + .04]), box(.08, .76, .1, C.cream, [x + .34, .98, z + .04]), box(.04, .66, .04, C.cream, [x, .98, z + .07]), box(.62, .04, .04, C.cream, [x, .98, z + .07]));
    const gl = glow(0xffa040, 2.3, .4); gl.position.set(x, .95, z + .35); g.add(gl);
  }
  const f = fairy(Array.from({ length: 13 }, (_, i) => V(-w / 2 - .2 + i * (w + .4) / 12, h - .06 - Math.abs(Math.sin(i * 1.05)) * .12, d / 2 + .42)), { size: .2 }); g.add(f);
  bake(g); g.tick = f.tick; return g;
}
export function lamp() {
  const g = group(cyl(.06, .09, 2.3, 0x35334a, [0, 1.15, 0]), cyl(.16, .2, .16, 0x35334a, [0, .08, 0]), box(.34, .42, .34, mat(0xffdf9e, { e: 1.1 }), [0, 2.45, 0], null, .05), cone(.34, .24, 0x35334a, [0, 2.76, 0], null, 4), mesh(new T.SphereGeometry(.26, 18, 10, 0, 7, 0, 1.5), snowMat(), [0, 2.78, 0], [1, .6, 1]));
  const w = tor(.17, .055, C.pine, [0, 1.95, .1]), gl = glow(0xffa848, 3.2, .7); gl.position.y = 2.45; g.add(w, box(.16, .08, .06, C.red, [0, 1.8, .16]), gl); return bake(g);
}

// ---------- the living room (gifts & tree) ----------
export function room(scene) {
  const g = new T.Group(); scene.add(g); scene.background = new T.Color(0x3b2230);
  const wallTex = canvasTex('wall', 512, 512, (c, w) => {
    c.fillStyle = '#7d3a43'; c.fillRect(0, 0, w, w); c.fillStyle = 'rgba(255,214,170,.07)'; for (let i = 0; i < 8; i++) c.fillRect(i * 64, 0, 32, w);
    c.fillStyle = 'rgba(255,221,170,.20)'; for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { const X = x * 64 + 16 + (y % 2) * 32, Y = y * 64 + 32; c.save(); c.translate(X, Y); for (let k = 0; k < 6; k++) { c.rotate(Math.PI / 3); c.fillRect(-1, 0, 2, 11); c.fillRect(-4, 7, 8, 1.6); } c.restore(); }
  }, { repeat: [4, 1.6] });
  const wall = mesh(new T.PlaneGeometry(34, 13), new T.MeshStandardMaterial({ map: wallTex, roughness: .95 }), [0, 6.4, -4.2]); wall.castShadow = false;
  const wain = mesh(new T.PlaneGeometry(34, 2.2), new T.MeshStandardMaterial({ map: woodTex('wain', 0x8a5638, '#3d2012', [1, 9], 6), roughness: .7 }), [0, 1.1, -4.15]); wain.material.map.rotation = Math.PI / 2; wain.material.map.repeat.set(.7, 7);
  const floor = mesh(new T.PlaneGeometry(34, 24), new T.MeshStandardMaterial({ map: woodTex('floor', 0xa8693f, '#4a2716', [3, 3], 8), roughness: .55 }), [0, 0, 5], null, [-Math.PI / 2, 0, 0]);
  g.add(wall, wain, floor, box(34, .16, .16, 0x6b3d26, [0, 2.24, -4.08]), box(34, .3, .14, 0x6b3d26, [0, .15, -4.08]));
  const rug = canvasTex('rug', 512, 512, (c, w) => {
    const ring = (r, f) => { c.fillStyle = f; c.beginPath(); c.arc(w / 2, w / 2, r, 0, 7); c.fill(); };
    ring(256, '#f7ead2'); ring(238, '#b5303c'); ring(196, '#f7ead2'); ring(186, '#2f6f55'); ring(128, '#f7ead2'); ring(118, '#b5303c');
    c.fillStyle = '#f7ead2'; for (let i = 0; i < 20; i++) { c.save(); c.translate(w / 2, w / 2); c.rotate(i * Math.PI / 10); c.beginPath(); c.moveTo(0, -231); c.lineTo(10, -217); c.lineTo(0, -203); c.lineTo(-10, -217); c.fill(); c.restore(); }
  });
  const rg = mesh(new T.CircleGeometry(4.6, 64), new T.MeshStandardMaterial({ map: rug, roughness: 1, transparent: true }), [0, .02, 1.2], null, [-Math.PI / 2, 0, 0]); rg.castShadow = false; g.add(rg);
  // fireplace
  const fp = new T.Group(); fp.position.set(-6.1, 0, -3.5); g.add(fp);
  const br = new T.MeshStandardMaterial({ roughness: .95, map: canvasTex('brick', 256, 256, (c, w) => { c.fillStyle = '#d9b9a4'; c.fillRect(0, 0, w, w); for (let y = 0; y < 8; y++) for (let x = -1; x < 4; x++) { c.fillStyle = pick(['#a5493f', '#b35648', '#9a4038', '#ab5144']); c.beginPath(); c.roundRect(x * 64 + (y % 2) * 32 + 2, y * 32 + 2, 60, 28, 5); c.fill(); } }) });
  fp.add(box(.8, 2.7, 1.3, br, [-1.35, 1.35, 0]), box(.8, 2.7, 1.3, br, [1.35, 1.35, 0]), box(3.5, .8, 1.3, br, [0, 2.65, 0]), box(2.5, 8, .9, br, [0, 7, -.2]), box(4, .24, 1.7, C.darkWood, [0, 3.15, .06]), box(1.95, 2.4, .1, 0x2a1a1c, [0, 1.2, -.4]), box(3.6, .16, 1.9, 0x8f857f, [0, .06, .35]));
  for (let i = 0; i < 3; i++) fp.add(cyl(.12, .12, 1.3, 0x5b3823, [0, .3 + (i > 1) * .2, .1 + (i % 2) * .25], [0, .3 - i * .3, Math.PI / 2]));
  const flames = []; for (let i = 0; i < 7; i++) { const f = glow(i % 2 ? 0xff8a2c : 0xffc24b, 1, .9); f.position.set((i - 3) * .17, .75, .25); fp.add(f); flames.push(f); }
  const fire = new T.PointLight(0xff8a3c, 40, 16, 1.7); fire.position.set(-5.6, 1.5, -1.6); g.add(fire);
  ['#d63a45', '#2f8a5b', '#f0b24a'].forEach((c, i) => { const s = group(cap(.17, .42, new T.Color(c).getHex(), [0, -.35, 0]), cap(.16, .2, new T.Color(c).getHex(), [.13, -.66, 0], [0, 0, 1.35]), cyl(.21, .21, .2, C.cream, [0, -.04, 0])); s.position.set(-1.1 + i * 1.1, 2.95, .86); fp.add(s); });
  [[-1.5, .5], [-.95, .75], [1.45, .6]].forEach(([x, h]) => { const f = glow(0xffcf7a, .8, .9); f.position.set(x, 3.42 + h, .1); fp.add(cyl(.1, .1, h, C.cream, [x, 3.27 + h / 2, .1]), f); flames.push(f); });
  // window with the snowy night outside
  const w = new T.Group(); w.position.set(5.9, 4.3, -4.05); g.add(w);
  w.add(mesh(new T.PlaneGeometry(3.4, 3.6), new T.MeshBasicMaterial({ toneMapped: false, map: canvasTex('nightwin', 512, 512, (c, s) => {
    const gr = c.createLinearGradient(0, 0, 0, s); gr.addColorStop(0, '#1d2a63'); gr.addColorStop(.65, '#6a64ac'); gr.addColorStop(1, '#eeb3a4'); c.fillStyle = gr; c.fillRect(0, 0, s, s);
    c.fillStyle = '#fff4d6'; c.beginPath(); c.arc(370, 110, 38, 0, 7); c.fill();
    c.fillStyle = '#e9efff'; c.beginPath(); c.ellipse(140, 520, 330, 130, 0, 0, 7); c.fill(); c.fillStyle = '#d3ddfa'; c.beginPath(); c.ellipse(430, 540, 280, 130, 0, 0, 7); c.fill();
    for (const [x, y, h] of [[90, 420, 150], [170, 440, 110], [400, 440, 140], [470, 455, 100]]) for (let k = 0; k < 3; k++) { c.fillStyle = k ? '#2f6b5a' : '#275c4e'; c.beginPath(); c.moveTo(x, y - h + k * h * .22); c.lineTo(x - h * (.18 + k * .08), y - h * .55 + k * h * .26); c.lineTo(x + h * (.18 + k * .08), y - h * .55 + k * h * .26); c.fill(); }
    c.fillStyle = '#fff'; for (let i = 0; i < 120; i++) { c.globalAlpha = rand(.3, .95); c.beginPath(); c.arc(rand(0, s), rand(0, s), rand(1, 4), 0, 7); c.fill(); }
  }) })));
  for (const x of [-1.7, 0, 1.7]) w.add(box(x ? .2 : .1, 3.8, .16, C.cream, [x, 0, .06])); for (const y of [-1.8, 0, 1.8]) w.add(box(3.6, y ? .2 : .1, .16, C.cream, [0, y, .06]));
  for (const s of [-1, 1]) { const cu = new T.PlaneGeometry(1.2, 4.6, 24, 1), p = cu.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) * 16) * .09); cu.computeVertexNormals(); w.add(mesh(cu, mat(0x2f6f55, { d: 1, r: .95 }), [s * 2.15, -.1, .22])); }
  w.add(cyl(.06, .06, 5.8, gold(), [0, 2.25, .26], [0, 0, Math.PI / 2]), box(3.9, .16, .5, C.cream, [0, -1.95, .22]), box(3.2, .16, .3, snowMat(), [0, -1.7, .08], null, .08));
  bake(fp); bake(w);
  // garland of lights
  const strings = [lightString(V(-11, 7.4, -3.6), V(-1.2, 7.9, -3.8), 1.1, 22, { size: .42 }), lightString(V(-1.2, 7.9, -3.8), V(11, 7.4, -3.6), 1.1, 24, { size: .42 })]; g.add(...strings);
  const hemi = new T.HemisphereLight(0xffe3c8, 0x8a4a3c, 1.15), key = new T.DirectionalLight(0xffe0b8, 2.1); key.position.set(5, 10, 9); key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048); Object.assign(key.shadow.camera, { left: -10, right: 10, top: 10, bottom: -6, near: 1, far: 34 }); key.shadow.bias = -.0004; key.shadow.normalBias = .04; key.shadow.radius = 5; scene.add(hemi, key);
  return { g, hemi, key, fire, update(t) {
    strings.forEach(s => s.tick(t)); const f = Math.sin(t * 9) * .5 + Math.sin(t * 13.7) * .3 + Math.sin(t * 5.1) * .4;
    fire.intensity = 40 + f * 6;
    flames.forEach((s, i) => { if (i < 7) { const h = 1 + .28 * Math.sin(t * (6 + i) + i * 2); s.scale.set(.75 - Math.abs(i - 3) * .06, 1.35 * h - Math.abs(i - 3) * .16, 1); } else s.scale.setScalar(.75 + .08 * Math.sin(t * 8 + i)); });
  } };
}

// ---------- particles ----------
export class Burst {
  constructor(n = 700) {
    this.n = n; this.i = 0; this.p = Array.from({ length: n }, () => ({ l: 0 }));
    const g = new T.BufferGeometry(); const mk = (k, s) => g.setAttribute(k, new T.BufferAttribute(new Float32Array(n * s), s).setUsage(T.DynamicDrawUsage));
    mk('position', 3); mk('color', 3); mk('dat', 3);
    this.o = new T.Points(g, new T.ShaderMaterial({
      transparent: true, depthWrite: false, vertexColors: true, uniforms: { px: PX },
      vertexShader: 'attribute vec3 dat; uniform float px; varying vec3 c; varying vec3 d; void main(){ c=color; d=dat; vec4 v=modelViewMatrix*vec4(position,1.); gl_PointSize=dat.x>0.?clamp(dat.x*px*900./-v.z,1.,90.*px):0.; gl_Position=projectionMatrix*v; }',
      fragmentShader: `varying vec3 c; varying vec3 d;
        void main(){ vec2 q=(gl_PointCoord-.5)*2.; q.y=-q.y; float ty=floor(d.z+.5), an=d.z<.5?0.:fract(d.y)*0.; float a; float al=min(1.,d.y*2.5);
          if(ty<.5) a=smoothstep(1.,.1,length(q))*.85;
          else if(ty<1.5){ float r=length(q), th=atan(q.x,q.y); float k=.48+.42*pow(abs(cos(th*2.5)),2.2); a=smoothstep(k,k-.12,r); }
          else if(ty<2.5){ float th=d.y*9.; vec2 w=vec2(q.x*cos(th)-q.y*sin(th),(q.x*sin(th)+q.y*cos(th))/max(.25,abs(sin(d.y*13.)))); a=step(abs(w.x),.45)*step(abs(w.y),.6); }
          else { q*=1.25; q.y-=.12; float x=abs(q.x); float k=x*x+pow(q.y*1.05-sqrt(x)*.62,2.); a=smoothstep(.62,.5,k); }
          if(a<.01) discard; gl_FragColor=vec4(c,a*al);\n#include <colorspace_fragment>\n
        }` }));
    this.o.frustumCulled = false; this.o.renderOrder = 6;
  }
  emit(pos, { n = 16, colors = [0xffffff], speed = 2.4, up = 1.2, g = 3, size = .16, life = 1, type = 0, spread = .2, dir } = {}) {
    const c = new T.Color();
    for (let k = 0; k < n; k++) {
      const q = this.p[this.i = (this.i + 1) % this.n], v = V(rand(-1, 1), rand(-1, 1), rand(-1, 1)).normalize().multiplyScalar(rand(.35, 1) * speed);
      c.set(pick(colors));
      Object.assign(q, { l: life * rand(.6, 1.1), L: life, x: pos.x + rand(-spread, spread), y: pos.y + rand(-spread, spread), z: pos.z + rand(-spread, spread), vx: v.x + (dir?.x ?? 0), vy: v.y + up + (dir?.y ?? 0), vz: v.z + (dir?.z ?? 0), g, s: size * rand(.6, 1.3), type, r: c.r, gg: c.g, b: c.b });
    }
  }
  update(dt) {
    const a = this.o.geometry.attributes; dt = Math.min(dt, .05);
    this.p.forEach((q, i) => {
      if (q.l <= 0) { if (a.dat.array[i * 3]) a.dat.array[i * 3] = 0; return; }
      q.l -= dt; q.vy -= q.g * dt; const f = 1 - dt * .9; q.vx *= f; q.vz *= f; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt;
      a.position.setXYZ(i, q.x, q.y, q.z); a.color.setXYZ(i, q.r, q.gg, q.b); a.dat.setXYZ(i, q.l > 0 ? q.s : 0, Math.max(0, q.l / q.L), q.type);
    });
    a.position.needsUpdate = a.color.needsUpdate = a.dat.needsUpdate = true;
  }
}

// ---------- base class for every scene ----------
export class Stage {
  constructor(ctx) {
    this.ctx = ctx; this.scene = new T.Scene(); this.camera = new T.PerspectiveCamera(36, 1.33, .1, 400);
    this.scene.environment = ctx.env; this.scene.environmentIntensity = .32;
    this.view = { w: 12, h: 8, at: V(0, 2.5, 0), dir: V(0, .18, 1) };
    this.tw = []; this.fx = new Burst(); this.scene.add(this.fx.o); this.t = 0; this.ticks = [];
    this.players = ctx.players; this.score = [0, 0];
  }
  get duo() { return this.players === 2; }
  fit(aspect) {
    const c = this.camera, v = this.view; c.aspect = aspect; const k = Math.tan(c.fov * Math.PI / 360);
    const d = Math.max(v.h / 2 / k, v.w / 2 / k / aspect); this.camHome = v.at.clone().addScaledVector(v.dir.clone().normalize(), d);
    c.position.copy(this.camHome); c.lookAt(v.at); c.updateProjectionMatrix(); c.updateMatrixWorld();
  }
  tween(dur, fn, { delay = 0, e = ease.inOut, done } = {}) { const w = { t: -delay, dur, fn, e, done }; this.tw.push(w); return w; }
  after(s, fn) { return this.tween(s, () => {}, { done: fn }); }
  step(dt) {
    this.t += dt;
    for (const w of [...this.tw]) { w.t += dt; if (w.t < 0) continue; const k = Math.min(1, w.t / w.dur); w.fn(w.e(k), k); if (k >= 1) { this.tw.splice(this.tw.indexOf(w), 1); w.done?.(); } }
    this.ticks.forEach(f => f(this.t, dt)); this.update(dt, this.t); this.fx.update(dt);
  }
  update() {}
  // where a hand's screen position meets the plane z = zp
  onPlane(h, zp = 0) {
    const c = this.camera, o = V((h.x * 2 - 1), 1 - h.y * 2, .5).unproject(c).sub(c.position).normalize(), k = (zp - c.position.z) / o.z;
    return c.position.clone().addScaledVector(o, k);
  }
  toScreen(p) { const v = p.clone().project(this.camera); return { x: v.x * .5 + .5, y: .5 - v.y * .5, z: v.z }; }
  add(n, p = 0) { this.score[p] += n; this.ctx.ui.score(p, this.score[p]); }
  pop(pos, text, p = 0) { const s = this.toScreen(pos); this.ctx.ui.pop(s.x, s.y, text, p); }
  sfx(n, o) { this.ctx.audio.sfx(n, o); }
  dispose() { this.scene.traverse(o => { o.geometry?.dispose(); if (o.isInstancedMesh) o.dispose(); o.shadow?.map?.dispose(); }); this.onDispose?.(); }
}
