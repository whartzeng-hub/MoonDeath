import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parseCombatConfig } from '../src/combat/config.ts';
import { createBattle, submitAction, getLegalActions, getSkillBlockReason, getEnemyAction, advanceBattle } from '../src/combat/battle.ts';

const raw = () => JSON.parse(readFileSync(new URL('../src/data/combat.json', import.meta.url), 'utf8'));
const config = () => parseCombatConfig(raw());
const battle = () => createBattle(config(), 'garden-practice');
const act = (state, action = 'attack', skillId) => submitAction(state, { actor: state.currentActor, actionSequence: state.actionSequence, action, ...(skillId ? { skillId } : {}) });

for (const [field, collection] of [['maxUses', 'skills'], ['duration', 'statuses'], ['power', 'skills']]) {
  test(`config validates every numeric boundary for ${field}`, () => {
    for (const value of [-1, 0.5, '1', null, NaN, Infinity, Number.MAX_SAFE_INTEGER + 1]) {
      const data = raw();
      data[collection][0][field] = value;
      assert.throws(() => parseCombatConfig(data), new RegExp(`${collection}\\[0\\].${field}`));
    }
  });
}

test('pattern rejects missing action type and non-string skill references', () => {
  for (const action of [{}, { type: 'skill', skillId: 1 }, { type: 'skill', skillId: null }]) {
    const data = raw();
    data.enemies[0].actionPattern = [action];
    assert.throws(() => parseCombatConfig(data), /actionPattern\[0\]/);
  }
});

test('guarded damage skill applies direct damage before status and poison', () => {
  const data = raw();
  data.skills[0].power = 3;
  const state = createBattle(parseCombatConfig(data), 'garden-practice');
  state.combatants.enemy.guarding = true;
  const result = act(state, 'skill', 'poison');
  assert.equal(result.state.combatants.enemy.hp, 12);
  assert.equal(result.state.combatants.player.remainingUses.poison, 0);
  assert.equal(result.state.combatants.enemy.statusTurns.poison, 2);
  assert.deepEqual(result.events.map((e) => e.type), ['action', 'skill-used', 'damage', 'status-applied', 'guard-ended', 'turn-started', 'damage']);
  assert.deepEqual(result.events.filter((e) => e.type === 'damage'), [
    { type: 'damage', source: 'skill', actor: 'player', skillId: 'poison', target: 'enemy', hpBefore: 18, hpAfter: 15, amount: 3 },
    { type: 'damage', source: 'poison', target: 'enemy', hpBefore: 15, hpAfter: 12, amount: 3 },
  ]);
  assert.equal(state.combatants.enemy.hp, 18);
  assert.equal(state.combatants.enemy.guarding, true);
  assert.deepEqual(state.combatants.enemy.statusTurns, {});
});

test('direct-only skill causes exactly its damage and no status', () => {
  const data = raw();
  data.skills[1] = { id: 'fear', name: '测试打击', maxUses: 1, power: 5 };
  const result = act(createBattle(parseCombatConfig(data), 'garden-practice'), 'skill', 'fear');
  assert.equal(result.state.combatants.enemy.hp, 9);
  assert.deepEqual(result.state.combatants.enemy.statusTurns, {});
  assert.equal(result.state.combatants.player.remainingUses.fear, 0);
  assert.equal(result.events.filter((e) => e.type === 'damage').length, 1);
  assert.equal(result.events.filter((e) => e.type === 'status-applied').length, 0);
});

test('duplicate and stale skill commands preserve the current snapshot and uses', () => {
  const before = battle();
  const command = { actor: 'player', actionSequence: 1, action: 'skill', skillId: 'fear' };
  const accepted = submitAction(before, command);
  const nextPlayerTurn = act(accepted.state, 'defend').state;
  for (const state of [accepted.state, nextPlayerTurn]) {
    const snapshot = structuredClone(state);
    const repeated = submitAction(state, command);
    assert.equal(repeated.accepted, false);
    assert.equal(repeated.state, state);
    assert.deepEqual(repeated.events, []);
    assert.deepEqual(state, snapshot);
    assert.equal(state.combatants.player.remainingUses.fear, 0);
  }
});

