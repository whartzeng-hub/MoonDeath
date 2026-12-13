import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parseCombatConfig } from '../src/combat/config.ts';
import { collectSupplies, items } from '../src/combat/items.ts';
import { createBattle, submitAction, getEnemyAction, advanceBattle, resolveAttackDamage } from '../src/combat/battle.ts';

const raw = JSON.parse(readFileSync(new URL('../src/data/fairy-combat.json', import.meta.url)));
const config = parseCombatConfig(raw);
const battle = (journey = { hp: 48, mp: 8 }) => createBattle(config, 'forest-path', journey);
const act = (s, action, skillId, random = () => 0) => submitAction(s, { actor: s.currentActor, actionSequence: s.actionSequence, action, skillId }, random);
const use = (s, itemId, target) => submitAction(s,{actor:'player', action:'item', itemId, target, actionSequence:s.actionSequence});

test('a truce encounter ends at half health even when a hit would be lethal', () => {
  const state = battle();
  const enemy = state.combatants.enemy;
  enemy.traits = ['half-health-truce'];
  state.combatants.player.attack = 100;
  const result = resolveAttackDamage(state, 'player');
  assert.equal(result.state.combatants.enemy.hp, 13);
  assert.equal(result.state.result.outcome, 'victory');
  assert.equal(result.state.currentActor, null);
  assert.deepEqual(result.events.map(event => event.type), ['damage', 'result']);
});

const counterBattle = () => {
  const state = createBattle(config, 'seamstress', { hp: 64, mp: 18 });
  state.combatants.enemy.guarding = true;
  return state;
};

for (const [guarding, ward, expected] of [[false, 0, 4], [true, 0, 2], [false, 3, 1], [true, 1, 1], [true, 9, 1]]) {
  test(`elite counter respects guard=${guarding}, ward=${ward} and minimum damage`, () => {
    const state = counterBattle();
    state.combatants.player.guarding = guarding;
    if (ward) state.combatants.player.buffs.ward = { value: ward, throughRound: 2 };
    const before = structuredClone(state);
    const result = resolveAttackDamage(state, 'player');
    const counter = result.events.find(event => event.type === 'damage' && event.source === 'reflection');
    assert.deepEqual([counter.target, counter.hpBefore, counter.hpAfter, counter.amount], ['player', 64, 64 - expected, expected]);
    assert.equal(result.events.find(event => event.type === 'damage').amount, 4);
    assert.deepEqual(state, before);
  });
}

test('elite counter consumes the brick once without losing HP or waking sleep', () => {
  const state = counterBattle();
  state.combatants.player.buffs.shield = { value: 1, throughRound: 99 };
  state.combatants.player.statusTurns.sleep = 1;
  const first = resolveAttackDamage(state, 'player');
  assert.equal(first.state.combatants.player.hp, 64);
  assert.equal(first.state.combatants.player.buffs.shield, undefined);
  assert.equal(first.state.combatants.player.statusTurns.sleep, 1);
  assert.ok(first.events.some(event => event.type === 'notice' && event.message.includes('砖墙')));
  assert.equal(first.events.some(event => event.type === 'damage' && event.target === 'player'), false);
  const second = resolveAttackDamage(first.state, 'player');
  assert.equal(second.state.combatants.player.hp, 60);
  assert.equal(second.state.combatants.player.statusTurns.sleep, undefined);
});

test('elite counter can be reflected once without producing another counter', () => {
  const state = counterBattle();
  state.combatants.player.buffs.reflect = { value: 1, throughRound: 99 };
  const result = resolveAttackDamage(state, 'player');
  assert.equal(result.state.combatants.player.hp, 64);
  assert.equal(result.state.combatants.player.buffs.reflect, undefined);
  assert.deepEqual(result.events.filter(event => event.type === 'damage').map(event => [event.target, event.amount]), [['enemy', 4], ['enemy', 2]]);
  assert.equal(result.events.filter(event => event.type === 'notice' && event.message.includes('回针')).length, 1);
});

