import { imageUrl } from '../data/media';
import Phaser from 'phaser';
import { Player } from '../character/Player';
import { VirtualJoystick } from '../input/VirtualJoystick';
import { GardenUI } from '../ui/GardenUI';
import { Encounters,fauna,overlaps } from '../world/encounters';
import { books,library } from '../story/books';
import { actorArt, walker } from '../data/actors';
import { writeSave, autoKey, type GardenSave } from '../save';
import { chapterMap, regions } from '../data/map-assets';
import { eventFor, tales, type Option } from '../data/tales';
import { createTiledMap, preloadTiledMap, type GardenInteraction, type TiledGarden } from '../world/tiledGarden';
import { route, fits, type Point } from '../world/route';
import { Travellers } from '../world/travellers';
import { advance, available, choices, done, finish, marker, fall, insightFor, newProgress, rest, type Progress } from '../story/progress';
import { chime, playScore, settings } from '../audio';
import { createCampaignBattle } from '../combat/campaign';
import { createBattle } from '../combat/battle';
import { parseCombatConfig } from '../combat/config';
import combatData from '../data/combat.json';
import type { BattleState } from '../combat/types';
import { houseTrial } from '../ui/Houses';

export class GardenScene extends Phaser.Scene {
  private run!: Progress;
  private player!: Player;
  private joystick!: VirtualJoystick;
  private ui!: GardenUI;
  private garden!: TiledGarden;
  private cast!: Travellers;
  private ecology!: Encounters;
  private active?: GardenInteraction;
  private sensors:GardenInteraction[]=[];
  private busy = false;
  private path: Point[] = [];
  private atExit = false;
  private stuck = 0;
  private distanceLeft = Infinity;
  private retries=0;

  constructor() { super('Garden'); }

  init(data: {save?:GardenSave;look?:"male"|"female"}) {
    this.run = newProgress(data.save);
    this.retries=0;
    if (!data.save && data.look) this.run.look=data.look;
    this.path = [];
    this.active = undefined;
    this.atExit = false;
    this.busy = false;
    this.stuck = 0;
  }

  preload() {
    preloadTiledMap(this,chapterMap(this.run.chapter,this.run.inside));
    const playerArt = walker(this.run.look==="male");
    if (!this.textures.exists(playerArt.key)) {
      this.load.spritesheet(playerArt.key,imageUrl(playerArt.file),playerArt);
    }
    if(!this.textures.exists('lost-page'))this.load.image('lost-page',imageUrl('assets/icons/map.png'));
    for(const key of fauna) if(!this.textures.exists('wild-'+key))this.load.image('wild-'+key,imageUrl('assets/folio/'+key+'.png'));
    if (!this.textures.exists('actor-boy')) this.load.image('actor-boy',imageUrl('assets/actors/traveller-male-still.png'));
    for (const [id,art] of Object.entries(actorArt)) {
      if (!this.textures.exists('actor-' + id)) this.load.image('actor-' + id, imageUrl(art.sprite));
    }
  }

  create(data: {save?:GardenSave; entering?:boolean}) {
    const {chapter,position} = this.run;
    this.garden = createTiledMap(this,chapterMap(chapter,this.run.inside));
    const {map,spawn,walls} = this.garden;
    const start = !data.entering && fits(position,walls,map.widthInPixels,map.heightInPixels) ? position : spawn;
    this.player = new Player(this,start.x,start.y,walker(this.run.look==="male").key);
    this.physics.add.collider(this.player,this.garden.obstacles);
    this.joystick = new VirtualJoystick();
    this.ui = new GardenUI(this.run,{
      pause:()=>this.stopWalking(),
      home:()=>this.scene.start('Title'),
      interact:()=>void this.interact(),
      rest:()=>{ rest(this.run); chime('heal'); this.ui.refresh(); },
      capture:()=>this.capture(),
      practice:()=>void this.practice(),
    });
    this.sensors=this.garden.interactions.filter(area=>!eventFor(this.run.chapter,area.id)?.fight);
    this.ecology=new Encounters(this,this.garden,this.run,s=>{this.ui.toast(s);this.ui.refresh();});
    this.cast = new Travellers(this,this.garden,chapter);
    this.cast.refresh(this.run,this.player);
    const camera = this.cameras.main;
    const resize = () => {
      camera.setZoom(Math.max(1,this.scale.width/map.widthInPixels,this.scale.height/map.heightInPixels));
      camera.setBounds(0,0,map.widthInPixels,map.heightInPixels);
    };
    resize();
    this.scale.on('resize',resize);
    camera.startFollow(this.player,true,.14,.14);
    camera.centerOn(start.x,start.y);
    if (settings.motion) camera.fadeIn(440,8,12,21);
    this.input.on('pointerdown',(pointer:Phaser.Input.Pointer)=>{
      if (this.ui.paused || this.busy) return;
      this.retries=0;
      this.walk(pointer.positionToCamera(camera) as Phaser.Math.Vector2);
    });
    this.events.once(Phaser.Scenes.Events.SHUTDOWN,()=>{
      this.scale.off('resize',resize);
      this.joystick.destroy();
      this.ui.destroy();
      this.input.keyboard!.removeAllKeys(true);
    });
    playScore(chapter);
    if (done(this.run,'kane')) { this.ui.end(); playScore(9); return; }
    if (!data.save || data.entering) void this.intro();
    else this.checkpoint();
  }