test('player poison death expires guard then ends without freeze or ticking', () => {
  const state = act(battle(), 'defend').state;
  Object.assign(state.combatants.player, { hp: 2, statusTurns: { poison: 2, fear: 2, freeze: 1 } });
  const result = act(state, 'defend');
  assert.deepEqual(result.events.map((e) => e.type), ['action', 'guard-ended', 'turn-started', 'damage', 'result']);
  assert.deepEqual(result.events[3], { type: 'damage', source: 'poison', target: 'player', hpBefore: 2, hpAfter: 0, amount: 2 });
  assert.equal(result.state.result.outcome, 'defeat');
  assert.equal(result.state.currentActor, null);
  assert.equal(result.state.round, 2);
  assert.equal(result.state.combatants.player.guarding, false);
  assert.deepEqual(result.state.combatants.player.statusTurns, { poison: 2, fear: 2, freeze: 1 });
  assert.deepEqual(advanceBattle(result.state), { state: result.state, events: [] });
});

test('all three statuses coexist and fear also counts the frozen opportunity', () => {
  const state = battle();
  state.combatants.enemy.statusTurns = { poison: 2, fear: 2, freeze: 1 };
  const skipped = act(state, 'defend');
  assert.equal(skipped.state.round, 2);
  assert.equal(skipped.state.currentActor, 'player');
  assert.equal(skipped.state.combatants.enemy.hp, 15);
  assert.deepEqual(skipped.state.combatants.enemy.statusTurns, { poison: 1, fear: 1 });
  const secondOpportunity = act(skipped.state, 'defend');
  assert.equal(secondOpportunity.state.combatants.enemy.hp, 12);
  assert.deepEqual(getLegalActions(secondOpportunity.state, 'enemy'), ['attack', 'defend']);
  const finished = act(secondOpportunity.state, 'defend');
  assert.deepEqual(finished.state.combatants.enemy.statusTurns, {});
  assert.equal(finished.state.round, 3);
  assert.equal(finished.state.combatants.enemy.remainingUses.poison, 1);
});

test('poison and freeze refresh durations using max rather than adding', () => {
  for (const id of ['poison', 'freeze']) {
    for (const remaining of [1, 4]) {
      const state = battle();
      state.combatants.enemy.statusTurns[id] = remaining;
      const result = act(state, 'skill', id);
      const applied = result.events.find((e) => e.type === 'status-applied');
      assert.equal(applied.remainingTurns, Math.max(remaining, id === 'poison' ? 2 : 1));
      assert.equal(result.state.combatants.enemy.statusTurns[id], id === 'freeze' ? (remaining === 1 ? undefined : 3) : Math.max(remaining, 2));
      assert.equal(result.state.round, id === 'freeze' ? 2 : 1);
    }
  }
});

test('three-skill browser route deterministically wins in round six', () => {
  let state = battle();
  const events = [];
  for (const skillId of ['poison', 'fear', 'freeze', null, null, null]) {
    const selected = act(state, skillId ? 'skill' : 'attack', skillId);
    assert.equal(selected.accepted, true);
    const automatic = advanceBattle(selected.state);
    events.push(...selected.events, ...automatic.events);
    state = automatic.state;
  }
  assert.equal(state.round, 6);
  assert.equal(state.result.outcome, 'victory');
  assert.equal(state.combatants.player.hp, 6);
  assert.equal(state.combatants.enemy.hp, 0);
  assert.deepEqual(state.combatants.player.remainingUses, { poison: 0, fear: 0, freeze: 0 });
  assert.deepEqual(state.combatants.enemy.statusTurns, {});
  assert.equal(events.filter((e) => e.type === 'skipped').length, 1);
});

test('complete victory and defeat event chains match final HP and stop at a unique result', () => {
  for (const action of ['attack', 'defend']) {
    const run = play(action);
    const hp = { player: 24, enemy: 18 };
    for (const event of run.events.filter((e) => e.type === 'damage')) {
      assert.equal(event.hpBefore, hp[event.target]);
      assert.equal(event.amount, event.hpBefore - event.hpAfter);
      assert.ok(event.amount > 0);
      hp[event.target] = event.hpAfter;
    }
    assert.equal(hp.player, run.state.combatants.player.hp);
    assert.equal(hp.enemy, run.state.combatants.enemy.hp);
    assert.equal(run.events.at(-1).type, 'result');
    assert.equal(run.events.filter((e) => e.type === 'result').length, 1);
    assert.deepEqual(advanceBattle(run.state), { state: run.state, events: [] });
  }
});

