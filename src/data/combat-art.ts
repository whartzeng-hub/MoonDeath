/** The painting baseline is where the character meets the floor. */
export interface CombatArt {
  key: string;
  file: string;
  height: number;
  originX: number;
  originY: number;
}

const heights: Record<string, number> = {
  traveller: 175, guardian: 207, winter: 215, wolf: 197, greed: 193,
  mermaid: 207, hunter: 192, faceless: 188, kane: 218,
  hare: 145, hound: 162, puppet: 151, girl: 165,
};

export function combatArt(id: string): CombatArt {
  return {
    key: 'battle-' + id, file: 'assets/battle/' + id + '.png',
    height: heights[id] ?? (id.includes('-') ? 219 : 176), originX: .5, originY: .95,
  };
}

/** Mist, horizon, silhouette and sparkle colours for each paper theatre. */
const frost = ['#101733', '#7596a7', '#263449', '#d7efff'];
const forest = ['#0d1925', '#668073', '#1c3537', '#d5dfbb'];
const water = ['#0b1631', '#407f91', '#12374c', '#9ceae7'];
const carmine = ['#250e26', '#995350', '#432336', '#ffcc91'];
const mirror = ['#160e2d', '#82698f', '#372e52', '#e7d0ff'];
const eclipse = ['#0e081d', '#755666', '#2b1e35', '#ffe6ad'];

const settings: Record<string, string[]> = {
  guardian: frost, winter: frost, puppet: frost, wick: frost,
  greed: water, mermaid: water, hound: forest, hunter: carmine,
  seamstress: carmine, shadow: mirror, hare: mirror, faceless: mirror, kane: eclipse,
};

export function arenaPalette(id: string): string[] {
  return settings[id] ?? forest;
}
