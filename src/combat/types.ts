import type { BossPhase, Companion } from '../data/campaign-combat';

export type ActorId = 'player' | 'enemy';
export type ActionKind = 'attack' | 'defend';
export type StatusId = 'poison' | 'fear' | 'freeze' | 'sleep' | 'burn' | 'weak' | 'slow' | 'silence' | 'curse';
export type BuffId = 'armor' | 'attack' | 'fragile' | 'haste' | 'delay' | 'reflect' | 'ward' | 'resist' | 'shield';
export interface Journey { hp: number; mp: number; bag?: Record<string, number> }
export type EnemyAction = { type: ActionKind } | { type: 'skill'; skillId: string };
export interface SkillDefinition {
  id: string;
  name: string;
  maxUses?: number;
  mpCost?: number;
  target?: 'self' | 'opponent';
  chance?: number;
  heal?: number;
  mana?: number;
  armor?: number;
  description?: string;
  power?: number;
  statusId?: StatusId;
}
export type StatusDefinition =
  | { id: 'poison' | 'burn'; name: string; duration: number; tickDamage: number }
  | { id: 'weak' | 'slow' | 'curse'; name: string; duration: number; magnitude: number }
  | { id: 'fear' | 'freeze' | 'sleep' | 'silence'; name: string; duration: number };

export interface CombatantTemplate {
  id: string;
  name: string;
  maxHp: number;
  maxMp?: number;
  accuracy?: number;
  immunities?: StatusId[];
  traits?: string[];
  attack: number;
  defense: number;
  speed: number;
  skillIds: string[];
}

export interface EnemyTemplate extends CombatantTemplate {
  actionPattern: EnemyAction[];
}

export interface Encounter {
  id: string;
  playerId: string;
  enemyId: string;
}

export interface CombatConfig {
  players: CombatantTemplate[];
  enemies: EnemyTemplate[];
  encounters: Encounter[];
  skills: SkillDefinition[];
  statuses: StatusDefinition[];
}

export interface CombatantState extends CombatantTemplate {
  hp: number;
  mp: number;
  slowFromRound: number;
  buffs: Partial<Record<BuffId, { value: number; throughRound: number }>>;
  guarding: boolean;
  remainingUses: Record<string, number>;
  statusTurns: Partial<Record<StatusId, number>>;
}

export interface BattleResult {
  encounterId: string;
  outcome: 'victory' | 'defeat';
}

export interface BattleState {
  campaign?: {
    insight?:number;
    look?: 'male'|'female';
    phases: readonly BossPhase[];
    allies: readonly Companion[];
    lastMatch: boolean;
    matchLit: boolean;
    stones: number;
    playerTurns: number;
    enemyTurns: number;
    previousMove?: string;
    skillBoosts: Readonly<Record<string, SkillDefinition>>;
  };
  encounterId: string;
  bag: Record<string, number>;
  candleUsed: boolean;
  lightUntil: number;
  revealed: boolean;
  phase: number;
  snuffUsed: boolean;
  combatants: Record<ActorId, CombatantState>;
  round: number;
  order: [ActorId, ActorId];
  turnIndex: 0 | 1;
  currentActor: ActorId | null;
  actionSequence: number;
  result: BattleResult | null;
  skills: readonly Readonly<SkillDefinition>[];
  statuses: readonly Readonly<StatusDefinition>[];
  enemyPattern: readonly Readonly<EnemyAction>[];
}

export type BattleCommand = {
  actor: ActorId;
  actionSequence: number;
} & ({ action: 'attack' } | { action: 'defend' } | { action: 'ignite' } | { action: 'skill'; skillId: string; target?: ActorId } | { action: 'item'; itemId: string; target?: ActorId | 'field' });

export type DamageOrigin = { source: 'attack'; actor: ActorId }
  | { source: 'skill'; actor: ActorId; skillId: string }
  | { source: 'poison' | 'burn' | 'item' | 'reflection' | 'companion' };

export type BattleEvent =
  | { type: 'companion'; id: Companion }
  | { type: 'ignite' }
  | { type: 'action'; actor: ActorId; action: ActionKind | 'skill'; skillId?: string }
  | ({ type: 'damage'; target: ActorId; hpBefore: number; hpAfter: number; amount: number } & DamageOrigin)
  | { type: 'skill-used'; actor: ActorId; skillId: string; remainingUses: number }
  | { type: 'status-applied'; actor: ActorId; target: ActorId; statusId: StatusId; remainingTurns: number }
  | { type: 'status-duration'; actor: ActorId; statusId: StatusId; remainingTurns: number }
  | { type: 'skipped'; actor: ActorId; reason: 'freeze' | 'sleep' }
  | { type: 'mp'; actor: ActorId; before: number; after: number }
  | { type: 'heal'; actor: ActorId; before: number; after: number }
  | { type: 'notice'; message: string }
  | { type: 'item'; itemId: string; remaining: number }
  | { type: 'light'; until: number }
  | { type: 'phase'; phase: number; hp: number; maxHp: number }
  | { type: 'enemy-action'; action: ActionKind | 'skill'; skillId?: string }
  | { type: 'guard-ended'; actor: ActorId }
  | { type: 'turn-started'; actor: ActorId; round: number; actionSequence: number }
  | { type: 'result'; result: BattleResult };

export interface BattleTransition {
  accepted: boolean;
  state: BattleState;
  events: BattleEvent[];
}
