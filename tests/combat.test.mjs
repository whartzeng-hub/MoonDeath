import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { loadCombatConfig, parseCombatConfig } from '../src/combat/config.ts';
import { calculateAttackDamage, createBattle, getActionOrder, getLegalActions, resolveAttackDamage, submitAction } from '../src/combat/battle.ts';

const source = readFileSync(new URL('./fixtures/combat-basic.json', import.meta.url), 'utf8');
const encounterId = 'garden-practice';
const fixture = () => JSON.parse(source);
const config = () => loadCombatConfig(source);
const battle = () => createBattle(config(), encounterId);
const act = (state, action = 'attack') => submitAction(state, {
  actor: state.currentActor, actionSequence: state.actionSequence, action,
});

function play(playerAction) {
  let state = battle();
  const events = [];
  const rounds = [];
  for (let count = 0; !state.result && count < 100; count += 1) {
    const previous = state;
    const transition = act(state, state.currentActor === 'player' ? playerAction : 'attack');
    assert.equal(transition.accepted, true);
    state = transition.state;
    events.push(...transition.events);
    if (previous.currentActor === 'enemy' || state.result) {
      rounds.push([previous.round, state.combatants.player.hp, state.combatants.enemy.hp]);
    }
  }
  assert.ok(state.result, 'battle must terminate within 100 actions');
  return { state, events, rounds };
}

test('basic regression JSON loads with the approved base stats and only basic actions', () => {
  const data = config();
  assert.deepEqual(data.players[0], { id: 'traveler', name: '旅人', maxHp: 24, attack: 8, defense: 3, speed: 5, skillIds: [] });
  assert.deepEqual(data.enemies[0], {
    id: 'garden-shadow', name: '庭园暗影', maxHp: 18, attack: 7, defense: 4, speed: 4, skillIds: [], actionPattern: [{ type: 'attack' }],
  });
  assert.deepEqual(loadCombatConfig(JSON.stringify(data)), data);
});

test('malformed JSON reports a configuration error', () => {
  assert.throws(() => loadCombatConfig('{'), /root must be valid JSON/);
});

const invalidConfigs = [
  ['null root', () => null, /root must be an object/],
  ['array root', () => [], /root must be an object/],
  ['missing players', (data) => { delete data.players; return data; }, /players/],
  ['empty players', (data) => { data.players = []; return data; }, /players/],
  ['empty enemies', (data) => { data.enemies = []; return data; }, /enemies/],
  ['empty encounters', (data) => { data.encounters = []; return data; }, /encounters/],
  ['invalid player object', (data) => { data.players[0] = null; return data; }, /players\[0\]/],
  ['blank id', (data) => { data.players[0].id = ' '; return data; }, /players\[0\].id/],
  ['missing name', (data) => { delete data.enemies[0].name; return data; }, /enemies\[0\].name/],
  ['duplicate player', (data) => { data.players.push({ ...data.players[0] }); return data; }, /players\[1\].id duplicates/],
  ['duplicate enemy', (data) => { data.enemies.push({ ...data.enemies[0] }); return data; }, /enemies\[1\].id duplicates/],
  ['duplicate encounter', (data) => { data.encounters.push({ ...data.encounters[0] }); return data; }, /encounters\[1\].id duplicates/],
  ['unknown player reference', (data) => { data.encounters[0].playerId = 'missing'; return data; }, /playerId references missing player/],
  ['unknown enemy reference', (data) => { data.encounters[0].enemyId = 'missing'; return data; }, /enemyId references missing enemy/],
  ['empty action pattern', (data) => { data.enemies[0].actionPattern = []; return data; }, /actionPattern/],
  ['non-array action pattern', (data) => { data.enemies[0].actionPattern = 'attack'; return data; }, /actionPattern/],
  ['unsupported action', (data) => { data.enemies[0].actionPattern = ['poison']; return data; }, /actionPattern\[0\]/],
];
for (const [name, change, message] of invalidConfigs) {
  test(`config rejects ${name}`, () => assert.throws(() => parseCombatConfig(change(fixture())), message));
}

