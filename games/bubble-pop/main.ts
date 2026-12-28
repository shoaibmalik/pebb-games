// Bubble Pop: touch the rising bubbles and count them. Rules from the prototype:
// up to 3 bubbles, one new every 1.4 s. Owner change (Dec 27, 2026): the game ends at 10 pops
// (was 20): praise, the bubbles stop, then "Time to rest your eyes" and Play again.
// Owner rule (Dec 27, 2026): one bubble at a time. While the narrator talks no bubble can pop, so
// every number is heard to the end. Bubbles go soft and slow while waiting, and a touch makes them
// wobble instead of popping, so the child can see it is "wait" time, not a miss.
import Phaser from 'phaser';
import { runGame, type ShellApi, type GameInstance } from '../_shared/shell';
import { startPhaser, DPR } from '../_shared/phaser';
import { byName } from '../_shared/assets';

const clips = byName(import.meta.glob('./audio/*.mp3', { eager: true, query: '?url', import: 'default' }) as Record<string, string>);
const art = byName(import.meta.glob('./art/*.svg', { eager: true, query: '?url', import: 'default' }) as Record<string, string>);

const COLOURS: [string, number][] = [
  ['red', 0xff5a5f], ['blue', 0x3a86ff], ['green', 0x38b000], ['yellow', 0xffc300], ['pink', 0xff70c0], ['purple', 0x9d4edd],
];
const TOTAL = 10;

interface Bubble { img: Phaser.GameObjects.Image; name: string; tint: number; r: number; speed: number; phase: number; base: number; jiggle: number }

class BubbleScene extends Phaser.Scene {
  running = false;
  private bubbles: Bubble[] = [];
  private n = 0;
  private total = 0;
  private nextSpawn = 0;
  private finishing = false;
  private hand!: Phaser.GameObjects.Image;
  private pebble!: Phaser.GameObjects.Image;
  private bigNum!: Phaser.GameObjects.Text;
  private hills!: Phaser.GameObjects.Image;
  private clouds: Phaser.GameObjects.Image[] = [];
  private pops!: Phaser.GameObjects.Particles.ParticleEmitter;
  private sparkles!: Phaser.GameObjects.Particles.ParticleEmitter;
  private confetti!: Phaser.GameObjects.Particles.ParticleEmitter;
  private cheering = 0;
  /** 0 → 1 while the narrator talks */
  private calm = 0;

  constructor(private api: ShellApi) { super('bubble'); }

  get W() { return this.scale.width; }
  get H() { return this.scale.height; }
  get U() { return Math.min(this.W, this.H); }

  preload() {
    for (const [name] of COLOURS) this.load.svg(`bubble-${name}`, art[`bubble-${name}`], { width: 400, height: 400 });
    this.load.svg('pebble-idle', art['pebble-idle'], { width: 390, height: 420 });
    this.load.svg('pebble-cheer', art['pebble-cheer'], { width: 390, height: 420 });
    this.load.svg('cloud', art.cloud, { width: 480, height: 240 });
    this.load.svg('hills', art.hills, { width: 2400, height: 450 });
    this.load.svg('sparkle', art.sparkle, { width: 64, height: 64 });
    this.load.svg('dot', art.dot, { width: 32, height: 32 });
    this.load.svg('hand', this.api.handIcon, { width: 200, height: 200 });
  }

