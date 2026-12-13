import Phaser from 'phaser';
import { library } from '../story/books';
import { chime } from '../audio';
import { available,done,insightFor,type Progress } from '../story/progress';
import { fits,route,type Point,type Rect } from './route';
import type { TiledGarden } from './tiledGarden';

type Monster={
  id:string; mode:string; home:Point; view:Phaser.GameObjects.Image;
  target?:Point; way:Point[]; timer:number; search:number; warning:number; tick:number;
};
export const fauna=['wanderer','puppet','shadow','hound','seamstress','hare'];
const dist=(a:Point,b:Point)=>Math.hypot(a.x-b.x,a.y-b.y);
export function overlaps(p:Point,r:Rect) {
  return p.x+10>=r.x && p.x-10<=r.x+r.width && p.y+2>=r.y && p.y-12<=r.y+r.height;
}

export class Encounters {
  private agents:Monster[]=[];
  private readonly run:Progress;
  private readonly world:TiledGarden;
  private readonly scene:Phaser.Scene;
  private truce=900;
  private held=new Set<string>();
  private slow=0;
  private chill=0;
  private mirror=0;
  private current=0;
  private scraps=new Map<string,Phaser.GameObjects.Image>();
  private reflected=new Set<string>();
  private readonly report:(s:string)=>void;
  private fog:Phaser.GameObjects.Rectangle;

  constructor(scene:Phaser.Scene,world:TiledGarden,run:Progress,report:(s:string)=>void) {
    this.world=world;
    this.run=run;
    this.scene=scene;
    this.report=report;
    this.fog=scene.add.rectangle(0,0,6000,4800,0x301943,0).setOrigin(0).setScrollFactor(0).setDepth(300010);
    this.refresh();
  }

  refresh() {
    const run=this.run;
    this.fog.setAlpha(run.haze>0?.13:insightFor(run)<4?.07:0);
    this.agents=this.agents.filter(a=>{
      if (!done(run,a.id))return true;
      a.view.destroy();
      return false;
    });
    for (const area of this.world.enemies) {
      const {id,mode,kind}=area;
      const key=id==='foe'?'foe-'+run.chapter:id;
      const book=library[key];
      if(done(run,id)&&book&&!run.learned.includes(book)&&!this.scraps.has(id)) {
        const x=area.x+area.width/2,y=area.y+area.height/2;
        this.scraps.set(id,this.scene.add.image(x,y,'lost-page').setDepth(y*100).setScale(.85));
      }
      if(book && run.learned.includes(book)) {
        this.scraps.get(id)?.destroy();
        this.scraps.delete(id);
      }
      if(done(run,id)||this.agents.some(a=>a.id===id)||!available(run,id))continue;
      const home={x:area.x+area.width/2,y:area.y+area.height/2};
      const view=this.scene.add.image(home.x,home.y,(mode==='boss'?'actor-':'wild-')+kind)
        .setOrigin(.5,.94).setScale(mode==='boss'?(id==='wolf'?1.3:2.65):mode==='roam'?.52:.72);
      this.agents.push({id,mode,view,home,way:[],timer:0,search:0,warning:0,tick:0});
    }
  }

  lostPage(player:Point) {
    for(const [id,view] of this.scraps) {
      if(dist(player,view)<47 && this.clear(view,player))return id;
    }
  }

  retreat() {
    this.refresh();
    this.truce=3600;
    this.held.clear();
    this.agents.forEach(a=>{a.search=0;a.warning=0;a.way=[];a.timer=0;});
  }

  private clear(a:Point,b:Point) {
    const {walls,map}=this.world;
    const n=Math.ceil(dist(a,b)/8);
    for(let i=1;i<=n;i++) {
      const p={x:a.x+(b.x-a.x)*i/n,y:a.y+(b.y-a.y)*i/n};
      if(!fits(p,walls,map.widthInPixels,map.heightInPixels))return false;
    }
    return true;
  }

