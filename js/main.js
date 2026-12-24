import * as T from '../vendor/three.js';
import { PX, clamp } from './world.js';
import { drawnFace } from './models.js';
import { Input } from './input.js';
import { Tracker } from './tracker.js';
import { Audio } from './audio.js';
import { I, G, POSE, mitten } from './art.js';

const $ = (q, r = document) => r.querySelector(q), $$ = (q, r = document) => [...r.querySelectorAll(q)];
const GAMES = [
  { id: 'snowman', name: '堆雪人', song: 'jolly', how: [['wave', '左右揮手滾大雪球'], ['grab', '握拳抓起裝扮'], ['drop', '拿到雪人身上']] },
  { id: 'snowball', name: '雪球大戰', song: 'deck', how: [['aim', '用手瞄準躲起來的夥伴'], ['throw', '握拳再張開,丟出雪球'], ['block', '雪球飛過來就伸手擋']] },
  { id: 'gifts', name: '拆禮物', song: 'joy', how: [['grab', '抓住蝴蝶結拉開'], ['wave', '左右揮手撕包裝紙'], ['up', '手往上抬,打開盒蓋']] },
  { id: 'tree', name: '布置聖誕樹', song: 'tannen', how: [['grab', '握拳抓起吊飾'], ['drop', '掛到樹上再張開手'], ['star', '最後放上星星點燈']] },
  { id: 'ski', name: '滑雪', song: 'hark', body: true, how: [['lean', '身體左右移動轉彎'], ['jump', '雙手舉高跳起來'], ['star', '收集星星和禮物']] },
  { id: 'skate', name: '溜冰', song: 'noel', body: true, how: [['lean', '左右移動收集星星'], ['pose', '跟著動作卡擺姿勢'], ['jump', '舉高雙手轉圈圈']] },
  { id: 'fishing', name: '冰上釣魚', song: 'silent', how: [['down', '手往下,放下魚鉤'], ['aim', '碰到魚就會上鉤'], ['up', '手往上拉,釣起來']] },
  { id: 'sleigh', name: '馴鹿車送禮物', song: 'jingle', how: [['wave', '手上下移動駕駛馴鹿車'], ['aim', '飛到發亮的煙囪上方'], ['throw', '握拳丟下禮物']] },
  { id: 'chimney', name: '爬煙囪', song: 'wences', how: [['down', '雙手輪流往下拉,往上爬'], ['wave', '手往左右移,吃點心'], ['block', '小心黑煙灰,會打噴嚏']] },
];
const TOUCH_HOW = {
  snowman: ['手指左右滑,滾大雪球', '按住飄浮的裝扮', '拖到雪人身上'], snowball: ['看準躲起來的夥伴', '點一下丟出雪球', '按住飛來的雪球擋下'], gifts: ['按住蝴蝶結往上拉', '左右滑動撕包裝紙', '往上滑,打開盒蓋'],
  tree: ['按住下方的吊飾', '拖到樹上放開', '最後放上星星點燈'], ski: ['按住左右滑動轉彎', '輕點一下跳起來', '收集星星和禮物'], skate: ['按住左右滑動移動', '出現動作卡就點它', '收集路上的星星'], fishing: ['按住往下拖,放下魚鉤', '碰到魚就會上鉤', '往上拖,釣起來'],
  sleigh: ['按住上下拖曳駕駛', '飛到發亮的煙囪上方', '點一下丟下禮物'], chimney: ['手指一直往下滑,往上爬', '換邊滑,左右移動吃點心', '小心黑煙灰,會打噴嚏'],
};
const store = { get d() { try { return JSON.parse(localStorage.snowxmas || '{}'); } catch { return {}; } }, set(id, s) { try { const d = this.d; d[id] = Math.max(d[id] || 0, s); localStorage.snowxmas = JSON.stringify(d); } catch { } } };
const wait = ms => new Promise(r => setTimeout(r, ms));

// ---------- renderer ----------
const canvas = $('#gl');
let renderer; try { renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); } catch { $('#wipe p').textContent = '這台裝置無法顯示 3D 畫面,請更新瀏覽器再試試。'; throw new Error('no webgl'); }
renderer.toneMapping = T.NeutralToneMapping; renderer.toneMappingExposure = 1.05; renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFShadowMap;
const pm = new T.PMREMGenerator(renderer), env = pm.fromScene(new T.RoomEnvironment(), .04).texture;
let pr = Math.min(devicePixelRatio || 1, 2), stage = null, slow = 0;

