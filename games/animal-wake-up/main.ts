// Animal Wake-Up: wave over a sleeping animal to wake it. Rules from the prototype:
// waving adds up the sideways movement over the animal and the total slowly drains; a ring fills
// as you wave. When full: "This is the cow" + its sound + "the cow says moo". Tapping also wakes;
// tapping an awake animal replays its sound. One animal at a time (each sound finishes first).
// The sky turns from night to day as the animals wake; 2 s after both are awake, "Two more friends!".
// Phase 1 fix #7: one round is 4 pages (8 animals) picked at random from the 12 pairs.
// Kept as is (owner to confirm): the hen's recorded sound is skipped, as in the prototype.
import Phaser from 'phaser';
import { runGame, type ShellApi, type GameInstance } from '../_shared/shell';
import { startPhaser, DPR } from '../_shared/phaser';
import { byName } from '../_shared/assets';

const clips = byName(import.meta.glob('./audio/*.mp3', { eager: true, query: '?url', import: 'default' }) as Record<string, string>);
const art = byName(import.meta.glob('./art/*.svg', { eager: true, query: '?url', import: 'default' }) as Record<string, string>);

const PAIRS: [string, string][] = [['cow', 'goat'], ['dog', 'cat'], ['sheep', 'horse'], ['hen', 'rooster'], ['duck', 'turkey'], ['frog', 'snake'],
  ['bird', 'parrot'], ['mouse', 'rabbit'], ['lion', 'tiger'], ['elephant', 'monkey'], ['bear', 'owl'], ['camel', 'bee']];
const PAGES = 4;
const cap = (k: string) => k[0].toUpperCase() + k.slice(1);
const FONT = '"Nunito Variable", Nunito, sans-serif';

interface Animal {
  k: string; i: number; wave: number; awake: boolean; lastX: number | null; lastId: string | null;
  disc: Phaser.GameObjects.Arc; img: Phaser.GameObjects.Image; zzz: Phaser.GameObjects.Text; name: Phaser.GameObjects.Text;
}

class WakeScene extends Phaser.Scene {
  running = false;
  page = 0;
  woke = 0;
  private pairs: [string, string][] = [];
  private a: Animal[] = [];
  private wait = 0;
  private finished = false;
  private t = 0;
  private day = 0;
  private sky!: Phaser.GameObjects.Graphics;
  private stars!: Phaser.GameObjects.Graphics;
  private moon!: Phaser.GameObjects.Image;
  private sun!: Phaser.GameObjects.Image;
  private hills!: Phaser.GameObjects.Image;
  private ring!: Phaser.GameObjects.Graphics;
  private pageText!: Phaser.GameObjects.Text;
  private hand!: Phaser.GameObjects.Image;
  private sparkles!: Phaser.GameObjects.Particles.ParticleEmitter;

  constructor(private api: ShellApi) { super('wake'); }
  get W() { return this.scale.width; }
  get H() { return this.scale.height; }
  get U() { return Math.min(this.W, this.H); }
  get R() { return Math.min(this.U * 0.27, Math.max(this.W, this.H) * 0.2); }
  private pos(i: number) {
    const { W, H } = this;
    return W >= H ? { x: W * (i ? 0.73 : 0.27), y: H * 0.55 } : { x: W * 0.5, y: H * (i ? 0.7 : 0.34) };
  }

  preload() {
    for (const [p, q] of PAIRS) for (const k of [p, q]) {
      this.load.svg(`${k}-awake`, art[`${k}-awake`], { width: 400, height: 400 });
      this.load.svg(`${k}-asleep`, art[`${k}-asleep`], { width: 400, height: 400 });
    }
    this.load.svg('moon', art.moon, { width: 240, height: 240 });
    this.load.svg('sun', art.sun, { width: 320, height: 320 });
    this.load.svg('hills', art.hills, { width: 2400, height: 450 });
    this.load.svg('sparkle', art.sparkle, { width: 64, height: 64 });
    this.load.svg('hand', this.api.handIcon, { width: 200, height: 200 });
  }

