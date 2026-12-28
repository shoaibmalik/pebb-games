// Copies the self-hosted MediaPipe files into public/mediapipe/<version>/ (git-ignored).
// The pose model lives in vendor/mediapipe/ so builds never depend on Google's servers.
import { cp, mkdir, readFile, access } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
const root = fileURLToPath(new URL('..', import.meta.url));
const pkg = JSON.parse(await readFile(`${root}node_modules/@mediapipe/tasks-vision/package.json`, 'utf8'));
const tracking = await readFile(`${root}games/_shared/tracking.ts`, 'utf8');
if (!tracking.includes(`MP_VERSION = '${pkg.version}'`)) {
  console.error(`✗ games/_shared/tracking.ts MP_VERSION must be '${pkg.version}' (the installed @mediapipe/tasks-vision).`);
  process.exit(1);
}
const out = `${root}public/mediapipe/${pkg.version}`;
await mkdir(`${out}/wasm`, { recursive: true });
for (const f of ['vision_wasm_internal.js', 'vision_wasm_internal.wasm']) {
  await cp(`${root}node_modules/@mediapipe/tasks-vision/wasm/${f}`, `${out}/wasm/${f}`);
}
const model = `${root}vendor/mediapipe/pose_landmarker_lite.task`;
try { await access(model); } catch { console.error('✗ vendor/mediapipe/pose_landmarker_lite.task is missing'); process.exit(1); }
await cp(model, `${out}/pose_landmarker_lite.task`);
console.log(`✓ MediaPipe ${pkg.version} copied to public/mediapipe/${pkg.version}/`);
