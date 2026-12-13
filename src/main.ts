import Phaser from 'phaser';
import { TitleScene } from './scenes/TitleScene';
import { GardenScene } from './scenes/GardenScene';
import { BattleScene } from './scenes/BattleScene';
import './style.css';

// Make startup/runtime failures visible instead of leaving a blank canvas.
const showError = () => { document.querySelector<HTMLElement>('#fatal-error')!.hidden = false; };
window.addEventListener('error', showError);
window.addEventListener('unhandledrejection', showError);

const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  backgroundColor: '#0b1215',
  antialias: false,
  pixelArt: true,
  scale: {
    mode: Phaser.Scale.RESIZE,
    width: window.innerWidth,
    height: window.innerHeight,
  },
  physics: {
    default: 'arcade',
    arcade: { gravity: { x: 0, y: 0 }, debug: false },
  },
  scene: [TitleScene, GardenScene, BattleScene],
});

if (import.meta.hot) import.meta.hot.dispose(() => {
  window.removeEventListener('error', showError);
  window.removeEventListener('unhandledrejection', showError);
  game.destroy(true);
});
