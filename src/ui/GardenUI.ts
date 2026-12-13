import { gardenInteractionCopy, type GardenInteractionCopy } from '../data/garden-interactions';
import type { GardenInteraction } from '../world/tiledGarden';

/** DOM controls for the garden. World objects stay in Phaser, readable copy stays here. */
export class GardenUI {
  private abort = new AbortController();
  private suspended = false;
  private readonly journal = document.querySelector<HTMLDialogElement>('#journal')!;
  private readonly conversation = document.querySelector<HTMLDialogElement>('#conversation')!;
  private readonly conversationTitle = document.querySelector<HTMLElement>('#conversation-title')!;
  private readonly conversationText = document.querySelector<HTMLElement>('#conversation-text')!;
  private readonly prompt = document.querySelector<HTMLElement>('#interaction-prompt')!;
  private readonly promptText = this.prompt.querySelector<HTMLElement>('span')!;
  private readonly interactButton = document.querySelector<HTMLButtonElement>('#touch-interact')!;
  private readonly toast = document.querySelector<HTMLElement>('#toast')!;
  private currentInteraction: GardenInteraction | undefined;
  private toastTimer: ReturnType<typeof setTimeout> | undefined;

  constructor(
    private readonly resetInput: () => void,
    private readonly returnToTitle: () => void,
    private readonly onInteract: (interaction: GardenInteraction) => void,
    private readonly onBattle: (id?: string) => void,
    private readonly rest: () => void,
    private readonly collect: () => void,
    private readonly save: () => boolean,
  ) {
    document.querySelector<HTMLElement>('#title-screen')!.hidden = true;
    document.querySelector<HTMLElement>('#hud')!.hidden = false;
    document.querySelector<HTMLElement>('#return-title')!.hidden = false;
    document.querySelector<HTMLElement>('#start-battle')!.hidden = false;
    document.querySelector<HTMLElement>('#save-status')!.textContent = '';
    this.bindEvents();
  }

  private bindEvents(): void {
    const options = { signal: this.abort.signal };
    document.querySelector('#open-menu')!.addEventListener('click', () => this.openJournal(), options);
    document.querySelector('#close-journal')!.addEventListener('click', () => this.journal.close(), options);
    document.querySelector('#return-title')!.addEventListener('click', this.returnToTitle, options);
    document.querySelector('#start-battle')!.addEventListener('click', () => this.onBattle(), options);
    document.querySelector('#enter-encounter')!.addEventListener('click', () => this.onBattle(document.querySelector<HTMLSelectElement>('#encounter-choice')!.value), options);
    document.querySelector('#garden-rest')!.addEventListener('click', this.rest, options);
    document.querySelector('#collect-supplies')!.addEventListener('click', this.collect, options);
    document.querySelector('#save-game')!.addEventListener('click', () => {
      document.querySelector<HTMLElement>('#save-status')!.textContent =
        this.save() ? '进度已保存。' : '浏览器无法保存进度。';
    }, options);
    document.querySelector('#close-conversation')!.addEventListener('click', () => this.conversation.close(), options);
    this.interactButton.addEventListener('click', () => this.interact(), options);
    document.addEventListener('keydown', (event) => {
      if (event.code === 'Escape' && !event.repeat) {
        event.preventDefault();
        if (this.conversation.open) this.conversation.close();
        else if (this.journal.open) this.journal.close();
        else this.openJournal();
      }
      if (event.code === 'KeyE' && !event.repeat) this.interact();
    }, options);
    this.journal.addEventListener('cancel', (event) => { event.preventDefault(); this.journal.close(); }, options);
    this.conversation.addEventListener('cancel', (event) => { event.preventDefault(); this.conversation.close(); }, options);
    this.journal.addEventListener('close', () => { this.resetInput(); this.updatePrompt(); }, options);
    this.conversation.addEventListener('close', () => { this.resetInput(); this.updatePrompt(); }, options);
  }

