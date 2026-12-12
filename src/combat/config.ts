import type { CombatConfig, CombatantTemplate, Encounter, EnemyAction, SkillDefinition, StatusDefinition, StatusId } from './types';

function invalid(path: string, reason: string): never {
  throw new Error(`Invalid combat config: ${path} ${reason}`);
}

function record(value: unknown, path: string): Record<string, unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    invalid(path, 'must be an object');
  }
  return value as Record<string, unknown>;
}

function list(value: unknown, path: string, allowEmpty = false): unknown[] {
  if (!Array.isArray(value) || (!allowEmpty && value.length === 0)) invalid(path, allowEmpty ? 'must be an array' : 'must be a non-empty array');
  return value;
}

function text(value: unknown, path: string): string {
  if (typeof value !== 'string' || value.trim().length === 0) invalid(path, 'must be a non-empty string');
  return value;
}

function integer(value: unknown, path: string, minimum: number): number {
  if (typeof value !== 'number' || !Number.isSafeInteger(value) || value < minimum) {
    invalid(path, `must be a safe integer >= ${minimum}`);
  }
  return value;
}

function combatant(value: unknown, path: string): CombatantTemplate {
  const entry = record(value, path);
  return {
    id: text(entry.id, `${path}.id`),
    name: text(entry.name, `${path}.name`),
    maxHp: integer(entry.maxHp, `${path}.maxHp`, 1),
    ...(entry.maxMp === undefined ? {} : { maxMp: integer(entry.maxMp, `${path}.maxMp`, 1) }),
    ...(entry.accuracy === undefined ? {} : { accuracy: percent(entry.accuracy, `${path}.accuracy`) }),
    ...(entry.traits === undefined ? {} : { traits: list(entry.traits, path + '.traits', true).map(v => text(v, path + '.traits')) }),
    ...(entry.immunities === undefined ? {} : { immunities: list(entry.immunities, path + '.immunities', true).map(v => statusId(v, path + '.immunities', true)) }),
    attack: integer(entry.attack, `${path}.attack`, 0),
    defense: integer(entry.defense, `${path}.defense`, 0),
    speed: integer(entry.speed, `${path}.speed`, 0),
    skillIds: list(entry.skillIds, `${path}.skillIds`, true).map((id, index) => text(id, `${path}.skillIds[${index}]`)),
  };
}

function unique(entries: { id: string }[], path: string): void {
  const seen = new Set<string>();
  entries.forEach((entry, index) => {
    if (seen.has(entry.id)) invalid(`${path}[${index}].id`, `duplicates "${entry.id}"`);
    seen.add(entry.id);
  });
}

function percent(value: unknown, path: string): number {
  const result = integer(value, path, 0);
  if (result > 100) invalid(path, 'must be at most 100');
  return result;
}

function statusId(value: unknown, path: string, formal: boolean): StatusId {
  const ids: StatusId[] = ['poison', 'fear', 'freeze'];
  if (formal) ids.push('sleep', 'burn', 'weak', 'slow', 'silence', 'curse');
  if (!ids.includes(value as StatusId)) invalid(path, 'unknown status');
  return value as StatusId;
}