test('elite counter wakes its target and still settles lethal damage through the candle', () => {
  const state = counterBattle();
  state.combatants.player.hp = 1;
  state.combatants.player.statusTurns.sleep = 1;
  state.bag.candle = 2;
  const first = resolveAttackDamage(state, 'player');
  assert.equal(first.state.combatants.player.hp, 16);
  assert.equal(first.state.combatants.player.statusTurns.sleep, undefined);
  assert.equal(first.state.bag.candle, 1);
  assert.equal(first.state.candleUsed, true);
  assert.equal(first.state.result, null);
  first.state.combatants.player.hp = 1;
  const second = resolveAttackDamage(first.state, 'player');
  assert.equal(second.state.result.outcome, 'defeat');
  assert.equal(second.state.bag.candle, 1);
  assert.equal(second.events.filter(event => event.type === 'result').length, 1);
});

test('direct protections do not reduce poison or burn and keep their charges', () => {
  const state = battle();
  state.combatants.enemy.guarding = true;
  state.combatants.enemy.buffs = { ward: { value: 9, throughRound: 99 }, shield: { value: 1, throughRound: 99 }, reflect: { value: 1, throughRound: 99 } };
  state.combatants.enemy.statusTurns = { poison: 1, burn: 1 };
  const result = act(state, 'defend');
  assert.deepEqual(result.events.filter(event => event.type === 'damage').map(event => [event.source, event.amount]), [['poison', 3], ['burn', 4]]);
  assert.deepEqual(result.state.combatants.enemy.buffs, state.combatants.enemy.buffs);
});

for (const [before, paid, after] of [[8, 5, 12], [18, 15, 18]]) {
  test(`prayer preserves payment and capped recovery: ${before} → ${paid} → ${after}`, () => {
    const state = battle({ hp: 48, mp: before });
    const result = act(state, 'skill', 'prayer');
    assert.equal(result.accepted, true);
    assert.deepEqual(result.events.filter(event => event.type === 'mp').map(event => [event.before, event.after]), [[before, paid], [paid, after]]);
    assert.equal(result.state.combatants.player.mp, after);
    assert.equal(state.combatants.player.mp, before);
  });
}

for (const matches of [0,1]) test('lantern boss playable to a single victory with matches: '+matches, () => {
  let state = createBattle(config,'wick',{hp:64,mp:18,bag:{match:matches}});
  const events = []; let lit = false;
  for(let turn=0; !state.result && turn<30; turn++) {
    let r;
    if(matches && state.phase === 2 && !lit) { r = use(state,'match'); lit = true; }
    else if(state.phase===2 && state.round%3!==0 && state.lightUntil<state.round) r=act(state,'defend');
    else r=act(state,'attack');
    assert.equal(r.accepted,true); events.push(...r.events);
    const auto = advanceBattle(r.state); events.push(...auto.events); state=auto.state;
  }
  assert.equal(state.result?.outcome,'victory'); assert.equal(state.bag.match,0);
  assert.equal(events.filter(e => e.type==='phase').length,1); assert.equal(events.filter(e => e.type==='result').length,1);
  assert.equal(events.filter(e => e.type==='light' && e.until>0).length,matches);
});
test('match burns through next round, refuses renewal and can be relit after expiry', () => {
  let s = createBattle(config,'wick',{hp:64,mp:18,bag:{match:2}}); s.phase=2;
  let r=use(s,'match'); assert.equal(r.state.lightUntil,2); s=advanceBattle(r.state).state;
  assert.equal(s.round,2); assert.equal(use(s,'match').state,s); assert.equal(s.bag.match,1);
  s=advanceBattle(act(s,'defend').state).state; assert.equal(s.round,3); assert.equal(s.lightUntil,0);
  assert.equal(use(s,'match').state.lightUntil,4);
});
test('boss control immunity and once-per-fight scissors fallback',()=>{
  const s=createBattle(config,'wick'); assert.equal(act(s,'skill','thread').events.some(e=>e.type==='skipped'),false);
  s.currentActor='enemy'; s.phase=2; s.round=4; assert.deepEqual(getEnemyAction(s),{type:'skill',skillId:'snuff'});
  const r=act(s,'skill','snuff'); assert.equal(r.state.snuffUsed,true); s.snuffUsed=true; assert.deepEqual(getEnemyAction(s),{type:'attack'});
  s.snuffUsed=false; s.lightUntil=4; assert.deepEqual(getEnemyAction(s),{type:'attack'});
});
test('mirror telegraphs reflection and elite counter punishes hits while guarding',()=>{
  let s=createBattle(config,'shadow'); s=advanceBattle(act(s,'defend').state).state;
  assert.ok(s.combatants.enemy.buffs.reflect); assert.ok(act(s,'attack').events.some(e=>e.source==='reflection' && e.target==='player'));
  s=createBattle(config,'seamstress'); s=advanceBattle(s).state; assert.ok(s.combatants.player.statusTurns.silence);
  s=advanceBattle(act(s,'defend').state).state; assert.ok(s.combatants.enemy.guarding);
  assert.ok(act(s,'attack').events.some(e=>e.source==='reflection' && e.amount===4));
});

