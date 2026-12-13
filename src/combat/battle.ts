import { getItemBlockReason, items, type Item } from './items.ts';
import { enemyMove } from '../data/campaign-combat.ts';
import type {
  ActorId, BattleCommand, BattleEvent, BattleState,
  BattleTransition, CombatConfig, CombatantState, CombatantTemplate, DamageOrigin, EnemyAction, Journey, StatusId,
} from './types';

export function getActionOrder(playerSpeed: number, enemySpeed: number): [ActorId, ActorId] {
  return playerSpeed >= enemySpeed ? ['player', 'enemy'] : ['enemy', 'player'];
}

function createCombatant(template: CombatantTemplate, config: CombatConfig): CombatantState {
  const { id, name, maxHp, attack, defense, speed } = template;
  return {
    ...template, id, name, maxHp, attack, defense, speed, hp: maxHp, guarding: false,
    mp: template.maxMp ?? 0, buffs: {}, slowFromRound: 0,
    skillIds: [...template.skillIds], statusTurns: {},
    remainingUses: template.maxMp ? {} : Object.fromEntries(template.skillIds.map((id) => [id, config.skills.find((skill) => skill.id === id)!.maxUses!])),
  };
}

/** Pass a config returned by parseCombatConfig/loadCombatConfig. */
export function createBattle(config: CombatConfig, encounterId: string, journey?: Journey): BattleState {
  const encounter = config.encounters.find((entry) => entry.id === encounterId);
  if (!encounter) throw new Error(`Unknown encounter: ${encounterId}`);
  const player = config.players.find((entry) => entry.id === encounter.playerId);
  const enemy = config.enemies.find((entry) => entry.id === encounter.enemyId);
  if (!player || !enemy) throw new Error(`Invalid combatants for encounter: ${encounterId}`);
  const order = getActionOrder(player.speed, enemy.speed);
  const traveller = createCombatant(player, config);
  if (journey && player.maxMp) {
    if (!Number.isSafeInteger(journey.hp) || journey.hp < 1 || journey.hp > player.maxHp ||
        !Number.isSafeInteger(journey.mp) || journey.mp < 0 || journey.mp > player.maxMp) throw new Error('请先在花园休息，恢复旅人的生命与魔力');
    traveller.hp = journey.hp;
    traveller.mp = journey.mp;
  }
  return {
    encounterId, bag: player.maxMp ? { ...journey?.bag } : {}, candleUsed: false, lightUntil: 0, revealed: false, phase: 1, snuffUsed: false,
    combatants: { player: traveller, enemy: createCombatant(enemy, config) },
    round: 1,
    order,
    turnIndex: 0,
    currentActor: order[0],
    actionSequence: 1,
    result: null,
    skills: config.skills.map((skill) => ({ ...skill })),
    statuses: config.statuses.map((status) => ({ ...status })),
    enemyPattern: enemy.actionPattern.map((action) => ({ ...action })),
  };
}

export function getSkillBlockReason(state: BattleState, actor: ActorId, skillId: string): string | null {
  if (state.result || state.currentActor !== actor) return '尚未轮到行动';
  const owner = state.combatants[actor];
  if (!owner.skillIds.includes(skillId) || !state.skills.some((skill) => skill.id === skillId)) return '未掌握';
  if ((owner.statusTurns.fear ?? 0) > 0) return '恐惧中';
  if (owner.statusTurns.silence) return '沉默中';
  if (actor === 'player' && lockedMove(state) === skillId) return '猎人已封锁此技';
  if (skillId === 'snuff' && (state.phase !== 2 || state.snuffUsed || state.lightUntil >= state.round)) return '剪刀已合拢';
  const cost = state.skills.find((skill) => skill.id === skillId)!.mpCost;
  if (cost !== undefined) return owner.mp < cost ? 'MP 不足' : null;
  if (!(owner.remainingUses[skillId] > 0)) return '次数已用尽';
  return null;
}

export function lockedMove(state: BattleState): string | undefined {
  if (state.encounterId === 'hunter' && state.phase === 2) return state.campaign?.previousMove;
}

export function requiresMatch(state: BattleState): boolean {
  return state.encounterId === 'kane' && state.phase === 2 && !state.campaign?.matchLit;
}

