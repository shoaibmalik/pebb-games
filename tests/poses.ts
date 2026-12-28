// Scripted poses for the smoke tests. Builds raw MediaPipe-style landmarks (normalised, not
// mirrored) so the shell's real mapping and smoothing are exercised.
export type LM = { x: number; y: number; visibility: number };
const W = 1280, H = 720;
const toLx = (sx: number) => 1 - ((sx / W - 0.5) / 1.35 + 0.5);
const toLy = (sy: number) => (sy / H - 0.5) / 1.3 + 0.5;

function base(): LM[] { return Array.from({ length: 33 }, () => ({ x: 0.5, y: 0.5, visibility: 0.1 })); }

/** One hand at screen point (CSS px); shoulders and nose in view. */
export function handAt(sx: number, sy: number): LM[] {
  const lm = base();
  lm[0] = { x: 0.5, y: 0.25, visibility: 0.99 };
  lm[11] = { x: 0.58, y: 0.42, visibility: 0.99 };
  lm[12] = { x: 0.42, y: 0.42, visibility: 0.99 };
  lm[15] = lm[19] = { x: toLx(sx), y: toLy(sy), visibility: 0.99 };
  return lm;
}

/** Whole body centred at screen x (CSS px), arms out like wings, level. */
export function wingsAt(sx: number): LM[] {
  const lm = base(), cx = toLx(sx), y = 0.42, half = 0.06;
  lm[0] = { x: cx, y: 0.25, visibility: 0.99 };
  lm[11] = { x: cx + half, y, visibility: 0.99 };
  lm[12] = { x: cx - half, y, visibility: 0.99 };
  lm[15] = { x: cx + half * 4, y, visibility: 0.99 };
  lm[16] = { x: cx - half * 4, y, visibility: 0.99 };
  return lm;
}
export const VIEW = { W, H };

/** Standing body centred at screen x (CSS px), shoulders raised by `lift` (normalised units) for jumps. */
export function standAt(sx: number, lift = 0): LM[] {
  const lm = base(), cx = toLx(sx), y = 0.42 - lift, half = 0.06;
  lm[0] = { x: cx, y: 0.25 - lift, visibility: 0.99 };
  lm[11] = { x: cx + half, y, visibility: 0.99 };
  lm[12] = { x: cx - half, y, visibility: 0.99 };
  return lm;
}