test('invalid skill target rejects without MP loss or opportunity use', () => {
  const s = battle();
  for (const [skillId,target] of [['ember','enemy'],['apple','player']]) {
    const r = submitAction(s,{actor:'player',action:'skill',actionSequence:1,skillId,target});
    assert.equal(r.accepted,false); assert.equal(r.state,s); assert.deepEqual(r.events,[]);
  }
});
test('item catalogue effects and consumptions match descriptions on valid targets', () => {
  for (const item of items.filter(i => !['match','candle','dove','ashes','morning-kiss'].includes(i.id))) {
    const s=battle({hp:7,mp:1,bag:{[item.id]:2}});
    if (item.cleanse) s.combatants.player.statusTurns[item.cleanse]=2;
    s.combatants.enemy.traits=['fairytale','hidden','flying','iron'];
    const r=use(s,item.id); assert.equal(r.accepted,true,item.id); assert.equal(r.state.bag[item.id],1,item.id);
    if(item.hp)assert.equal(r.state.combatants.player.hp,Math.min(64,7+item.hp),item.id);
    if(item.mp)assert.equal(r.state.combatants.player.mp,Math.min(18,1+item.mp),item.id);
    if(item.cleanse)assert.equal(r.state.combatants.player.statusTurns[item.cleanse],undefined,item.id);
    if(item.buff)assert.equal(r.state.combatants[item.target==='enemy'?'enemy':'player'].buffs[item.buff]?.value,item.strength??1,item.id);
    if(item.inflict)assert.ok(r.events.some(e=>e.type==='status-applied'&&e.statusId===item.inflict),item.id);
    if(item.damage)assert.equal(r.state.combatants.enemy.hp,26-item.damage);
    if(item.id==='map')assert.equal(r.state.revealed,true);
  }
});
test('item direct damage respects guard and reveals actual loss',()=>{
  const s=battle({hp:48,mp:4,bag:{book:1}}); s.combatants.enemy.guarding=true;
  const hit=use(s,'book').events.find(e=>e.type==='damage');assert.deepEqual([hit.hpBefore,hit.hpAfter,hit.amount],[26,19,7]);
});
test('glass slipper and hourglass affect only the next initiative roll',()=>{
  for(const id of ['slipper','hourglass']) {
    let s=createBattle(config,'seamstress',{hp:64,mp:18,bag:{[id]:1}});s=advanceBattle(s).state;
    s=use(s,id).state;assert.equal(s.round,2);assert.deepEqual(s.order,['player','enemy']);
    s=advanceBattle(act(s,'defend').state).state;assert.equal(s.round,3);assert.deepEqual(s.order,['enemy','player']);
  }
});
test('weak and curse modify actual hits while resist blocks application',()=>{
  const s=battle();s.combatants.player.statusTurns.weak=2;s.combatants.enemy.statusTurns.curse=2;
  assert.equal(act(s,'attack').events.find(e=>e.type==='damage').amount,8);
  s.combatants.enemy.buffs.resist={value:1,throughRound:2};
  assert.equal(act(s,'skill','kiss').events.some(e=>e.type==='skipped'),false);
});

test('32 items in six categories with finite stacks', () => {
  const bag = collectSupplies({'red-apple':8});
  assert.equal(new Set(items.map(i => i.id)).size,32); assert.equal(new Set(items.map(i => i.category)).size,6);
  assert.equal(bag['red-apple'],9); assert.equal(bag.match,1);
});
test('rejected items retain snapshot, opportunity and inventory', () => {
  const s = battle({hp:64,mp:18,bag:collectSupplies({})});
  for (const [id,target] of [['dew'],['candle'],['moon-dew'],['silver-bell'],['needle'],['gold-thread','player'],['chain'],['match']]) {
    const result = use(s,id,target); assert.equal(result.accepted,false,id); assert.equal(result.state,s); assert.deepEqual(result.events,[]);
  }
  s.combatants.enemy.immunities = ['freeze']; assert.equal(use(s,'gold-thread').state,s);
  s.combatants.player.statusTurns.silence = 1; const bell = use(s,'silver-bell');
  assert.equal(bell.state.combatants.player.statusTurns.silence,undefined); assert.equal(bell.state.bag['silver-bell'],0);
  s.combatants.player.statusTurns.fear = 1; assert.equal(use(s,'silver-bell').state,s);
});
test('successful apple caps HP, consumes one unit and one opportunity', () => {
  const s = battle({hp:55,mp:8,bag:{'red-apple':2}}); const r = use(s,'red-apple');
  assert.equal(r.state.combatants.player.hp,64); assert.equal(r.state.bag['red-apple'],1);
  assert.equal(r.state.actionSequence,s.actionSequence+1); assert.equal(s.bag['red-apple'],2);
});
test('lethal poison revives once before burn, next lethal effect ends battle', () => {
  const s = battle({hp:2,mp:0,bag:{candle:2}});
  const enemy = act(s,'defend').state; Object.assign(enemy.combatants.player.statusTurns,{poison:2,burn:2,silence:1});
  const r = act(enemy,'defend');
  assert.deepEqual(r.events.filter(e => ['damage','heal','item'].includes(e.type)).map(e => [e.type,e.hpAfter ?? e.after ?? e.remaining]),[['damage',0],['item',1],['heal',16],['damage',12]]);
  assert.equal(r.state.result,null); assert.equal(r.state.candleUsed,true);
  r.state.combatants.player.hp = 1; const end = act(act(r.state,'defend').state,'defend');
  assert.equal(end.state.result.outcome,'defeat'); assert.equal(end.state.bag.candle,1);
  assert.equal(end.events.filter(e => e.type === 'result').length,1);
});
test('brick absorbs one attack, mirror returns its actual damage', () => {
  for (const id of ['brick','mirror-shard']) {
    const s = battle({hp:30,mp:8,bag:{[id]:1}}); const r = advanceBattle(use(s,id).state);
    assert.equal(r.state.combatants.player.hp,30); assert.equal(r.state.combatants.enemy.hp,id === 'brick'?26:23);
    assert.deepEqual(r.state.combatants.player.buffs,{});
  }
});