for (const collection of ['players', 'enemies']) {
  for (const field of ['maxHp', 'attack', 'defense', 'speed']) {
    test(`config validates ${collection}.${field} as bounded integers`, () => {
      const invalidValues = [-1, 0.5, '5', null, NaN, Infinity, Number.MAX_SAFE_INTEGER + 1];
      if (field === 'maxHp') invalidValues.push(0);
      for (const value of invalidValues) {
        const data = fixture();
        data[collection][0][field] = value;
        assert.throws(() => parseCombatConfig(data), new RegExp(`${collection}\\[0\\].${field}`));
      }
    });
  }
}

test('zero attack, defense and speed are valid; defend is a valid configured action', () => {
  const data = fixture();
  Object.assign(data.players[0], { attack: 0, defense: 0, speed: 0 });
  data.enemies[0].actionPattern = [{ type: 'defend' }, { type: 'attack' }];
  assert.deepEqual(parseCombatConfig(data), data);
});

test('parsed config and newly created battles do not share mutable template data', () => {
  const raw = fixture();
  const data = parseCombatConfig(raw);
  const first = createBattle(data, encounterId);
  const second = createBattle(data, encounterId);
  first.combatants.player.hp = 1;
  first.combatants.enemy.guarding = true;
  first.order.reverse();
  raw.players[0].attack = 99;
  raw.enemies[0].actionPattern.push({ type: 'defend' });
  assert.equal(second.combatants.player.hp, 24);
  assert.equal(second.combatants.enemy.guarding, false);
  assert.deepEqual(second.order, ['player', 'enemy']);
  assert.equal(data.players[0].attack, 8);
  assert.deepEqual(data.enemies[0].actionPattern, [{ type: 'attack' }]);
  assert.equal(data.players[0].maxHp, 24);
});

test('unknown encounters and missing combatants fail before starting a battle', () => {
  assert.throws(() => createBattle(config(), 'missing'), /Unknown encounter/);
  const data = config();
  data.players = [];
  assert.throws(() => createBattle(data, encounterId), /Invalid combatants/);
});

test('order uses descending speed and player wins ties, including zero', () => {
  assert.deepEqual(getActionOrder(5, 4), ['player', 'enemy']);
  assert.deepEqual(getActionOrder(5, 5), ['player', 'enemy']);
  assert.deepEqual(getActionOrder(0, 0), ['player', 'enemy']);
  assert.deepEqual(getActionOrder(4, 5), ['enemy', 'player']);
});

test('a faster enemy starts; both actors receive one opportunity per round', () => {
  const data = config();
  data.enemies[0].speed = 6;
  let state = createBattle(data, encounterId);
  assert.equal(state.currentActor, 'enemy');
  state = act(state).state;
  assert.equal(state.currentActor, 'player');
  assert.equal(state.round, 1);
  state = act(state).state;
  assert.equal(state.currentActor, 'enemy');
  assert.equal(state.round, 2);
  assert.equal(state.actionSequence, 3);
});

test('basic damage has a one-point floor even when attack is zero', () => {
  assert.equal(calculateAttackDamage({ attack: 8 }, { defense: 4, guarding: false }), 4);
  for (const guarding of [false, true]) {
    assert.equal(calculateAttackDamage({ attack: 0 }, { defense: 99, guarding }), 1);
    assert.equal(calculateAttackDamage({ attack: 5 }, { defense: 5, guarding }), 1);
  }
});

test('each guarded hit rounds down independently and does not consume the stance', () => {
  const target = { defense: 0, guarding: true };
  const hits = [5, 3].map((attack) => calculateAttackDamage({ attack }, target));
  assert.deepEqual(hits, [2, 1]);
  assert.equal(hits.reduce((sum, damage) => sum + damage, 0), 3);
  assert.equal(target.guarding, true);
  target.guarding = false;
  assert.equal(calculateAttackDamage({ attack: 5 }, target), 5);
});

