import Phaser from 'phaser';
import { createGarden } from '../world/garden';

export class TitleScene extends Phaser.Scene {
  constructor() { super('Title'); }

  create(): void {
    createGarden(this, false);
    const camera = this.cameras.main;
    const resize = () => {
      camera.setZoom(this.scale.width < 700 ? 0.65 : 0.95);
      camera.centerOn(700, 800);
    };
    resize();
    this.scale.on('resize', resize);
    const abort = new AbortController();
    const options = { signal: abort.signal };
    const dialog = document.querySelector<HTMLDialogElement>('#journal')!;
    document.querySelector<HTMLElement>('#title-screen')!.hidden = false;
    document.querySelector<HTMLElement>('#return-title')!.hidden = true;
    document.querySelector<HTMLElement>('#start-battle')!.hidden = true;
    document.querySelector('#start-game')!.addEventListener('click', () => this.scene.start('Garden'), options);
    document.querySelector('#show-controls')!.addEventListener('click', () => dialog.showModal(), options);
    document.querySelector('#close-journal')!.addEventListener('click', () => dialog.close(), options);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      abort.abort();
      dialog.close();
      this.scale.off('resize', resize);
    });
  }
}
