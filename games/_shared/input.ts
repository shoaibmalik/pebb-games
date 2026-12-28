// Mouse, touch and keyboard/TV-remote input, one pointer for all of them.
// While the camera is on, the pointer takes over only on a press (or arrow keys), so a parent
// brushing the mouse does not interrupt the child. Without the camera, moving is enough.

export class PointerInput {
  x = -999;
  y = -999;
  down = false;
  /** set once per press; games read and clear it with takeTap() */
  private tapped = false;
  private seen = -Infinity; // never used yet (0 would count as "just used" for the first 2.5 s after load)

  constructor(private cameraMode: () => boolean) {
    addEventListener('pointermove', (e) => {
      if (this.cameraMode() && !this.down) return;
      this.set(e.clientX, e.clientY);
    });
    addEventListener('pointerdown', (e) => {
      this.down = true; this.tapped = true;
      this.set(e.clientX, e.clientY);
    });
    addEventListener('pointerup', () => { this.down = false; this.seen = performance.now(); });
    addEventListener('pointercancel', () => { this.down = false; });
    addEventListener('keydown', (e) => {
      const step = Math.min(innerWidth, innerHeight) * 0.08;
      const d = ({ ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] } as Record<string, number[]>)[e.key];
      if (!d) return;
      e.preventDefault();
      if (this.x < 0) { this.x = innerWidth / 2; this.y = innerHeight / 2; }
      this.set(Math.max(0, Math.min(innerWidth, this.x + d[0])), Math.max(0, Math.min(innerHeight, this.y + d[1])));
    });
  }

  private set(x: number, y: number) { this.x = x; this.y = y; this.seen = performance.now(); }

  /** Pointer is in control: pressed, or used in the last moments. */
  get active() {
    if (this.down) return true;
    return performance.now() - this.seen < (this.cameraMode() ? 1500 : 2500);
  }

  takeTap() { const t = this.tapped; this.tapped = false; return t; }
}
