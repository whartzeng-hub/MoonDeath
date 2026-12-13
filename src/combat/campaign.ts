import formalData from '../data/fairy-combat.json' with { type: 'json' };
import { bosses, bossSkills, companions, enemyMove, type Companion } from '../data/campaign-combat.ts';
import { createBattle } from './battle.ts';
import { parseCombatConfig } from './config.ts';
import type { BattleState, Journey, SkillDefinition, StatusId } from './types';

export interface CampaignOptions {
  chapter: number;
  observations?:string[];
  haze?:number;
  learned?:string[];
  look?: 'male'|'female';
  allies: string[];
  weapon: string;
  charm: string;
  lastMatch: boolean;
  flags: string[];
}

const bossTemplates = bosses.map((boss) => {
  const opening = boss.phases[0];
  const skills = boss.phases.flatMap((phase) => phase.moves)
    .filter((move) => move !== 'attack' && move !== 'defend');
  if (boss.id === 'faceless') skills.push(...formalData.players[0].skillIds);
  return {
    id: boss.id, name: boss.name, traits: boss.traits, immunities: boss.immunities,
    speed: boss.speed, maxHp: opening.hp, maxMp: 60, attack: opening.attack, defense: opening.defense,
    skillIds: [...new Set(skills)], actionPattern: opening.moves.map(enemyMove),
  };
});

const config = parseCombatConfig({
  ...formalData,
  enemies: [...formalData.enemies, ...bossTemplates],
  encounters: [
    ...formalData.encounters,
    ...bosses.map(({ id }) => ({ id, playerId: 'traveller', enemyId: id })),
  ],
  skills: [...formalData.skills, ...bossSkills],
});

const weaponAttack: Record<string, number> = { twig: 0, frost: 2, coral: 3, thorn: 5 };

export function heroStats(chapter: number, weapon: string, charm: string) {
  const base = config.players[0];
  const immunities: StatusId[] = [];
  if (weapon === 'frost') immunities.push('freeze');
  if (charm === 'feather') immunities.push('fear');
  return {
    maxHp: base.maxHp + 8 * chapter,
    maxMp: base.maxMp! + 2 * chapter,
    attack: base.attack + chapter + (weaponAttack[weapon] ?? 0) + (charm === 'glass' ? 2 : 0),
    defense: base.defense + Math.floor(chapter / 2) + (weapon === 'coral' ? 2 : 0) + (charm === 'bell' ? 1 : 0),
    speed: base.speed + (charm === 'feather' ? 4 : 0),
    immunities,
  };
}

export function createCampaignBattle(id: string, journey: Journey, options: CampaignOptions): BattleState {
  const { chapter, allies, weapon, charm, lastMatch, flags } = options;
  if (id === 'kane' && chapter !== 7) throw new Error('抵达终章后才能挑战凯恩。');
  if (id === 'kane' && !lastMatch) throw new Error('还缺少她留下的最后一根火柴。');
  const hero = { ...config.players[0], skillIds:options.learned ?? config.players[0].skillIds, ...heroStats(chapter, weapon, charm) };
  const boss = bosses.find((entry) => entry.id === id);
  const encounter = config.encounters.find((entry) => entry.id === id);
  const enemy = config.enemies.find((entry) => entry.id === encounter?.enemyId);
  if (!enemy) throw new Error('未知遭遇：' + id);

  const opponent = boss ? enemy : {
    ...enemy, maxHp: enemy.maxHp + chapter * 6,
    attack: enemy.attack + chapter * 2, defense: enemy.defense + chapter, maxMp: enemy.maxMp! + chapter * 2,
  };
  const battle = createBattle({ ...config, enemies: [opponent], players: [hero] }, id, journey);
  // A copied spell still uses the base definition, without the traveller's equipment.
  const enhanced = config.skills.flatMap<SkillDefinition>((skill) => {
    if (weapon === 'coral' && skill.id === 'ember') return [{ ...skill, heal: skill.heal! + 10, description: '珊瑚余温，恢复 25 HP。' }];
    if (weapon === 'thorn' && skill.id === 'rhyme') return [{ ...skill, power: skill.power! + 4, description: '荆棘缠绕童谣，威力 +4。' }];
    if (charm === 'glass' && skill.id === 'mirror') return [{ ...skill, power: skill.power! + 5, description: '反射一道银光，威力 +5。' }];
    if (charm === 'bell' && skill.id === 'prayer') return [{ ...skill, mana: skill.mana! + 2, description: '铃音共鸣。先支付 3 MP，再恢复 9 MP。' }];
    return [];
  });
  battle.campaign = {
    look:options.look,
    insight:Math.max(0,(options.observations?.length??0)-(options.haze??0)),
    phases: boss?.phases ?? [],
    allies: [...new Set(allies)].filter((ally): ally is Companion => Object.hasOwn(companions, ally)),
    lastMatch, matchLit: false, stones: flags.includes('stones') ? 1 : 3, playerTurns: 0, enemyTurns: 0,
    skillBoosts: Object.fromEntries(enhanced.map((skill) => [skill.id, skill])),
  };
  return battle;
}
