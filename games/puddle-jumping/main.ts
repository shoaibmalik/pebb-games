// Puddle Jumping: jump to splash. Rules from the prototype:
// a jump counts when the shoulders rise by 22% of shoulder width, then come back down; the
// resting height recalibrates slowly. An adult can press Space (or Enter), and without the camera
// a tap or click is a jump. The frog rises with the child. The puddle changes colour after each
// splash and the splash names it ("A red puddle!"). After 8: "What big jumps!".
// Safety copy kept on the start screen: clear the floor around your child.
import Phaser from 'phaser';
import { runGame, type ShellApi, type GameInstance } from '../_shared/shell';
import type { Body } from '../_shared/tracking';
import { startPhaser, DPR } from '../_shared/phaser';
import { byName } from '../_shared/assets';

const clips = byName(import.meta.glob('./audio/*.mp3', { eager: true, query: '?url', import: 'default' }) as Record<string, string>);
const art = byName(import.meta.glob('./art/*.svg', { eager: true, query: '?url', import: 'default' }) as Record<string, string>);

const PUD: [string, number][] = [['red', 0xff5a5f], ['blue', 0x3a86ff], ['green', 0x38b000], ['yellow', 0xffc300], ['pink', 0xff70c0], ['purple', 0x9d4edd]];
const GOAL = 8;

class PuddleScene extends Phaser.Scene {
  running = false;
  n = 0;
  private i = 0;
  private rest: number | null = null;
  private air = false;
  private age = 0;
  private splash = 0;
  private ended = false;
  private ground!: Phaser.GameObjects.Graphics;
  private puddle!: Phaser.GameObjects.Graphics;
  private frog!: Phaser.GameObjects.Image;
  private clouds: Phaser.GameObjects.Image[] = [];
  private marks: Phaser.GameObjects.Image[] = [];
  private drops!: Phaser.GameObjects.Particles.ParticleEmitter;
  private sparkles!: Phaser.GameObjects.Particles.ParticleEmitter;
  private lift = 0;

  constructor(private api: ShellApi) { super('puddle'); }
  get W() { return this.scale.width; }
  get H() { return this.scale.height; }
  get U() { return Math.min(this.W, this.H); }

  preload() {
    this.load.svg('frog-sit', art['frog-sit'], { width: 450, height: 390 });
    this.load.svg('frog-jump', art['frog-jump'], { width: 450, height: 390 });
    this.load.svg('drop', art.drop, { width: 96, height: 120 });
    this.load.svg('cloud', art.cloud, { width: 480, height: 240 });
    this.load.svg('sparkle', art.sparkle, { width: 64, height: 64 });
    this.load.svg('dot', art.dot, { width: 32, height: 32 });
  }

  create() {
    this.clouds = [0, 1, 2].map(() => this.add.image(0, 0, 'cloud').setAlpha(0.9));
    this.ground = this.add.graphics();
    this.puddle = this.add.graphics().setDepth(2);
    this.frog = this.add.image(0, 0, 'frog-sit').setOrigin(0.5, 0.85).setDepth(4);
    this.marks = Array.from({ length: GOAL }, () => this.add.image(0, 0, 'drop').setDepth(5));
    this.drops = this.add.particles(0, 0, 'drop', {
      speedX: { min: -520, max: 520 }, speedY: { min: -1100, max: -400 }, gravityY: 1600, lifespan: 1000,
      scale: { start: 0.5, end: 0.2 }, rotate: { min: -40, max: 40 }, emitting: false,
    }).setDepth(6);
    this.sparkles = this.add.particles(0, 0, 'sparkle', {
      speed: { min: 140, max: 420 }, lifespan: 700, scale: { start: 0.9, end: 0 }, rotate: { min: 0, max: 180 }, emitting: false,
    }).setDepth(7);
    this.layout();
    this.scale.on('resize', () => this.layout());
    // Space or Enter: an adult can make the splash
    // (Phaser input is off; the shell owns input, so listen on the window)
    addEventListener('keydown', (e) => {
      if ((e.key === ' ' || e.key === 'Enter') && this.running && !(e.target instanceof HTMLButtonElement)) { e.preventDefault(); this.skip(); }
    });
  }

  private layout() {
    const { W, H, U } = this;
    this.clouds.forEach((c, i) => c.setScale((U / 1000) * (0.8 + (i % 2) * 0.3)).setPosition(W * (0.12 + i * 0.36), H * (0.1 + (i % 2) * 0.07)));
    this.ground.clear().fillStyle(0xc49a6c).fillRect(0, H * 0.72, W, H * 0.28).fillStyle(0xb08457).fillRect(0, H * 0.78, W, H * 0.22);
    this.frog.setDisplaySize(U * 0.3, U * 0.3 * (260 / 300));
    this.marks.forEach((m, i) => m.setDisplaySize(U * 0.04, U * 0.05).setPosition(W / 2 + (i - 3.5) * U * 0.07, H * 0.95));
    this.paintMarks();
  }

