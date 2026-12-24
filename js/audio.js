// Pre-rendered carols and soft bell/harp effects. No microphone, no live synthesis, no noise-based sounds.
const SFX = ['pop', 'grab', 'place', 'star', 'tick', 'throw', 'hit', 'oops', 'jump', 'splash', 'spin', 'bell', 'success', 'fanfare'];
const KEY = { wewish: -5, jolly: 5, deck: 5, joy: 2, tannen: 5, jingle: 5, noel: 0, silent: 0, hark: 5, wences: 5 };   // semitones: effects always match the song's key
const url = n => new URL(`../audio/${n}.mp3`, import.meta.url).href;
export class Audio {
  constructor() { this.buf = {}; this.muted = false; this.last = {}; this.live = 0; }
  unlock() {
    if (this.ac) { this.ac.resume(); return; }
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch { }
    const AC = window.AudioContext || window.webkitAudioContext, ac = this.ac = new AC({ latencyHint: 'balanced' });
    this.master = ac.createGain(); const lim = ac.createDynamicsCompressor(); Object.entries({ threshold: -4, knee: 4, ratio: 12, attack: .003, release: .2 }).forEach(([k, v]) => { lim[k].value = v; });
    this.master.connect(lim).connect(ac.destination); this.music = ac.createGain(); this.fx = ac.createGain(); this.music.gain.value = .62; this.fx.gain.value = .3; this.music.connect(this.master); this.fx.connect(this.master);
    ac.resume(); SFX.forEach(n => this.load('sfx-' + n));
    const wake = () => { if (!document.hidden && ac.state !== 'running') ac.resume(); }; document.addEventListener('visibilitychange', () => { document.hidden ? ac.suspend() : ac.resume(); }); addEventListener('pointerdown', wake); ac.onstatechange = () => setTimeout(wake, 300);
  }
  load(n) { return this.buf[n] ||= fetch(url(n)).then(r => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); }).then(a => this.ac.decodeAudioData(a)).then(b => (this.buf[n].b = b)).catch(e => { console.warn('audio', n, e.message); delete this.buf[n]; }); }
  async play(name) {
    if (!this.ac || this.song === name) return; this.song = name; const b = await this.load(name); if (this.song !== name || !b) return;
    const ac = this.ac, t = ac.currentTime, old = this.cur; if (old) { old.g.gain.cancelScheduledValues(t); old.g.gain.setValueAtTime(old.g.gain.value, t); old.g.gain.linearRampToValueAtTime(0, t + 1.1); old.s.stop(t + 1.2); if (old.name !== name) delete this.buf[old.name]; }
    const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = b; s.loop = true; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(1, t + (old ? 1.4 : .5)); s.connect(g).connect(this.music); s.start(t + .02); this.cur = { s, g, name };
  }
  duck(sec = 2.2) { if (!this.ac) return; const p = this.music.gain, t = this.ac.currentTime; p.cancelScheduledValues(t); p.setTargetAtTime(.3, t, .12); p.setTargetAtTime(.62, t + sec, .6); }
  sfx(n, { vol = 1, up = 0 } = {}) {
    const b = this.buf['sfx-' + n]?.b; if (!b || this.muted || this.live > 9) return; const now = this.ac.currentTime; if (now - (this.last[n] ?? -1) < .055) return; this.last[n] = now;
    const s = this.ac.createBufferSource(), g = this.ac.createGain(); let k = KEY[this.song] ?? 0; if (k > 4) k -= 12; if (n === 'fanfare') this.duck();
    s.buffer = b; s.playbackRate.value = 2 ** ((k + up) / 12); g.gain.value = vol; s.connect(g).connect(this.fx); this.live++; s.onended = () => { this.live--; }; s.start();
  }
  toggle() { this.muted = !this.muted; if (this.ac) this.master.gain.setTargetAtTime(this.muted ? 0 : 1, this.ac.currentTime, .08); return this.muted; }
}
