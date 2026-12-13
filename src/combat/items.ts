import type { ActorId, BattleState, BuffId, StatusId } from './types';

export const categories = ['生命恢复', '魔力恢复', '异常治疗', '战斗辅助', '特殊战斗道具', 'Boss 战关键道具'] as const;
export interface Item {
  id: string; name: string; category: typeof categories[number]; description: string;
  target?: 'enemy' | 'field'; hp?: number; mp?: number; cleanse?: StatusId; inflict?: StatusId;
  buff?: BuffId; strength?: number; trait?: string; damage?: number;
}
const [life, mana, cure, aid, special, key] = categories;
export const items: Item[] = [
  {id:'red-apple',name:'红苹果',category:life,hp:30,description:'恢复 30 HP'},
  {id:'gold-apple',name:'金苹果',category:life,hp:60,description:'恢复 60 HP'},
  {id:'candy',name:'糖果屋的糖果',category:life,hp:20,buff:'fragile',strength:2,description:'恢复 20 HP，防御暂降 2'},
  {id:'dew',name:'玻璃瓶中的露水',category:life,hp:15,cleanse:'weak',description:'恢复 15 HP 并洗去虚弱'},
  {id:'cake',name:'小红帽的点心',category:life,hp:40,description:'恢复 40 HP'},
  {id:'candle',name:'不灭的烛火',category:life,description:'致死时自动恢复 16 HP，每战一次'},
  {id:'moon-dew',name:'月光露',category:mana,mp:5,description:'恢复 5 MP'},
  {id:'dream-water',name:'梦境之水',category:mana,mp:10,description:'恢复 10 MP'},
  {id:'star-sugar',name:'星星糖',category:mana,mp:15,description:'恢复 15 MP'},
  {id:'silver-bell',name:'精灵的银铃',category:mana,mp:4,cleanse:'silence',description:'恢复 4 MP 并解除沉默'},
  {id:'tea',name:'午夜茶',category:mana,mp:8,buff:'fragile',strength:3,description:'恢复 8 MP，防御暂降 3'},
  ...([['needle','银针','poison','中毒'],['morning-kiss','清晨之吻','sleep','沉睡'],['dove','白鸽羽毛','fear','恐惧'],['ashes','暖炉灰烬','freeze','冻结'],['spring','纯净泉水','burn','灼烧'],['silent-bell','无声的铃铛','silence','沉默'],['red-thread','破咒红线','curse','诅咒']] as const).map(([id,name,cleanse,label]) => ({id,name,category:cure,cleanse,description:'解除'+label})),
  {id:'cloak',name:'红色披风',category:aid,buff:'armor',strength:4,description:'至下一轮末防御 +4'},
  {id:'fang',name:'狼牙护符',category:aid,buff:'attack',strength:4,description:'至下一轮末攻击 +4'},
  {id:'slipper',name:'玻璃鞋',category:aid,buff:'haste',strength:12,description:'下轮排序速度 +12'},
  {id:'mirror-shard',name:'魔镜碎片',category:aid,buff:'reflect',description:'反射下次直接攻击'},
  {id:'gold-thread',name:'金线团',category:aid,target:'enemy',inflict:'freeze',description:'缠住对手，跳过一次行动'},
  {id:'hourglass',name:'沙漏残片',category:aid,target:'enemy',buff:'delay',description:'下轮让敌人后手，保留行动机会'},
  {id:'straw-heart',name:'稻草人之心',category:aid,buff:'resist',description:'至下一轮末抵抗异常施加'},
  {id:'tin-heart',name:'铁皮人的心脏',category:aid,buff:'ward',strength:3,description:'至下一轮末每笔直接伤害减少 3，最低为 1'},
  {id:'map',name:'迷失者的地图',category:special,target:'enemy',trait:'hidden',description:'勾出镜后真身，本场对其攻击威力 +3'},
  {id:'book',name:'破碎的童话书',category:special,target:'enemy',trait:'fairytale',damage:14,description:'对童话生灵造成 14 点伤害'},
  {id:'brick',name:'三只小猪的砖块',category:special,buff:'shield',description:'挡下下一笔直接攻击'},
  {id:'chain',name:'铁汉斯的锁链',category:special,target:'enemy',trait:'iron',inflict:'freeze',description:'锁住铁骨敌人一次行动'},
  {id:'feather',name:'伊迪丝的羽毛',category:special,target:'enemy',trait:'flying',inflict:'slow',description:'迫使飞行敌人降低速度'},
  {id:'match',name:'冬夜的火柴',category:key,target:'field',description:'点燃一根，当前轮和下一轮照亮灯芯弱点'},
];

export function collectSupplies(bag: Record<string, number>): Record<string, number> {
  const next = { ...bag };
  for (const item of items) {
    const count = ['red-apple', 'moon-dew'].includes(item.id) ? 3 : 1;
    next[item.id] = Math.min(item.id === 'match' ? 1 : 9, (bag[item.id] ?? 0) + count);
  }
  return next;
}

export function getItemBlockReason(state: BattleState, id: string, target?: ActorId | 'field'): string | null {
  const item = items.find(entry => entry.id === id);
  const {player, enemy} = state.combatants;
  if (!player.maxMp || state.result || state.currentActor !== 'player') return '当前无法使用';
  if (!item || !(state.bag[id] > 0)) return '没有库存';
  if (id === 'candle') return '致死时自动触发';
  if (player.statusTurns.fear) return '恐惧中';
  if (target !== undefined && target !== (item.target ?? 'player')) return '目标无效';
  if (!player.hp || !enemy.hp) return '目标已倒下';
  if (item.trait && !enemy.traits?.includes(item.trait)) return '不适用此敌人';
  if (id === 'map' && state.revealed) return '弱点已显露';
  if (id === 'match') {
    if (state.campaign && state.encounterId !== 'wick') return '仅用于失灯裁缝战';
    if (!enemy.traits?.includes('dark') || state.phase !== 2) return '需要黑暗战场';
    if (state.lightUntil >= state.round) return '火光仍亮';
  }
  if (item.inflict && (enemy.immunities?.includes(item.inflict) || enemy.buffs.resist)) return '目标免疫';
  if (item.hp && player.hp === player.maxHp) return 'HP 已满';
  const canCleanse = item.cleanse && player.statusTurns[item.cleanse];
  if (item.mp && player.mp === player.maxMp && !canCleanse) return 'MP 已满';
  if (!item.hp && !item.mp && item.cleanse && !canCleanse) return '没有对应异常';
  return null;
}