const video = $('#cam'), input = new Input(video), audio = new Audio(), tracker = new Tracker(video);
const faces = [0, 1].map(p => { const c = document.createElement('canvas'); c.width = c.height = 160; drawnFace(c.getContext('2d'), 160, p ? '#f3c9a2' : '#f9d8bb'); const tex = new T.CanvasTexture(c); tex.colorSpace = T.SRGBColorSpace; return { c, tex, live: false }; });

// ---------- UI ----------
const ui = {
  show(id) { $$('.screen').forEach(s => s.classList.toggle('on', s.id === id)); this.at = id; },
  score(p, n) { const b = $('#badge' + p); $('b', b).textContent = n; b.classList.remove('bump'); void b.offsetWidth; b.classList.add('bump'); },
  timer(t, d) { const c = $('#clock'), s = Math.max(0, Math.ceil(t)); c.classList.add('on'); c.style.setProperty('--k', clamp(t / d, 0, 1)); if (this.ls !== s) { this.ls = s; $('span', c).textContent = s; c.classList.toggle('low', s <= 10); } },
  meter(p, k, text) { const m = $$('.meter')[p]; m.classList.toggle('on', !!text); m.style.setProperty('--k', k); const e = $('em', m); if (e.textContent !== text) e.textContent = text; },
  hint(t, sec = 4.2, low = false) { const h = $('#hint'); clearTimeout(this.ht); if (!t) return h.classList.remove('on'); h.textContent = t; h.classList.toggle('low', low); h.classList.add('on'); this.ht = setTimeout(() => h.classList.remove('on'), sec * 1000); },
  pop(x, y, text, p) { const e = document.createElement('div'); e.className = 'popup'; e.textContent = text; e.style.cssText = `left:${clamp(x, .08, .92) * 100}%;top:${clamp(y, .14, .95) * 100}%;--c:${p ? '#2c7f5a' : '#c9323f'}`; $('#pops').append(e); setTimeout(() => e.remove(), 1150); },
  banner(text, x) { const e = document.createElement('div'); e.className = 'banner'; e.textContent = text; e.style.left = x * 100 + '%'; $('#banners').append(e); setTimeout(() => e.remove(), 3000); $('#hint').classList.remove('on'); },
  splat(x, y) { const e = document.createElement('div'); e.className = 'splat'; e.style.cssText = `left:${x * 100}%;top:${y * 100}%`; let d = ''; const n = 14; for (let i = 0; i < n; i++) { const a = i / n * 6.283, r = i % 2 ? 26 + Math.random() * 6 : 40 + Math.random() * 9; d += `<circle cx="${50 + Math.cos(a) * r * .62}" cy="${50 + Math.sin(a) * r * .62}" r="${9 + Math.random() * 6}"/><circle cx="${50 + Math.cos(a) * r}" cy="${50 + Math.sin(a) * r}" r="${2 + Math.random() * 4}"/>`; } e.innerHTML = `<svg viewBox="0 0 100 100"><g fill="#dfe8fb" transform="translate(1.500 2.500)">${d}<circle cx="50" cy="50" r="27"/></g><g fill="#fff">${d}<circle cx="50" cy="50" r="27"/></g></svg>`; $('#splats').append(e); setTimeout(() => e.remove(), 2600); },
  pose(kind, holds, left, text) {
    const w = $('#poses'); if (!kind) { w.innerHTML = ''; this.pk = null; return; }
    if (this.pk !== kind) { this.pk = kind; $('#hint').classList.remove('on'); w.innerHTML = holds.map((_, p) => `<button class="pose hit" data-p="${p}" style="--c:${p ? '#2c7f5a' : '#c9323f'}"><span class="ring">${POSE[kind]}</span><span>${text}</span></button>`).join(''); $$('.pose', w).forEach(b => { b.onclick = () => this.onPose?.(+b.dataset.p); }); }
    $$('.pose', w).forEach((b, p) => { b.style.setProperty('--k', holds[p]); b.classList.toggle('ok', holds[p] >= 1); });
  },
  resetHud() { [0, 1].forEach(p => { $('#badge' + p + ' b').textContent = 0; this.meter(p, 0, ''); }); $('#clock').classList.remove('on', 'low'); this.ls = null; $('#pops').innerHTML = $('#banners').innerHTML = $('#splats').innerHTML = ''; this.pose(null); this.hint(''); this.onPose = null; },
};
const ctx = { ui, input, audio, env, faces, get players() { return input.players; }, finish: r => finish(r) };