export function getLegalActions(state: BattleState, actor: ActorId): BattleCommand['action'][] {
  if (state.result || state.currentActor !== actor) return [];
  const actions: BattleCommand['action'][] = actor === 'player' && lockedMove(state) === 'attack'
    ? ['defend'] : ['attack', 'defend'];
  if (actor === 'player' && requiresMatch(state) && state.campaign?.lastMatch) actions.push('ignite');
  if (actor === 'player' && state.combatants.player.maxMp && !state.combatants.player.statusTurns.fear) actions.push('item');
  if (state.combatants[actor].skillIds.some((id) => getSkillBlockReason(state, actor, id) === null)) actions.push('skill');
  return actions;
}

export function calculateAttackDamage(
  attacker: Pick<CombatantState, 'attack'>,
  target: Pick<CombatantState, 'defense' | 'guarding'>,
  power = 0,
): number {
  const damage = Math.max(1, attacker.attack + power - target.defense);
  return target.guarding ? Math.max(1, Math.floor(damage / 2)) : damage;
}

function copyBattleState(state: BattleState): BattleState {
  return {
    ...state,
    ...(state.campaign && { campaign: { ...state.campaign } }),
    order: [...state.order], bag: { ...state.bag },
    combatants: {
      player: { ...state.combatants.player, buffs: { ...state.combatants.player.buffs }, remainingUses: { ...state.combatants.player.remainingUses }, statusTurns: { ...state.combatants.player.statusTurns } },
      enemy: { ...state.combatants.enemy, buffs: { ...state.combatants.enemy.buffs }, remainingUses: { ...state.combatants.enemy.remainingUses }, statusTurns: { ...state.combatants.enemy.statusTurns } },
    },
  };
}

/** Settle HP and the result only; submitAction owns command validation and turn advancement. */
export function resolveAttackDamage(
  state: BattleState,
  actor: ActorId,
  power = 0,
  skillId?: string,
): { state: BattleState; events: BattleEvent[] } {
  if (state.result) return { state, events: [] };
  const next = copyBattleState(state);
  const events: BattleEvent[] = [];
  const target: ActorId = actor === 'player' ? 'enemy' : 'player';
  const attacker = next.combatants[actor], defender = next.combatants[target];
  const attack = Math.max(0, attacker.attack + (attacker.buffs.attack?.value ?? 0) - penalty(next, actor, 'weak'));
  const defense = Math.max(0, defender.defense + (defender.buffs.armor?.value ?? 0) - (defender.buffs.fragile?.value ?? 0) - penalty(next, target, 'curse'));
  const bonus = actor === 'player' && next.revealed ? 3 : 0;
  const dark = target === 'enemy' && next.phase === 2 && defender.traits?.includes('dark');
  const lit = next.lightUntil >= next.round;
  const exposed = dark && (lit || next.round % 3 === 0);
  if (next.encounterId==='wolf' && next.phase===2 && actor==='enemy' &&
      skillId==='lunge' && defender.guarding) {
    events.push({type:'notice',message:'锁链缠住尖牙。狼的扑击落空，断链反弹。'});
    applyHpLoss(next,actor,8,{source:'reflection'},events);
    return {state:next,events};
  }
  const rawDamage = calculateAttackDamage({ attack }, { defense, guarding: defender.guarding }, power + bonus + (exposed ? 10 : 0));
  const raw = dark && !exposed ? Math.min(rawDamage, 2) : rawDamage;
  const origin: DamageOrigin = skillId === undefined ? {source:'attack',actor} : {source:'skill',actor,skillId};
  settleDirect(next, actor, target, raw, origin, events);
  return { state: next, events };
}

function settleDirect(next: BattleState, actor: ActorId, target: ActorId, guardedDamage: number, origin: DamageOrigin, events: BattleEvent[]): void {
  const attacker = next.combatants[actor], defender = next.combatants[target];
  const damage = Math.max(1, guardedDamage - (defender.buffs.ward?.value ?? 0));
  if (defender.buffs.shield) {
    delete defender.buffs.shield;
    events.push({ type: 'notice', message: defender.name + '的砖墙挡下攻击' });
  } else if (defender.buffs.reflect) {
    delete defender.buffs.reflect;
    events.push({ type: 'notice', message: defender.name + '的镜片反射来袭的攻击' });
    applyHpLoss(next, actor, attacker.guarding ? Math.max(1, Math.floor(damage / 2)) : damage, { source: 'reflection' }, events);
    if (attacker.hp && attacker.statusTurns.sleep) clearStatus(next, actor, 'sleep', events);
  } else {
    applyHpLoss(next, target, damage, origin, events);
    if (defender.hp && defender.statusTurns.sleep) clearStatus(next, target, 'sleep', events);
    if (!next.result && origin.source !== 'reflection' && defender.guarding && defender.traits?.includes('counter')) {
      events.push({type:'notice', message:'缝声鸦从翅下弹出一枚回针'});
      // The fixed 4-point counter is direct damage: guard first, then ward/shield/reflection.
      settleDirect(next, target, actor, attacker.guarding ? 2 : 4, {source:'reflection'}, events);
    }
  }
}

