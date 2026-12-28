/* Analyse de l'image (mains, visage, fond) à part de l'affichage, pour que l'image ne s'arrête jamais.
   La page envoie une petite image ; ce fichier renvoie des points ou un masque. */
const DIR = 'models/vision/';
self.exports = {};
importScripts(DIR + 'vision_bundle.js');
const { FilesetResolver, HandLandmarker, FaceLandmarker, ImageSegmenter } = self.exports;
const KINDS = {
  hands: [HandLandmarker, 'hand_landmarker.task', { numHands: 2, minHandDetectionConfidence: .6, minHandPresenceConfidence: .5, minTrackingConfidence: .5 }],
  face: [FaceLandmarker, 'face_landmarker.task', { numFaces: 1 }],
  body: [ImageSegmenter, 'selfie_segmenter.tflite', { outputCategoryMask: false, outputConfidenceMasks: true }]
};
const blank = () => { const c = new OffscreenCanvas(64, 64); c.getContext('2d').fillRect(0, 0, 64, 64); return c.transferToImageBitmap(); };
const tasks = {}, pads = {};
let files = null, lastAt = 0;
function load(kind) {
  const [Task, model, options] = KINDS[kind];
  files = files || (new OffscreenCanvas(1, 1).getContext('webgl2') ? FilesetResolver.forVisionTasks(DIR) : Promise.reject(new Error('pas de webgl2 ici')));
  if (tasks[kind]) return tasks[kind];
  const canvas = pads[kind] = new OffscreenCanvas(1, 1);
  // L'iPhone peut reprendre la mémoire graphique (appli en arrière-plan) : on recharge alors le modèle
  canvas.addEventListener('webglcontextlost', () => {
    const old = tasks[kind];
    if (pads[kind] !== canvas || !old) return;
    tasks[kind] = null; old.then((task) => task.close()).catch(() => {});
  });
  return (tasks[kind] = files.then((f) => Task.createFromOptions(f, { canvas, baseOptions: { modelAssetPath: DIR + model, delegate: 'CPU' }, runningMode: 'VIDEO', ...options }))
    .then((task) => { const b = blank(); analyse(kind, task, b); b.close(); return task; })      // un essai à vide : si cet appareil ne sait pas faire, la page le sait tout de suite
    .catch((e) => { tasks[kind] = null; throw e; }));
}
function analyse(kind, task, image) {
  lastAt = Math.max(lastAt + 1, performance.now());
  if (kind === 'hands') return { hands: task.detectForVideo(image, lastAt).landmarks };
  if (kind === 'face') return { face: task.detectForVideo(image, lastAt).faceLandmarks[0] };
  let out = {};
  task.segmentForVideo(image, lastAt, (r) => {
    const m = r.confidenceMasks[0], from = m.getAsFloat32Array(), data = new Uint8Array(from.length);
    for (let i = 0; i < from.length; i++) data[i] = from[i] * 255;
    out = { mask: data, w: m.width, h: m.height };
  });
  return out;
}
self.onmessage = async ({ data: { id, kind, image } }) => {
  try {
    const task = await load(kind);
    const t0 = performance.now(), res = image ? analyse(kind, task, image) : {};
    self.postMessage({ id, ms: performance.now() - t0, ...res }, res.mask ? [res.mask.buffer] : []);
  } catch (e) { self.postMessage({ id, error: String(e && e.message || e) }); }
  finally { if (image) image.close(); }
};