test('two damage settlements in one guard period record HP and preserve the stance', () => {
  const data = config();
  data.players[0].defense = 0;
  data.enemies[0].attack = 5;
  const defended = act(createBattle(data, encounterId), 'defend');
  assert.equal(defended.accepted, true);
  const guarded = defended.state;
  assert.equal(guarded.combatants.player.hp, 24);
  assert.equal(guarded.combatants.player.guarding, true);

  // Exercise the same HP settlement used by submitAction, before advancing the turn.
  const first = resolveAttackDamage(guarded, 'enemy');
  assert.deepEqual(first.events, [
    { type: 'damage', actor: 'enemy', target: 'player', source: 'attack', hpBefore: 24, hpAfter: 22, amount: 2 },
  ]);
  assert.equal(first.state.combatants.player.hp, 22);
  assert.equal(first.state.combatants.player.guarding, true);

  // Only the second hit's strength changes; keep HP and the same active guard period.
  const secondInput = {
    ...first.state,
    combatants: {
      ...first.state.combatants,
      enemy: { ...first.state.combatants.enemy, attack: 3 },
    },
  };
  const second = resolveAttackDamage(secondInput, 'enemy');
  assert.deepEqual(second.events, [
    { type: 'damage', actor: 'enemy', target: 'player', source: 'attack', hpBefore: 22, hpAfter: 21, amount: 1 },
  ]);
  assert.equal(second.state.combatants.player.hp, 21);
  assert.equal(second.state.combatants.player.guarding, true);
  assert.equal(second.state.result, null);
  assert.equal(second.state.currentActor, guarded.currentActor);
  assert.equal(second.state.round, guarded.round);
  assert.equal(second.state.actionSequence, guarded.actionSequence);
  assert.equal(first.state.combatants.player.hp, 22);
  assert.equal(guarded.combatants.player.hp, 24);
});

test('attack returns actual HP events and leaves the prior snapshot unchanged', () => {
  const before = battle();
  const snapshot = structuredClone(before);
  const transition = act(before);
  assert.deepEqual(before, snapshot);
  assert.equal(transition.state.combatants.enemy.hp, 14);
  assert.deepEqual(transition.events, [
    { type: 'action', actor: 'player', action: 'attack' },
    { type: 'damage', actor: 'player', target: 'enemy', source: 'attack', hpBefore: 18, hpAfter: 14, amount: 4 },
    { type: 'turn-started', actor: 'enemy', round: 1, actionSequence: 2 },
  ]);
});

for (const defender of ['player', 'enemy']) {
  test(`${defender} guard spans a round and expires at its next opportunity`, () => {
    const data = config();
    // The defender is slower, so its stance must cross a round boundary.
    data.players[0].speed = defender === 'player' ? 3 : 5;
    let state = createBattle(data, encounterId);
    const attacker = state.currentActor;
    state = act(state).state;
    assert.equal(state.currentActor, defender);
    const hpBefore = state.combatants[defender].hp;
    const defense = act(state, 'defend');
    state = defense.state;
    assert.equal(state.round, 2);
    assert.equal(state.currentActor, attacker);
    assert.equal(state.combatants[defender].guarding, true);
    assert.equal(state.combatants[defender].hp, hpBefore);
    assert.deepEqual(defense.events.map((event) => event.type), ['action', 'turn-started']);
    const hit = act(state);
    assert.equal(hit.events.find((event) => event.type === 'damage').amount, 2);
    assert.equal(hit.state.combatants[defender].hp, hpBefore - 2);
    assert.equal(hit.state.currentActor, defender);
    assert.equal(hit.state.combatants[defender].guarding, false);
    assert.deepEqual(hit.events.map((event) => event.type), ['action', 'damage', 'guard-ended', 'turn-started']);
    state = act(hit.state).state;
    const unguardedHit = act(state);
    assert.equal(unguardedHit.events.find((event) => event.type === 'damage').amount, 4);
  });
}

test('only the current actor has legal basic actions', () => {
  const state = battle();
  assert.deepEqual(getLegalActions(state, 'player'), ['attack', 'defend']);
  assert.deepEqual(getLegalActions(state, 'enemy'), []);
});