function applyHpLoss(next: BattleState, target: ActorId, damage: number, origin: DamageOrigin, events: BattleEvent[]): void {
  if (target === 'enemy' && requiresMatch(next)) {
    events.push({ type: 'notice', message: '黑暗吞掉了这一击。请点燃最后一根火柴。' });
    return;
  }
  const defender = next.combatants[target];
  const hpBefore = defender.hp;
  // The girl calls the guardian away when it reaches half health.
  const surrenderHp = target === 'enemy' && defender.traits?.includes('half-health-truce')
    ? Math.floor(defender.maxHp / 2)
    : 0;
  defender.hp = Math.max(surrenderHp, hpBefore - damage);
  events.push({ type: 'damage', ...origin, target, hpBefore, hpAfter: defender.hp, amount: hpBefore - defender.hp });
  if (defender.hp === surrenderHp) {
    if (target === 'player' && next.bag.candle > 0 && !next.candleUsed) {
      next.candleUsed = true;
      consume(next, 'candle', events);
      restoreHp(next, target, 16, events);
      return;
    }
    const phase = next.campaign?.phases[next.phase];
    if (target === 'enemy' && phase && next.campaign) {
      next.phase++;
      next.campaign.enemyTurns = 0;
      next.campaign.previousMove = undefined;
      defender.hp = defender.maxHp = phase.hp;
      defender.attack = phase.attack;
      defender.defense = phase.defense;
      defender.mp = defender.maxMp!;
      defender.guarding = false;
      defender.statusTurns = {};
      defender.buffs = {};
      next.enemyPattern = phase.moves.map(enemyMove);
      events.push({ type: 'phase', phase: next.phase, hp: phase.hp, maxHp: phase.hp });
      return;
    }
    if (target === 'enemy' && defender.traits?.includes('dark') && next.phase === 1) {
      next.phase = 2;
      defender.hp = defender.maxHp = 36;
      defender.guarding = false; defender.statusTurns = {}; defender.buffs = {};
      events.push({type:'phase', phase:2, hp:defender.hp, maxHp:defender.maxHp});
      return;
    }
    next.result = { encounterId: next.encounterId, outcome: target === 'enemy' ? 'victory' : 'defeat' };
    next.currentActor = null;
    events.push({ type: 'result', result: { ...next.result } });
  }
}

function penalty(state: BattleState, actor: ActorId, id: 'weak' | 'slow' | 'curse'): number {
  const definition = state.statuses.find((entry) => entry.id === id);
  return state.combatants[actor].statusTurns[id] && definition && 'magnitude' in definition ? definition.magnitude : 0;
}

function changeMp(state: BattleState, actor: ActorId, delta: number, events: BattleEvent[]): void {
  const fighter = state.combatants[actor];
  if (!fighter.maxMp) return;
  const before = fighter.mp;
  fighter.mp = Math.max(0, Math.min(fighter.maxMp, before + delta));
  events.push({ type: 'mp', actor, before, after: fighter.mp });
}

function restoreHp(state: BattleState, actor: ActorId, amount: number, events: BattleEvent[]): void {
  const fighter = state.combatants[actor], before = fighter.hp;
  fighter.hp = Math.min(fighter.maxHp, before + amount);
  events.push({ type: 'heal', actor, before, after: fighter.hp });
}

function clearStatus(state: BattleState, actor: ActorId, statusId: StatusId, events: BattleEvent[]): void {
  delete state.combatants[actor].statusTurns[statusId];
  events.push({ type: 'status-duration', actor, statusId, remainingTurns: 0 });
}