test('production config has three pure status skills and a fixed enemy pattern', () => {
  const data = config();
  assert.deepEqual(data.skills.map((skill) => [skill.id, skill.maxUses, skill.power, skill.statusId]), [
    ['poison', 1, undefined, 'poison'], ['fear', 1, undefined, 'fear'], ['freeze', 1, undefined, 'freeze'],
  ]);
  assert.deepEqual(data.statuses.map((status) => [status.id, status.duration]), [['poison', 2], ['fear', 2], ['freeze', 1]]);
  assert.equal(data.statuses[0].tickDamage, 3);
  assert.deepEqual(data.enemies[0].actionPattern, [{ type: 'skill', skillId: 'poison' }, { type: 'attack' }, { type: 'attack' }]);
});

test('each battle starts with independent full uses and empty statuses', () => {
  const data = config();
  const first = createBattle(data, 'garden-practice');
  const second = createBattle(data, 'garden-practice');
  assert.deepEqual(first.combatants.player.remainingUses, { poison: 1, fear: 1, freeze: 1 });
  assert.deepEqual(first.combatants.enemy.remainingUses, { poison: 1 });
  assert.deepEqual(first.combatants.player.statusTurns, {});
  first.combatants.player.remainingUses.poison = 0;
  first.combatants.enemy.statusTurns.poison = 2;
  data.skills[0].maxUses = 99;
  data.enemies[0].actionPattern[0].skillId = 'fear';
  assert.equal(second.combatants.player.remainingUses.poison, 1);
  assert.deepEqual(second.combatants.enemy.statusTurns, {});
  assert.equal(first.skills[0].maxUses, 1);
  assert.equal(first.enemyPattern[0].skillId, 'poison');
  assert.equal(battle().combatants.player.hp, 24);
});

for (const value of [0, -1, 0.5, '3', null, undefined, NaN, Infinity, Number.MAX_SAFE_INTEGER + 1]) {
  test(`poison tickDamage rejects ${String(value)}`, () => {
    const data = raw();
    data.statuses[0].tickDamage = value;
    assert.throws(() => parseCombatConfig(data), /statuses\[0\].tickDamage/);
  });
}

test('positive tickDamage and zero-power damage skills are accepted', () => {
  for (const value of [1, 3]) {
    const data = raw();
    data.statuses[0].tickDamage = value;
    data.skills[0] = { id: 'poison', name: '零威力', maxUses: 1, power: 0 };
    const parsed = parseCombatConfig(data);
    assert.equal(parsed.statuses[0].tickDamage, value);
    assert.equal(parsed.skills[0].power, 0);
  }
});

const invalid = [
  ['missing skills', (d) => { delete d.skills; }, /skills/],
  ['missing statuses', (d) => { delete d.statuses; }, /statuses/],
  ['duplicate skill', (d) => d.skills.push({ ...d.skills[0] }), /skills\[3\].id/],
  ['duplicate status', (d) => d.statuses.push({ ...d.statuses[0] }), /statuses\[3\].id/],
  ['unsupported status', (d) => { d.statuses[0].id = 'burn'; }, /statuses\[0\].id/],
  ['missing referenced status', (d) => { d.statuses.shift(); }, /skills\[0\].statusId/],
  ['unknown status reference', (d) => { d.skills[0].statusId = 'burn'; }, /skills\[0\].statusId/],
  ['effectless skill', (d) => { delete d.skills[0].statusId; }, /skills\[0\].*power or statusId/],
  ['zero uses', (d) => { d.skills[0].maxUses = 0; }, /skills\[0\].maxUses/],
  ['zero duration', (d) => { d.statuses[0].duration = 0; }, /statuses\[0\].duration/],
  ['negative power', (d) => { d.skills[0].power = -1; }, /skills\[0\].power/],
  ['unknown player skill', (d) => { d.players[0].skillIds = ['missing']; }, /players\[0\].skillIds\[0\]/],
  ['unknown enemy skill', (d) => { d.enemies[0].skillIds = ['missing']; }, /enemies\[0\].skillIds\[0\]/],
  ['string pattern item', (d) => { d.enemies[0].actionPattern = ['attack']; }, /actionPattern\[0\]/],
  ['unknown action type', (d) => { d.enemies[0].actionPattern = [{ type: 'wait' }]; }, /actionPattern\[0\].type/],
  ['missing skill id', (d) => { d.enemies[0].actionPattern = [{ type: 'skill' }]; }, /actionPattern\[0\].skillId/],
  ['empty skill id', (d) => { d.enemies[0].actionPattern = [{ type: 'skill', skillId: '' }]; }, /actionPattern\[0\].skillId/],
  ['unowned pattern skill', (d) => { d.enemies[0].actionPattern = [{ type: 'skill', skillId: 'fear' }]; }, /not known by this enemy/],
  ['unknown pattern skill', (d) => { d.enemies[0].actionPattern = [{ type: 'skill', skillId: 'missing' }]; }, /not known by this enemy/],
  ['skillId on attack', (d) => { d.enemies[0].actionPattern = [{ type: 'attack', skillId: 'poison' }]; }, /only allowed for skill/],
  ['skillId on defend', (d) => { d.enemies[0].actionPattern = [{ type: 'defend', skillId: 'poison' }]; }, /only allowed for skill/],
];
for (const [name, change, message] of invalid) {
  test(`config rejects ${name}`, () => {
    const data = raw();
    change(data);
    assert.throws(() => parseCombatConfig(data), message);
  });
}

