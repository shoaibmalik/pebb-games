// Camera + MediaPipe Pose tracking, shared by every camera game.
// Ported from the prototypes' play-tested kit: the same mirroring, stretch, smoothing and the
// single hand icon that does not flicker or jump. Positions are in CSS pixels of the window.

export type CameraErrorKind = 'unsupported' | 'denied' | 'no-camera' | 'in-use' | 'download' | 'model';
export class CameraError extends Error {
  constructor(public kind: CameraErrorKind, message: string) { super(message); }
}

export interface Pt { x: number; y: number; v: number }
export interface Body {
  nose: Pt; ls: Pt; rs: Pt; lw: Pt; rw: Pt;
  mid: { x: number; y: number };
  /** shoulder width in px; scale for gestures */
  shoulder: number;
}
export interface Hand { x: number; y: number; id: string }

/** MediaPipe landmark as delivered by the model (normalised, not mirrored). */
export interface Landmark { x: number; y: number; z?: number; visibility?: number }

const MP_VERSION = '1.5.0';
export const MP_BASE = `/mediapipe/${MP_VERSION}`;
const MODEL_URL = `${MP_BASE}/pose_landmarker_lite.task`;
const WASM_FILES = ['vision_wasm_internal.js', 'vision_wasm_internal.wasm'];

type Progress = (loaded: number, total: number) => void;

/** Fetch with byte progress. The response lands in the HTTP cache (immutable headers), so the
 *  second request MediaPipe makes for the same file is served locally. */
async function fetchWithProgress(url: string, onBytes: (n: number) => void): Promise<Uint8Array> {
  let res: Response;
  try { res = await fetch(url); } catch { throw new CameraError('download', `Could not download ${url}`); }
  if (!res.ok || !res.body) throw new CameraError('download', `Could not download ${url} (${res.status})`);
  const reader = res.body.getReader();
  const parts: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    parts.push(value); size += value.length; onBytes(value.length);
  }
  const out = new Uint8Array(size);
  let o = 0; for (const p of parts) { out.set(p, o); o += p.length; }
  return out;
}

function classify(e: unknown): CameraError {
  const name = (e as DOMException)?.name ?? '';
  if (name === 'NotAllowedError' || name === 'SecurityError') return new CameraError('denied', 'Camera permission was not given.');
  if (name === 'NotFoundError' || name === 'OverconstrainedError') return new CameraError('no-camera', 'No camera was found.');
  if (name === 'NotReadableError' || name === 'AbortError') return new CameraError('in-use', 'The camera is being used by another app.');
  return new CameraError('no-camera', `The camera could not start (${name || 'error'}).`);
}

export class Tracker {
  video = document.createElement('video');
  stream: MediaStream | null = null;
  body: Body | null = null;
  hand: Hand | null = null;
  /** true once frames are being analysed (or scripted in test mode) */
  on = false;

  private landmarker: { detectForVideo(v: HTMLVideoElement, t: number): { landmarks: Landmark[][] }; close(): void } | null = null;
  private lastVideoTime = -1;
  private raf = 0;
  private scripted: Landmark[] | null = null;
  // one-hand state
  private side = -1; private seenAt = 0; private wantSince = 0; private jumps = 0; private handId = 0;

  constructor(private opts: { test?: boolean } = {}) {
    this.video.muted = true;
    this.video.playsInline = true;
    this.video.setAttribute('playsinline', '');
  }

  /** Starts the camera, then the model. Throws CameraError with a kind for the UI. */
  async start(onProgress: Progress): Promise<void> {
    if (!navigator.mediaDevices?.getUserMedia) throw new CameraError('unsupported', 'This browser cannot use a camera here.');
    try {
      this.stream = await navigator.mediaDevices.getUserMedia({ video: { width: 640, height: 480, facingMode: 'user' }, audio: false });
    } catch (e) { throw classify(e); }
    this.video.srcObject = this.stream;
    await this.video.play().catch(() => {});

    if (this.opts.test) { onProgress(1, 1); this.on = true; this.loop(); return; }

    // Model + wasm, self-hosted. Sizes are approximate, for the progress bar only.
    const total = 5_800_000 + 14_500_000;
    let loaded = 0;
    const bump = (n: number) => { loaded += n; onProgress(Math.min(loaded, total), total); };
    const [model, loaderJs, wasmBin] = await Promise.all([
      fetchWithProgress(MODEL_URL, bump),
      ...WASM_FILES.map((f) => fetchWithProgress(`${MP_BASE}/wasm/${f}`, bump)),
    ]);
    try {
      const vision = await import('@mediapipe/tasks-vision');
      // Hand MediaPipe the bytes we already have, so nothing downloads twice.
      const files = {
        wasmLoaderPath: URL.createObjectURL(new Blob([loaderJs as BlobPart], { type: 'text/javascript' })),
        wasmBinaryPath: URL.createObjectURL(new Blob([wasmBin as BlobPart], { type: 'application/wasm' })),
      };
      const make = (delegate: 'GPU' | 'CPU') => vision.PoseLandmarker.createFromOptions(files, {
        baseOptions: { modelAssetBuffer: model, delegate },
        runningMode: 'VIDEO', numPoses: 1, minPoseDetectionConfidence: 0.6, minTrackingConfidence: 0.6,
      });
      try { this.landmarker = await make('GPU'); } catch { this.landmarker = await make('CPU'); }
    } catch (e) {
      throw new CameraError('model', `Body tracking could not start (${(e as Error)?.message ?? 'error'}).`);
    }
    onProgress(total, total);
    this.on = true;
    this.loop();
  }

