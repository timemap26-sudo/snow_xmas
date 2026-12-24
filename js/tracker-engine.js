import { FilesetResolver, HandLandmarker, PoseLandmarker } from '../vendor/mediapipe/vision_bundle.mjs';
const url = p => new URL('../' + p, import.meta.url).href;
export async function createEngine(isModule) {
  const files = await FilesetResolver.forVisionTasks(url('vendor/mediapipe'), isModule);
  let hands, pose, cur, n = 0, last = 0, factory;
  // MediaPipe clears self.ModuleFactory after each task, and an ES module only runs once, so hand it back for the next one
  const ready = async () => { if (!isModule) return; await import(files.wasmLoaderPath); factory ||= self.ModuleFactory; self.ModuleFactory = factory; };
  const base = f => ({ modelAssetPath: url('models/' + f), delegate: 'CPU' });
  return {
    async mode(mode, players) {
      if (!(mode === 'hands' ? hands : pose)) await ready();
      if (mode === 'hands') {
        if (!hands) hands = await HandLandmarker.createFromOptions(files, { baseOptions: base('hand_landmarker.task'), runningMode: 'VIDEO', numHands: players * 2, minHandDetectionConfidence: .45, minHandPresenceConfidence: .45, minTrackingConfidence: .45 });
        else if (n !== players) await hands.setOptions({ numHands: players * 2 });
        n = players;
      } else if (mode === 'body') {
        if (!pose) pose = await PoseLandmarker.createFromOptions(files, { baseOptions: base('pose_landmarker_lite.task'), runningMode: 'VIDEO', numPoses: 2, minPoseDetectionConfidence: .45, minPosePresenceConfidence: .45, minTrackingConfidence: .45 });
      }
      cur = mode;
    },
    detect(src, ts) {
      ts = last = Math.max(last + 1, Math.round(ts));
      if (cur === 'hands') { const r = hands.detectForVideo(src, ts); return { mode: 'hands', list: r.landmarks.map(l => l.map(p => [p.x, p.y])) }; }
      if (cur === 'body') { const r = pose.detectForVideo(src, ts); return { mode: 'body', list: r.landmarks.map(l => l.slice(0, 25).map(p => [p.x, p.y, p.visibility ?? 1])) }; }
      return { mode: 'off', list: [] };
    },
  };
}