test('pure fear skill consumes one use and applies status without hidden HP damage', () => {
  const before = battle();
  const result = act(before, 'skill', 'fear');
  assert.equal(result.accepted, true);
  assert.equal(result.state.combatants.enemy.hp, 18);
  assert.equal(result.state.combatants.enemy.statusTurns.fear, 2);
  assert.equal(result.state.combatants.player.remainingUses.fear, 0);
  assert.equal(before.combatants.player.remainingUses.fear, 1);
  assert.deepEqual(result.events.map((e) => e.type), ['action', 'skill-used', 'status-applied', 'turn-started']);
});

test('skill with zero power deals ordinary damage; lethal skill stops before status application', () => {
  const data = raw();
  data.skills[1].power = 0;
  let state = createBattle(parseCombatConfig(data), 'garden-practice');
  let result = act(state, 'skill', 'fear');
  assert.equal(result.state.combatants.enemy.hp, 14);
  assert.deepEqual(result.events.find((e) => e.type === 'damage'), {
    type: 'damage', source: 'skill', actor: 'player', skillId: 'fear', target: 'enemy', hpBefore: 18, hpAfter: 14, amount: 4,
  });
  state.combatants.enemy.hp = 2;
  result = act(state, 'skill', 'fear');
  assert.equal(result.state.combatants.enemy.hp, 0);
  assert.equal(result.state.combatants.player.remainingUses.fear, 0);
  assert.equal(result.state.result.outcome, 'victory');
  assert.deepEqual(result.state.combatants.enemy.statusTurns, {});
  assert.deepEqual(result.events.map((e) => e.type), ['action', 'skill-used', 'damage', 'result']);
});

test('exhausted, unknown, unowned and malformed skill commands have no effects', () => {
  const state = battle();
  state.combatants.player.remainingUses.fear = 0;
  state.combatants.player.skillIds = ['fear'];
  for (const id of ['fear', 'missing', 'poison', undefined]) {
    const result = act(state, 'skill', id);
    assert.equal(result.accepted, false);
    assert.equal(result.state, state);
    assert.deepEqual(result.events, []);
  }
  assert.deepEqual(getLegalActions(state, 'player'), ['attack', 'defend']);
  assert.equal(getSkillBlockReason(state, 'player', 'fear'), '次数已用尽');
});

test('poison ticks only at the next two own opportunities and ignores guard', () => {
  let state = battle();
  state.combatants.enemy.guarding = true;
  let result = act(state, 'skill', 'poison');
  assert.equal(result.state.combatants.enemy.hp, 15);
  assert.equal(result.state.combatants.enemy.guarding, false);
  assert.deepEqual(result.events.filter((e) => e.type === 'damage'), [
    { type: 'damage', source: 'poison', target: 'enemy', hpBefore: 18, hpAfter: 15, amount: 3 },
  ]);
  state = act(result.state).state;
  assert.equal(state.combatants.enemy.statusTurns.poison, 1);
  result = act(state, 'defend');
  assert.equal(result.state.combatants.enemy.hp, 12);
  state = act(result.state).state;
  assert.equal(state.combatants.enemy.statusTurns.poison, undefined);
  result = act(state, 'defend');
  assert.equal(result.state.combatants.enemy.hp, 12);
});