// ---------- flow ----------
let game = null, usesCam = false, busy = false;
async function wipe(fn, text = '村子正在下雪…') { if (busy) return; busy = true; $('#wipe p').textContent = text; $('#wipe').classList.add('on'); await wait(430); try { await fn(); } finally { busy = false; } await wait(80); $('#wipe').classList.remove('on'); }
async function load(id) {
  const { default: S } = await import(`./games/${id}.js`); stage?.dispose(); renderer.renderLists.dispose(); stage = new S(ctx); size(); stage.step(.016); await document.fonts?.ready; renderer.compile(stage.scene, stage.camera); renderer.render(stage.scene, stage.camera);
}
async function menu() {
  game = null; document.body.classList.remove('ingame'); ui.resetHud(); await load('village'); input.mode = 'hands'; tracker.setMode('hands', input.players); audio.play('wewish'); drawMenu(); ui.show('menu');
}
function drawMenu() {
  const d = store.d, n = GAMES.filter(g => d[g.id]).length; $('#cards').innerHTML = GAMES.map(g => `<button class="game hit" data-id="${g.id}"><span class="pic" style="background-image:url(assets/card-${g.id}.webp)"></span><b>${g.name}</b>${d[g.id] ? I.stamp : ''}</button>`).join('');
  $$('.game').forEach(b => { b.onclick = () => enter(GAMES.find(g => g.id === b.dataset.id)); }); $('#one').setAttribute('aria-checked', input.players === 1); $('#two').setAttribute('aria-checked', input.players === 2);
  $('#menufoot').textContent = n === GAMES.length ? '九個聖誕印章都集滿了,聖誕快樂!' : usesCam ? `把手停在卡片上就能選擇。已收集 ${n} / 9 個聖誕印章` : `已收集 ${n} / 9 個聖誕印章`; document.body.classList.toggle('duo', input.players === 2);
}
function setPlayers(n) { input.players = n; audio.sfx('pop'); tracker.setMode('hands', n); drawMenu(); }
function enter(g, again = false) {
  if (busy) return; audio.sfx('success'); return wipe(async () => {
    game = g; ui.resetHud(); document.body.classList.add('ingame'); audio.play(g.song); input.mode = g.body ? 'body' : 'hands'; input.recenter(); await load(g.id);
    if (again) { ui.show(null); if (usesCam) await Promise.race([tracker.setMode(input.mode, input.players), wait(8000)]); return; }     // they know the rules: straight to the countdown
    const h = $('#howto'), th = TOUCH_HOW[g.id]; $('h2', h).textContent = g.name; $('ol', h).innerHTML = g.how.map(([k, t], i) => `<li>${G[k]}${usesCam ? t : th[i]}</li>`).join('');
    $('.where', h).textContent = input.players === 2 ? (usesCam ? '紅色玩家在左邊,綠色玩家在右邊' : '紅色玩左半邊,綠色玩右半邊') : usesCam ? (g.body ? '退後一點,讓鏡頭看到頭和雙手' : '離鏡頭一個手臂的距離剛剛好') : '';
    ui.show('howto'); const b = $('#play'); b.textContent = '開始!'; if (usesCam) { b.disabled = true; b.textContent = '魔法鏡子準備中…'; Promise.race([tracker.setMode(g.body ? 'body' : 'hands', input.players), wait(25000)]).then(() => { b.disabled = false; b.textContent = '開始!'; }); }
  }).then(() => { if (again && game === g) play(true); });
}
async function play(skip) {
  if (skip !== true && (ui.at !== 'howto' || $('#play').disabled)) return; ui.show(null); if (usesCam && game.body) { input.recenter(); input.calib = true; }
  const st = stage; for (const n of [3, 2, 1]) { $('#count').innerHTML = `<b>${n}</b>`; audio.sfx('tick', { up: 3 - n }); await wait(800); } $('#count').innerHTML = ''; input.calib = false; if (stage === st) { audio.sfx('success'); st.start(); }
}
function finish({ stars, title, detail = '' }) {
  if (!game) return; store.set(game.id, stars); ui.pose(null); ui.hint(''); const r = $('#result'); $('.stars', r).innerHTML = [1, 2, 3].map(i => I.star(i <= stars)).join(''); $$('.stars svg', r).forEach((e, i) => { e.style.animationDelay = .25 + i * .22 + 's'; }); $('h2', r).textContent = title; $('p', r).textContent = detail; const v = $('.versus', r); v.innerHTML = '';
  for (let p = 0; p < input.players; p++) { const s = document.createElement('span'), c = document.createElement('canvas'); c.width = c.height = 96; c.getContext('2d').drawImage(faces[p].c, 0, 0, 96, 96); s.className = 'p' + p; s.append(c, ` ${stage.score[p]} 分`); v.append(s); }
  ui.show('result'); raise.t = 0; for (let i = 0; i < stars; i++) setTimeout(() => audio.sfx('star', { up: i * 4 }), 300 + i * 220);
}
async function photo() {
  ui.show(null); if (usesCam) for (const n of [3, 2, 1]) { $('#count').innerHTML = `<b>${n}</b>`; audio.sfx('tick'); await wait(900); } $('#count').innerHTML = ''; $('#count').classList.add('flash'); audio.sfx('bell');
  const c = $('#card'), g = c.getContext('2d'), W = 1600, H = 1200; renderer.render(stage.scene, stage.camera); const fit = (src, sw, sh, x, y, w, h, mir) => { const k = Math.max(w / sw, h / sh), a = w / k, b = h / k; g.save(); if (mir) { g.translate(x * 2 + w, 0); g.scale(-1, 1); } g.drawImage(src, (sw - a) / 2, (sh - b) / 2, a, b, x, y, w, h); g.restore(); };
  g.fillStyle = '#b52d3a'; g.fillRect(0, 0, W, H); g.fillStyle = '#fff4df'; g.beginPath(); g.roundRect(28, 28, W - 56, H - 56, 46); g.fill(); g.save(); g.beginPath(); g.roundRect(60, 60, W - 120, H - 270, 30); g.clip(); fit(canvas, canvas.width, canvas.height, 60, 60, W - 120, H - 270); g.restore();
  if (usesCam && video.videoWidth) { g.save(); g.translate(1230, 700); g.rotate(.06); g.shadowColor = 'rgba(40,16,50,.45)'; g.shadowBlur = 34; g.shadowOffsetY = 12; g.fillStyle = '#fff'; g.fillRect(-270, -225, 540, 480); g.shadowColor = 'transparent'; fit(video, video.videoWidth, video.videoHeight, -246, -201, 492, 372, true); g.fillStyle = '#4b2a2c'; g.font = '40px Huninn, sans-serif'; g.textAlign = 'center'; g.fillText('聖誕快樂!', 0, 224); g.restore(); }
  g.textAlign = 'left'; g.fillStyle = '#c9323f'; g.font = '96px Christmas, serif'; g.fillText('Merry Christmas', 84, 1092); g.fillStyle = '#2c7f5a'; g.font = '38px Huninn, sans-serif'; g.fillText(`雪花聖誕村 ${game ? game.name : ''} ${new Date().toLocaleDateString('zh-TW')}`, 88, 1142);
  requestAnimationFrame(() => $('#count').classList.remove('flash')); await wait(450); ui.show('photo');
}
function savePhoto() {
  $('#card').toBlob(async b => { const f = new File([b], 'christmas.jpg', { type: 'image/jpeg' }); try { if (navigator.canShare?.({ files: [f] })) return await navigator.share({ files: [f] }); } catch (e) { if (e.name === 'AbortError') return; } const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'christmas.jpg'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 9000); }, 'image/jpeg', .92);
}
async function startCam() {
  const msg = $('#startMsg'); audio.unlock(); $('#goCam').disabled = true; msg.textContent = '請按「允許」使用鏡頭';
  try { await tracker.openCamera(); } catch (e) { $('#goCam').disabled = false; msg.textContent = e.name === 'NotAllowedError' ? '鏡頭沒有開啟。請到「設定」允許 Safari 使用相機,或先用手指玩。' : '找不到可以使用的鏡頭,先用手指玩吧!'; return; }
  document.body.classList.add('cam'); msg.textContent = '魔法鏡子準備中,第一次需要一點時間…'; audio.play('wewish');
  try { await tracker.start(); } catch (e) { console.warn(e); document.body.classList.remove('cam'); tracker.stream.getTracks().forEach(t => t.stop()); $('#goCam').disabled = false; msg.textContent = '這台裝置無法追蹤動作,請用手指玩。'; return; }
  usesCam = input.camera = true; begin();
}
function begin() { try { navigator.wakeLock?.request('screen').catch(() => { }); document.addEventListener('visibilitychange', () => { if (!document.hidden) navigator.wakeLock?.request('screen').catch(() => { }); }); } catch { } audio.play('wewish'); drawMenu(); ui.show('menu'); audio.sfx('success'); }