  private paintMarks() {
    this.marks.forEach((m, i) => (i < this.n ? m.setTint(0x3a86ff).setAlpha(1) : m.clearTint().setAlpha(0.55)));
  }

  begin() {
    this.running = true;
    this.api.audio.say(['puddle_intro'], 'Jump and splash!');
  }

  /** Space/Enter (adult) or a tap without the camera */
  private skip() { if (this.running && this.n < GOAL && this.splash <= 0 && !this.api.audio.busy) this.hit(); }

  private hit() {
    const [name, c] = PUD[this.i];
    this.n++;
    this.splash = 1;
    const { W, H } = this;
    this.drops.setParticleTint(c);
    this.drops.explode(26, W / 2, H * 0.82);
    this.sparkles.explode(10, W / 2, H * 0.8);
    this.paintMarks();
    this.tweens.add({ targets: this.marks[this.n - 1], scale: { from: this.marks[this.n - 1].scale * 1.8, to: this.marks[this.n - 1].scale }, duration: 400, ease: 'Back.Out' });
    this.api.audio.sfx('pop');
    this.api.audio.say([`puddle_${name}`], `A ${name} puddle!`);
  }

  /** a jump: the shoulders rise above where they usually are, then come back down (ported) */
  private jumped(b: Body) {
    const s = b.shoulder, y = b.mid.y;
    if (this.rest === null) this.rest = y;
    const up = this.rest - y;
    if (this.age < 1.5 || Math.abs(up) > s * 1.5) { this.rest += (y - this.rest) * 0.2; this.air = false; return false; }
    if (!this.air && up > s * 0.22) { this.air = true; return false; }
    if (!this.air) this.rest += (y - this.rest) * 0.04;
    if (this.air && up < s * 0.08) { this.air = false; return true; }
    return false;
  }

  update(_t: number, deltaMs: number) {
    const dt = Math.min(0.05, deltaMs / 1000);
    const { W, H, U } = this;
    this.clouds.forEach((c, i) => { c.x += U * 0.006 * (1 + i * 0.4) * dt; if (c.x - c.displayWidth / 2 > W) c.x = -c.displayWidth / 2; });

    const waiting = this.splash > 0 || this.n >= GOAL;
    const b = this.api.body();
    const tapped = this.api.input.takeTap();
    if (this.running) {
      this.age += dt;
      if (this.splash > 0) { this.splash -= dt; if (this.splash <= 0 && this.n < GOAL) this.i = (this.i + 1) % PUD.length; }
      if (b && this.jumped(b) && !waiting && !this.api.audio.busy) this.hit();
      if (this.api.mode === 'pointer' && tapped && !waiting && !this.api.audio.busy) this.hit();
    }

    // puddle, bigger for a moment after a splash
    const sp = Math.max(0, this.splash), grow = 1 + sp * 0.25;
    this.puddle.clear()
      .fillStyle(PUD[this.i][1]).fillEllipse(W / 2, H * 0.83, U * 0.76 * grow, U * 0.17 * grow)
      .fillStyle(0xffffff, 0.4).fillEllipse(W / 2 - U * 0.12, H * 0.815, U * 0.18, U * 0.036);

    // the frog rises with the child
    const target = b && this.rest !== null ? Math.max(0, this.rest - b.mid.y) * DPR : 0;
    this.lift += (target - this.lift) * Math.min(1, dt * 18);
    const hop = sp > 0.6 ? Math.sin((1 - sp) / 0.4 * Math.PI) * U * 0.08 : 0; // a little hop on every splash
    const up = Math.min(H * 0.3, this.lift * 1.5) + hop;
    this.frog.setTexture(up > U * 0.03 ? 'frog-jump' : 'frog-sit').setPosition(W / 2, H * 0.84 - up);

    if (this.running && this.n >= GOAL && !this.ended && !this.api.audio.busy) {
      this.ended = true;
      this.api.audio.sfx('cheer');
      this.api.audio.say(['puddle_done'], 'What big jumps!');
      this.api.audio.idle().then(() => setTimeout(() => { this.running = false; this.api.finish(); }, 1000 / (this.api.test ? 8 : 1)));
    }
  }

  stopGame() { this.running = false; }
}

runGame({
  title: 'Puddle Jumping',
  clips,
  backdrop: 'linear-gradient(#cfe6ff, #f3f9ff)',
  videoBackground: 0.3,
  preview: true,
  intro: 'Jump and splash! Clear the floor around your child first.',
  async mount(api, stage): Promise<GameInstance> {
    const scene = new PuddleScene(api);
    await startPhaser(stage, scene);
    await new Promise<void>((r) => (scene.sys.settings.status >= Phaser.Scenes.RUNNING ? r() : scene.events.once('create', () => r())));
    (window as unknown as { __game: unknown }).__game = { splashes: () => scene.n };
    return { start: () => scene.begin(), stop: () => scene.stopGame() };
  },
});
