// Apple Picking: reach up to pick the apple, bring it down, and it rolls into the basket.
// Rules from the prototype: one apple at a time at 5 fixed spots in the tree; grabbing it says
// "Down into the basket!"; a hand below two-thirds of the screen drops it; each apple says its
// number, then "Pick another one!"; after 5, "Five apples!".
// Phase 1 fix #2: one hand icon (the shared one-hand tracker). Once an apple is held, the icon and
// the apple stay on the wrist that grabbed it, even if the other hand goes higher.
import Phaser from 'phaser';
import { runGame, type ShellApi, type GameInstance } from '../_shared/shell';
import { startPhaser, DPR } from '../_shared/phaser';
import { byName } from '../_shared/assets';

const clips = byName(import.meta.glob('./audio/*.mp3', { eager: true, query: '?url', import: 'default' }) as Record<string, string>);
const art = byName(import.meta.glob('./art/*.svg', { eager: true, query: '?url', import: 'default' }) as Record<string, string>);

const GOAL = 5;
const SPOTS: [number, number][] = [[0.28, 0.3], [0.72, 0.3], [0.4, 0.2], [0.62, 0.2], [0.5, 0.36]];
const CANOPY: [number, number, number, number][] = [
  [0.28, 0.27, 0.2, 0x43a047], [0.72, 0.27, 0.2, 0x43a047], [0.5, 0.2, 0.25, 0x4caf50], [0.4, 0.34, 0.18, 0x4caf50], [0.6, 0.34, 0.18, 0x5cbf60],
];

type Holder = 'pointer' | 'lw' | 'rw' | 'hand';
interface Apple { img: Phaser.GameObjects.Image; fall: boolean; spot: number }

class AppleScene extends Phaser.Scene {
  running = false;
  got = 0;
  private apple: Apple | null = null;
  private held: Holder | null = null;
  private ended = false;
  private tree!: Phaser.GameObjects.Graphics;
  private hills!: Phaser.GameObjects.Image;
  private clouds: Phaser.GameObjects.Image[] = [];
  private basket!: Phaser.GameObjects.Image;
  private inBasket: Phaser.GameObjects.Image[] = [];
  private hand!: Phaser.GameObjects.Image;
  private burst!: Phaser.GameObjects.Particles.ParticleEmitter;
  private sparkles!: Phaser.GameObjects.Particles.ParticleEmitter;
  private t = 0;

  constructor(private api: ShellApi) { super('apples'); }
  get W() { return this.scale.width; }
  get H() { return this.scale.height; }
  get U() { return Math.min(this.W, this.H); }
  get size() { return this.U * 0.14; }
  /** the apple art fills about 60% of its square, so draw it larger to match the catch size */
  get appleSize() { return this.size * 1.6; }

  preload() {
    this.load.svg('apple', art.apple, { width: 320, height: 320 });
    this.load.svg('basket', art.basket, { width: 520, height: 400 });
    this.load.svg('hills', art.hills, { width: 2400, height: 450 });
    this.load.svg('cloud', art.cloud, { width: 480, height: 240 });
    this.load.svg('sparkle', art.sparkle, { width: 64, height: 64 });
    this.load.svg('dot', art.dot, { width: 32, height: 32 });
    this.load.svg('hand', this.api.handIcon, { width: 200, height: 200 });
  }

  create() {
    this.clouds = [0, 1].map(() => this.add.image(0, 0, 'cloud').setAlpha(0.9));
    this.hills = this.add.image(0, 0, 'hills').setOrigin(0.5, 1);
    this.tree = this.add.graphics();
    this.basket = this.add.image(0, 0, 'basket').setDepth(4);
    this.burst = this.add.particles(0, 0, 'dot', {
      speed: { min: 200, max: 640 }, lifespan: 800, scale: { start: 0.8, end: 0 }, gravityY: 900,
      tint: [0xff4f5a, 0xffd23f, 0x4caf50, 0xffffff], emitting: false,
    }).setDepth(7);
    this.sparkles = this.add.particles(0, 0, 'sparkle', {
      speed: { min: 100, max: 320 }, lifespan: 600, scale: { start: 0.8, end: 0 }, rotate: { min: 0, max: 180 }, emitting: false,
    }).setDepth(7);
    this.hand = this.add.image(0, 0, 'hand').setDepth(10).setVisible(false);
    this.layout();
    this.scale.on('resize', () => this.layout());
  }