  create() {
    this.clouds = [0, 1, 2].map((i) => this.add.image(0, 0, 'cloud').setAlpha(0.95).setData('i', i));
    this.hills = this.add.image(0, 0, 'hills').setOrigin(0.5, 1);
    this.bigNum = this.add.text(0, 0, '', {
      fontFamily: '"Nunito Variable", Nunito, sans-serif', fontStyle: '900', color: '#ffffff',
      stroke: '#3a86ff', strokeThickness: 18,
    }).setOrigin(0.5).setAlpha(0).setDepth(5);
    this.pebble = this.add.image(0, 0, 'pebble-idle').setOrigin(0.5, 1).setDepth(6);
    this.pops = this.add.particles(0, 0, 'dot', {
      speed: { min: 260, max: 760 }, lifespan: 700, scale: { start: 0.9, end: 0 }, gravityY: 900, emitting: false,
    }).setDepth(7);
    this.sparkles = this.add.particles(0, 0, 'sparkle', {
      speed: { min: 120, max: 380 }, lifespan: 600, scale: { start: 0.9, end: 0 }, rotate: { min: 0, max: 180 }, emitting: false,
    }).setDepth(7);
    this.confetti = this.add.particles(0, 0, 'dot', {
      speedX: { min: -420, max: 420 }, speedY: { min: -1200, max: -500 }, lifespan: 2200, gravityY: 1100,
      scale: { start: 0.8, end: 0.5 }, tint: COLOURS.map((c) => c[1]), emitting: false,
    }).setDepth(8);
    this.hand = this.add.image(0, 0, 'hand').setDepth(10).setVisible(false);
    this.layout();
    this.scale.on('resize', () => this.layout());
    // idle bob
    this.tweens.add({ targets: this.pebble, scaleY: { from: this.pebble.scaleY, to: this.pebble.scaleY * 1.04 }, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
  }

  private layout() {
    const { W, H, U } = this;
    this.hills.setPosition(W / 2, H).setDisplaySize(Math.max(W, H * 2.2), Math.max(W, H * 2.2) * 0.1875);
    this.clouds.forEach((c, i) => c.setScale((U / 1000) * (0.9 + i * 0.25)).setPosition(W * (0.15 + i * 0.35), H * (0.12 + (i % 2) * 0.08)));
    this.pebble.setScale((U * 0.24) / 420).setPosition(Math.max(U * 0.16, W * 0.1), H * 0.985);
    this.bigNum.setFontSize(Math.round(U * 0.3)).setPosition(W / 2, H * 0.44);
    this.hand.setDisplaySize(U * 0.13, U * 0.13);
  }

  begin() {
    this.running = true;
    this.api.audio.say(['pop_intro'], 'Touch a bubble!');
    this.nextSpawn = 0.6;
  }

  private spawn() {
    const [name, tint] = COLOURS[Math.floor(Math.random() * COLOURS.length)];
    const r = this.U * (0.1 + Math.random() * 0.03);
    const img = this.add.image(this.W * (0.14 + Math.random() * 0.72), this.H + r, `bubble-${name}`).setDepth(3);
    const base = (r * 2) / 400 * 1.1; // art circle is 200/220 of the image
    img.setScale(0);
    this.tweens.add({ targets: img, scale: base, duration: 380, ease: 'Back.Out' });
    this.bubbles.push({ img, name, tint, r, speed: this.H * (0.06 + Math.random() * 0.04), phase: Math.random() * 7, base, jiggle: 0 });
  }

  private pop(b: Bubble) {
    const { audio } = this.api;
    this.bubbles = this.bubbles.filter((o) => o !== b);
    this.tweens.killTweensOf(b.img);
    this.tweens.add({ targets: b.img, scale: b.img.scale * 1.35, alpha: 0, duration: 160, onComplete: () => b.img.destroy() });
    this.pops.setParticleTint(b.tint);
    this.pops.explode(18, b.img.x, b.img.y);
    this.sparkles.explode(6, b.img.x, b.img.y);
    audio.sfx('pop');

    this.n++; this.total++;
    // One sound at a time: queue the number; drop the colour if speech is already waiting.
    audio.say([`n${this.n}`, `col_${b.name}`], `${this.n}! A ${b.name} bubble`);
    this.showNumber(this.n, b.tint);
    this.tweens.add({ targets: this.pebble, y: this.pebble.y - this.U * 0.04, duration: 140, yoyo: true, ease: 'Quad.Out' });

    if (this.n === 10) {
      this.n = 0;
      audio.queueSay([this.api.praise()], 'Well done!');
      this.cheer();
    }
    if (this.total >= TOTAL) this.end();
  }

  private showNumber(v: number, tint: number) {
    this.tweens.killTweensOf(this.bigNum);
    this.bigNum.setText(String(v)).setStroke(`#${tint.toString(16).padStart(6, '0')}`, Math.round(this.U * 0.022)).setAlpha(1).setScale(0.4);
    this.tweens.add({ targets: this.bigNum, scale: 1, duration: 420, ease: 'Back.Out' });
    this.tweens.add({ targets: this.bigNum, alpha: 0, delay: 1100, duration: 400 });
  }

  private cheer() {
    this.cheering = 1.8;
    this.pebble.setTexture('pebble-cheer');
    this.tweens.add({ targets: this.pebble, y: this.pebble.y - this.U * 0.1, duration: 260, yoyo: true, repeat: 2, ease: 'Quad.Out' });
    for (let i = 0; i < 4; i++) this.confetti.explode(14, this.W * (0.15 + i * 0.23), this.H * 1.02);
  }

  private async end() {
    if (this.finishing) return;
    this.finishing = true;
    // remaining bubbles drift away
    this.bubbles.forEach((b) => this.tweens.add({ targets: b.img, alpha: 0, duration: 600, onComplete: () => b.img.destroy() }));
    this.bubbles = [];
    await this.api.audio.idle();
    this.running = false; // nothing moves or pops until Play again
    this.api.finish();
  }

  stopGame() { this.running = false; }

  update(_t: number, deltaMs: number) {
    const dt = Math.min(0.05, deltaMs / 1000);
    const { W, U } = this;
    this.clouds.forEach((c, i) => { c.x += U * 0.006 * (1 + i * 0.4) * dt; if (c.x - c.displayWidth / 2 > W) c.x = -c.displayWidth / 2; });
    if (this.cheering > 0 && (this.cheering -= dt) <= 0) this.pebble.setTexture('pebble-idle');

    // the one hand icon
    const h = this.api.hand();
    this.hand.setVisible(!!h && this.running);
    if (h) this.hand.setPosition(h.x * DPR, h.y * DPR);

    if (!this.running) return;
    this.nextSpawn -= dt;
    if (!this.finishing && this.nextSpawn <= 0 && this.bubbles.length < 3) { this.spawn(); this.nextSpawn = 1.4; }

    // One at a time: while the narrator talks, bubbles wait (soft, slow, cannot pop).
    let waiting = this.api.audio.busy;
    this.calm += ((waiting ? 1 : 0) - this.calm) * Math.min(1, dt * 6);
    for (const b of [...this.bubbles]) {
      waiting ||= this.api.audio.busy; // a pop earlier in this frame starts the narrator
      b.phase += dt;
      b.img.y -= b.speed * dt * (1 - this.calm * 0.6);
      b.img.x += Math.sin(b.phase * 1.6) * U * 0.04 * dt;
      b.img.setAlpha(1 - this.calm * 0.45);
      const touching = !!h && Math.hypot(h.x * DPR - b.img.x, h.y * DPR - b.img.y) < b.r + U * 0.045;
      if (touching && !waiting && !this.finishing) { this.pop(b); waiting = true; continue; } // never two in one go
      if (touching && waiting) b.jiggle = Math.max(b.jiggle, 0.5);
      b.jiggle = Math.max(0, b.jiggle - dt);
      // gentle wobble, bigger while touched during "wait" time
      if (!this.tweens.isTweening(b.img)) {
        const w = 0.03 + b.jiggle * 0.16, f = b.jiggle > 0 ? 14 : 3;
        b.img.setScale(b.base * (1 + Math.sin(b.phase * f) * w), b.base * (1 - Math.sin(b.phase * f) * w));
      }
      if (b.img.y < -b.r) { b.img.destroy(); this.bubbles = this.bubbles.filter((o) => o !== b); }
    }
  }

  /** test hook: bubble centres in CSS px */
  targets() { return this.bubbles.map((b) => ({ x: b.img.x / DPR, y: b.img.y / DPR })); }
  popped() { return this.total; }
}

runGame({
  title: 'Bubble Pop',
  clips,
  backdrop: 'linear-gradient(#8fd3ff, #e9f8ff)',
  videoBackground: 0.28,
  preview: true,
  intro: 'Touch a bubble with your hand. Count them together!',
  async mount(api, stage): Promise<GameInstance> {
    const scene = new BubbleScene(api);
    await startPhaser(stage, scene);
    await new Promise<void>((r) => (scene.sys.settings.status >= Phaser.Scenes.RUNNING ? r() : scene.events.once('create', () => r())));
    (window as unknown as { __game: unknown }).__game = { targets: () => scene.targets(), popped: () => scene.popped() };
    return { start: () => scene.begin(), stop: () => scene.stopGame() };
  },
});
