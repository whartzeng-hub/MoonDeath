import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { newProgress, finish, choices, advance, goal, done, available, useSupply, statsFor, gear } from '../src/story/progress.ts';
import { eventFor, tales } from '../src/data/tales.ts';
import { chapterMap } from '../src/data/map-assets.ts';
import { parseSave } from '../src/save.ts';
import { createCampaignBattle } from '../src/combat/campaign.ts';
import { items } from '../src/combat/items.ts';

const reload = r=>parseSave(JSON.stringify(r));
const complete = (run, id, index=0)=>finish(run,id,choices(run,id)[index]);
function until(target) {
  const run = newProgress();
  for(let i=0; i<50; i++) {
    const id = goal(run);
    if(id === target) return run;
    if(id) complete(run,id);
    else assert.ok(advance(run));
  }
  assert.fail('Unreachable goal ' + target);
}

test('every Tiled event, gift, reward and battle resolves from the chapter data', ()=>{
  for(const [chapter,tale] of tales.entries()) {
    const map = JSON.parse(readFileSync(new URL('../public/'+chapterMap(chapter).file,import.meta.url)));
    const names = map.layers.find(layer=>layer.name==='Interactions').objects.map(o=>o.name);
    for(const key of Object.keys(tale.events)) assert.ok(names.includes(key),key);
    for(const id of tale.path) assert.ok(tale.events[id]);
    for(const id of names) {
      const e = eventFor(chapter,id);
      assert.ok(e?.before.length,chapter+'/'+id);
      if(e.gift) assert.ok(items.some(it=>it.id===e.gift),e.gift);
      if(e.reward) assert.ok(gear[e.reward],e.reward);
      if(e.fight) {
        const r = until(tale.path[0]);
        assert.equal(createCampaignBattle(e.fight,r.journey,r).encounterId,e.fight);
      }
    }
  }
});

for(const pigs of [false,true]) for(const red of ['red-home','red-alone','red-together']) for(const mirror of ['ask','remember']) {
  test('choices persist through every checkpoint '+[pigs,red,mirror].join('/'),()=>{
    let run = newProgress();
    const selected = {wolf:pigs?'pigs-together':'pigs-home',choice:red,future:mirror};
    for(let i=0;i<50;i++) {
      assert.deepEqual(reload(run),run);
      run = newProgress(reload(run));
      assert.equal(run.lastMatch,done(run,'door') && !done(run,'kane'));
      assert.ok(!run.journey.bag.match);
      if(done(run,'kane')) break;
      const id = goal(run);
      if(!id) {
        assert.ok(advance(run));
        assert.equal(run.journey.hp,statsFor(run).maxHp);
        continue;
      }
      assert.equal(advance(run),false);
      if(id==='fence' && red==='red-together') complete(run,'ribbon');
      const option = choices(run,id).find(o=>o.flag===selected[id]);
      finish(run,id,option);
      assert.equal(done(run,id),true,id);
      const old = JSON.stringify(run);
      assert.deepEqual(finish(run,id,option),[]);
      assert.equal(JSON.stringify(run),old);
    }
    assert.ok(done(run,'kane'));
    assert.equal(advance(run),false);
    for(const flag of Object.values(selected)) assert.ok(done(run,flag));
    assert.deepEqual(run.allies,[...(pigs?['pigs']:[]),...(red==='red-together'?['red']:[])]);
  });
}
test('locked goals, late help and missing choices cannot grant companions or the key',()=>{
  const run = until('red');
  assert.equal(available(run,'ribbon'),false);
  complete(run,'red');
  assert.deepEqual(finish(run,'hunter'),[]);
  complete(run,'fence');
  complete(run,'hunter');
  complete(run,'ribbon');
  assert.ok(!choices(run,'choice').some(o=>o.ally));
  finish(run,'choice');
  assert.equal(goal(run),'choice');
  assert.deepEqual(finish(until('winter'),'door'),[]);
});
test('critical missing flags and inconsistent keepsakes cannot be resumed',()=>{
  const run = until('kane');
  for(const patch of [
    {flags:undefined},{flags:run.flags.filter(id=>id!=='door')},{flags:run.flags.filter(id=>id!=='chest')},
    {flags:run.flags.filter(id=>id!=='faceless')},{flags:[...run.flags,'kane']},
    {lastMatch:false},{chapter:8},{allies:['girl']},{owned:[...run.owned,'unknown']},{weapon:'glass'},
  ]) assert.equal(reload({...run,...patch}),undefined);
  const young = until('guardian');
  assert.equal(reload({...young,lastMatch:true}),undefined);
});
test('optional enemies are distinct across chapters and supplies never spend at full HP',()=>{
  const r = until('bakery');
  assert.equal(useSupply(r,'red-apple'),false);
  r.journey.hp -= 5;
  assert.equal(useSupply(r,'red-apple'),true);
  assert.equal(r.journey.bag['red-apple'],2);
  assert.equal(r.journey.hp,statsFor(r).maxHp);
  complete(r,'foe');
  assert.equal(done(r,'foe'),true);
  while(goal(r)) complete(r,goal(r));
  assert.ok(advance(r));
  assert.equal(done(r,'foe'),false);
  assert.equal(useSupply(r,'last-match'),false);
  assert.equal(r.lastMatch,true);
});
test('legacy inventory migration never turns a practice match into the story item',()=>{
  const r = newProgress(reload({version:1,journey:{hp:0,mp:0,bag:{match:1}},position:{x:10,y:10},collected:true}));
  assert.equal(r.journey.hp,64);
  assert.equal(r.journey.bag.match,undefined);
  assert.equal(r.lastMatch,false);
  assert.equal(goal(r),'old-well');
});