  setJourney(resources: string, encounters: { id: string; name: string }[], canFight: boolean, collected: boolean): void {
    const supplies = document.querySelector<HTMLButtonElement>('#collect-supplies')!;
    supplies.disabled = collected;
    supplies.textContent = collected ? '包裹已领取' : '领取旅人包裹';
    document.querySelector<HTMLElement>('#journey')!.hidden = false;
    document.querySelector('#journey-resources')!.textContent = resources;
    const select = document.querySelector<HTMLSelectElement>('#encounter-choice')!;
    if (!select.length) select.replaceChildren(...encounters.map((entry) => new Option(entry.name, entry.id)));
    document.querySelector<HTMLButtonElement>('#enter-encounter')!.disabled = !canFight;
  }

  get paused(): boolean { return this.suspended || this.journal.open || this.conversation.open; }

  setCognition(value: number): void {
    document.querySelector<HTMLElement>('#cognition')!.textContent = `认知 ${value}`;
  }

  suspend(): void {
    this.suspended = true;
    this.abort.abort();
    this.journal.close();
    this.conversation.close();
    clearTimeout(this.toastTimer);
    this.toast.hidden = true;
    this.prompt.hidden = true;
    document.querySelector<HTMLElement>('#hud')!.hidden = true;
  }

  resume(): void {
    if (!this.suspended) return;
    this.suspended = false;
    this.abort = new AbortController();
    this.bindEvents();
    this.resetInput();
    document.querySelector<HTMLElement>('#hud')!.hidden = false;
    this.updatePrompt();
    document.querySelector<HTMLButtonElement>('#open-menu')!.focus();
  }

  setInteraction(interaction: GardenInteraction | undefined): void {
    this.currentInteraction = interaction;
    this.updatePrompt();
  }

  showInvestigation(dataId: string): void {
    const copy = gardenInteractionCopy[dataId] ?? fallbackCopy(dataId);
    this.resetInput();
    this.showToast(`${copy.title}：${copy.text}`);
  }

  showNpcDialog(dataId: string): void {
    const copy = gardenInteractionCopy[dataId] ?? fallbackCopy(dataId);
    this.resetInput();
    this.conversationTitle.textContent = copy.title;
    this.conversationText.textContent = copy.text;
    if (!this.conversation.open) this.conversation.showModal();
    this.updatePrompt();
  }

  showExit(message: string): void {
    this.resetInput();
    this.showToast(message);
  }

  private openJournal(): void {
    this.resetInput();
    if (!this.journal.open && !this.conversation.open) this.journal.showModal();
    this.updatePrompt();
  }

  private interact(): void {
    if (this.paused || !this.currentInteraction) return;
    this.onInteract(this.currentInteraction);
  }

  private updatePrompt(): void {
    const copy = this.currentInteraction && (gardenInteractionCopy[this.currentInteraction.dataId]
      ?? fallbackCopy(this.currentInteraction.dataId));
    const visible = Boolean(copy) && !this.paused;
    this.prompt.hidden = !visible;
    this.interactButton.disabled = !visible;
    if (copy) {
      this.promptText.textContent = copy.prompt;
      this.interactButton.setAttribute('aria-label', copy.prompt);
    }
  }

  private showToast(message: string): void {
    this.toast.textContent = message;
    this.toast.hidden = false;
    clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => { this.toast.hidden = true; }, 3800);
  }

  destroy(): void {
    document.querySelector<HTMLElement>('#journey')!.hidden = true;
    this.abort.abort();
    this.journal.close();
    this.conversation.close();
    clearTimeout(this.toastTimer);
    this.prompt.hidden = true;
    this.interactButton.disabled = true;
    this.toast.hidden = true;
    document.querySelector<HTMLElement>('#hud')!.hidden = true;
  }
}

function fallbackCopy(dataId: string): GardenInteractionCopy {
  return { prompt: '调查', title: dataId, text: '这里暂时没有更多记录。' };
}
