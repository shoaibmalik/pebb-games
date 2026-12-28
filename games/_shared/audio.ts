// One audio queue for everything a game says or plays.
// Rules from playtesting: one sound at a time, soft and short.
// - Speech items play in order; `say` replaces what is queued, `queue` appends.
// - A sound effect never overlaps speech: while the narrator talks, effects are dropped.
//   Speech that wants to start during an effect waits for it to finish (effects are < 0.4 s).

type Item = { clips: string[]; caption?: string };
export type CaptionListener = (text: string | null) => void;

export class AudioQueue {
  ctx: AudioContext;
  private master: GainNode;
  private buffers = new Map<string, AudioBuffer>();
  private queue: Item[] = [];
  private sources: AudioBufferSourceNode[] = [];
  private speakingUntil = 0;
  private sfxUntil = 0;
  private timer = 0;
  private captionTimer = 0;
  private listeners: CaptionListener[] = [];

  /** rate > 1 only in automated tests, to finish quickly */
  constructor(private urls: Record<string, string>, private rate = 1) {
    this.ctx = new AudioContext();
    this.master = this.ctx.createGain();
    this.master.connect(this.ctx.destination);
  }

  /** Try to start audio. Resolves false if the browser still needs a tap. */
  async unlock(): Promise<boolean> {
    try { await Promise.race([this.ctx.resume(), new Promise((r) => setTimeout(r, 400))]); } catch {}
    return this.ctx.state === 'running';
  }

  async load(onProgress?: (done: number, total: number) => void) {
    const entries = Object.entries(this.urls);
    let done = 0;
    await Promise.all(entries.map(async ([k, url]) => {
      const res = await fetch(url);
      this.buffers.set(k, await this.ctx.decodeAudioData(await res.arrayBuffer()));
      onProgress?.(++done, entries.length);
    }));
  }

  has(name: string) { return this.buffers.has(name); }
  onCaption(fn: CaptionListener) { this.listeners.push(fn); }

  /** Stop everything and say this now. */
  say(clips: string[], caption?: string) {
    this.stopSpeech();
    this.queue = [{ clips, caption }];
    this.pump();
  }

  /** Say this after whatever is already queued. */
  queueSay(clips: string[], caption?: string) {
    this.queue.push({ clips, caption });
    this.pump();
  }

  /** Items waiting that have not started yet. */
  get pending() { return this.queue.length; }
  /** Narrator talking, or something waiting to be said. */
  get busy() { return this.ctx.currentTime < this.speakingUntil || this.queue.length > 0; }
  /** Promise that resolves when everything queued has been said. */
  idle(): Promise<void> {
    return new Promise((resolve) => {
      const check = () => (this.busy ? setTimeout(check, 100) : resolve());
      check();
    });
  }

  /** Short synthesized effects. Dropped while the narrator speaks. */
  sfx(kind: 'pop' | 'cheer' | 'soft' | 'whoosh') {
    if (this.ctx.state !== 'running' || this.ctx.currentTime < this.speakingUntil) return;
    const t0 = this.ctx.currentTime;
    const notes: [number, number, number][] = {
      pop: [[620 + Math.random() * 240, 0.09, 0], [940, 0.07, 0.04]],
      soft: [[300, 0.16, 0]],
      whoosh: [[480, 0.12, 0], [720, 0.1, 0.06]],
      cheer: [[523, 0.22, 0], [659, 0.22, 0.1], [784, 0.22, 0.2], [1047, 0.26, 0.3]],
    }[kind] as [number, number, number][];
    let end = t0;
    for (const [f, dur, when] of notes) {
      const o = this.ctx.createOscillator(), g = this.ctx.createGain(), t = t0 + when;
      o.type = 'sine'; o.frequency.setValueAtTime(f, t);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.08, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      o.connect(g); g.connect(this.master); o.start(t); o.stop(t + dur + 0.05);
      end = Math.max(end, t + dur);
    }
    this.sfxUntil = end;
  }

  mute(on: boolean) { this.master.gain.setTargetAtTime(on ? 0 : 1, this.ctx.currentTime, 0.02); }

  stopAll() { this.queue = []; this.stopSpeech(); }

  close() { this.stopAll(); this.ctx.close().catch(() => {}); }

  private stopSpeech() {
    clearTimeout(this.timer);
    this.timer = 0;
    this.sources.forEach((s) => { try { s.stop(); } catch {} });
    this.sources = [];
    this.speakingUntil = 0;
  }

  private pump() {
    if (this.timer) return; // an item is playing; the timer pumps the next one
    const item = this.queue.shift();
    if (!item) return;
    let t = Math.max(this.ctx.currentTime + 0.05, this.sfxUntil + 0.05);
    this.sources = [];
    for (const name of item.clips) {
      const buf = this.buffers.get(name);
      if (!buf) { console.warn(`[audio] missing clip "${name}"`); continue; }
      const s = this.ctx.createBufferSource();
      s.buffer = buf; s.playbackRate.value = this.rate;
      s.connect(this.master); s.start(t);
      t += buf.duration / this.rate + 0.15 / this.rate;
      this.sources.push(s);
    }
    this.speakingUntil = t;
    if (item.caption) this.caption(item.caption, (t - this.ctx.currentTime) * 1000 + 1000);
    this.timer = window.setTimeout(() => { this.timer = 0; this.sources = []; this.pump(); }, (t - this.ctx.currentTime) * 1000);
  }

  private caption(text: string, ms: number) {
    this.listeners.forEach((l) => l(text));
    clearTimeout(this.captionTimer);
    this.captionTimer = window.setTimeout(() => this.listeners.forEach((l) => l(null)), ms);
  }
}
