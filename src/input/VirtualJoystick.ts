import { joystickDirection, type Direction } from './movement';

/** Pointer Events handle mouse, touch and pen without a second input library. */
export class VirtualJoystick {
  private readonly pad = document.querySelector<HTMLElement>('#joystick')!;
  private readonly knob = document.querySelector<HTMLElement>('#joystick-knob')!;
  private readonly abort = new AbortController();
  private pointerId: number | null = null;
  private value: Direction = { x: 0, y: 0 };

  constructor() {
    const options = { signal: this.abort.signal };
    this.pad.addEventListener('pointerdown', (event) => {
      if (this.pointerId !== null) return;
      event.preventDefault();
      this.pointerId = event.pointerId;
      // Capturing keeps tracking a finger after it leaves the circular pad.
      this.pad.setPointerCapture(event.pointerId);
      this.update(event);
    }, options);
    this.pad.addEventListener('pointermove', (event) => {
      if (event.pointerId === this.pointerId) this.update(event);
    }, options);
    for (const name of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) {
      this.pad.addEventListener(name, (event) => {
        if (event.pointerId === this.pointerId) this.reset();
      }, options);
    }
    window.addEventListener('blur', () => this.reset(), options);
    window.addEventListener('resize', () => this.reset(), options);
    document.addEventListener('visibilitychange', () => this.reset(), options);
  }

  private update(event: PointerEvent): void {
    const rect = this.pad.getBoundingClientRect();
    const radius = rect.width * 0.33;
    this.value = joystickDirection(event.clientX - rect.left - rect.width / 2, event.clientY - rect.top - rect.height / 2, radius);
    this.knob.style.transform = `translate(${this.value.x * radius}px, ${this.value.y * radius}px)`;
  }

  read(): Direction { return this.value; }

  reset(): void {
    const pointerId = this.pointerId;
    this.pointerId = null;
    this.value = { x: 0, y: 0 };
    this.knob.style.transform = '';
    if (pointerId !== null && this.pad.hasPointerCapture(pointerId)) this.pad.releasePointerCapture(pointerId);
  }

  destroy(): void { this.reset(); this.abort.abort(); }
}
