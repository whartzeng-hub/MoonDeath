import Phaser from 'phaser';
import { combatArt, type CombatArt } from '../data/combat-art';
import { chime, settings } from '../audio';
import type { ActorId, BattleEvent, BattleState, CombatantState, StatusId } from '../combat/types';

interface Figure {
  anchor: Phaser.GameObjects.Container;
  sprite: Phaser.GameObjects.Image;
  marks: Phaser.GameObjects.Graphics;
  ink: Phaser.GameObjects.Graphics;
  number: Phaser.GameObjects.Text;
}

const actors = ['player', 'enemy'] as const;
const opposite = (actor: ActorId): ActorId => actor === 'player' ? 'enemy' : 'player';
const facing = (actor: ActorId): number => actor === 'player' ? 1 : -1;
const pulse = (t: number): number => Math.sin(Math.PI * t);

/** All offsets are local to a fighter so resizing never moves an animation's endpoint. */
export class BattleEffects {
  private readonly figures: Record<ActorId, Figure>;
  private readonly reduced = !settings.motion;
  private readonly campaign: boolean;
  private release?: () => void;

  constructor(private readonly scene: Phaser.Scene, state: BattleState) {
    const enemy = state.combatants.enemy;
    this.campaign = Boolean(state.campaign);
    this.figures = {
      player: this.figure(combatArt(state.campaign?.look==='male'?'boy':'traveller')),
      enemy: this.figure(combatArt(enemy.maxMp ? enemy.id : 'shadow')),
    };
    for (const actor of actors) this.mark(actor, state.combatants[actor]);
  }

  private figure(art: CombatArt): Figure {
    const sprite = this.scene.add.image(0, 0, art.key).setOrigin(art.originX, art.originY);
    sprite.texture.setFilter(Phaser.Textures.FilterMode.LINEAR);
    sprite.setScale((this.campaign ? art.height : 128) / sprite.height);
    const marks = this.scene.add.graphics();
    const ink = this.scene.add.graphics();
    const number = this.scene.add.text(0, -85, '', { fontFamily: 'Georgia, serif', fontSize: '23px', stroke: '#101a20', strokeThickness: 4 }).setOrigin(0.5).setVisible(false);
    const anchor = this.scene.add.container(0, 0, [sprite, marks, ink, number]);
    return { anchor, sprite, marks, ink, number };
  }

  resize(w: number, h: number): void {
    if (this.campaign) {
      const scale = Math.min(w / 600, h / 465);
      this.figures.player.anchor.setPosition(w * .244, h * .645).setScale(scale);
      this.figures.enemy.anchor.setPosition(w * .756, h * .645).setScale(scale);
      return;
    }
    const scale = Math.min(1.5, w / 410, h / 550);
    for (const actor of actors) this.figures[actor].anchor.setPosition(w * (actor === 'player' ? 0.27 : 0.73), h * 0.55).setScale(scale);
  }

  private mark(actor: ActorId, fighter: CombatantState): void {
    const g = this.figures[actor].marks.clear();
    if (fighter.guarding) {
      const x = facing(actor) * 25;
      g.fillStyle(0xc5ab69, 0.24).fillTriangle(x - 16, -67, x + 16, -67, x, -31);
      g.lineStyle(2, 0xf1dba1).strokeTriangle(x - 16, -67, x + 16, -67, x, -31);
    }
    if (fighter.statusTurns.poison) {
      g.lineStyle(2, 0x9fbc70, 0.9).strokeEllipse(0, -5, 81, 13);
      for (let i = 0; i < 3; i++) g.fillStyle(0xbedb87).fillCircle(-26 + i * 10, -14 - i * 5, 3 - i * 0.5);
    }
    if (fighter.statusTurns.freeze) {
      for (const x of [-26, -9, 14, 27]) {
        const tip = -34 - Math.abs(x) * 0.55;
        g.fillStyle(0x9bddee, 0.64).fillTriangle(x - 9, -3, x + 7, -5, x - 4, tip);
        g.lineStyle(1.5, 0xe2f7fb).lineBetween(x - 4, tip, x + 2, -6);
      }
    }
    if (fighter.statusTurns.burn) g.fillStyle(0xd57947,0.85).fillTriangle(-23,-4,-31,-32,-12,-8);
    if (fighter.statusTurns.sleep) g.lineStyle(2,0xd1c0f2).strokeCircle(17,-112,6).strokeCircle(30,-122,3);
    if (fighter.statusTurns.fear) {
      g.lineStyle(2, 0xe29ab5);
      for (const x of [-16, 0, 16]) g.lineBetween(x - 3, -119, x + 2, -125).lineBetween(x + 2, -125, x, -131);
    }
  }