for (const actor of ['player', 'enemy']) {
  test(`${actor} fear permits attack/defend but blocks every skill for two own opportunities`, () => {
    const data = raw();
    data.enemies[0].skillIds = ['poison', 'fear', 'freeze'];
    let state = createBattle(parseCombatConfig(data), 'garden-practice');
    if (actor === 'enemy') state = act(state, 'defend').state;
    state.combatants[actor].statusTurns.fear = 2;
    for (const action of ['attack', 'defend']) {
      assert.deepEqual(getLegalActions(state, actor), ['attack', 'defend']);
      for (const id of ['poison', 'fear', 'freeze']) {
        const blocked = act(state, 'skill', id);
        assert.equal(blocked.accepted, false);
        assert.equal(blocked.state, state);
        assert.deepEqual(blocked.events, []);
        assert.equal(state.combatants[actor].remainingUses[id], 1);
      }
      state = act(state, action).state;
      if (action === 'attack') state = act(state, 'defend').state;
    }
    assert.equal(state.combatants[actor].statusTurns.fear, undefined);
  });
}

test('freeze skips exactly one opportunity in the same round and preserves skill uses', () => {
  const result = act(battle(), 'skill', 'freeze');
  assert.equal(result.state.round, 2);
  assert.equal(result.state.currentActor, 'player');
  assert.equal(result.state.actionSequence, 3);
  assert.equal(result.state.combatants.enemy.statusTurns.freeze, undefined);
  assert.equal(result.state.combatants.enemy.remainingUses.poison, 1);
  assert.deepEqual(result.events.filter((e) => e.type === 'skipped'), [{ type: 'skipped', actor: 'enemy', reason: 'freeze' }]);
  assert.deepEqual(result.events.filter((e) => e.type === 'turn-started').map((e) => [e.actor, e.round]), [['enemy', 1], ['player', 2]]);
});

for (const hp of [5, 2]) {
  test(`poison plus freeze with ${hp} HP preserves exact death/skip order`, () => {
    const state = battle();
    Object.assign(state.combatants.enemy, { hp, guarding: true, statusTurns: { poison: 2, freeze: 1 } });
    const result = act(state, 'defend');
    const relevant = result.events.filter((e) => ['guard-ended', 'damage', 'skipped', 'status-duration', 'result'].includes(e.type));
    assert.equal(relevant[0].type, 'guard-ended');
    assert.deepEqual(relevant[1], { type: 'damage', source: 'poison', target: 'enemy', hpBefore: hp, hpAfter: Math.max(0, hp - 3), amount: Math.min(hp, 3) });
    if (hp === 2) {
      assert.deepEqual(relevant.map((e) => e.type), ['guard-ended', 'damage', 'result']);
      assert.equal(result.state.result.outcome, 'victory');
      assert.equal(result.state.round, 1);
      assert.deepEqual(result.state.combatants.enemy.statusTurns, { poison: 2, freeze: 1 });
    } else {
      assert.deepEqual(relevant.slice(0, 5).map((e) => e.type), ['guard-ended', 'damage', 'skipped', 'status-duration', 'status-duration']);
      assert.deepEqual(result.state.combatants.enemy.statusTurns, { poison: 1 });
      assert.equal(result.state.combatants.enemy.hp, 2);
      assert.equal(result.state.round, 2);
    }
  });
}

test('reapplying status takes max duration and never adds durations', () => {
  for (const remaining of [1, 4]) {
    const state = battle();
    state.combatants.enemy.statusTurns.fear = remaining;
    const result = act(state, 'skill', 'fear');
    assert.equal(result.state.combatants.enemy.statusTurns.fear, Math.max(remaining, 2));
  }
});

test('queries and invalid commands do not tick poison or decrement durations', () => {
  const state = battle();
  state.combatants.player.statusTurns.poison = 2;
  const snapshot = structuredClone(state);
  for (let i = 0; i < 3; i++) {
    getLegalActions(state, 'player');
    getSkillBlockReason(state, 'player', 'fear');
    assert.equal(submitAction(state, { actor: 'player', action: 'attack', actionSequence: 0 }).accepted, false);
  }
  assert.deepEqual(state, snapshot);
});

function play(playerAction) {
  let state = battle();
  const events = [];
  for (let count = 0; !state.result && count < 40; count++) {
    const selected = act(state, playerAction);
    assert.equal(selected.accepted, true);
    const automatic = advanceBattle(selected.state);
    events.push(...selected.events, ...automatic.events);
    state = automatic.state;
  }
  assert.ok(state.result);
  return { state, events };
}

test('full poison rehearsal wins in round five and replays exactly', () => {
  const run = play('attack');
  assert.equal(run.state.round, 5);
  assert.equal(run.state.result.outcome, 'victory');
  assert.equal(run.state.combatants.player.hp, 6);
  assert.equal(run.state.combatants.enemy.hp, 0);
  assert.deepEqual(run.events.filter((e) => e.type === 'enemy-action').map((e) => e.action), ['skill', 'attack', 'attack', 'attack']);
  assert.equal(run.events.filter((e) => e.type === 'result').length, 1);
  assert.deepEqual(play('attack'), run);
  const hp = { player: 24, enemy: 18 };
  const rows = [];
  let round = 1;
  for (const event of run.events) {
    if (event.type === 'turn-started' && event.round !== round) {
      rows.push([round, hp.player, hp.enemy]);
      round = event.round;
    }
    if (event.type === 'damage') {
      assert.equal(event.hpBefore, hp[event.target]);
      assert.equal(event.amount, event.hpBefore - event.hpAfter);
      hp[event.target] = event.hpAfter;
    }
  }
  rows.push([round, hp.player, hp.enemy]);
  assert.deepEqual(rows, [[1, 24, 14], [2, 17, 10], [3, 10, 6], [4, 6, 2], [5, 6, 0]]);
});

test('full rehearsal constant defense loses in round ten', () => {
  const run = play('defend');
  assert.equal(run.state.round, 10);
  assert.equal(run.state.result.outcome, 'defeat');
  assert.equal(run.state.combatants.player.hp, 0);
  assert.equal(run.state.combatants.enemy.hp, 18);
  assert.equal(run.events.filter((e) => e.type === 'result').length, 1);
});

test('enemy fear falls back to attack, retains uses and preserves planned defense', () => {
  let selected = act(battle(), 'skill', 'fear');
  let result = advanceBattle(selected.state);
  assert.equal(result.events[0].action, 'attack');
  assert.equal(result.state.combatants.enemy.remainingUses.poison, 1);
  const data = raw();
  data.enemies[0].actionPattern = [{ type: 'defend' }];
  selected = act(createBattle(parseCombatConfig(data), 'garden-practice'), 'skill', 'fear');
  result = advanceBattle(selected.state);
  assert.equal(result.events[0].action, 'defend');
  assert.equal(result.state.combatants.enemy.guarding, true);
});

test('enemy freeze consumes its opportunity but does not independently advance its pattern', () => {
  const selected = act(battle(), 'skill', 'freeze');
  assert.equal(selected.state.round, 2);
  assert.equal(selected.state.combatants.enemy.remainingUses.poison, 1);
  assert.deepEqual(advanceBattle(selected.state), { state: selected.state, events: [] });
  const second = act(selected.state, 'defend');
  assert.deepEqual(getEnemyAction(second.state), { type: 'attack' });
  assert.equal(second.state.round, 2);
  assert.equal(advanceBattle(second.state).state.round, 3);
});

test('enemy acts first by speed and player freeze is automatically skipped once', () => {
  const data = raw();
  data.enemies[0].speed = 6;
  data.enemies[0].skillIds = ['freeze'];
  data.enemies[0].actionPattern = [{ type: 'skill', skillId: 'freeze' }, { type: 'defend' }];
  const result = advanceBattle(createBattle(parseCombatConfig(data), 'garden-practice'));
  assert.deepEqual(result.events.filter((e) => e.type === 'enemy-action').map((e) => e.action), ['skill', 'defend']);
  assert.deepEqual(result.events.filter((e) => e.type === 'skipped'), [{ type: 'skipped', actor: 'player', reason: 'freeze' }]);
  assert.equal(result.state.currentActor, 'player');
  assert.equal(result.state.round, 2);
  assert.equal(result.state.actionSequence, 4);
  assert.equal(result.state.combatants.player.statusTurns.freeze, undefined);
});
