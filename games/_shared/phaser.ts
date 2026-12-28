// Phaser setup shared by the 2D games: a transparent canvas sized in device pixels (sharp on
// high-DPI screens), resized with the window. Scenes work in device pixels; use DPR to convert
// from the shell's CSS-pixel positions.
import Phaser from 'phaser';

export const DPR = Math.min(window.devicePixelRatio || 1, 2);

export function startPhaser(stage: HTMLElement, scene: Phaser.Scene): Promise<Phaser.Game> {
  return new Promise((resolve) => {
    const game = new Phaser.Game({
      type: Phaser.AUTO,
      parent: stage,
      transparent: true,
      width: Math.round(innerWidth * DPR),
      height: Math.round(innerHeight * DPR),
      scale: { mode: Phaser.Scale.NONE, zoom: 1 / DPR },
      banner: false,
      audio: { noAudio: true },
      input: false, // the shell handles mouse, touch, keys and the camera
      fps: { target: 60 },
      scene,
      callbacks: { postBoot: () => resolve(game) },
    });
    addEventListener('resize', () => game.scale.resize(Math.round(innerWidth * DPR), Math.round(innerHeight * DPR)));
  });
}

export { byName } from './assets';