  create() {
    this.sky = this.add.graphics();
    this.stars = this.add.graphics();
    this.moon = this.add.image(0, 0, 'moon');
    this.sun = this.add.image(0, 0, 'sun').setAlpha(0);
    this.hills = this.add.image(0, 0, 'hills').setOrigin(0.5, 1);
    this.ring = this.add.graphics().setDepth(4);
    this.pageText = this.add.text(0, 0, '', { fontFamily: FONT, fontStyle: '900', color: '#ffffff' }).setOrigin(0.5).setDepth(5);
    this.sparkles = this.add.particles(0, 0, 'sparkle', {
      speed: { min: 160, max: 520 }, lifespan: 900, scale: { start: 1, end: 0 }, rotate: { min: 0, max: 180 },
      tint: [0xffffff, 0xffd166, 0xffe9a8], emitting: false,
    }).setDepth(7);
    this.hand = this.add.image(0, 0, 'hand').setDepth(10).setVisible(false);
    this.pairs = Phaser.Utils.Array.Shuffle([...PAIRS]).slice(0, PAGES);
    this.load_(0);
    this.layout();
    this.scale.on('resize', () => this.layout());
  }

  private load_(page: number) {
    this.page = page;
    this.a.forEach((o) => { o.disc.destroy(); o.img.destroy(); o.zzz.destroy(); o.name.destroy(); });
    this.a = this.pairs[page].map((k, i) => ({
      k, i, wave: 0, awake: false, lastX: null, lastId: null,
      disc: this.add.circle(0, 0, 10, 0xffffff, 0.14).setDepth(2),
      img: this.add.image(0, 0, `${k}-asleep`).setDepth(3),
      zzz: this.add.text(0, 0, 'z z', { fontFamily: FONT, fontStyle: '900', color: '#ffe9a8' }).setOrigin(0.5).setDepth(5),
      name: this.add.text(0, 0, cap(k), { fontFamily: FONT, fontStyle: '900', color: '#231c2c' }).setOrigin(0.5).setDepth(5).setVisible(false),
    }));
    this.wait = 0;
    this.pageText.setText(`${page + 1} of ${PAGES}`);
    this.layout();
    this.a.forEach((o) => { const s = o.img.scale; o.img.setScale(0); this.tweens.add({ targets: o.img, scale: s, duration: 450, ease: 'Back.Out', delay: o.i * 150 }); });
  }

  private layout() {
    const { W, H, U, R } = this;
    this.hills.setPosition(W / 2, H).setDisplaySize(Math.max(W, H * 2.2), Math.max(W, H * 2.2) * 0.1875);
    this.moon.setDisplaySize(U * 0.13, U * 0.13).setPosition(W * 0.5, H * 0.2);
    this.sun.setDisplaySize(U * 0.17, U * 0.17).setPosition(W * 0.5, H * 0.2);
    this.stars.clear().fillStyle(0xffffff);
    for (let i = 0; i < 40; i++) this.stars.fillCircle(((i * 197) % 100) / 100 * W, ((i * 89) % 60) / 100 * H, (2 + (i % 3)) * DPR);
    this.pageText.setFontSize(Math.round(U * 0.035)).setPosition(W / 2, H * 0.95);
    for (const o of this.a) {
      const p = this.pos(o.i);
      o.disc.setRadius(R * 0.95).setPosition(p.x, p.y);
      o.img.setDisplaySize(R * 1.7, R * 1.7).setPosition(p.x, p.y);
      o.zzz.setFontSize(Math.round(R * 0.3)).setPosition(p.x + R * 0.7, p.y - R * 0.7);
      o.name.setFontSize(Math.round(R * 0.24)).setPosition(p.x, p.y + R * 0.78);
    }
    this.hand.setDisplaySize(U * 0.13, U * 0.13);
  }

  begin() {
    this.running = true;
    this.api.audio.say(['shush', 'intro'], 'The animals are sleeping. Wave to wake them up.');
  }

  /** the real recording where there is one */
  private call(k: string) { return this.api.audio.has(`snd_${k}`) ? [`snd_${k}`] : []; }

  private wake(o: Animal) {
    o.awake = true;
    this.woke++;
    const p = this.pos(o.i);
    o.img.setTexture(`${o.k}-awake`).setRotation(0);
    this.tweens.add({ targets: o.img, scale: { from: o.img.scale * 0.7, to: o.img.scale }, duration: 500, ease: 'Back.Out' });
    o.disc.setFillStyle(0xfff5cc, 1);
    o.zzz.setVisible(false);
    o.name.setVisible(true);
    this.sparkles.explode(16, p.x, p.y);
    this.api.audio.sfx('whoosh');
    this.api.audio.say([`is_${o.k}`, ...(o.k === 'hen' ? [] : this.call(o.k)), `say_${o.k}`], `The ${o.k}!`);
  }