function applyStatus(state: BattleState, actor: ActorId, target: ActorId, statusId: StatusId, events: BattleEvent[]): void {
  const status = state.statuses.find((entry) => entry.id === statusId)!;
  const owner = state.combatants[target];
  const braced = state.campaign && statusId === 'freeze' && owner.guarding;
  if (owner.immunities?.includes(statusId) || owner.buffs.resist || braced) {
    events.push({ type: 'notice', message: owner.name + '抵抗了' + status.name });
    return;
  }
  if (statusId === 'slow' && !owner.statusTurns.slow) owner.slowFromRound = state.round + 1;
  const remainingTurns = Math.max(owner.statusTurns[statusId] ?? 0, status.duration);
  owner.statusTurns[statusId] = remainingTurns;
  events.push({ type: 'status-applied', actor, target, statusId, remainingTurns });
}

function finishStatuses(state: BattleState, actor: ActorId, events: BattleEvent[]): void {
  for (const { id: statusId } of state.statuses) {
    if (statusId === 'slow' && state.round < state.combatants[actor].slowFromRound) continue;
    const remaining = state.combatants[actor].statusTurns[statusId];
    if (!remaining) continue;
    if (remaining === 1) delete state.combatants[actor].statusTurns[statusId];
    else state.combatants[actor].statusTurns[statusId] = remaining - 1;
    events.push({ type: 'status-duration', actor, statusId, remainingTurns: remaining - 1 });
  }
}

function moveToNextOpportunity(state: BattleState, events: BattleEvent[]): void {
  if (state.turnIndex === 0) {
    state.turnIndex = 1;
  } else {
    state.round += 1;
    if (state.lightUntil && state.lightUntil < state.round) {
      state.lightUntil = 0;
      events.push({ type: 'light', until: 0 });
    }
    const speed = (actor: ActorId) => state.combatants[actor].speed + (state.combatants[actor].buffs.haste?.value ?? 0) - penalty(state, actor, 'slow');
    state.order = state.combatants.enemy.buffs.delay ? ['player', 'enemy'] : getActionOrder(speed('player'), speed('enemy'));
    delete state.combatants.player.buffs.haste;
    delete state.combatants.enemy.buffs.delay;
    for (const fighter of Object.values(state.combatants)) {
      for (const key of Object.keys(fighter.buffs) as (keyof typeof fighter.buffs)[]) {
        if (fighter.buffs[key]!.throughRound < state.round) delete fighter.buffs[key];
      }
    }
    state.turnIndex = 0;
  }
  state.actionSequence += 1;
  state.currentActor = state.order[state.turnIndex];
}

function startNextTurn(state: BattleState, events: BattleEvent[]): void {
  finishStatuses(state, state.currentActor!, events);
  moveToNextOpportunity(state, events);
  // Every skip consumes exactly this actor's opportunity; only the cursor wraps the round.
  while (!state.result) {
    const actor = state.currentActor!;
    const owner = state.combatants[actor];
    if (owner.guarding) {
      owner.guarding = false;
      events.push({ type: 'guard-ended', actor });
    }
    events.push({ type: 'turn-started', actor, round: state.round, actionSequence: state.actionSequence });
    for (const id of ['poison', 'burn'] as const) {
      if (!owner.statusTurns[id]) continue;
      const effect = state.statuses.find((entry) => entry.id === id);
      if (!effect || !('tickDamage' in effect)) throw new Error('Missing damage definition: ' + id);
      applyHpLoss(state, actor, effect.tickDamage, { source: id }, events);
      if (state.result) return;
    }
    const reason = owner.statusTurns.freeze ? 'freeze' : owner.statusTurns.sleep ? 'sleep' : null;
    if (!reason) return;
    events.push({ type: 'skipped', actor, reason });
    finishStatuses(state, actor, events);
    moveToNextOpportunity(state, events);
  }
}

function consume(state: BattleState, itemId: string, events: BattleEvent[]): void {
  events.push({ type: 'item', itemId, remaining: --state.bag[itemId] });
}