tracker.onresult = (r, now) => { input.onresult(r, now); if (r.mode === 'body' && tracker.snap) input.bodies.forEach((b, p) => { if (!b.present || !b.face || (p && input.players < 2)) return; const F = faces[p], g = F.c.getContext('2d'), S = tracker.snap, vw = S.width, vh = S.height, k = 1.42, w = b.face.w * k * vw, h = b.face.h * k * vh; g.save(); g.fillStyle = '#f8d3b3'; g.fillRect(0, 0, 160, 160); g.translate(160, 0); g.scale(-1, 1); g.drawImage(S, b.face.x * vw - w / 2, b.face.y * vh - h / 2, w, h, 0, 0, 160, 160); g.restore(); F.tex.needsUpdate = true; F.live = true; }); };

// ---------- cursors + hover-to-press ----------
const curs = new Map();
function cursors(dt) {
  const seen = new Set(), over = new Set();
  for (const h of input.hands) {
    if (h.src !== 'cam') continue; const body = input.mode === 'body'; if (body && ui.at == null) continue; seen.add(h.id); let c = curs.get(h.id);
    if (!c || c.p !== h.player) { c?.e.remove(); const e = document.createElement('div'); e.className = 'cur'; e.innerHTML = `<div class="r"></div><div class="m">${mitten(h.player)}</div>`; $('#cursors').append(e); curs.set(h.id, c = { e, p: h.player, r: $('.r', e) }); }
    const X = h.x * innerWidth, Y = h.y * innerHeight; c.e.style.transform = `translate(${X}px,${Y}px)`; c.e.classList.toggle('grab', h.grab);
    const el = document.elementFromPoint(clamp(X, 1, innerWidth - 2), clamp(Y, 1, innerHeight - 2))?.closest('.hit:not([disabled])'); const need = el?.closest('#hud') ? 1.9 : 1.05;
    if (el && h.el === el && !h.fired) { h.press = (h.press || 0) + dt * (h.grab ? 2 : 1) / need; if (h.press >= 1) { h.fired = true; h.press = 0; el.click(); } } else if (h.el !== el) { h.el = el; h.press = 0; h.fired = false; }
    if (el && !h.fired) over.add(el); c.r.style.setProperty('--k', el ? h.press || 0 : ui.at ? 0 : clamp(h.dwell || 0, 0, 1));
  }
  for (const [id, c] of curs) if (!seen.has(id)) { c.e.remove(); curs.delete(id); }
  $$('.dw').forEach(d => { if (!over.has(d.parentNode)) d.remove(); }); over.forEach(e => { if (!$('.dw', e)) { const d = document.createElement('i'); d.className = 'dw'; e.append(d); } });
}
// result screen: put your hand down once, then hold it up to play again
const raise = { t: 0, low: 0, k: 0, ready: false, text: '' };
function raiseHand(dt) {
  if (ui.at !== 'result' || !input.camera) { Object.assign(raise, { t: 0, low: 0, k: 0, ready: false }); return; }
  const up = input.raised(), el = $('#raise'); raise.t += dt; raise.low = up ? 0 : raise.low + dt; if (raise.t > .9 && raise.low > .35) raise.ready = true;
  const was = raise.k; raise.k = clamp(raise.k + (raise.ready && up ? dt / 1.1 : -dt * 1.6), 0, 1); if (!was && raise.k) audio.sfx('tick');
  const text = !raise.ready && up && raise.t > .9 ? '先把手放下,再舉高一次' : '舉高手,再玩一次!'; if (text !== raise.text) $('span', el).textContent = raise.text = text; el.style.setProperty('--k', raise.k);
  if (raise.k >= 1) { raise.ready = false; raise.k = 0; enter(game, true); }
}
let mirT = 0; const mm = $('#mirmsg');
function mirror(dt) { if (!usesCam) return; mirT = performance.now() / 1000 - input.lastSeen > 2.5 ? mirT + dt : 0; const body = input.mode === 'body'; mm.classList.toggle('on', mirT > 0); if (mirT > 0) mm.textContent = body ? '站到鏡頭前面喔' : '把手舉到鏡頭前'; }

