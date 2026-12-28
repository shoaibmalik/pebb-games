// __TITLE__: starter game. Touch the star 5 times. Replace with the real game.
// The shell (../_shared/shell.ts) handles camera, loading, audio, captions and the end screen.
import Phaser from 'phaser';
import { runGame, type ShellApi } from '../_shared/shell';
import { startPhaser, DPR } from '../_shared/phaser';
import { byName } from '../_shared/assets';

// Put narrator clips in ./audio/<name>.mp3; every game needs "done.mp3" for the end.
const clips = byName(import.meta.glob('./audio/*.mp3', { eager: true, query: '?url', import: 'default' }) as Record<string, string>);

class Starter extends Phaser.Scene {
  running = false;
  private star!: Phaser.GameObjects.Arc;
  private hand!: Phaser.GameObjects.Image;
  private hits = 0;
  constructor(private api: ShellApi) { super('starter'); }
  preload() { this.load.svg('hand', this.api.handIcon, { width: 200, height: 200 }); }
  create() {
    this.star = this.add.circle(0, 0, 10, 0xffc300);
    this.hand = this.add.image(0, 0, 'hand').setVisible(false);
    this.move();
  }
  move() {
    const U = Math.min(this.scale.width, this.scale.height);
    this.star.setRadius(U * 0.1).setPosition(this.scale.width * (0.2 + Math.random() * 0.6), this.scale.height * (0.25 + Math.random() * 0.5));
    this.hand.setDisplaySize(U * 0.13, U * 0.13);
  }
  update() {
    const h = this.api.hand();
    this.hand.setVisible(!!h && this.running);
    if (!h || !this.running) return;
    this.hand.setPosition(h.x * DPR, h.y * DPR);
    if (Math.hypot(h.x * DPR - this.star.x, h.y * DPR - this.star.y) < this.star.radius) {
      this.api.audio.sfx('pop');
      if (++this.hits >= 5) { this.running = false; this.api.finish(); } else this.move();
    }
  }
}

runGame({
  title: '__TITLE__',
  clips,
  backdrop: 'linear-gradient(#bfe7ff, #f0faff)',
  videoBackground: 0.25,
  preview: true,
  intro: 'Touch the star with your hand.',
  async mount(api, stage) {
    const scene = new Starter(api);
    await startPhaser(stage, scene);
    return { start: () => { scene.running = true; }, stop: () => { scene.running = false; } };
  },
});
