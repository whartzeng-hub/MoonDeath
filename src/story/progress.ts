import { books, library } from './books.ts';
import { heroStats } from '../combat/campaign.ts';
import { items } from '../combat/items.ts';
import { eventFor, tales, type Option } from '../data/tales.ts';
import { characters } from '../data/actors.ts';
import type { GardenSave } from '../save.ts';

export interface Progress extends GardenSave {
  learned:string[];
  pages:string[];
  loose:Record<string,number>;
  haze:number;
  chapter: number;
  observations: string[];
  flags: string[];
  allies: string[];
  weapon: string;
  charm: string;
  owned: string[];
  lastMatch: boolean;
}

export const gear: Record<string, {slot: 'weapon'|'charm'; name: string; detail: string}> = {
  twig: {slot:'weapon',name:'白桦枝',detail:'从袖口探出的细枝。'},
  frost: {slot:'weapon',name:'霜晶杖',detail:'攻击 +2，免疫冻结'},
  coral: {slot:'weapon',name:'潮歌杖',detail:'攻击 +3，防御 +2，余温多恢复 10 HP'},
  thorn: {slot:'weapon',name:'蔷薇刺',detail:'攻击 +5，童谣威力 +4'},
  bell: {slot:'charm',name:'井月铃',detail:'防御 +1，祷告多恢复 2 MP'},
  feather: {slot:'charm',name:'海鸟翎',detail:'速度 +4，免疫恐惧'},
  glass: {slot:'charm',name:'无名镜',detail:'攻击 +2，破碎的镜像威力 +5'},
};

export function newProgress(save?: GardenSave): Progress {
  const run: Progress = {
    version: 1, journey: {hp:64,mp:18,bag:{'red-apple':3,'moon-dew':2}},
    learned:[],pages:[],loose:{},haze:0,look:'female', chapter:0, collected:false, flags:[], allies:[], observations:[], owned:['twig'],
    weapon:'twig', charm:'none', lastMatch:false, ...save,
    position:save?.position ?? {x:0,y:0},
  };
  if (save && !save.learned) {
    for (const flag of run.flags) if (library[flag]) run.learned.push(library[flag]);
  }
  const stats = statsFor(run);
  run.journey.hp = Math.min(run.journey.hp || stats.maxHp, stats.maxHp);
  run.journey.mp = Math.min(run.journey.mp, stats.maxMp);
  run.journey.bag ??= {};
  // Legacy practice matches were consumables. They never grant the keepsake.
  delete run.journey.bag.match;
  run.owned = [...new Set(run.owned)];
  return run;
}

export function statsFor(run: Progress) {
  return heroStats(run.chapter, run.weapon, run.charm);
}

export function rest(run: Progress) {
  const stats = statsFor(run);
  run.journey.hp = stats.maxHp;
  run.journey.mp = stats.maxMp;
}

export function useSupply(run: Progress, id: string): boolean {
  const item = items.find(entry => entry.id === id);
  const {bag,hp,mp} = run.journey;
  if (!item || !bag?.[id] || item.buff || (!item.hp && !item.mp)) return false;
  const stats = statsFor(run);
  const nextHp = Math.min(stats.maxHp, hp + (item.hp ?? 0));
  const nextMp = Math.min(stats.maxMp, mp + (item.mp ?? 0));
  if (nextHp === hp && nextMp === mp) return false;
  run.journey.hp = nextHp;
  run.journey.mp = nextMp;
  bag[id]--;
  if(run.loose[id]) run.loose[id]--;
  return true;
}

export function marker(run: Progress, id: string) {
  return id === 'foe' ? 'foe-' + run.chapter : id;
}

export function done(run: Progress, id: string) {
  return run.flags.includes(marker(run,id));
}

export function goal(run: Progress) {
  return tales[run.chapter].path.find(id => !done(run,id));
}

export function available(run: Progress, id: string) {
  const tale = tales[run.chapter];
  const needs = eventFor(run.chapter,id)?.needs;
  return (!needs || done(run,needs)) && (!tale.path.includes(id) || goal(run) === id);
}

function give(run: Progress, id: string) {
  const bag = run.journey.bag!;
  if((bag[id]??0)<9) run.loose[id]=(run.loose[id]??0)+1;
  bag[id] = Math.min(9, (bag[id] ?? 0) + 1);
}

export function choices(run: Progress, id: string) {
  return eventFor(run.chapter,id).options?.filter(option => !option.needs || done(run,option.needs)) ?? [];
}

export function finish(run: Progress, id: string, option?: Option): string[] {
  const event = eventFor(run.chapter,id);
  if (!event || done(run,id) || !available(run,id)) return [];
  if (event.options && (!option || !choices(run,id).includes(option))) return [];
  if (id === 'rest') { rest(run); return ['HP 与 MP 已恢复']; }
  const notices: string[] = [];
  run.flags.push(marker(run,id));
  if (!event.fight && !run.observations.includes(id)) {
    run.observations.push(id);
    notices.push('认知 +1');
  }
  const book=library[marker(run,id)];
  if (book && !run.learned.includes(book)) {
    run.learned.push(book);
    run.pages.push(book);
    notices.push('读懂技能书《'+books[book].name+'》');
  }
  if (event.gift) {
    give(run,event.gift);
    notices.push('获得' + items.find(item => item.id === event.gift)!.name);
  }
  if (event.reward && !run.owned.includes(event.reward)) {
    run.owned.push(event.reward);
    const piece = gear[event.reward];
    run[piece.slot] = event.reward;
    notices.push('装备' + piece.name);
  }
  if (id === 'ribbon' && !done(run,'hunter')) run.flags.push('helped');
  if (option?.flag) run.flags.push(option.flag);
  const partner = event.joins ?? option?.ally;
  if (partner) {
    run.allies.push(partner);
    notices.push(characters[partner] + '加入队伍');
  }
  if (event.leaves) run.allies = run.allies.filter(name => name !== event.leaves);
  if (id === 'door') { run.lastMatch = true; notices.push('收好最后一根火柴'); }
  if (id === 'chest') notices.push('获得白瓷钥匙');
  if (id === 'kane') run.lastMatch = false;
  return notices;
}

export function advance(run: Progress) {
  if (goal(run) || run.chapter >= tales.length - 1) return false;
  run.chapter++;
  rest(run);
  give(run,'gold-apple');
  give(run,'dream-water');
  run.loose={};
  run.pages=[];
  run.haze=0;
  return true;
}

export function insightFor(run:Progress) {
  return Math.min(48,Math.max(0,run.observations.length-run.haze));
}

export function fall(run:Progress) {
  const bag=run.journey.bag!;
  for(const [id,n] of Object.entries(run.loose)) bag[id]=Math.max(0,(bag[id]??0)-n);
  // Books can be recovered at their source, without re-awarding drops.
  run.learned=run.learned.filter(id=>!run.pages.includes(id));
  run.pages=[];
  run.loose={};
  run.haze=Math.min(run.haze+2,run.observations.length);
  rest(run);
}