// ---------- loop ----------
function size() { const w = innerWidth, h = innerHeight; renderer.setPixelRatio(pr); renderer.setSize(w, h, false); if (stage) { stage.fit(w / h); PX.value = pr * h / 820 * (36 / stage.camera.fov) * 1.25; } }
addEventListener('resize', size); addEventListener('orientationchange', () => setTimeout(size, 300));
let last = performance.now(), hudFace = 0;
function frame(now) {
  requestAnimationFrame(frame); const raw = (now - last) / 1000, dt = clamp(raw, .001, .05); last = now; if (!stage || busy || app.manual) return;
  input.wrists = ui.at != null; input.update(dt); stage.step(dt); renderer.render(stage.scene, stage.camera); cursors(dt); raiseHand(clamp(raw, .001, .25)); mirror(dt); input.sweep();
  if ((hudFace += dt) > .1) { hudFace = 0; faces.forEach((f, p) => f.hud?.drawImage(f.c, 0, 0, 116, 116)); }
  if (raw < .2 && !app.lock) { slow = slow * .97 + raw * .03; if (slow > .027 && now > app.t0) { pr = Math.max(.85, pr * .84); app.t0 = now + 2500; size(); slow = .016; } }
}
const app = window.__app = { ctx, input, tracker, audio, get stage() { return stage; }, ui, enter: (id) => enter(GAMES.find(g => g.id === id)), play, finish, photo, store, GAMES, T, t0: performance.now() + 6000, renderer, size, set pr(v) { pr = v; size(); }, get pr() { return pr; } };

