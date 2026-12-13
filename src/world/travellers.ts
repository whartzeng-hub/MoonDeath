import Phaser from 'phaser';
import { actorArt } from '../data/actors';
import { eventFor } from '../data/tales';
import { done, goal, type Progress } from '../story/progress';
import type { TiledGarden } from './tiledGarden';
import type { Point } from './route';
import { settings } from '../audio';

function sprite(scene: Phaser.Scene, person: string, x: number, y: number) {
  const art = actorArt[person];
  return scene.add.image(x,y,'actor-' + person).setScale(art.scale)
    .setOrigin(art.origin[0],art.origin[1]).setDepth(y * 100);
}

export class Travellers {
  private trail: Point[] = [];
  private group: Phaser.GameObjects.Image[] = [];
  private markers: Phaser.GameObjects.GameObject[] = [];
  private scene: Phaser.Scene;
  private garden: TiledGarden;

  constructor(scene: Phaser.Scene,garden: TiledGarden,chapter: number) {
    this.scene = scene;
    this.garden = garden;
    if (!scene.textures.exists('mote')) {
      const dust = scene.make.graphics({x:0,y:0});
      dust.fillStyle(0xffffff).fillRect(0,0,3,3).generateTexture('mote',3,3);
      dust.destroy();
    }
    const snow = chapter === 1;
    const light = [0xbfffe0,0xd4efff,0xffd790,0xffedbd,0xb2f6ee,0xff7661,0xeca9ef,0xffffff];
    const particles = scene.add.particles(0,0,'mote',{
      x:{min:0,max:garden.map.widthInPixels}, y:{min:0,max:garden.map.heightInPixels},
      scale:{start:snow ? 1.5 : .9,end:.1},alpha:{start:.75,end:0},
      speedX:{min:-12,max:11},speedY:snow ? 54 : -16,frequency:snow ? 18 : 62,
      lifespan:4700,tint:light[chapter],blendMode:'ADD',
    }).setDepth(300000);
    const sync = () => particles.setVisible(settings.motion);
    scene.events.on('update',sync);
    scene.events.once('shutdown',()=>scene.events.off('update',sync));
  }

  refresh(run: Progress, player: Point) {
    this.markers.forEach(mark => {
      this.scene.tweens.killTweensOf(mark);
      mark.destroy();
    });
    this.markers = [];
    const wanted = goal(run);
    for (const area of this.garden.interactions) {
      const id = area.id;
      if (done(run,id) || area.kind === 'secret') continue;
      const event = eventFor(run.chapter,id);
      const x = area.x + area.width/2, y = area.y + area.height/2;
      if (event.actor && (wanted === id || !event.fight) && !(id === 'choice' && !done(run,'hunter'))) {
        const npc = sprite(this.scene,event.actor,x,y-14);
        if (id === 'test-npc') {
          npc.setAlpha(.52);
          if (run.look==='male') npc.setTexture('actor-boy');
        }
        this.markers.push(npc);
      }
      const mark = wanted === id ? '✦' : id === 'foe' ? '⚔' : id === 'rest' ? '☾' : '◇';
      const icon = this.scene.add.text(x,y-(event.actor ? 84 : 32),mark,{
        fontFamily:'Georgia, "Segoe UI Symbol", serif', fontSize:wanted === id ? '28px' : '21px',
        color:wanted === id ? '#ffe69d' : id === 'foe' ? '#ffab97' : '#c2ebe6',stroke:'#102035',strokeThickness:4,
      }).setOrigin(.5).setDepth(300001);
      this.markers.push(icon);
      if (settings.motion && id === wanted) this.scene.tweens.add({
        targets:icon,y:icon.y-6,yoyo:true,repeat:-1,duration:850,ease:'Sine.inOut',
      });
    }
    if (!wanted && run.chapter < 7) {
      const gate = this.garden.exits.find(area => area.destination)!;
      this.markers.push(this.scene.add.text(gate.x+gate.width/2,gate.y+gate.height/2,'✦',{
        fontSize:'32px',color:'#ffe69d',stroke:'#152233',strokeThickness:4,
      }).setOrigin(.5).setDepth(300001));
    }
    if (this.group.map(n => n.name).join() === run.allies.join()) return;
    this.group.forEach(member => member.destroy());
    this.group = run.allies.map(id => sprite(this.scene,id,player.x,player.y).setName(id));
    this.trail = [];
  }

  follow(player: Point) {
    if (!this.group.length) return;
    const last = this.trail[0];
    if (last && Math.hypot(last.x-player.x,last.y-player.y)<4) return;
    this.trail.unshift({x:player.x,y:player.y});
    if (this.trail.length > 50) this.trail.pop();
    this.group.forEach((member,i) => {
      const step = this.trail[Math.min((i+1)*10,this.trail.length-1)];
      member.setFlipX(step.x < member.x).setPosition(step.x,step.y).setDepth(step.y*100-10);
    });
  }
}