function useItem(state: BattleState, item: Item, events: BattleEvent[]): void {
  consume(state, item.id, events);
  const actor = item.target === 'enemy' ? 'enemy' : 'player';
  const owner = state.combatants[actor];
  if (item.hp) restoreHp(state, actor, item.hp, events);
  if (item.mp) changeMp(state, actor, item.mp, events);
  if (item.cleanse && owner.statusTurns[item.cleanse]) clearStatus(state, actor, item.cleanse, events);
  if (item.inflict) applyStatus(state, 'player', actor, item.inflict, events);
  if (item.buff) {
    const persistent = ['reflect', 'shield'].includes(item.buff);
    owner.buffs[item.buff] = { value: item.strength ?? 1, throughRound: persistent ? Number.MAX_SAFE_INTEGER : state.round + 1 };
  }
  if (item.damage) {
    const amount = owner.guarding ? Math.max(1, Math.floor(item.damage / 2)) : item.damage;
    settleDirect(state, 'player', actor, amount, {source:'item'}, events);
  }
  if (item.id === 'map') state.revealed = true;
  if (item.id === 'match') {
    state.lightUntil = state.round + 1;
    events.push({ type: 'light', until: state.lightUntil });
  }
}

function assist(state: BattleState, events: BattleEvent[]): void {
  const campaign = state.campaign!;
  const hero = state.combatants.player;
  for (const id of campaign.allies) {
    if (state.result || campaign.playerTurns % (id === 'pigs' ? 3 : 2)) continue;
    events.push({ type: 'companion', id });
    switch (id) {
      case 'girl':
        restoreHp(state, 'player', 5, events);
        break;
      case 'pigs':
        hero.buffs.shield = { value: 1, throughRound: Number.MAX_SAFE_INTEGER };
        break;
      case 'red':
        applyHpLoss(state, 'enemy', 6, { source: 'companion' }, events);
        break;
      case 'alice':
        changeMp(state, 'player', 3, events);
        if (hero.statusTurns.silence) clearStatus(state, 'player', 'silence', events);
        break;
    }
  }
}

function finishAction(before: BattleState, next: BattleState, command: BattleCommand, events: BattleEvent[]): BattleTransition {
  const campaign = next.campaign;
  if (campaign && !next.result) {
    if (command.actor === 'player') {
      campaign.playerTurns++;
      if (before.phase === next.phase) {
        campaign.previousMove = command.action === 'skill' ? command.skillId : command.action;
      }
      assist(next, events);
    } else if (before.phase === next.phase) {
      campaign.enemyTurns++;
    }
  }
  if (!next.result) startNextTurn(next, events);
  return { accepted: true, state: next, events };
}

