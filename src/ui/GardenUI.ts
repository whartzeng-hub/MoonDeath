/** The DOM handles readable, responsive UI; Phaser handles the world. */
export class GardenUI {
  private readonly abort = new AbortController();
  private readonly dialog = document.querySelector<HTMLDialogElement>('#journal')!;
  private readonly prompt = document.querySelector<HTMLElement>('#interaction-prompt')!;
  private readonly interactButton = document.querySelector<HTMLButtonElement>('#touch-interact')!;
  private readonly toast = document.querySelector<HTMLElement>('#toast')!;
  private nearWell = false;
  private toastTimer: ReturnType<typeof setTimeout> | undefined;

  constructor(private readonly resetInput: () => void, returnToTitle: () => void) {
    document.querySelector<HTMLElement>('#title-screen')!.hidden = true;
    document.querySelector<HTMLElement>('#hud')!.hidden = false;
    document.querySelector<HTMLElement>('#return-title')!.hidden = false;
    const options = { signal: this.abort.signal };
    document.querySelector('#open-menu')!.addEventListener('click', () => this.openJournal(), options);
    document.querySelector('#close-journal')!.addEventListener('click', () => this.dialog.close(), options);
    document.querySelector('#return-title')!.addEventListener('click', returnToTitle, options);
    this.interactButton.addEventListener('click', () => this.interact(), options);
    document.addEventListener('keydown', (event) => {
      if (event.code === 'Escape' && !event.repeat) {
        event.preventDefault();
        this.dialog.open ? this.dialog.close() : this.openJournal();
      }
      if (event.code === 'KeyE' && !event.repeat) this.interact();
    }, options);
    this.dialog.addEventListener('cancel', (event) => { event.preventDefault(); this.dialog.close(); }, options);
    this.dialog.addEventListener('close', resetInput, options);
  }

  get paused(): boolean { return this.dialog.open; }

  setNearWell(near: boolean): void {
    if (this.nearWell === near) return;
    this.nearWell = near;
    this.prompt.hidden = !near;
    this.interactButton.disabled = !near;
  }

  private openJournal(): void { this.resetInput(); if (!this.dialog.open) this.dialog.showModal(); }

  private interact(): void {
    if (!this.nearWell || this.paused) return;
    this.toast.textContent = '石沿微凉。井底倒映着一轮沉默的月亮。';
    this.toast.hidden = false;
    clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => { this.toast.hidden = true; }, 3800);
  }

  destroy(): void {
    this.abort.abort();
    this.dialog.close();
    clearTimeout(this.toastTimer);
    this.prompt.hidden = true;
    this.toast.hidden = true;
    document.querySelector<HTMLElement>('#hud')!.hidden = true;
  }
}