// ---------- wiring ----------
$('#goCam').innerHTML = I.cam + '用鏡頭玩'; $('#goTouch').innerHTML = I.finger + '用手指玩'; $('#home').innerHTML = I.home; $('#music').innerHTML = I.music; $('#one').innerHTML = I.p1 + '自己玩'; $('#two').innerHTML = I.p2 + '兩人玩'; $('#shoot').innerHTML = I.cam.replace(/#fff/g, '#e98089') + '拍照';
$('#wf').innerHTML = [0, 60, 120, 180, 240, 300].map(a => `<path transform="rotate(${a})" d="M0 0V-42M-10 -36L0 -26 10 -36M-8 -20L0 -12 8 -20" fill="none" stroke="#7f9be0" stroke-width="5" stroke-linecap="round"/>`).join('');
faces.forEach((f, p) => { const c = document.createElement('canvas'); c.width = c.height = 116; $('#badge' + p + ' i').replaceWith(c); f.hud = c.getContext('2d'); });
$('#goCam').onclick = startCam; $('#goTouch').onclick = () => { audio.unlock(); begin(); }; $('#one').onclick = () => setPlayers(1); $('#two').onclick = () => setPlayers(2); $('#play').onclick = play;
$('#home').onclick = $('#back').onclick = () => { audio.sfx('pop'); $('#count').innerHTML = ''; ui.show(null); wipe(menu); }; $('#again').onclick = () => enter(game, true); $('#raise i').innerHTML = POSE.one; $('#shoot').onclick = photo; $('#save').onclick = savePhoto; $('#closePhoto').onclick = () => ui.show('result');
$('#music').onclick = () => { audio.unlock(); $('#music').innerHTML = audio.toggle() ? I.mute : I.music; };
document.addEventListener('gesturestart', e => e.preventDefault()); document.addEventListener('dblclick', e => e.preventDefault()); document.addEventListener('contextmenu', e => e.preventDefault());
await load('village'); requestAnimationFrame(frame); $('#wipe').classList.remove('on'); app.ready = true;
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => { });
