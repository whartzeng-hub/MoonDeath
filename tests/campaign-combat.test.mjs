import test from 'node:test';
import assert from 'node:assert/strict';
import { createCampaignBattle, heroStats } from '../src/combat/campaign.ts';
import { advanceBattle, getEnemyAction, getLegalActions, getSkillBlockReason, requiresMatch, resolveAttackDamage, submitAction } from '../src/combat/battle.ts';
import { getItemBlockReason } from '../src/combat/items.ts';
import { bosses } from '../src/data/campaign-combat.ts';

function begin(id, overrides = {}) {
  const chapter = Math.max(1, bosses.findIndex(boss => boss.id === id));
  const options = {
    chapter,
    weapon: chapter >= 6 ? 'thorn' : chapter >= 5 ? 'coral' : chapter >= 2 ? 'frost' : 'twig',
    charm: chapter === 7 ? 'glass' : chapter >= 4 ? 'feather' : 'bell',
    allies: [], lastMatch: id === 'kane', flags: [], ...overrides,
  };
  const stats = heroStats(options.chapter, options.weapon, options.charm);
  const journey = { hp: stats.maxHp, mp: stats.maxMp, bag: { 'gold-apple': 1, match: 1 } };
  return createCampaignBattle(id, journey, options);
}

function play(state, action, extra) {
  const command = { action, actor: 'player', actionSequence: state.actionSequence, ...extra };
  const transition = submitAction(state, command);
  assert.ok(transition.accepted, JSON.stringify(command));
  return transition;
}

function reachPhaseTwo(id) {
  const first = begin(id);
  first.combatants.enemy.hp = 1;
  return resolveAttackDamage(first, 'player').state;
}

test('ordinary encounters support chapter scaling and retain the same item rules', () => {
  for (const id of ['forest-path', 'puppet', 'hare', 'hound', 'shadow', 'seamstress', 'wick']) {
    const early = begin(id, { chapter: 0 });
    const late = begin(id, { chapter: 6 });
    assert.ok(late.combatants.enemy.hp > early.combatants.enemy.hp);
    assert.ok(late.combatants.enemy.attack > early.combatants.enemy.attack);
    assert.equal(late.combatants.player.maxHp, 112);
  }
});

for (const boss of bosses) {
  test(boss.name + ' is winnable without companions using earned gear, at most one apple, no rest during combat', () => {
    let state = advanceBattle(begin(boss.id)).state;
    const phases = new Set([state.phase]);
    let lit = 0;
    while (!state.result && state.round < 40) {
      let next;
      if (requiresMatch(state)) next = play(state, 'ignite');
      else if (state.combatants.player.hp <= 35 && state.bag['gold-apple']) {
        next = play(state, 'item', { itemId: 'gold-apple' });
      } else if (!getSkillBlockReason(state, 'player', 'rhyme') && !state.combatants.enemy.buffs.reflect) {
        next = play(state, 'skill', { skillId: 'rhyme' });
      } else if (getLegalActions(state, 'player').includes('attack')) next = play(state, 'attack');
      else if (!getSkillBlockReason(state, 'player', 'mirror')) next = play(state, 'skill', { skillId: 'mirror' });
      else next = play(state, 'defend');
      lit += next.events.filter(e => e.type === 'ignite').length;
      state = advanceBattle(next.state).state;
      phases.add(state.phase);
    }
    assert.equal(state.result?.outcome, 'victory');
    assert.equal(phases.size, boss.phases.length);
    assert.equal(lit, boss.id === 'kane' ? 1 : 0);
    assert.equal(state.bag.match, 1);
    if (boss.id === 'guardian') assert.equal(state.combatants.enemy.hp, 34);
  });
}

test('Kane cannot start without the story match and ordinary matches cannot bypass his darkness', () => {
  assert.throws(() => begin('kane', { chapter: 6 }), /终章/);
  assert.throws(() => begin('kane', { lastMatch: false }), /火柴/);
  for (const boss of bosses) {
    const initial = begin(boss.id, { lastMatch: true });
    const early = submitAction(initial, { actor: 'player', action: 'ignite', actionSequence: 1 });
    assert.equal(early.accepted, false);
    assert.equal(initial.campaign.lastMatch, true);
  }
  const state = reachPhaseTwo('kane');
  assert.ok(requiresMatch(state));
  assert.ok(getItemBlockReason(state, 'match'));
  assert.equal(resolveAttackDamage(state, 'player', 200).state.combatants.enemy.hp, 54);
  state.combatants.player.buffs.reflect = { value: 1, throughRound: 99 };
  state.combatants.enemy.statusTurns.poison = 1;
  state.campaign.allies = ['red'];
  state.campaign.playerTurns = 1;
  const blocked = advanceBattle(play(state, 'attack').state);
  assert.equal(blocked.state.combatants.enemy.hp, 54);
  assert.ok(blocked.events.some(e => e.type === 'notice'));
  const lit = play(blocked.state, 'ignite');
  assert.equal(lit.events[0].type, 'ignite');
  assert.ok(lit.state.campaign.matchLit);
  assert.equal(lit.state.campaign.lastMatch, false);
  assert.ok(blocked.state.campaign.lastMatch);
  assert.ok(!getLegalActions(advanceBattle(lit.state).state, 'player').includes('ignite'));
  assert.equal(resolveAttackDamage(lit.state, 'player', 200).state.phase, 3);
});

