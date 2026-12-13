import { imageUrl } from '../data/media';
import Phaser from 'phaser';
import { advanceBattle, submitAction } from '../combat/battle';
import type { BattleCommand, BattleState } from '../combat/types';
import { BattleEffects } from '../ui/BattleEffects';
import { BattleUI } from '../ui/BattleUI';
import { combatArt } from '../data/combat-art';
import { BattleStage } from '../ui/BattleStage';
import '../battle.css';

export class BattleScene extends Phaser.Scene {
  private battle!: BattleState;
  private ui!: BattleUI;

  constructor() { super('Battle'); }

  init(data: { battleState: BattleState }): void {
    this.battle = data.battleState;
  }

  preload(): void {
    const enemy = this.battle.combatants.enemy;
    const ids = [this.battle.campaign?.look==='male'?'boy':'traveller', enemy.maxMp ? enemy.id : 'shadow'];
    if (this.battle.encounterId === 'kane') ids.push('girl');
    const count=enemy.id==='wick'?2:this.battle.campaign?.phases.length??1;
    for(let i=2;i<=count;i++) {
      ids.push(enemy.id+'-'+i);
      const key='arena-'+(i===3?'dawn':enemy.id);
      if(!this.textures.exists(key)) this.load.image(key,imageUrl('assets/folio/'+key+'.png'));
    }
    for (const id of ids) {
      const art = combatArt(id);
      if (!this.textures.exists(art.key)) this.load.image(art.key, imageUrl(art.file));
    }
  }

  create(data: { onEnd?: (state: BattleState) => void }): void {
    this.cameras.main.setBackgroundColor('#0b151b');
    const stage = new BattleStage(this, this.battle.combatants.enemy.id);
    const effects = new BattleEffects(this, this.battle);
    const resize = () => {
      const w = this.scale.width, h = this.scale.height;
      stage.resize(w, h);
      effects.resize(w, h);
    };
    resize();
    this.scale.on('resize', resize);
    let leaving = false;
    this.ui = new BattleUI(this.battle, (command) => this.choose(command), () => {
      if (!this.battle.result || leaving) return;
      leaving = true;
      data.onEnd?.(this.battle);
      this.scene.stop();
      this.scene.wake('Garden');
    }, (event, shown) => {
      if(event.type==="phase") stage.change(event.phase===3?"dawn":shown.combatants.enemy.id);
      return effects.play(event,shown);
    });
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