  private layout() {
    const { W, H, U } = this;
    this.clouds.forEach((c, i) => c.setScale((U / 1000) * (0.8 + i * 0.3)).setPosition(W * (0.12 + i * 0.78), H * (0.1 + i * 0.05)));
    this.hills.setPosition(W / 2, H).setDisplaySize(Math.max(W, H * 2.2), Math.max(W, H * 2.2) * 0.1875);
    const g = this.tree.clear();
    g.fillStyle(0x9b5b2c).fillRoundedRect(W * 0.5 - U * 0.04, H * 0.3, U * 0.08, H * 0.6, U * 0.02);
    g.lineStyle(U * 0.03, 0x9b5b2c).beginPath();
    g.moveTo(W * 0.5, H * 0.45).lineTo(W * 0.38, H * 0.36).moveTo(W * 0.5, H * 0.42).lineTo(W * 0.63, H * 0.33).strokePath();
    for (const [x, y, r, c] of CANOPY) g.fillStyle(c, 0.95).fillCircle(W * x, H * y, U * r);
    g.fillStyle(0x7ad37d, 0.5).fillCircle(W * 0.45, H * 0.13, U * 0.07);
    this.basket.setDisplaySize(this.size * 2.2, this.size * 2.2 * (200 / 260)).setPosition(W / 2, H * 0.82);
    this.inBasket.forEach((a, i) => this.placeInBasket(a, i));
    if (this.apple && !this.held && !this.apple.fall) this.apple.img.setPosition(W * SPOTS[this.apple.spot][0], H * SPOTS[this.apple.spot][1]);
    this.apple?.img.setDisplaySize(this.appleSize, this.appleSize);
    this.hand.setDisplaySize(U * 0.13, U * 0.13);
  }

  private placeInBasket(a: Phaser.GameObjects.Image, i: number) {
    a.setDisplaySize(this.appleSize * 0.5, this.appleSize * 0.5).setPosition(this.W / 2 + (i - 2) * this.size * 0.3, this.H * 0.79);
  }

  begin() {
    this.running = true;
    this.hang();
    this.api.audio.say(['apple_intro'], 'Pick an apple!');
  }

  private hang() {
    const spot = this.got % SPOTS.length;
    const img = this.add.image(this.W * SPOTS[spot][0], this.H * SPOTS[spot][1], 'apple').setDepth(5);
    img.setDisplaySize(this.appleSize, this.appleSize);
    const s = img.scale;
    img.setScale(0);
    this.tweens.add({ targets: img, scale: s, duration: 420, ease: 'Back.Out' });
    this.apple = { img, fall: false, spot };
    this.held = null;
  }

  /** Where the holder is now, in device px, or null if it cannot be seen. */
  private holderPos(who: Holder): { x: number; y: number } | null {
    if (who === 'pointer') return { x: this.api.input.x * DPR, y: this.api.input.y * DPR };
    if (who === 'hand') { const h = this.api.hand(); return h ? { x: h.x * DPR, y: h.y * DPR } : null; }
    const b = this.api.body();
    const w = b?.[who];
    return w && w.v > 0.5 ? { x: w.x * DPR, y: w.y * DPR } : null;
  }

  /** The wrist nearest the hand icon, so the apple stays with the hand that grabbed it. */
  private pickHolder(hx: number, hy: number): Holder {
    if (this.api.input.active) return 'pointer';
    const b = this.api.body();
    if (!b) return 'hand';
    const d = (k: 'lw' | 'rw') => (b[k].v > 0.5 ? Math.hypot(b[k].x * DPR - hx, b[k].y * DPR - hy) : Infinity);
    const k = d('lw') <= d('rw') ? 'lw' : 'rw';
    return Number.isFinite(d(k)) ? k : 'hand';
  }

