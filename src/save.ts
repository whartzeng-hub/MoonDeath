import { books } from './story/books.ts';
import { tales } from './data/tales.ts';
import { gear } from './story/progress.ts';
import type { Journey } from './combat/types';

export interface GardenSave {
  version: 1;
  inside?:boolean;
  outside?:{x:number;y:number};
  chapter?: number;
  learned?:string[];
  loose?:Record<string,number>;
  pages?:string[];
  haze?:number;
  look?: 'female'|'male';
  journey: Journey;
  collected: boolean;
  observations?: string[];
  flags?: string[];
  allies?: string[];
  weapon?: string;
  charm?: string;
  owned?: string[];
  lastMatch?: boolean;
  position: { x: number; y: number };
}

const key = 'moondeath.garden';

export function parseSave(raw: string | null): GardenSave | undefined {
  if (raw === null) return;
  try {
    const save = JSON.parse(raw) as GardenSave | null;
    if (save?.version !== 1 || typeof save.collected !== 'boolean') return;
    if (save.inside!==undefined && !save.flags) return;
    if (save.outside!==undefined && (!save.inside || !Number.isFinite(save.outside.x) || !Number.isFinite(save.outside.y))) return;
    if (save.haze!==undefined && !isCount(save.haze)) return;
    if (save.loose!==undefined && (!save.loose || typeof save.loose!=='object' || Array.isArray(save.loose) || !Object.values(save.loose).every(isCount))) return;
    for (const list of [save.learned,save.pages]) {
      if (list!==undefined && (!Array.isArray(list)||new Set(list).size!==list.length||!list.every(id=>typeof id==='string'&&Object.hasOwn(books,id)))) return;
    }
    if (save.pages?.some(id=>!save.learned?.includes(id))) return;
    if (save.look !== undefined && !['male','female'].includes(save.look)) return;
    if (save.chapter !== undefined && (!isCount(save.chapter) || save.chapter > 7)) return;
    for (const list of [save.flags, save.allies, save.owned]) {
      if (list !== undefined && (!Array.isArray(list) || !list.every(id => typeof id === 'string'))) return;
    }
    if (!save.flags && (save.chapter || save.lastMatch !== undefined || save.owned || save.allies || save.charm || save.weapon)) return;
    if (save.flags) {
      if (!save.allies || !save.owned || !save.weapon || !save.charm || typeof save.lastMatch !== 'boolean') return;
      if (!save.owned.includes(save.weapon) || save.charm !== 'none' && !save.owned.includes(save.charm)) return;
      if (save.allies.some(id => !['pigs','girl','red','alice'].includes(id))) return;
      if (!save.owned.every(id=>Object.hasOwn(gear,id)) || gear[save.weapon].slot !== 'weapon') return;
      if (save.charm !== 'none' && gear[save.charm].slot !== 'charm') return;
      const chapter = save.chapter ?? 0;
      const flags = new Set(save.flags);
      if (flags.size !== save.flags.length || new Set(save.allies).size !== save.allies.length) return;
      // Each checkpoint ends at a prefix of the current path. Later keys cannot
      // appear early, and earlier chapters must have closed their last event.
      for (const [i,tale] of tales.entries()) {
        let gap = false;
        for (const id of tale.path) {
          if (flags.has(id)) {
            if (i > chapter || gap) return;
          } else {
            if (i < chapter) return;
            gap = true;
          }
        }
      }
      if (save.inside!==undefined && (typeof save.inside!=='boolean' || (save.inside && (chapter!==1 || !flags.has('winter') || flags.has('door'))))) return;
      if (save.lastMatch !== (flags.has('door') && !flags.has('kane'))) return;
      if (save.allies.includes('girl') !== (flags.has('guardian') && !flags.has('door'))) return;
      if (save.allies.includes('alice') !== (flags.has('alice') && !flags.has('faceless'))) return;
    }
    const { journey, position } = save;
    if (!journey || !position || !isCount(journey.hp) || !isCount(journey.mp)) return;
    if (!Number.isFinite(position.x) || !Number.isFinite(position.y)) return;
    if (save.observations !== undefined && (!Array.isArray(save.observations)
      || !save.observations.every((id) => typeof id === 'string'))) return;
    const { bag } = journey;
    if (bag !== undefined && (!bag || typeof bag !== 'object' || Array.isArray(bag)
      || !Object.values(bag).every(isCount))) return;
    return save;
  } catch {
    return undefined;
  }
}

function isCount(value: unknown): boolean {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0;
}

export function readSave(slot = key): GardenSave | undefined {
  try {
    return parseSave(window.localStorage.getItem(slot));
  } catch {
    return undefined;
  }
}

export function writeSave(save: GardenSave, slot = key): boolean {
  try {
    window.localStorage.setItem(slot, JSON.stringify(save));
    return true;
  } catch {
    return false;
  }
}

export const autoKey = key + '.auto';