test('journey resources start at actual values and reject dead entrants', () => {
  const p = battle().combatants.player;
  assert.deepEqual([p.hp, p.mp], [48, 8]);
  assert.throws(() => battle({ hp: 0, mp: 8 }));
  assert.throws(() => battle({ hp: 48, mp: 19 }));
});
test('hit, miss and guard settle recovery once and clamp MP', () => {
  const s = battle();
  assert.equal(act(s, 'attack').state.combatants.player.mp, 9);
  s.combatants.player.accuracy = 0;
  const miss = act(s, 'attack');
  assert.equal(miss.state.combatants.player.mp, 8);
  assert.equal(miss.events.some(e => e.type === 'damage'), false);
  assert.equal(act(s, 'defend').state.combatants.player.mp, 10);
  s.combatants.player.mp = 17;
  assert.equal(act(s, 'defend').state.combatants.player.mp, 18);
});
test('all twelve traveller skills are payable, targeted and effective', () => {
  for (const id of config.players[0].skillIds) {
    const def = config.skills.find(e => e.id === id);
    const start = battle();
    const r = act(start, 'skill', id);
    assert.equal(r.accepted, true, id);
    assert.equal(r.events.find(e => e.type === 'mp').after, 8 - def.mpCost, id);
    if (def.power !== undefined) assert.equal(r.events.find(e => e.type === 'damage').amount, 12 + def.power - 3, id);
    if (def.statusId) assert.ok(r.events.some(e => e.type === 'status-applied' && e.statusId === def.statusId), id);
    if (def.heal) assert.equal(r.state.combatants.player.hp, 63);
    if (def.mana) assert.equal(r.state.combatants.player.mp, 12);
    if (def.armor) assert.equal(r.state.combatants.player.buffs.armor.value, 4);
  }
  assert.equal(act(battle(), 'skill', 'apple', () => 0.99).events.some(e => e.type === 'status-applied'), false);
});
test('formal casting validates target and cost, enforces MP, fear and silence', () => {
  for (const change of [{target:'self'}, {mpCost:-1}, {maxUses:2}]) {
    const d = structuredClone(raw); Object.assign(d.skills[0], change); assert.throws(() => parseCombatConfig(d));
  }
  for (const block of ['mp', 'fear', 'silence']) {
    const s = battle();
    if (block === 'mp') s.combatants.player.mp = 0; else s.combatants.player.statusTurns[block] = 1;
    const r = act(s, 'skill', 'prayer'); assert.equal(r.accepted, false); assert.equal(r.state, s);
    s.currentActor = 'enemy'; s.round = 2;
    if (block === 'mp') s.combatants.enemy.mp = 0; else s.combatants.enemy.statusTurns[block] = 1;
    assert.deepEqual(getEnemyAction(s), {type:'attack'});
  }
});
test('damage over time settles individually before a single frozen and sleeping skip', () => {
  const s = battle(); Object.assign(s.combatants.enemy.statusTurns, {poison:1,burn:1,freeze:1,sleep:1});
  const r = act(s, 'defend');
  assert.deepEqual(r.events.filter(e => e.type === 'damage').map(e => [e.source,e.amount]), [['poison',3],['burn',4]]);
  assert.deepEqual(r.events.filter(e => e.type === 'skipped').map(e => e.reason), ['freeze']);
  assert.deepEqual(r.state.combatants.enemy.statusTurns, {});
  s.combatants.enemy.hp = 2;
  assert.deepEqual(act(s,'defend').events.filter(e => e.type === 'damage').map(e => e.amount), [2]);
});
test('slow begins next round and direct damage wakes before a new effect', () => {
  const s = battle(); s.combatants.enemy.speed = 12; s.combatants.enemy.statusTurns.sleep = 1;
  const r = act(s, 'skill', 'bell');
  assert.deepEqual(r.events.filter(e => e.type.startsWith('status')).map(e => e.statusId), ['sleep','slow']);
  assert.equal(r.state.combatants.enemy.statusTurns.slow, 2);
  const next = advanceBattle(r.state).state; assert.equal(next.round, 2); assert.deepEqual(next.order,['player','enemy']);
  assert.equal(next.combatants.enemy.statusTurns.slow, 2);
});
