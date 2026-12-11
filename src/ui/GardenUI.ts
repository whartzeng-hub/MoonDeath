import { gardenInteractionCopy, type GardenInteractionCopy } from '../data/garden-interactions';
import type { GardenInteraction } from '../world/tiledGarden';

/** DOM controls for the garden. World objects stay in Phaser, readable copy stays here. */
export class GardenUI {
  private readonly abort = new AbortController();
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
    returnToTitle: () => void,
    private readonly onInteract: (interaction: GardenInteraction) => void,
  ) {
    document.querySelector<HTMLElement>('#title-screen')!.hidden = true;
    document.querySelector<HTMLElement>('#hud')!.hidden = false;
    document.querySelector<HTMLElement>('#return-title')!.hidden = false;
    const options = { signal: this.abort.signal };
    document.querySelector('#open-menu')!.addEventListener('click', () => this.openJournal(), options);
    document.querySelector('#close-journal')!.addEventListener('click', () => this.journal.close(), options);
    document.querySelector('#return-title')!.addEventListener('click', returnToTitle, options);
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

  get paused(): boolean { return this.journal.open || this.conversation.open; }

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
