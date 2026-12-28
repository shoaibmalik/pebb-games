// Fruit Basket: step left and right to catch the fruit you hear. Rules from the prototype:
// the basket follows the middle of the shoulders (no hand icon); a fruit falls every 2.4 s and
// every other one is the fruit asked for. Catching it says the number; a different fruit bounces
// away and is named ("Banana"). After 5: "You got the apples!". 4 rounds, each a different fruit.
// Phase 1 fix #3: the "wrong fruit" tone never plays over the narrator (shared audio queue).
import Phaser from 'phaser';
import { runGame, type ShellApi, type GameInstance } from '../_shared/shell';
import { startPhaser, DPR } from '../_shared/phaser';
import { byName } from '../_shared/assets';

const clips = byName(import.meta.glob('./audio/*.mp3', { eager: true, query: '?url', import: 'default' }) as Record<string, string>);
const art = byName(import.meta.glob('./art/*.svg', { eager: true, query: '?url', import: 'default' }) as Record<string, string>);

const FRUIT = ['apple', 'banana', 'orange', 'grapes', 'mango', 'strawberry'] as const;
const PER_ROUND = 5;
const ROUNDS = 4;
const cap = (s: string) => s[0].toUpperCase() + s.slice(1);

interface Fruit { img: Phaser.GameObjects.Image; k: number; vy: number; vx: number; no: boolean }

class BasketScene extends Phaser.Scene {
  running = false;
  round = 0;
  got = 0;
  private order: number[] = [];
  private want = 0;
  private fruit: Fruit[] = [];
  private next = 3;
  private count = 0;
  private praised = false;
  private wait = 0;
  private done = false;
  private bx = 0;
  private basket!: Phaser.GameObjects.Image;
  private inBasket: Phaser.GameObjects.Image[] = [];
  private leaves!: Phaser.GameObjects.Graphics;
  private hills!: Phaser.GameObjects.Image;
  private clouds: Phaser.GameObjects.Image[] = [];
  private card!: Phaser.GameObjects.Container;
  private cardBg!: Phaser.GameObjects.Graphics;
  private cardImg!: Phaser.GameObjects.Image;
  private cardText!: Phaser.GameObjects.Text;
  private burst!: Phaser.GameObjects.Particles.ParticleEmitter;
  private confetti!: Phaser.GameObjects.Particles.ParticleEmitter;

  constructor(private api: ShellApi) { super('basket'); }
  get W() { return this.scale.width; }
  get H() { return this.scale.height; }
  get U() { return Math.min(this.W, this.H); }
  get size() { return this.U * 0.14; }
  get by() { return this.H * 0.8; }

  preload() {
    for (const f of FRUIT) this.load.svg(f, art[`fruit-${f}`], { width: 320, height: 320 });
    this.load.svg('basket', art.basket, { width: 520, height: 400 });
    this.load.svg('hills', art.hills, { width: 2400, height: 450 });
    this.load.svg('cloud', art.cloud, { width: 480, height: 240 });
    this.load.svg('dot', art.dot, { width: 32, height: 32 });
  }

  create() {
    this.clouds = [0, 1].map(() => this.add.image(0, 0, 'cloud').setAlpha(0.9));
    this.hills = this.add.image(0, 0, 'hills').setOrigin(0.5, 1);
    this.leaves = this.add.graphics().setDepth(1);
    this.basket = this.add.image(0, 0, 'basket').setDepth(4);
    this.cardBg = this.add.graphics();
    this.cardImg = this.add.image(0, 0, 'apple');
    this.cardText = this.add.text(0, 0, '', { fontFamily: '"Nunito Variable", Nunito, sans-serif', fontStyle: '900', color: '#231c2c' }).setOrigin(0.5);
    this.card = this.add.container(0, 0, [this.cardBg, this.cardImg, this.cardText]).setDepth(6);
    this.burst = this.add.particles(0, 0, 'dot', {
      speed: { min: 200, max: 600 }, lifespan: 700, scale: { start: 0.8, end: 0 }, gravityY: 900,
      tint: [0xff4f5a, 0xffd23f, 0x38b000, 0xff9f1c, 0xffffff], emitting: false,
    }).setDepth(7);
    this.confetti = this.add.particles(0, 0, 'dot', {
      speedX: { min: -420, max: 420 }, speedY: { min: -1200, max: -500 }, lifespan: 2200, gravityY: 1100,
      scale: { start: 0.8, end: 0.5 }, tint: [0xff5a5f, 0x3a86ff, 0x38b000, 0xffc300, 0xff70c0, 0x9d4edd], emitting: false,
    }).setDepth(8);
    this.bx = this.W / 2;
    this.layout();
    this.scale.on('resize', () => this.layout());
  }

