import type { Journey } from './combat/types';

export interface GardenSave {
  version: 1;
  chapter?: number;
  journey: Journey;
  collected: boolean;
  observations?: string[];
  position: { x: number; y: number };
}

const key = 'moondeath.garden';

export function parseSave(raw: string | null): GardenSave | undefined {
  if (raw === null) return;
  try {
    const save = JSON.parse(raw) as GardenSave | null;
    if (save?.version !== 1 || typeof save.collected !== 'boolean') return;
    if (save.chapter !== undefined && (!isCount(save.chapter) || save.chapter > 7)) return;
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

export function readSave(): GardenSave | undefined {
  try {
    return parseSave(window.localStorage.getItem(key));
  } catch {
    return undefined;
  }
}

export function writeSave(save: GardenSave): boolean {
  try {
    window.localStorage.setItem(key, JSON.stringify(save));
    return true;
  } catch {
    return false;
  }
}
