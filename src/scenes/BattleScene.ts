import Phaser from 'phaser';
import { advanceBattle, submitAction } from '../combat/battle';
import type { BattleCommand, BattleState } from '../combat/types';
import { BattleEffects } from '../ui/BattleEffects';
import { BattleUI } from '../ui/BattleUI';
import { createPlayerTexture } from '../world/garden';

export class BattleScene extends Phaser.Scene {
  private battle!: BattleState;
  private ui!: BattleUI;

  constructor() { super('Battle'); }

  create(data: { battleState: BattleState; onEnd?: (state: BattleState) => void }): void {
    this.battle = data.battleState;
    this.cameras.main.setBackgroundColor('#0b151b');
    createPlayerTexture(this);
    if (!this.textures.exists('garden-shadow')) {
      const shape = this.make.graphics({ x: 0, y: 0 });
      // Original placeholder: a thorned hood, broad cloak and two pale eyes.
      shape.fillStyle(0x182830).fillTriangle(64, 25, 10, 145, 118, 145);
      shape.fillStyle(0x263d43).fillEllipse(64, 63, 61, 87);
      shape.fillStyle(0x0a1118).fillEllipse(64, 65, 38, 49);
      shape.lineStyle(5, 0x304b4b).lineBetween(41, 48, 20, 9).lineBetween(87, 48, 106, 9);
      shape.lineStyle(3, 0x304b4b).lineBetween(27, 22, 10, 19).lineBetween(101, 19, 117, 13);
      shape.fillStyle(0xc4d5ad).fillCircle(56, 63, 3).fillCircle(72, 63, 3);
      shape.generateTexture('garden-shadow', 128, 160);
      shape.destroy();
    }
    const background = this.add.graphics();
    const effects = new BattleEffects(this, this.battle);
    const resize = () => {
      const w = this.scale.width, h = this.scale.height;
      background.clear();
      background.fillStyle(0x12242b).fillEllipse(w / 2, h * 0.45, w * 0.95, h * 0.78);
      background.lineStyle(1, 0x6a8972, 0.18).strokeEllipse(w / 2, h * 0.49, w * 0.75, h * 0.2);
      background.fillStyle(0x9db79b, 0.2).fillCircle(w / 2, h * 0.26, 34);
      for (let i = 0; i < 32; i++) background.fillStyle(0xcadac5, 0.1 + i % 3 * 0.06).fillCircle((i * 137 % 997) / 997 * w, (i * 73 % 439) / 439 * h * 0.55, 1);
      effects.resize(w, h);
    };
    resize();
    this.scale.on('resize', resize);
    this.ui = new BattleUI(this.battle, (command) => this.choose(command), () => {
      if (!this.battle.result) return;
      data.onEnd?.(this.battle);
      this.scene.stop();
      this.scene.wake('Garden');
    }, (event, shown) => effects.play(event, shown));
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.scale.off('resize', resize);
      this.ui.destroy();
      effects.destroy();
    });
    const automatic = advanceBattle(this.battle);
    this.battle = automatic.state;
    void this.ui.play(automatic.events, this.battle);
  }

  private choose(command: BattleCommand): void {
    const result = submitAction(this.battle, command);
    if (!result.accepted) { void this.ui.play([], this.battle); return; }
    const automatic = advanceBattle(result.state);
    this.battle = automatic.state;
    void this.ui.play([...result.events, ...automatic.events], this.battle);
  }
}