  private async intro() {
    this.busy = true;
    if(!this.run.inside)await this.ui.say(tales[this.run.chapter].intro);
    this.busy = false;
    this.checkpoint();
  }

  private capture() {
    this.run.position = {x:this.player.x,y:this.player.y};
  }

  private checkpoint() {
    this.capture();
    if (!writeSave(this.run,autoKey)) this.ui.toast('自动存档失败，请检查浏览器的存储设置。');
  }

  private stopWalking() {
    this.path = [];
    this.joystick.reset();
    this.input.keyboard!.resetKeys();
    this.player.setVelocity(0,0);
  }

  private walk(target:Point) {
    const {walls,map} = this.garden;
    this.path = route(this.player,target,walls,map.widthInPixels,map.heightInPixels);
    this.stuck = 0;
    this.distanceLeft = Infinity;
  }

  update(time:number,delta:number) {
    const paused = this.busy || this.ui.paused;
    const direction = { ...this.joystick.read() };
    if (direction.x || direction.y) this.path = [];
    const point = this.path[0];
    if (point && !paused) {
      const x = point.x - this.player.x, y = point.y - this.player.y;
      const distance = Math.hypot(x,y);
      if (distance <= 4) {
        this.path.shift();
        this.distanceLeft = Infinity;
        this.stuck = 0;
      } else {
        const divisor = Math.max(distance,216*delta/1000);
        direction.x = x/divisor;
        direction.y = y/divisor;
        this.stuck = distance < this.distanceLeft - .1 ? 0 : this.stuck + delta;
        this.distanceLeft = distance;
        if (this.stuck > 800) {
          if(this.retries++<3)this.walk(this.path[this.path.length-1]);
          else this.path=[];
        }
      }
    }
    if (this.player.move(direction,time,paused)) this.path = [];
    this.cast.follow(this.player);
    if (paused) return;
    const {x,y} = this.player;
    this.ecology.terrain(this.player,delta);
    const enemy=this.ecology.tick(this.player,delta);
    if(enemy){ void this.interact(enemy);return; }
    this.active = nearestContaining(this.sensors,x,y);
    const exit = nearestContaining(this.garden.exits,x,y+2);
    if (exit?.destination && !this.atExit) {
      this.atExit = true;
      if (exit.destination !== regions[this.run.chapter+1]?.[0]) return;
      if (!advance(this.run)) {
        this.ui.toast('门闩纹丝不动。');
        return;
      }
      this.busy = true;
      this.stopWalking();
      this.scene.restart({save:this.run,entering:true});
    }
    if (!exit) this.atExit = false;
  }