  tick(player:Point,elapsed:number) {
    const dt=Math.min(elapsed,60);
    this.truce-=dt;
    const {map,walls}=this.world;
    for (const a of this.agents) {
      const {view,mode,home}=a;
      const boss=mode==='boss';
      const range=boss?(a.id==='hunter'?410:295):mode==='guard'?118:mode==='ambush'?105:89;
      const sees=this.truce<=0 && dist(view,player)<range && this.clear(view,player);
      if(sees) {
        if(a.search<=0) {
          a.warning=boss?760:480;
          chime('trap');
          if(boss)this.report(a.id==='wolf'?'锁链拖过石阶。':'有脚步声逼近。');
        }
        a.search=boss?2200:1250;
        a.target={x:player.x,y:player.y};
      } else a.search-=dt;
      a.warning-=dt;
      a.timer-=dt;
      view.setAlpha(mode==='ambush'&&a.search<=0?.56:1).setDepth(100*view.y);
      if (a.warning>0)continue;
      if(sees && dist(view,player)<(boss?58:33))return a.id;
      if(a.search>0 && sees) a.way=[{x:player.x,y:player.y}];
      else if(a.timer<=0){
        a.timer=a.search>0?460:1700;
        a.tick++;
        let target=home;
        if(a.search>0&&a.target)target=a.target;
        else if(dist(home,view)<125 && mode!=='ambush'){
          const reach=boss?36:mode==='guard'?50:101;
          const angle=mode==='patrol'?Math.PI*a.tick:a.tick*2.41;
          target={x:home.x+reach*Math.cos(angle),y:home.y+reach*Math.sin(angle)};
          if(!this.clear(home,target)) target=home;
        }
        a.way=this.clear(view,target)?[target]:route(view,target,walls,map.widthInPixels,map.heightInPixels);
      }
      const to=a.way[0];
      if(!to)continue;
      const distance=dist(view,to);
      if(distance<3){a.way.shift();continue;}
      const step=Math.min(1,dt*.001*(a.search>0?(boss?164:123):44)/distance);
      const next={x:view.x+(to.x-view.x)*step,y:view.y+(to.y-view.y)*step};
      if(this.clear(view,next))view.setFlipX(next.x>view.x).setPosition(next.x,next.y);
      else {a.way=[];a.timer=320;}
    }
  }

  terrain(player:Phaser.Physics.Arcade.Sprite,dt:number) {
    const {run}=this;
    this.slow-=dt;
    this.mirror-=dt;
    this.current-=dt;
    const zones=this.world.hazards.filter(z=>overlaps(player,z));
    if(run.chapter===1&&!run.inside&&!done(run,'winter')){
      this.chill+=Math.min(dt,100);
      if(this.chill>25000){
        this.chill=0;
        run.journey.hp=Math.max(1,run.journey.hp-3);
        this.report('寒气透过衣领，体力 −3。');
      }
    }
    let drift=0;
    for(const z of zones) {
      if(z.kind==='tide'&&!done(run,'shell')&&this.current>0) drift=80;
      if(this.held.has(z.id))continue;
      if(z.kind==='ice'&&(run.weapon==='frost'||done(run,'tidebell')))continue;
      if(z.kind==='tide'&&done(run,'shell'))continue;
      chime('trap');
      if(z.kind==='reverse') {
        if(this.reflected.has(z.id))continue;
        this.reflected.add(z.id);
        this.mirror=580;
        this.report('倒影先迈出了脚。左右互换。');
      } else if(z.kind==='ice') {
        this.slow=2100;
        this.report('薄冰缠住脚踝，暂时减速。');
      } else if(z.kind==='tide'){this.current=400;this.report('回流把你推向岸边。');}
      else{
        const cost=z.kind==='venom'?8:z.kind==='snare'?6:4;
        run.journey.hp=Math.max(1,run.journey.hp-cost);
        if(z.kind==='snare'){this.slow=1500;this.agents.forEach(a=>{a.target={x:player.x,y:player.y};a.timer=0;a.search=1200;});}
        if(z.kind==='venom')run.haze=Math.min(run.observations.length,run.haze+1);
        this.fog.setAlpha(run.haze>0?.13:insightFor(run)<4?.07:0);
        this.report(({venom:'藻雾遮住视线',snare:'绳环惊动了林子',cold:'冰风割破衣角'}[z.kind]??'失足')+'，体力 −'+cost);
      }
    }
    if(this.mirror<-6000)this.reflected.clear();
    this.held=new Set(zones.map(z=>z.id));
    const v=player.body!.velocity;
    player.setVelocity((this.mirror>0?-1:1)*v.x+drift,v.y);
    if(this.slow>0)player.setVelocity(v.x*.42,v.y*.42);
  }
}
