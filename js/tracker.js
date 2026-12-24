// Camera + hand/body tracking. Prefers a worker, falls back to the main thread.
export class Tracker {
  constructor(video) { this.video = video; this.mode = 'hands'; this.n = 1; this.on = false; this.busy = false; this.fps = 0; this.onresult = () => {}; }
  async openCamera() {
    if (!navigator.mediaDevices?.getUserMedia) throw new Error('nocamera');
    this.stream = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 }, frameRate: { ideal: 30 } } });
    this.video.srcObject = this.stream; this.video.muted = true; await this.video.play();
  }
  async start() {
    try { await this.startWorker(); } catch (e) { console.warn('worker tracking unavailable, using main thread:', e.message); this.worker?.terminate(); this.worker = null; await this.startMain(); }
    this.on = true; this.loop();
  }
  startWorker() {
    return new Promise((ok, no) => {
      const w = this.worker = new Worker(new URL('./tracker-worker.js', import.meta.url), { type: 'module' });
      const tm = setTimeout(() => no(new Error('timeout')), 60000);
      w.onerror = e => { clearTimeout(tm); no(new Error(e.message || 'worker error')); };
      w.onmessage = ({ data: m }) => {
        if (m.type === 'ready') { clearTimeout(tm); ok(); }
        else if (m.type === 'result') this.got(m.r);
        else if (m.type === 'mode') this.modeDone?.();
        else if (m.type === 'error') {
          if (m.at === 'init') { clearTimeout(tm); no(new Error(m.msg)); return; }
          console.warn('tracking', m.at, m.msg); this.modeDone?.(); this.busy = false;
          if (m.at === 'frame' && ++this.errs > 4 && !this.swapping) { this.swapping = true; w.terminate(); this.worker = null; this.startMain().catch(console.warn); }
        }
      };
      this.errs = 0; w.postMessage({ type: 'init', mode: this.mode, n: this.n });
    });
  }
  async startMain() { const { createEngine } = await import('./tracker-engine.js'); this.eng = await createEngine(false); await this.eng.mode(this.mode, this.n); this.busy = false; }
  async setMode(mode, n) {
    if (mode === this.mode && n === this.n) return; this.mode = mode; this.n = n; if (!this.on) return;
    if (this.worker) await new Promise(r => { this.modeDone = r; this.worker.postMessage({ type: 'mode', mode, n }); }); else await this.eng?.mode(mode, n);
  }
  got(r) { this.busy = false; this.errs = 0; const now = performance.now(); if (this.lt) this.fps = this.fps * .9 + 100 / Math.max(1, now - this.lt); this.lt = now; if (r.mode === this.mode) this.onresult(r, now); }
  async loop() {
    let lastT = -1, lastSend = 0;
    const tick = async () => {
      if (!this.on) return; requestAnimationFrame(tick);
      const v = this.video, now = performance.now();
      if (this.busy && now - lastSend > 4000) this.busy = false;
      if (this.busy || v.readyState < 2 || v.currentTime === lastT || now - lastSend < 30 || document.hidden) return;
      this.busy = true; lastT = v.currentTime; lastSend = now;
      if (this.mode === 'body') { const c = this.snap ||= Object.assign(document.createElement('canvas'), { width: 480, height: Math.round(480 * v.videoHeight / v.videoWidth) }); c.getContext('2d').drawImage(v, 0, 0, c.width, c.height); }   // the exact frame being analysed, for face cut-outs
      if (this.worker) { try { const bmp = await createImageBitmap(v); this.worker ? this.worker.postMessage({ type: 'frame', bmp, ts: now }, [bmp]) : bmp.close(); } catch { this.busy = false; } }
      else if (this.eng) { try { this.got(this.eng.detect(v, now)); } catch (e) { console.warn(e); this.busy = false; } } else this.busy = false;
    };
    tick();
  }
}