  private layout() {
    const { W, H, U } = this;
    this.clouds.forEach((c, i) => c.setScale((U / 1000) * (0.7 + i * 0.3)).setPosition(W * (0.4 + i * 0.4), H * (0.2 + i * 0.06)));
    this.hills.setPosition(W / 2, H).setDisplaySize(Math.max(W, H * 2.2), Math.max(W, H * 2.2) * 0.1875);
    const g = this.leaves.clear();
    for (let i = 0; i < 6; i++) g.fillStyle(i % 2 ? 0x43a047 : 0x4caf50).fillCircle(W * (i / 5), -H * 0.02, U * 0.16);
    this.basket.setDisplaySize(this.size * 2.1, this.size * 2.1 * (200 / 260));
    // the card shows which fruit to catch
    const cw = U * 0.24, ch = U * 0.22;
    this.cardBg.clear().fillStyle(0xffffff, 0.95).fillRoundedRect(0, 0, cw, ch, U * 0.03);
    this.cardImg.setDisplaySize(U * 0.13, U * 0.13).setPosition(cw / 2, ch * 0.4);
    this.cardText.setFontSize(Math.round(U * 0.036)).setPosition(cw / 2, ch * 0.83);
    this.card.setPosition(Math.max(14 * DPR, W * 0.02), H * 0.16);
    this.fruit.forEach((f) => f.img.setDisplaySize(this.size * 1.4, this.size * 1.4));
  }

  begin() {
    this.order = Phaser.Utils.Array.Shuffle([...FRUIT.keys()]).slice(0, ROUNDS);
    this.round = 0;
    this.running = true;
    this.startRound();
  }

  private startRound() {
    this.want = this.order[this.round];
    this.got = 0; this.next = 3; this.wait = 0; this.count = 0; this.praised = false;
    this.inBasket.forEach((i) => i.destroy()); this.inBasket = [];
    const n = FRUIT[this.want];
    this.cardImg.setTexture(n).setDisplaySize(this.U * 0.13, this.U * 0.13);
    this.cardText.setText(n);
    this.tweens.add({ targets: this.card, scale: { from: 0.6, to: 1 }, duration: 380, ease: 'Back.Out' });
    this.api.audio.say([`catch_${n}`], `Catch the ${n}!`);
  }

  private spawn() {
    this.count++;
    const k = this.count % 2 ? this.want : (this.want + 1 + Math.floor(Math.random() * 5)) % 6;
    const img = this.add.image(this.W * (0.18 + Math.random() * 0.64), this.H * 0.08, FRUIT[k]).setDepth(5);
    img.setDisplaySize(this.size * 1.4, this.size * 1.4);
    this.fruit.push({ img, k, vy: this.H * 0.15, vx: 0, no: false });
  }

