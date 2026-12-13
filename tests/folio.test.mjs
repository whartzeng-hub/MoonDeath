import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFileSync} from 'node:fs';
import {advance,fall,finish,newProgress,insightFor,useSupply} from '../src/story/progress.ts';
import {books,library} from '../src/story/books.ts';
import {createCampaignBattle} from '../src/combat/campaign.ts';
import {resolveAttackDamage,getSkillBlockReason} from '../src/combat/battle.ts';
import {parseSave} from '../src/save.ts';
import {ratio} from '../src/ui/Vitals.ts';
import {fits,route} from '../src/world/route.ts';
import {regions} from '../src/data/map-assets.ts';
import {eventFor} from '../src/data/tales.ts';
import {bosses} from '../src/data/campaign-combat.ts';

const load=src=>readFileSync(new URL('../public/assets/'+src,import.meta.url));
const map=id=>JSON.parse(load('maps/'+id+'.tmj'));
const layer=(m,name)=>m.layers.find(l=>l.name===name).objects;
const center=o=>({x:o.x+o.width/2,y:o.y+o.height/2});

test('HP, MP and cognition never overflow even with no capacity',()=>{
 for(const [x,m,expected] of [[1,0,0],[-1,3,0],[20,10,1],[4,8,.5],[Infinity,8,0],[2,NaN,0]]) assert.equal(ratio(x,m),expected);
});
test('new game has no magic, book authorizes a spell once and survives chapter change',()=>{
 const r=newProgress();
 let b=createCampaignBattle('puppet',r.journey,r);
 assert.equal(getSkillBlockReason(b,'player','mirror'),'未掌握');
 finish(r,'west-marker');finish(r,'west-marker');
 assert.deepEqual(r.learned,['mirror']);
 b=createCampaignBattle('puppet',r.journey,r);
 assert.equal(getSkillBlockReason(b,'player','mirror'),null);
 finish(r,'old-well');assert.ok(advance(r));fall(r);
 assert.deepEqual(r.learned,['mirror']);
 assert.equal(r.journey.bag['moon-dew'],3);
});
test('lost items leave previous chapter equipment and permanent charges intact',()=>{
 const r=newProgress();finish(r,'west-marker');finish(r,'test-npc');
 const restored=newProgress(parseSave(JSON.stringify(r)));
 assert.equal(restored.journey.bag['moon-dew'],3);
 restored.journey.hp=1;
 assert.ok(useSupply(restored,'red-apple'));
 fall(restored);
 assert.equal(restored.journey.bag['moon-dew'],2);assert.equal(restored.journey.bag['red-apple'],3);
 assert.equal(insightFor(restored),0);assert.deepEqual(restored.learned,[]);
});
test('malformed pages, room and avatar are rejected, old saves remain readable',()=>{
 const r=newProgress();
 for(const patch of [{look:'none'},{inside:true},{learned:['mirror','mirror']},{learned:['night']},{pages:['name']},{haze:-1},{loose:{cake:-3}}])
   assert.equal(parseSave(JSON.stringify({...r,...patch})),undefined);
 delete r.learned;delete r.look;
 assert.equal(newProgress(parseSave(JSON.stringify(r))).look,'female');
});
test('every book is unique and linked to a real encounter',()=>{
 const keys=new Set();
 for(const [n,[name]] of regions.entries()){
   const m=map(name);
   for(const o of [...layer(m,'Interactions'),...layer(m,'Enemies')])keys.add(o.name==='foe'?'foe-'+n:o.name);
 }
 assert.equal(new Set(Object.values(library)).size,12);
 for(const [id,key] of Object.entries(library)){assert.ok(keys.has(id),id);assert.ok(books[key],key);}
});
test('every act has independent artwork and environment',()=>{
 for(const boss of bosses){
   const original=load('battle/'+boss.id+'.png');
   for(let i=2;i<=boss.phases.length;i++){
     const file=load('battle/'+boss.id+'-'+i+'.png');
     assert.ok(!file.equals(original));assert.ok(load('folio/arena-'+(i===3?'dawn':boss.id)+'.png').length>500);
   }
 }
});
test('bracing against the transformed wolf rebounds the chain only in act two',()=>{
 const r=newProgress(),b=createCampaignBattle('wolf',r.journey,r);
 b.combatants.player.guarding=true;
 const hit=()=>resolveAttackDamage(b,'enemy',6,'lunge').state;
 assert.ok(hit().combatants.player.hp<64);
 b.phase=2;
 const second=hit();
 assert.equal(second.combatants.player.hp,64);
 assert.equal(second.combatants.enemy.hp,b.combatants.enemy.hp-8);
});
for(const [index,[id]] of regions.entries()){
 test(id+' has reachable mobile encounters and consistent species',()=>{
   const m=map(id),spawn=layer(m,'Spawns')[0];
   const enemies=layer(m,'Enemies');
   assert.ok(enemies.length>=2);
   for(const a of enemies){
     const end=center(a),name=id+'/'+a.name;
     const last=route(spawn,end,layer(m,'Collision'),m.width*48,m.height*48).at(-1);
     assert.ok(last&&Math.hypot(last.x-end.x,last.y-end.y)<19,name);
     assert.equal(eventFor(index,a.name).fight.replace('forest-path','wanderer'),a.type,name);
   }
 });
}
test('all 16 standalone garden trunks block at the roots with passable space under foliage',()=>{
 const m=map('moonlit-garden'),walls=layer(m,'Collision'),trees=walls.filter(o=>o.type==='trunk');
 assert.equal(trees.length,16);
 for(const tree of trees){
   const a=center(tree);
   assert.ok(!fits(a,walls,m.width*48,m.height*48),tree.name);
   assert.ok([-1,1].some(s=>fits({x:a.x+34*s,y:a.y},walls,m.width*48,m.height*48)),tree.name);
   assert.ok(fits({x:a.x,y:a.y-41},walls,m.width*48,m.height*48),tree.name);
 }
});
test('hearth furnishings and exit are accessible from inside',()=>{
 const m=map('hearth'),spawn=layer(m,'Spawns')[0];
 for(const obj of layer(m,'Interactions')){
   const target=center(obj),last=route(spawn,target,layer(m,'Collision'),m.width*48,m.height*48).at(-1);
   assert.ok(last&&Math.hypot(last.x-target.x,last.y-target.y)<44,obj.name);
   assert.ok(eventFor(1,obj.name));
 }
});