test('illegal actor, action and sequence keep state and events unchanged', () => {
  const state = battle();
  const command = { actor: 'player', actionSequence: 1, action: 'attack' };
  for (const changes of [
    { actor: 'enemy' }, { actor: 'missing' }, { action: 'poison' }, { action: undefined },
    { actionSequence: 0 }, { actionSequence: 2 }, { actionSequence: NaN },
  ]) {
    const transition = submitAction(state, { ...command, ...changes });
    assert.equal(transition.accepted, false);
    assert.equal(transition.state, state);
    assert.deepEqual(transition.events, []);
  }
});

test('duplicate and stale commands cannot consume another opportunity', () => {
  const command = { actor: 'player', actionSequence: 1, action: 'attack' };
  let state = submitAction(battle(), command).state;
  assert.equal(submitAction(state, command).accepted, false);
  state = act(state).state;
  assert.equal(state.currentActor, 'player');
  assert.equal(state.actionSequence, 3);
  const stale = submitAction(state, command);
  assert.equal(stale.accepted, false);
  assert.equal(stale.state, state);
  assert.deepEqual(stale.events, []);
});

for (const winner of ['player', 'enemy']) {
  test(`${winner} lethal hit records actual loss once and stops all future actions`, () => {
    const data = config();
    data.players[0].speed = winner === 'player' ? 5 : 3;
    const state = createBattle(data, encounterId);
    const loser = winner === 'player' ? 'enemy' : 'player';
    state.combatants[loser].hp = 2;
    const transition = act(state);
    const finished = transition.state;
    assert.equal(finished.combatants[loser].hp, 0);
    assert.deepEqual(transition.events.map((event) => event.type), ['action', 'damage', 'result']);
    assert.deepEqual(transition.events[1], {
      type: 'damage', actor: winner, target: loser, source: 'attack', hpBefore: 2, hpAfter: 0, amount: 2,
    });
    assert.deepEqual(finished.result, { encounterId, outcome: winner === 'player' ? 'victory' : 'defeat' });
    assert.equal(finished.currentActor, null);
    assert.equal(finished.actionSequence, 1);
    assert.equal(finished.round, 1);
    for (const actor of ['player', 'enemy']) {
      assert.deepEqual(getLegalActions(finished, actor), []);
      const repeated = submitAction(finished, { actor, actionSequence: 1, action: 'attack' });
      assert.equal(repeated.accepted, false);
      assert.equal(repeated.state, finished);
      assert.deepEqual(repeated.events, []);
    }
  });
}

test('continuous basic attacks win in round five with exact round-by-round HP', () => {
  const { state, events, rounds } = play('attack');
  assert.deepEqual(rounds, [[1, 20, 14], [2, 16, 10], [3, 12, 6], [4, 8, 2], [5, 8, 0]]);
  assert.equal(state.round, 5);
  assert.equal(state.result.outcome, 'victory');
  assert.equal(events.filter((event) => event.type === 'result').length, 1);
});

test('continuous defense loses in round twelve without damaging the enemy', () => {
  const { state, events } = play('defend');
  assert.equal(state.round, 12);
  assert.equal(state.result.outcome, 'defeat');
  assert.equal(state.combatants.player.hp, 0);
  assert.equal(state.combatants.enemy.hp, 18);
  assert.equal(events.filter((event) => event.type === 'damage').length, 12);
  assert.equal(events.filter((event) => event.type === 'result').length, 1);
});

test('damage event chains equal final HP, and identical inputs replay deterministically', () => {
  for (const action of ['attack', 'defend']) {
    const first = play(action);
    assert.deepEqual(play(action), first);
    const hp = { player: 24, enemy: 18 };
    for (const event of first.events.filter((event) => event.type === 'damage')) {
      assert.equal(event.hpBefore, hp[event.target]);
      assert.equal(event.amount, event.hpBefore - event.hpAfter);
      assert.ok(event.hpAfter >= 0);
      hp[event.target] = event.hpAfter;
    }
    assert.equal(hp.player, first.state.combatants.player.hp);
    assert.equal(hp.enemy, first.state.combatants.enemy.hp);
  }
});