  /** UI awaits this tween before consuming the next rule event. Shutdown releases that await. */
  private animate(ms: number, frame: (t: number) => void, end?: () => void): Promise<void> {
    const draw = (t: number) => {
      for (const actor of actors) this.figures[actor].ink.clear();
      frame(t);
    };
    draw(this.reduced ? 0.5 : 0);
    return new Promise((resolve) => {
      this.release = resolve;
      const duration = this.campaign ? ms * .68 : ms;
      this.scene.tweens.addCounter({ from: 0, to: 1, duration: this.reduced ? Math.min(duration, 90) : duration,
        onUpdate: (tween) => draw(this.reduced ? 0.5 : tween.getValue() ?? 0),
        onComplete: () => {
          draw(1);
          for (const actor of actors) this.figures[actor].ink.clear();
          end?.();
          this.release = undefined;
          resolve();
        },
      });
    });
  }

  play(event: BattleEvent, shown: BattleState): Promise<void> | void {
    switch (event.type) {
      case 'ignite': return this.lightMatch();
      case 'companion': {
        const { ink } = this.figures[event.id === 'red' ? 'enemy' : 'player'];
        return this.animate(230, t => {
          ink.lineStyle(2, 0xffcf92, pulse(t)).strokeEllipse(0, -15 - t * 100, 92, 20);
        });
      }
      case 'action': {
        const { actor } = event;
        const { sprite, ink } = this.figures[actor];
        const dir = facing(actor);
        if (event.action === 'skill') {
          const def = shown.skills.find((skill) => skill.id === event.skillId);
          chime('magic');
          if (def?.mpCost) return this.fairyCast(actor, def.target === 'self' ? actor : opposite(actor), def.id);
          const status = def?.statusId;
          return this.cast(actor, status);
        }
        if (event.action === 'defend') {
          this.mark(actor, shown.combatants[actor]);
          return this.animate(210, (t) => { sprite.setY(8 * pulse(t)).setAngle(-dir * 9 * pulse(t)); });
        }
        return this.animate(230, (t) => {
          const reach = pulse(t) * Math.sin(Math.PI * (t - 0.13));
          sprite.setX(dir * 43 * reach).setAngle(dir * 13 * reach);
          ink.lineStyle(3, 0xf4deac, pulse(t)).lineBetween(dir * (15 + 43 * reach), -86, dir * (46 + 49 * reach), -47);
        });
      }
      case 'damage': {
        chime('hit');
        const { sprite, number, ink } = this.figures[event.target];
        const poisoned = event.source === 'poison';
        number.setText('−' + event.amount).setColor(poisoned ? '#d5ec93' : '#ffe4c1').setVisible(true);
        return this.animate(370, (t) => {
          sprite.setX(-facing(event.target) * (poisoned ? 3 : 10) * pulse(t));
          if (t < 0.32) sprite.setTint(poisoned ? 0xb2cf76 : 0xffe7c3).setTintMode(Phaser.TintModes.FILL);
          else sprite.clearTint();
          if (poisoned) ink.lineStyle(2, 0xafce72, 1 - t).strokeCircle(-15, -40 - t * 27, 4 + t * 6);
          number.setY(-84 - t * 38).setAlpha(Math.min(1, (1 - t) * 3));
        }, () => number.setVisible(false));
      }
      case 'turn-started':
        if (shown.phase === 2 && shown.combatants.enemy.traits?.includes('dark') && event.round % 3 === 0 && shown.order[0] === event.actor) {
          chime('magic');
        }
        break;
      case 'phase': {
        this.mark('enemy', shown.combatants.enemy);
        const { sprite, ink } = this.figures.enemy;
        if (shown.combatants.enemy.traits?.includes('dark')) sprite.setAlpha(.55);
        if (this.scene.textures.exists(combatArt(shown.combatants.enemy.id+"-"+event.phase).key)) {
          const art=combatArt(shown.combatants.enemy.id+'-'+event.phase);
          let changed=false;
          const change=()=>{
            if (changed) return;
            changed=true;
            sprite.setTexture(art.key).setOrigin(art.originX,art.originY);
            sprite.setScale(art.height/sprite.height);
            sprite.texture.setFilter(Phaser.Textures.FilterMode.LINEAR);
            chime('hit');
          };
          return this.animate(1280, t => {
            if (t>=.5) change();
            sprite.setAlpha(1-pulse(t)*.96);
            ink.lineStyle(1,0xffeecc,pulse(t)).strokeEllipse(0,-100,210*t,260*t);
          },()=>{change();sprite.setAlpha(1);});
        }
        if (this.campaign) return this.animate(630, t => {
          ink.lineStyle(2, 0xffe8c4, pulse(t)).strokeCircle(0, -102, 34 + 85 * t);
          ink.lineStyle(1, 0xeaaf91, pulse(t)).strokeCircle(0, -102, 122 - 73 * t);
        });
        break;
      }
      case 'light': this.figures.enemy.sprite.setAlpha(event.until ? 1 : 0.55); break;
      case 'heal': {
        chime('heal');
        const f = this.figures[event.actor]; f.number.setText('+' + (event.after-event.before)).setColor('#b6edb2').setVisible(true);
        return this.animate(300,t => f.number.setY(-90-25*t).setAlpha(1-t),() => f.number.setVisible(false));
      }
      case 'guard-ended': case 'status-duration': this.mark(event.actor, shown.combatants[event.actor]); break;
      case 'status-applied': this.mark(event.target, shown.combatants[event.target]); break;
      case 'skipped': {
        const { ink } = this.figures[event.actor];
        return this.animate(240, (t) => ink.lineStyle(3, 0xc9f3ff, pulse(t)).strokeEllipse(0, -40, 80 + t * 9, 69));
      }
      case 'result': {
        const winner = event.result.outcome === 'victory' ? 'player' : 'enemy';
        chime(winner === 'player' ? 'win' : 'lose');
        const loser = this.figures[opposite(winner)];
        const victor = this.figures[winner];
        return this.animate(520, (t) => {
          if (shown.encounterId !== 'guardian') loser.sprite.setY(15 * t).setAngle(facing(winner) * 10 * t);
          loser.anchor.setAlpha(1 - t);
          victor.sprite.setY(-7 * pulse(t));
          victor.ink.lineStyle(2, 0xe7ce8c, 1 - t).strokeEllipse(0, -3, 63 + t * 54, 13 + t * 8);
        });
      }
    }
  }