/** Validate external data before creating any mutable battle state. */
export function parseCombatConfig(value: unknown): CombatConfig {
  const root = record(value, 'root');
  const statuses = list(root.statuses, 'statuses', true).map((value, index): StatusDefinition => {
    const path = `statuses[${index}]`;
    const entry = record(value, path);
    const id = statusId(entry.id, `${path}.id`, root.mode === 'formal');
    const name = text(entry.name, `${path}.name`);
    const duration = integer(entry.duration, `${path}.duration`, 1);
    if (id === 'weak' || id === 'slow' || id === 'curse') return { id, name, duration, magnitude: integer(entry.magnitude, `${path}.magnitude`, 1) };
    return id === 'poison' || id === 'burn'
      ? { id, name, duration, tickDamage: integer(entry.tickDamage, `${path}.tickDamage`, 1) }
      : { id, name, duration };
  });
  const skills = list(root.skills, 'skills', true).map((value, index): SkillDefinition => {
    const path = `skills[${index}]`;
    const entry = record(value, path);
    const supportive = ['heal', 'mana', 'armor'].some((key) => entry[key] !== undefined);
    if (entry.power === undefined && entry.statusId === undefined && !supportive) invalid(path, 'must have power or statusId or a recovery effect');
    const skill: SkillDefinition = {
      id: text(entry.id, `${path}.id`), name: text(entry.name, `${path}.name`),
    };
    if (root.mode !== 'formal') {
      skill.maxUses = integer(entry.maxUses, `${path}.maxUses`, 1);
      if (supportive) invalid(path, 'support skills require MP');
    } else {
      if (entry.maxUses !== undefined) invalid(path, 'ordinary MP skills cannot have a use limit');
      skill.mpCost = integer(entry.mpCost, `${path}.mpCost`, 1);
      skill.target = supportive ? 'self' : 'opponent';
      if (skill.target !== entry.target || (supportive && (entry.power !== undefined || entry.statusId !== undefined))) invalid(path, 'invalid skill target');
      skill.description = text(entry.description, `${path}.description`);
      for (const key of ['heal', 'mana', 'armor'] as const) if (entry[key] !== undefined) skill[key] = integer(entry[key], `${path}.${key}`, 1);
      if (entry.chance !== undefined) {
        if (entry.statusId === undefined) invalid(path, 'chance requires a status');
        skill.chance = percent(entry.chance, `${path}.chance`);
      }
    }
    if (entry.power !== undefined) skill.power = integer(entry.power, `${path}.power`, 0);
    if (entry.statusId !== undefined) {
      skill.statusId = statusId(entry.statusId, `${path}.statusId`, root.mode === 'formal');
      if (!statuses.some((status) => status.id === skill.statusId)) invalid(`${path}.statusId`, 'references missing status');
    }
    return skill;
  });
  const players = list(root.players, 'players').map((entry, index) => combatant(entry, `players[${index}]`));
  const enemies = list(root.enemies, 'enemies').map((value, index) => {
    const path = `enemies[${index}]`;
    const entry = record(value, path);
    const actionPattern = list(entry.actionPattern, `${path}.actionPattern`).map((value, actionIndex): EnemyAction => {
      const actionPath = `${path}.actionPattern[${actionIndex}]`;
      const action = record(value, actionPath);
      if (action.type === 'skill') return { type: 'skill', skillId: text(action.skillId, `${actionPath}.skillId`) };
      if (action.type !== 'attack' && action.type !== 'defend') invalid(`${actionPath}.type`, 'must be attack, defend or skill');
      if ('skillId' in action) invalid(`${actionPath}.skillId`, 'is only allowed for skill actions');
      return { type: action.type };
    });
    return { ...combatant(entry, path), actionPattern };
  });
  const encounters = list(root.encounters, 'encounters').map((value, index): Encounter => {
    const path = `encounters[${index}]`;
    const entry = record(value, path);
    return {
      id: text(entry.id, `${path}.id`),
      playerId: text(entry.playerId, `${path}.playerId`),
      enemyId: text(entry.enemyId, `${path}.enemyId`),
    };
  });
  if (root.mode === 'formal' && [...players, ...enemies].some((entry) => !entry.maxMp)) invalid('maxMp', 'required for formal combatants');
  unique(players, 'players');
  unique(enemies, 'enemies');
  unique(encounters, 'encounters');
  unique(skills, 'skills');
  unique(statuses, 'statuses');
  for (const [group, entries] of [['players', players], ['enemies', enemies]] as const) {
    entries.forEach((entry, index) => entry.skillIds.forEach((id, skillIndex) => {
      if (!skills.some((skill) => skill.id === id)) invalid(`${group}[${index}].skillIds[${skillIndex}]`, `references missing skill "${id}"`);
    }));
  }
  enemies.forEach((enemy, index) => enemy.actionPattern.forEach((action, actionIndex) => {
    if (action.type === 'skill' && !enemy.skillIds.includes(action.skillId)) {
      invalid(`enemies[${index}].actionPattern[${actionIndex}].skillId`, 'references a skill not known by this enemy');
    }
  }));
  encounters.forEach((entry, index) => {
    if (!players.some((player) => player.id === entry.playerId)) {
      invalid(`encounters[${index}].playerId`, `references missing player "${entry.playerId}"`);
    }
    if (!enemies.some((enemy) => enemy.id === entry.enemyId)) {
      invalid(`encounters[${index}].enemyId`, `references missing enemy "${entry.enemyId}"`);
    }
  });
  return { players, enemies, encounters, skills, statuses };
}

/** Accept JSON text so Node tests and a future browser caller share this loader. */
export function loadCombatConfig(json: string): CombatConfig {
  let value: unknown;
  try {
    value = JSON.parse(json);
  } catch {
    invalid('root', 'must be valid JSON');
  }
  return parseCombatConfig(value);
}