  update(_t: number, deltaMs: number) {
    const dt = Math.min(0.05, deltaMs / 1000);
    this.t += dt;
    const { W, H, U, R } = this;

    // sky: night to day as the animals wake
    const want = this.a.filter((o) => o.awake).length / 2;
    this.day += (want - this.day) * Math.min(1, dt * 2);
    const d = this.day;
    this.sky.clear().fillStyle(Phaser.Display.Color.GetColor(31 + d * 120, 43 + d * 170, 82 + d * 170)).fillRect(0, 0, W, H);
    this.stars.setAlpha((1 - d) * 0.8);
    this.moon.setAlpha(Math.max(0, 1 - d * 2));
    this.sun.setAlpha(Math.max(0, d * 2 - 1)).setRotation(this.t * 0.2);

    const h = this.api.hand();
    this.hand.setVisible(!!h && this.running);
    if (h) this.hand.setPosition(h.x * DPR, h.y * DPR);
    const tap = this.api.input.takeTap();
    const tx = this.api.input.x * DPR, ty = this.api.input.y * DPR;

    this.ring.clear();
    for (const o of this.a) {
      const p = this.pos(o.i);
      const over = !!h && Math.hypot(h.x * DPR - p.x, h.y * DPR - p.y) < R;
      if (over && o.lastId === h!.id && o.lastX !== null) o.wave += Math.abs(h!.x * DPR - o.lastX);
      o.lastX = over ? h!.x * DPR : null; o.lastId = over ? h!.id : null;
      if (!o.awake) o.wave = Math.max(0, o.wave - U * 0.03 * dt);
      const tapped = tap && Math.hypot(tx - p.x, ty - p.y) < R;
      if (this.running && !this.api.audio.busy) {
        if (!o.awake && (o.wave > U * 0.22 || tapped)) this.wake(o);
        else if (o.awake && tapped) this.api.audio.say(this.call(o.k).length ? this.call(o.k) : [`say_${o.k}`], cap(o.k));
      }
      if (o.awake) {
        if (!this.tweens.isTweening(o.img)) o.img.y = p.y - Math.abs(Math.sin(this.t * 4 + o.i)) * U * 0.03; // happy hop
      } else {
        o.img.setRotation(0.25 + Math.sin(this.t * 1.5 + o.i) * 0.03); // sleeping, breathing
        o.zzz.y = p.y - R * 0.7 + Math.sin(this.t * 2 + o.i) * 8 * DPR;
        o.zzz.setAlpha(0.6 + Math.sin(this.t * 2 + o.i) * 0.3);
        if (o.wave > 0) {
          this.ring.lineStyle(U * 0.014, 0xffd166).beginPath();
          this.ring.arc(p.x, p.y, R, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(1, o.wave / (U * 0.22))).strokePath();
        }
      }
    }

    if (this.running && !this.finished && !this.api.audio.busy && this.a.every((o) => o.awake)) {
      this.wait += dt;
      if (this.wait > 2) {
        if (this.page < PAGES - 1) { this.load_(this.page + 1); this.api.audio.say(['more'], 'Two more friends!'); }
        else { this.finished = true; this.running = false; this.api.finish(); }
      }
    }
  }

  stopGame() { this.running = false; }
  /** test hook: animal centres in CSS px */
  animals() { return this.a.map((o) => ({ ...this.pos(o.i), awake: o.awake })).map((p) => ({ x: p.x / DPR, y: p.y / DPR, awake: p.awake })); }
}

runGame({
  title: 'Animal Wake-Up',
  clips,
  backdrop: '#1f2b52',
  videoBackground: 0,
  preview: true,
  intro: 'The animals are sleeping. Wave your hand over them to wake them up.',
  async mount(api, stage): Promise<GameInstance> {
    const scene = new WakeScene(api);
    await startPhaser(stage, scene);
    await new Promise<void>((r) => (scene.sys.settings.status >= Phaser.Scenes.RUNNING ? r() : scene.events.once('create', () => r())));
    (window as unknown as { __game: unknown }).__game = { animals: () => scene.animals(), woke: () => scene.woke, page: () => scene.page };
    return { start: () => scene.begin(), stop: () => scene.stopGame() };
  },
});