  /** A single unbroken cue: strike, flare, the child's silhouette, then the return to dawn. */
  private lightMatch(): Promise<void> {
    const dark = this.scene.add.graphics();
    const ink = this.scene.add.graphics();
    const glowKey = 'match-aura';
    if (!this.scene.textures.exists(glowKey)) {
      const aura = this.scene.textures.createCanvas(glowKey, 640, 640)!;
      const context = aura.getContext();
      const light = context.createRadialGradient(320, 320, 0, 320, 320, 320);
      light.addColorStop(0, '#ffeaafdf');
      light.addColorStop(.25, '#ec9b5390');
      light.addColorStop(.6, '#be572543');
      light.addColorStop(1, '#7c381000');
      context.fillStyle = light;
      context.fillRect(0, 0, 640, 640);
      aura.refresh();
    }
    const glow = this.scene.add.image(0, 0, glowKey);
    const spirit = combatArt('girl');
    const girl = this.scene.add.image(0, 0, spirit.key).setOrigin(spirit.originX, spirit.originY);
    girl.texture.setFilter(Phaser.Textures.FilterMode.LINEAR);
    const words = this.scene.add.text(0, 0, '今天，换我陪你回家。', {
      fontFamily: '"Songti SC", SimSun, serif', fontSize: '32px', color: '#ffe4b8',
      stroke: '#1c0d19', strokeThickness: 4, padding: { top: 10, bottom: 10 },
    }).setOrigin(.5);
    const stage = this.scene.add.container(0, 0, [glow, ink, girl, words]);
    const ramp = (t: number) => Phaser.Math.Clamp(t, 0, 1);
    const draw = (time: number) => {
      const { width, height } = this.scene.scale;
      const t = this.reduced ? .72 : time;
      const strike = ramp(t * 8);
      const flare = ramp((t - .11) * 5);
      const apparition = ramp((t - .26) * 4);
      const fade = ramp((1 - t) * 7);
      dark.clear().fillStyle(0x080713, fade * .96).fillRect(0, 0, width, height);
      stage.setPosition(width / 2, height * .47).setScale(Math.min(width / 730, height / 760)).setAlpha(fade);
      girl.setScale(spirit.height * 2.7 / girl.height).setAlpha(apparition);
      girl.setY(188 + 22 * (1 - apparition));
      words.setY(270).setAlpha(ramp((t - .37) * 6));
      ink.clear();
      // Let the one physical match dissolve exactly as the painted match appears.
      const x = -100 * (1 - strike);
      const y = 95 * (1 - strike) + 7;
      glow.setPosition(x, y - 26).setScale(.4 + .84 * apparition).setAlpha(flare);
      const stick = 1 - apparition;
      ink.lineStyle(5, 0xefc489, stick).lineBetween(x - 46, y + 70, x, y);
      ink.fillStyle(0xac4637, stick).fillCircle(x, y, 6);
      if (flare > 0) {
        const flicker = 4 * Math.cos(t * 96);
        ink.fillStyle(0xff8e37, flare * stick).fillEllipse(x, y - 18, 28, 43);
        ink.fillTriangle(x - 14, y - 18, x + 13, y - 15, x + flicker, y - 64);
        ink.fillStyle(0xffedb2, flare * stick).fillEllipse(x, y - 11, 13, 26);
        for (let i = 0; i < 44; i++) {
          const angle = 2.4 * i + .3 * t;
          const distance = (86 + i % 8 * 48) * flare;
          const sparkX = x + distance * Math.cos(angle);
          const sparkY = y + distance * Math.sin(angle) - 48 * flare;
          ink.fillStyle(0xffdd97, .5 + .35 * Math.sin(t * 24 + i)).fillCircle(sparkX, sparkY, i % 4 + 1);
        }
      }
    };
    draw(0);
    chime('match');
    return new Promise((resolve) => {
      this.release = resolve;
      this.scene.tweens.addCounter({
        from: 0, to: 1, duration: this.reduced ? 2400 : 4900,
        onUpdate: tween => draw(tween.getValue() ?? 0),
        onComplete: () => {
          stage.destroy();
          dark.destroy();
          this.release = undefined;
          resolve();
        },
      });
    });
  }