  private async interact(encounter?:string) {
    if (this.busy || this.ui.paused) return;
    const lost=this.ecology.lostPage(this.player);
    const id=encounter??lost??this.active?.id;
    if(!id || (!encounter && !lost && (!this.active || !overlaps(this.player,this.active))))return;
    this.active=undefined;
    this.busy = true;
    try {
      const run = this.run;
      const event = eventFor(run.chapter,id);
      if (id === 'outside') {this.leaveHouse();return;}
      if(done(run,id)) {
        const book=library[marker(run,id)];
        if(book&&!run.learned.includes(book)) {
          run.learned.push(book);run.pages.push(book);
          this.ecology.refresh();
          this.ui.toast('重新拾回《'+books[book].name+'》');this.checkpoint();
        } else this.ui.toast(event.repeat??event.title+'，只剩下旧痕。');
        return;
      }
      if (!available(run,id)) {
        this.ui.toast(event.actor?'对方还没有开口。':'没有回应。');
        return;
      }
      this.stopWalking();
      if(id==='door'&&!run.inside){
        this.capture();
        run.outside={...run.position};
        run.inside=true;
        await this.ui.say(['过了镇上最后一盏灯，又走过两道断篱笆，她才在你肩上轻轻敲了两下。',['girl','到了。门得先往上提，再推。门轴歪了好久啦。'],'你推开门。屋里只有一张桌子，矮椅子和一座冷透的壁炉。']);
        this.scene.restart({save:run,entering:true});
        return;
      }
      const lines = [...event.before];
      if(run.chapter===1 && done(run,'door') && ['mittens','frost-pane'].includes(id)) {
        this.ui.toast('玻璃上的猫还在，旁边多了一层薄霜。');
        return;
      }
      if(id==='sled'&&run.allies.includes('girl'))lines.push(['girl','我画得像不像？祖母说它在海上能用尾巴划船。'],['traveller','那得有两条才划得直。'],['girl','对呀。你是头一个猜对的。']);
      if(id==='past'&&insightFor(run)<17)lines.push('在你看不清的地方，一个小小的掌印朝外，像有人也在试探玻璃。');
      if (event.insight && insightFor(run) >= event.insight[0]) lines.push(event.insight[1]);
      if (id === 'choice' && done(run,'helped')) lines.push(['red','我能跟你走一段吗？我想亲眼看看。']);
      await this.ui.say(lines,[],index=>{
        if(id==='door' && index===3) {
          playScore(11);
          this.cast.byHearth(this.player);
        }
      });
      if (event.trial) {
        const solved = await houseTrial(event.trial,()=>{
          run.journey.hp = Math.max(1,run.journey.hp-5);
          this.ui.refresh();
        });
        this.stopWalking();
        if (!solved) return;
      }
      if (event.fight && !await this.fight(event.fight)) return;
      if (id === 'kane') playScore(9);
      if (event.after) await this.ui.say(event.after);
      let choice: Option | undefined;
      const options = choices(run,id);
      if (options.length) {
        const index = await this.ui.say([event.title],options.map(o => o.label));
        choice = options[index];
        await this.ui.say(choice.reply);
      }
      const messages = finish(run,id,choice);
      if(id==='door'&&run.inside){this.leaveHouse();return;}
      this.ecology.refresh();
      this.cast.refresh(run,this.player);
      this.ui.refresh();
      this.checkpoint();
      if(messages.length) this.ui.toast(messages.join('　·　'));
      if (id === 'kane') this.ui.end();
    } finally {
      this.busy = false;
    }
  }

  private leaveHouse() {
    this.run.inside=false;
    this.run.position=this.run.outside??{x:0,y:0};
    delete this.run.outside;
    this.scene.restart({save:this.run});
  }

  private async practice() {
    if (this.busy) return;
    this.busy = true;
    await this.launch(createBattle(parseCombatConfig(combatData),'garden-practice'));
    this.busy = false;
  }

  private async fight(id: string) {
    this.checkpoint();
    for (;;) {
      const result = await this.launch(createCampaignBattle(id,this.run.journey,this.run));
      if (result.result?.outcome === 'victory') {
        const player = result.combatants.player;
        for (const id of Object.keys(this.run.loose)) {
          const spent=(this.run.journey.bag?.[id]??0)-(result.bag[id]??0);
          this.run.loose[id]=Math.max(0,this.run.loose[id]-spent);
        }
        this.run.journey = {hp:player.hp,mp:player.mp,bag:{...result.bag}};
        return true;
      }
      fall(this.run);
      this.checkpoint();
      this.ecology.retreat();
      const bad = id === 'guardian';
      const choice = await this.ui.say([bad ?
        '坏结局 · 雪下的脚印　披肩合拢了。女孩再也没有等到把鞋送回来的人。' :
        '微光熄灭。你还记得来时的路。'],['从战前重试','回到探索','返回标题']);
      if (choice === 2) { this.scene.start('Title'); return false; }
      rest(this.run);
      this.ui.refresh();
      if (choice === 1) return false;
    }
  }

  private launch(battleState: BattleState) {
    this.stopWalking();
    this.physics.pause();
    this.input.keyboard!.enabled = false;
    this.input.enabled = false;
    document.getElementById('hud')!.hidden = true;
    playScore(8);
    return new Promise<BattleState>(resolve => {
      this.scene.launch('Battle',{battleState,onEnd:(state:BattleState)=>{
        this.events.once(Phaser.Scenes.Events.WAKE,()=>{
          this.input.keyboard!.enabled = true;
          this.input.enabled = true;
          this.physics.resume();
          this.stopWalking();
          document.getElementById('hud')!.hidden = false;
          playScore(this.run.chapter);
          resolve(state);
        });
      }});
      this.scene.sleep();
    });
  }
}

function nearestContaining<T extends { id: string; x: number; y: number; width: number; height: number }>(
  areas: T[],
  x: number,
  y: number,
): T | undefined {
  return areas
    .filter((area) => overlaps({x,y},area))
    .sort((left, right) => {
      const leftDistance = distanceToCenter(left, x, y);
      const rightDistance = distanceToCenter(right, x, y);
      return leftDistance - rightDistance || left.id.localeCompare(right.id);
    })[0];
}

function distanceToCenter(area: { x: number; y: number; width: number; height: number }, x: number, y: number): number {
  return Math.hypot(x - (area.x + area.width / 2), y - (area.y + area.height / 2));
}