  /** Test hook: feed raw landmarks (as MediaPipe would), or null for "nobody in view". */
  setScripted(lm: Landmark[] | null) { this.scripted = lm; }

  stop() {
    cancelAnimationFrame(this.raf);
    this.stream?.getTracks().forEach((t) => t.stop());
    this.stream = null;
    this.video.srcObject = null;
    this.landmarker?.close();
    this.landmarker = null;
    this.on = false; this.body = null; this.hand = null;
  }

  private loop = () => {
    this.raf = requestAnimationFrame(this.loop);
    const now = performance.now();
    if (this.opts.test) { this.update(this.scripted ?? undefined, now); return; }
    if (!this.landmarker || this.video.readyState < 2 || this.video.currentTime === this.lastVideoTime) return;
    this.lastVideoTime = this.video.currentTime;
    const res = this.landmarker.detectForVideo(this.video, now);
    this.update(res.landmarks?.[0], now);
  };

  // Mirrored, and stretched so small arms reach the edges.
  private mapX = (x: number) => (0.5 + ((1 - x) - 0.5) * 1.35) * innerWidth;
  private mapY = (y: number) => (0.5 + (y - 0.5) * 1.3) * innerHeight;

  private update(lm: Landmark[] | undefined, now: number) {
    this.trackHand(lm, now);
    if (!lm) { this.body = null; return; }
    const p = (i: number): Pt => ({ x: this.mapX(lm[i].x), y: this.mapY(lm[i].y), v: lm[i].visibility ?? 1 });
    const b: Body = { nose: p(0), ls: p(11), rs: p(12), lw: p(15), rw: p(16), mid: { x: 0, y: 0 }, shoulder: 0 };
    b.shoulder = Math.max(30, Math.hypot(b.ls.x - b.rs.x, b.ls.y - b.rs.y));
    b.mid = { x: (b.ls.x + b.rs.x) / 2, y: (b.ls.y + b.rs.y) / 2 };
    const old = this.body;
    if (old && Math.abs(old.mid.x - b.mid.x) < innerWidth * 0.2) {
      for (const k of ['nose', 'ls', 'rs', 'lw', 'rw', 'mid'] as const) {
        b[k].x = old[k].x + (b[k].x - old[k].x) * 0.6;
        b[k].y = old[k].y + (b[k].y - old[k].y) * 0.6;
      }
    }
    this.body = b;
  }

  // ONE hand icon: follow one hand; switch only if the other is clearly raised higher for a moment.
  private trackHand(lm: Landmark[] | undefined, now: number) {
    const W = innerWidth, H = innerHeight;
    const c = [[15, 19], [16, 20]].map(([w, f], i) => {
      const a = lm?.[w], b = lm?.[f], need = i === this.side ? 0.45 : 0.7;
      if (!a || !b || (a.visibility ?? 1) < need || a.x < -0.02 || a.x > 1.02 || a.y < -0.02 || a.y > 1.02) return null;
      return { x: this.mapX((a.x + b.x) / 2), y: this.mapY((a.y + b.y) / 2) };
    });
    let next = this.side;
    if (this.side < 0 || (!c[this.side] && now - this.seenAt > 400)) {
      next = c[0] && c[1] ? (c[0].y <= c[1].y ? 0 : 1) : c[0] ? 0 : c[1] ? 1 : -1;
    } else if (c[this.side] && c[1 - this.side] && c[1 - this.side]!.y < c[this.side]!.y - H * 0.15) {
      if (!this.wantSince) this.wantSince = now;
      if (now - this.wantSince > 400) next = 1 - this.side;
    } else this.wantSince = 0;
    if (next !== this.side) { this.side = next; this.hand = null; this.wantSince = 0; this.jumps = 0; this.handId++; }
    const p = this.side < 0 ? null : c[this.side];
    if (!p) { if (now - this.seenAt > 400) this.hand = null; return; } // short dropouts keep the icon still
    this.seenAt = now;
    const far = this.hand ? Math.hypot(p.x - this.hand.x, p.y - this.hand.y) : 0;
    if (far > W * 0.25 && ++this.jumps < 4) return; // ignore one-off tracking jumps
    if (far > W * 0.25) { this.hand = null; this.handId++; }
    this.jumps = 0;
    if (!this.hand) this.hand = { x: p.x, y: p.y, id: 'h' + this.handId };
    else {
      const k = Math.min(0.7, 0.2 + Math.hypot(p.x - this.hand.x, p.y - this.hand.y) / (W * 0.15)); // steady when still, quick when waving
      this.hand.x += (p.x - this.hand.x) * k;
      this.hand.y += (p.y - this.hand.y) * k;
    }
  }
}