  private fairyCast(actor: ActorId, target: ActorId, id: string): Promise<void> {
    const {ink} = this.figures[target];
    const duration = id === 'glass' ? 180 : id === 'pendulum' || id === 'midnight' ? 800 : 350;
    return this.animate(duration, t => {
      const a = pulse(t), y = -70 - t * 14;
      this.figures[actor].sprite.setAngle(-facing(actor)*5*a);
      switch (id) {
        case 'cradle': case 'snare': {
          const scarf = id === 'cradle';
          // Two turns of yarn tightening around the traveller.
          ink.lineStyle(scarf ? 6 : 3, scarf ? 0xf4d5c1 : 0xdfa061, a);
          for (let i = 0; i < 3; i++) ink.strokeEllipse(0, -95 + i * 23, 158 - 89 * t, 36 - t * 18);
          break;
        }
        case 'flood': case 'drift': {
          const frozen = id === 'flood';
          for (let i = 0; i < 7; i++) {
            const x = 20 * (i - 3);
            const edge = frozen ? -(85 + 54 * (i % 2)) * t : -35 - 30 * Math.sin(t * 7 + i);
            ink.fillStyle(frozen ? 0xafdfff : 0x4ebacf, a * .48).fillTriangle(x - 15, 3, x + 16, 3, x - 19, edge);
            ink.lineStyle(2, 0xe9ffff, a).lineBetween(x - 19, edge, x - 11, edge + 20);
          }
          break;
        }
        case 'lunge':
          for (const x of [-24, 0, 24]) {
            ink.fillStyle(0xf3a790, a).fillTriangle(x + 48, -144, x - 53 * t, -80 + 46 * t, x + 20, -90);
          }
          break;
        case 'stone': case 'venom':
          for (let i = 0; i < 6; i++) {
            const x = (i - 2.5) * 21;
            if (id === 'stone') {
              const h = -165 + 135 * t * t + i % 2 * 15;
              ink.fillStyle(0x957785, a).fillCircle(x, h, 12);
              ink.lineStyle(2, 0xffd39b, a).lineBetween(x + 3, h - 12, x + 12, h - 4);
            } else ink.lineStyle(3, 0xabc869, a).strokeCircle(x, -26 - 57 * t - i % 2 * 20, 4 + i);
          }
          break;
        case 'pendulum': {
          const angle = .97 * Math.cos(t * Math.PI);
          const x = 132 * Math.sin(angle), h = -201 + 132 * Math.cos(angle);
          ink.lineStyle(3, 0xeac689, a).lineBetween(0, -201, x, h);
          ink.fillStyle(0x441d27, a).fillCircle(x, h, 19);
          ink.lineStyle(3, 0xeac689, a).strokeCircle(x, h, 19).strokeCircle(x, h, 12);
          break;
        }
        case 'night':
          ink.fillStyle(0x160c26, .8 * a).fillCircle(0, y, 80 * a);
          ink.lineStyle(2, 0xb0779b, a).strokeCircle(0, y, 80 * a);
          break;
        case 'midnight': {
          const hand = Math.PI * 2 * t;
          ink.fillStyle(0x230f1b, a * .56).fillCircle(0, y, 79);
          ink.lineStyle(3, 0xffc688, a).strokeCircle(0, y, 79);
          for (let i = 0; i < 12; i++) {
            const dx = Math.sin(Math.PI * i / 6), dy = Math.cos(Math.PI * i / 6);
            ink.lineBetween(67 * dx, y + 67 * dy, 78 * dx, y + 78 * dy);
          }
          ink.lineBetween(0, y, 0, y - 47).lineBetween(0, y, 63 * Math.sin(hand), y - 63 * Math.cos(hand));
          break;
        }
        case 'apple':
          ink.fillStyle(0xb9414b,a).fillCircle(-4,y,10).fillCircle(5,y,10).lineStyle(2,0x91b074,a).lineBetween(0,y-8,6,y-20);
          for(let i=0;i<4;i++) ink.fillStyle(0x922e43,a*0.55).fillCircle((i-1.5)*t*24,y-t*24,3+6*t); break;
        case 'wolf': ink.fillStyle(0x251825,a).fillTriangle(-36,y-24,-4,y-12,-29,y+15).fillTriangle(-12,y-26,30,y,-20,y+19).fillStyle(0xe7ae9b,a).fillCircle(-11,y-4,3); break;
        case 'bell': ink.lineStyle(3,0xe5bf71,a).strokeCircle(0,y,27).lineBetween(0,y,18*Math.sin(t*6),y-18*Math.cos(t*6)).lineBetween(0,y,-9,y-11); break;
        case 'kiss': case 'rhyme': case 'hush':
          for(let i=0;i<5;i++){const x=Math.cos(i+t*3)*30, h=y+Math.sin(i+t*3)*17;
            ink.fillStyle(id==='kiss'?0xd8bbf1:0x9fa2df,a).fillCircle(x,h,3);
            if(id!=='kiss') ink.lineStyle(2,0xb8aecd,a).lineBetween(x+2,h,x+2,h-14);
            if(id==='hush') ink.lineBetween(x-4,h-8,x+7,h-5);
          } break;
        case 'thorns': for(let i=0;i<6;i++){const x=(i-2.5)*13;ink.fillStyle(0x7fa679,a).fillTriangle(x-6,-4,x+6,-4,x+9,-10-49*t);} break;
        case 'ember': case 'cinder': case 'prayer':
          if(id==='prayer') ink.lineStyle(3,0xe6deac,a).strokeCircle(0,y,18+t*12).strokeEllipse(0,y+26,66,8);
          else for(let i=-1;i<=1;i++) ink.fillStyle(id==='ember'?0xffcf79:0xd27456,a).fillTriangle(i*13-6,y+17,i*13+7,y+17,i*13+3,y-22*t); break;
        case 'thread': case 'name': case 'hex':
          for(let i=0;i<3;i++) ink.lineStyle(2,id==='thread'?0xd19a72:id==='hex'?0xaa6ea3:0xa3b3ba,a).strokeEllipse(0,y+i*11,67-20*t,10+i*4); break;
        case 'snuff': ink.lineStyle(4,0xe5c9a6,a).lineBetween(-29,y+20,24,y-27*t).lineBetween(-29,y-20,24,y+27*t); break;
        default: {const n=id==='mirror'?5:2;for(let i=0;i<n;i++){const x=(i-n/2)*13;ink.fillStyle(0xb9e2e6,a).fillTriangle(x-4,y+11,x+5,y+7,x+12*t,y-19);}break;}
      }
    });
  }