/** Resolve one actor's command, keeping automatic enemy choices separate. */
export function submitAction(state: BattleState, command: BattleCommand, random = Math.random): BattleTransition {
  if (
    state.result || command.actor !== state.currentActor ||
    command.actionSequence !== state.actionSequence ||
    !getLegalActions(state, command.actor).includes(command.action) ||
    (command.action === 'item' && getItemBlockReason(state, command.itemId, command.target) !== null) ||
    (command.action === 'skill' && getSkillBlockReason(state, command.actor, command.skillId) !== null)
  ) {
    return { accepted: false, state, events: [] };
  }

  // Accepted commands create a new snapshot; callers may retain old snapshots for replay.
  const actor = command.actor;
  if (command.action === 'skill' && command.target !== undefined) {
    const self = state.skills.find(entry => entry.id === command.skillId)?.target === 'self';
    const target = self ? actor : actor === 'player' ? 'enemy' : 'player';
    if (command.target !== target) return { accepted: false, state, events: [] };
  }
  if (command.action === 'item') {
    const next = copyBattleState(state), events: BattleEvent[] = [];
    useItem(next, items.find(item => item.id === command.itemId)!, events);
    return finishAction(state, next, command, events);
  }
  if (command.action === 'ignite') {
    const next = copyBattleState(state);
    next.campaign!.lastMatch = false;
    next.campaign!.matchLit = true;
    const events: BattleEvent[] = [{ type: 'ignite' }];
    restoreHp(next, 'player', 32, events);
    changeMp(next, 'player', 12, events);
    return finishAction(state, next, command, events);
  }
  const events: BattleEvent[] = [command.action === 'skill'
    ? { type: 'action', actor, action: 'skill', skillId: command.skillId }
    : { type: 'action', actor, action: command.action }];
  let next: BattleState;
  if (command.action === 'defend') {
    next = copyBattleState(state);
    next.combatants[actor].guarding = true;
    if (actor === 'player' && next.encounterId === 'greed' && next.campaign?.stones) {
      next.campaign.stones--;
      events.push({ type: 'notice', message: '你从袋口夺回了一颗石头。' });
    }
    if (next.combatants[actor].traits?.includes('mirror')) {
      next.combatants[actor].buffs.reflect = {value:1, throughRound:next.round + 1};
      events.push({type:'notice',message:'镜面亮起，下一击将折回。'});
    }
    changeMp(next, actor, 2, events);
  } else if (command.action === 'attack') {
    next = copyBattleState(state);
    const accuracy = next.combatants[actor].accuracy ?? 100;
    if (accuracy === 100 || random() * 100 < accuracy) {
      changeMp(next, actor, 1, events);
      const resolution = resolveAttackDamage(next, actor);
      next = resolution.state;
      events.push(...resolution.events);
    } else events.push({ type: 'notice', message: next.combatants[actor].name + '的普通攻击未命中' });
  } else {
    const skillId = command.skillId;
    const boosted = actor === 'player' && state.campaign?.skillBoosts[skillId];
    const skill = boosted || state.skills.find((entry) => entry.id === skillId)!;
    next = copyBattleState(state);
    if (skillId === 'stone' && next.campaign) next.campaign.stones--;
    if (skillId === 'snuff') next.snuffUsed = true;
    if (skill.mpCost !== undefined) changeMp(next, actor, -skill.mpCost, events);
    else {
      next.combatants[actor].remainingUses[skill.id] -= 1;
      events.push({ type: 'skill-used', actor, skillId: skill.id, remainingUses: next.combatants[actor].remainingUses[skill.id] });
    }
    if (skill.heal) restoreHp(next, actor, skill.heal, events);
    if (skill.mana) changeMp(next, actor, skill.mana, events);
    if (skill.armor) next.combatants[actor].buffs.armor = { value: skill.armor, throughRound: next.round + 1 };
    if (skill.power !== undefined) {
      const resolution = resolveAttackDamage(next, actor, skill.power, skill.id);
      next = resolution.state;
      events.push(...resolution.events);
    }
    if (!next.result && next.phase === state.phase && skill.statusId && (skill.chance === undefined || random() * 100 < skill.chance)) {
      const target: ActorId = actor === 'player' ? 'enemy' : 'player';
      applyStatus(next, actor, target, skill.statusId, events);
    }
  }
  return finishAction(state, next, command, events);
}

export function getEnemyAction(state: BattleState): EnemyAction {
  const pattern: readonly EnemyAction[] = state.phase === 2 && state.combatants.enemy.traits?.includes('dark')
    ? [{type:'skill',skillId:'snuff'}, {type:'skill',skillId:'cinder'}, {type:'attack'}] : state.enemyPattern;
  const step = state.campaign?.enemyTurns ?? state.round - 1;
  let planned = pattern[step % pattern.length];
  if (state.encounterId === 'faceless' && state.phase === 2) {
    const copied = state.skills.find((move) => move.id === state.campaign?.previousMove);
    if (copied?.power !== undefined) planned = { type: 'skill', skillId: copied.id };
  }
  if (planned.type === 'skill' && planned.skillId === 'stone' && !state.campaign?.stones) return { type: 'attack' };
  if (planned.type === 'skill' && getSkillBlockReason(state, 'enemy', planned.skillId) !== null) return { type: 'attack' };
  return { ...planned };
}

/** Run automatic enemy opportunities until the player can choose or the battle ends. */
export function advanceBattle(state: BattleState): { state: BattleState; events: BattleEvent[] } {
  const events: BattleEvent[] = [];
  let next = state;
  while (!next.result && next.currentActor === 'enemy') {
    const action = getEnemyAction(next);
    const command: BattleCommand = action.type === 'skill'
      ? { actor: 'enemy', actionSequence: next.actionSequence, action: 'skill', skillId: action.skillId }
      : { actor: 'enemy', actionSequence: next.actionSequence, action: action.type };
    const resolution = submitAction(next, command);
    if (!resolution.accepted) throw new Error('Validated enemy action was rejected');
    events.push(action.type === 'skill'
      ? { type: 'enemy-action', action: 'skill', skillId: action.skillId }
      : { type: 'enemy-action', action: action.type });
    events.push(...resolution.events);
    next = resolution.state;
  }
  return { state: next, events };
}
