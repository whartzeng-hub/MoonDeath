import raw from '../data/fairy-combat.json' with {type:'json'};
export const books=Object.fromEntries(raw.skills.filter(skill=>raw.players[0].skillIds.includes(skill.id)).map(skill=>[skill.id,skill]));
// Stable source IDs prevent a cleared encounter from paying twice.
export const library:Record<string,string>={
  'west-marker':'mirror', 'guard-0':'glass','foe-1':'ember', 'desk':'prayer',
  'chain':'wolf','guard-2':'thorns', 'drift':'thread', 'guard-3':'rhyme',
  'pearl':'bell','basket':'apple','reflection':'name','guard-7':'kiss',
};