  private cast(actor: ActorId, status?: StatusId): Promise<void> {
    const caster = this.figures[actor].sprite;
    const { ink } = this.figures[opposite(actor)];
    return this.animate(330, (t) => {
      const light = pulse(t);
      caster.setAngle(-facing(actor) * 6 * light);
      if (status === 'poison') {
        for (let i = 0; i < 7; i++) {
          const a = i * 2.4 + t * 2;
          ink.fillStyle(i % 2 ? 0xa4c668 : 0x578558, light * 0.8).fillCircle(Math.cos(a) * (18 + 4 * i), -19 - t * 57 - i * 4, 3 + i);
        }
      } else if (status === 'fear') {
        const w = 31 + 13 * t;
        ink.fillStyle(0x241825, light).fillEllipse(0, -71, w * 2, 28 * light);
        ink.lineStyle(2, 0xec9bb4, light).strokeEllipse(0, -71, w * 2, 28 * light);
        ink.fillStyle(0xf5d1c1, light).fillEllipse(0, -71, 5, 21 * light);
        this.figures[opposite(actor)].sprite.setX(3 * Math.sin(t * Math.PI * 6) * light);
      } else if (status === 'freeze') {
        for (let i = 0; i < 6; i++) {
          const x = (i - 2.5) * 12;
          const tip = -16 - (42 + i % 3 * 17) * t;
          ink.fillStyle(0x72bdd7, light * 0.85).fillTriangle(x - 8, -6, x + 7, -4, x + x * 0.24, tip);
          ink.lineStyle(2, 0xe3fbff, light).lineBetween(x + x * 0.24, tip, x, -7);
        }
      } else {
        ink.lineStyle(3, 0xf0d4a0, light).strokeCircle(0, -55, 10 + t * 30);
      }
    });
  }

  destroy(): void {
    // The scene owns its display list and tweens, including breathing animations.
    this.release?.();
    this.release = undefined;
  }
}