test('a failed attempt never spends the story match in a fresh battle', () => {
  const state = play(reachPhaseTwo('kane'), 'ignite').state;
  const lost = resolveAttackDamage(state, 'enemy', 1000);
  assert.equal(lost.state.result.outcome, 'defeat');
  assert.equal(begin('kane').campaign.lastMatch, true);
  assert.equal(begin('kane').campaign.matchLit, false);
});

test('winter changes to frost and defending prevents loss of a turn', () => {
  const state = reachPhaseTwo('winter');
  assert.equal(getEnemyAction({ ...state, currentActor: 'enemy' }).skillId, 'flood');
  assert.ok(advanceBattle(play(state, 'attack').state).events.some(e => e.type === 'skipped'));
  assert.ok(!advanceBattle(play(state, 'defend').state).events.some(e => e.type === 'skipped'));
});

test('equipping resistance gear prevents the corresponding control effect during play', () => {
  const tide = begin('mermaid');
  tide.combatants.enemy.hp = 1;
  const exposed = begin('mermaid', { weapon: 'twig' });
  exposed.combatants.enemy.hp = 1;
  for (const [state, frozen] of [[tide, false], [exposed, true]]) {
    const outcome = advanceBattle(play(state, 'attack').state);
    assert.equal(outcome.state.phase, 2);
    assert.equal(outcome.events.some(e => e.type === 'skipped' && e.reason === 'freeze'), frozen);
  }
  for (const [charm, afraid] of [['feather', false], ['bell', true]]) {
    const { state } = advanceBattle(play(begin('wolf', { charm }), 'attack').state);
    assert.equal(getSkillBlockReason(state, 'player', 'rhyme'), afraid ? '恐惧中' : null);
    assert.equal(getLegalActions(state, 'player').includes('item'), !afraid);
  }
});

test('weapon and charm bonuses affect player skills without changing the base skill data', () => {
  const state = begin('kane', { weapon: 'coral', charm: 'bell' });
  state.combatants.player.hp -= 40;
  state.combatants.player.mp -= 12;
  const skill = id => play(state, 'skill', { skillId: id }).state.combatants.player;
  assert.equal(skill('ember').hp, state.combatants.player.hp + 25);
  assert.equal(skill('prayer').mp, state.combatants.player.mp + 6);
  assert.equal(state.skills.find(s => s.id === 'ember').heal, 15);
  assert.equal(state.skills.find(s => s.id === 'prayer').mana, 7);
  const damage = (state, skillId) => play(state, 'skill', { skillId }).events.find(e => e.type === 'damage').amount;
  const armed = begin('kane');
  const plain = begin('kane', { weapon: 'twig', charm: 'none' });
  assert.equal(damage(armed, 'rhyme') - damage(plain, 'rhyme'), 7 + 4);
  assert.equal(damage(armed, 'mirror') - damage(plain, 'mirror'), 7 + 5);
});

test('the stolen stones can be reclaimed in exploration and by defending', () => {
  const state = begin('greed', { flags: ['stones'] });
  assert.equal(state.campaign.stones, 1);
  const reclaimed = play(state, 'defend').state;
  assert.equal(reclaimed.campaign.stones, 0);
  assert.equal(getEnemyAction(reclaimed).type, 'attack');
  assert.equal(state.campaign.stones, 1);
  const stone = advanceBattle(play(state, 'attack').state);
  assert.equal(stone.state.campaign.stones, 0);
  assert.ok(stone.events.some(e => e.type === 'enemy-action' && e.skillId === 'stone'));
});

test('hunter restricts the previous move and the mirror copies damage without equipped bonuses', () => {
  const hunt = reachPhaseTwo('hunter');
  const locked = advanceBattle(play(hunt, 'attack').state).state;
  assert.ok(!getLegalActions(locked, 'player').includes('attack'));
  assert.equal(submitAction(locked, { actor: 'player', action: 'attack', actionSequence: locked.actionSequence }).accepted, false);
  const unlocked = advanceBattle(play(locked, 'defend').state).state;
  assert.ok(getLegalActions(unlocked, 'player').includes('attack'));
  const mirror = reachPhaseTwo('faceless');
  assert.equal(mirror.campaign.skillBoosts.rhyme.power, 15);
  const copied = play(mirror, 'skill', { skillId: 'rhyme' }).state;
  assert.equal(getEnemyAction(copied).skillId, 'rhyme');
  const attack = advanceBattle(copied).events.find(e => e.type === 'damage');
  assert.equal(attack.amount, copied.combatants.enemy.attack + 11 - copied.combatants.player.defense);
});

test('party members assist on their own cadence, once per member, while old state stays immutable', () => {
  const state = begin('winter', { allies: ['girl', 'pigs', 'red', 'alice', 'red'] });
  state.combatants.player.hp -= 10;
  state.combatants.player.mp -= 10;
  state.combatants.player.statusTurns.silence = 2;
  state.campaign.playerTurns = 5;
  const before = structuredClone(state);
  const action = play(state, 'defend');
  assert.deepEqual(state, before);
  assert.deepEqual(action.events.filter(e => e.type === 'companion').map(e => e.id), ['girl', 'pigs', 'red', 'alice']);
  assert.equal(action.state.combatants.player.hp, state.combatants.player.hp + 5);
  assert.equal(action.state.combatants.player.mp, state.combatants.player.mp + 5);
  assert.equal(action.state.combatants.enemy.hp, state.combatants.enemy.hp - 6);
  assert.equal(action.state.combatants.player.statusTurns.silence, undefined);
  assert.ok(action.state.combatants.player.buffs.shield);
});