  update(_t: number, deltaMs: number) {
    const dt = Math.min(0.05, deltaMs / 1000);
    this.t += dt;
    const { W, H } = this;
    this.clouds.forEach((c, i) => { c.x += this.U * 0.008 * (1 + i * 0.5) * dt; if (c.x - c.displayWidth / 2 > W) c.x = -c.displayWidth / 2; });

    const h = this.api.hand();
    let icon: { x: number; y: number } | null = h ? { x: h.x * DPR, y: h.y * DPR } : null;
    const a = this.apple;

    if (this.running && a && !a.fall) {
      if (!this.held) {
        a.img.setRotation(Math.sin(this.t * 2) * 0.08); // hanging, swaying a little
        if (icon && Math.hypot(icon.x - a.img.x, icon.y - a.img.y) < this.size * 1.1) {
          this.held = this.pickHolder(icon.x, icon.y);
          this.tweens.killTweensOf(a.img);
          a.img.setDisplaySize(this.appleSize, this.appleSize).setRotation(0).setDepth(11); // above the hand icon
          this.api.audio.sfx('pop');
          this.api.audio.say(['apple_down'], 'Down into the basket!');
        }
      } else {
        const p = this.holderPos(this.held);
        if (p) {
          const k = 1 - Math.pow(0.5, dt * 60);
          a.img.x += (p.x - a.img.x) * k;
          a.img.y += (p.y - a.img.y) * k;
          icon = p;
          if (p.y > H * 0.66) a.fall = true;
        } else icon = { x: a.img.x, y: a.img.y };
      }
    }
    if (a && a.fall) {
      const k = 1 - Math.pow(1 - 0.12, dt * 60);
      a.img.x += (W / 2 - a.img.x) * k;
      a.img.y += (H * 0.8 - a.img.y) * k;
      a.img.rotation += dt * 6;
      if (Math.abs(a.img.x - W / 2) < this.size * 0.3 && Math.abs(a.img.y - H * 0.8) < this.size * 0.3) this.land(a);
    }

    this.hand.setVisible(!!icon && this.running);
    if (icon) this.hand.setPosition(icon.x, icon.y);

    if (this.running && !this.apple && !this.api.audio.busy) {
      if (this.got < GOAL) {
        this.hang();
        this.api.audio.say(['apple_again'], 'Pick another one!');
      } else if (!this.ended) {
        this.ended = true;
        this.api.audio.sfx('cheer');
        this.api.audio.say(['apple_done'], 'Five apples!');
        this.api.audio.idle().then(() => setTimeout(() => { this.running = false; this.api.finish(); }, 1000 / (this.api.test ? 8 : 1)));
      }
    }
  }

  private land(a: Apple) {
    this.apple = null;
    this.held = null;
    a.img.destroy();
    const small = this.add.image(0, 0, 'apple').setDepth(5);
    this.placeInBasket(small, this.inBasket.length);
    this.inBasket.push(small);
    this.got++;
    this.burst.explode(20, this.W / 2, this.H * 0.76);
    this.sparkles.explode(6, this.W / 2, this.H * 0.76);
    this.tweens.add({ targets: this.basket, scaleY: this.basket.scaleY * 0.9, duration: 120, yoyo: true, ease: 'Quad.Out' });
    this.api.audio.sfx('pop');
    this.api.audio.say([`n${this.got}`], `${this.got}!`);
  }

  stopGame() { this.running = false; }
  /** test hook: the apple in CSS px, and whether it is held */
  target() { return this.apple ? { x: this.apple.img.x / DPR, y: this.apple.img.y / DPR, held: !!this.held, fall: this.apple.fall } : null; }
}

runGame({
  title: 'Apple Picking',
  clips,
  backdrop: 'linear-gradient(#bfe7ff, #f0faff)',
  videoBackground: 0.25,
  preview: true,
  intro: 'Reach up to pick an apple, then bring it down into the basket.',
  async mount(api, stage): Promise<GameInstance> {
    const scene = new AppleScene(api);
    await startPhaser(stage, scene);
    await new Promise<void>((r) => (scene.sys.settings.status >= Phaser.Scenes.RUNNING ? r() : scene.events.once('create', () => r())));
    (window as unknown as { __game: unknown }).__game = { target: () => scene.target(), got: () => scene.got };
    return { start: () => scene.begin(), stop: () => scene.stopGame() };
  },
});
