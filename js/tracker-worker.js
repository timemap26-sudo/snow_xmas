// Runs MediaPipe away from the main thread so drawing and music never stutter.
import { createEngine } from './tracker-engine.js';
let eng;
onmessage = async ({ data: m }) => {
  try {
    if (m.type === 'init') { eng = await createEngine(true); await eng.mode(m.mode, m.n); postMessage({ type: 'ready' }); }
    else if (m.type === 'mode') { await eng.mode(m.mode, m.n); postMessage({ type: 'mode', mode: m.mode }); }
    else if (m.type === 'frame') { let r; try { r = eng.detect(m.bmp, m.ts); } finally { m.bmp.close(); } postMessage({ type: 'result', r }); }
  } catch (e) { postMessage({ type: 'error', at: m.type, msg: String(e?.message || e) }); }
};