  update(_t: number, deltaMs: number) {
    const dt = Math.min(0.05, deltaMs / 1000);
    const { W, H, size, by } = this;
    this.clouds.forEach((c, i) => { c.x += this.U * 0.008 * (1 + i * 0.5) * dt; if (c.x - c.displayWidth / 2 > W) c.x = -c.displayWidth / 2; });

    // basket follows the child's body; touch, mouse or arrow keys also work
    const input = this.api.input, b = this.api.body();
    if (input.active) this.bx += (input.x * DPR - this.bx) * (1 - Math.pow(0.8, dt * 60));
    else if (b) {
      const goal = Math.max(size, Math.min(W - size, W / 2 + (b.mid.x * DPR - W / 2) * 1.5));
      this.bx += (goal - this.bx) * (1 - Math.pow(0.75, dt * 60));
    }
    this.basket.setPosition(this.bx, by);
    this.inBasket.forEach((im, i) => im.setPosition(this.bx + (i - 2) * size * 0.3, by - size * 0.35));

    if (!this.running) return;
    this.next -= dt;
    if (this.next <= 0 && this.got < PER_ROUND) { this.spawn(); this.next = 2.4; }

    for (const f of [...this.fruit]) {
      f.img.y += f.vy * dt;
      f.img.x += f.vx * dt;
      if (f.no) f.img.rotation += dt * 8;
      if (this.got < PER_ROUND && !f.no && f.img.y > by - size * 0.7 && f.img.y < by + size * 0.3 && Math.abs(f.img.x - this.bx) < size * 1.15) {
        if (f.k === this.want) this.catch(f);
        else {
          f.no = true;
          f.vx = (f.img.x < this.bx ? -1 : 1) * W * 0.25;
          f.vy = -H * 0.1;
          this.api.audio.sfx('soft');
          const n = FRUIT[f.k];
          if (!this.api.audio.busy) this.api.audio.say([`that_${n}`], cap(n));
        }
      }
      if (f.no) f.vy += H * 0.6 * dt;
      if (f.img.y > H * 0.97 || f.img.x < -size || f.img.x > W + size) this.remove(f);
    }

    if (this.got === PER_ROUND && !this.api.audio.busy) {
      if (!this.praised) {
        this.praised = true;
        this.api.audio.sfx('cheer');
        for (let i = 0; i < 4; i++) this.confetti.explode(12, W * (0.15 + i * 0.23), H * 1.02);
        this.api.audio.say([`got_${FRUIT[this.want]}`], 'Yay!');
      } else if ((this.wait += dt) > 1.5 && !this.done) {
        if (++this.round >= ROUNDS) { this.round = ROUNDS - 1; this.done = true; this.running = false; this.api.finish(); }
        else this.startRound();
      }
    }
  }

  private remove(f: Fruit) { f.img.destroy(); this.fruit = this.fruit.filter((o) => o !== f); }

  private catch(f: Fruit) {
    const x = f.img.x;
    this.remove(f);
    this.got++;
    const small = this.add.image(0, 0, FRUIT[f.k]).setDepth(5).setDisplaySize(this.size * 0.6, this.size * 0.6);
    this.inBasket.push(small);
    this.burst.explode(18, x, this.by - this.size * 0.5);
    this.tweens.add({ targets: this.basket, scaleY: this.basket.scaleY * 0.9, duration: 120, yoyo: true, ease: 'Quad.Out' });
    this.api.audio.sfx('pop');
    this.api.audio.say([`n${this.got}`], `${this.got}!`);
    if (this.got === PER_ROUND) [...this.fruit].forEach((o) => this.remove(o));
  }

  stopGame() { this.running = false; }
  /** test hooks, CSS px */
  fruits() { return this.fruit.map((f) => ({ x: f.img.x / DPR, y: f.img.y / DPR, want: f.k === this.want && !f.no })); }
  caught() { return this.round * PER_ROUND + this.got; }
}

runGame({
  title: 'Fruit Basket',
  clips,
  backdrop: 'linear-gradient(#9fdcff, #eaf8ff)',
  videoBackground: 0.22,
  preview: true,
  intro: 'Step left and right to catch the fruit you hear.',
  async mount(api, stage): Promise<GameInstance> {
    const scene = new BasketScene(api);
    await startPhaser(stage, scene);
    await new Promise<void>((r) => (scene.sys.settings.status >= Phaser.Scenes.RUNNING ? r() : scene.events.once('create', () => r())));
    (window as unknown as { __game: unknown }).__game = { fruits: () => scene.fruits(), caught: () => scene.caught(), round: () => scene.round };
    return { start: () => scene.begin(), stop: () => scene.stopGame() };
  },
});
