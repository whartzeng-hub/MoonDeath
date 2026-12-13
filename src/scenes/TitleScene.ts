import { imageUrl } from '../data/media';
import Phaser from 'phaser';
import { autoKey, readSave } from '../save';
import { regions } from '../data/map-assets';
import { settingsPage } from '../ui/GardenUI';
import { illustrations } from '../data/actors';
import { playScore } from '../audio';

export class TitleScene extends Phaser.Scene {
  constructor() { super('Title'); }

  create(): void {
    // Built stylesheets live under assets/, unlike the entry document.
    const cover = new URL(imageUrl(illustrations.cover), document.baseURI);
    document.documentElement.style.setProperty('--cover', `url("${cover.href}")`);
    const abort = new AbortController();
    const options = { signal: abort.signal };
    const menu = document.querySelector<HTMLElement>('#title-screen')!;
    const dialog = document.querySelector<HTMLDialogElement>('#journal')!;
    menu.hidden = false;
    let look = 'female';
    const portraits = menu.querySelectorAll<HTMLButtonElement>('[data-look]');
    portraits.forEach(button => {
      if (!button.querySelector('img')) {
        const pic = new Image();
        pic.alt = '';
        pic.src = imageUrl('assets/portraits/'+(button.dataset.look==='male'?'boy':'traveller')+'.png');
        button.prepend(pic);
      }
      button.setAttribute('aria-pressed',String(button.dataset.look===look));
      button.addEventListener('click',()=>{
        look = button.dataset.look!;
        portraits.forEach(item => item.setAttribute('aria-pressed',String(item===button)));
      }, options);
    });
    const start = (slot?: string) => {
      const save = slot ? readSave(slot) : undefined;
      playScore(save?.chapter ?? 0);
      this.scene.start('Garden', {save,look});
    };
    document.querySelector('#start-game')!.addEventListener('click', () => start(), options);
    for (const [id,slot,label] of [['resume-auto',autoKey,'继续旅程'],['continue-game','moondeath.garden','读取存档']]) {
      const button = document.getElementById(id)!;
      const save = readSave(slot);
      button.hidden = !save;
      if (!save) continue;
      button.textContent = label + ' · ' + (save.flags?.includes('kane') ? '结局' : regions[save.chapter ?? 0][1]);
      button.addEventListener('click', () => start(slot), options);
    }
    document.querySelector('#show-controls')!.addEventListener('click', () => {
      settingsPage(dialog);
      dialog.showModal();
    }, options);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      abort.abort(); menu.hidden = true; dialog.close();
    });
  }
}
