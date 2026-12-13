import type { EnemyAction, SkillDefinition, StatusId } from '../combat/types';

export interface BossPhase {
  name: string;
  hint: string;
  hp: number;
  attack: number;
  defense: number;
  moves: string[];
}

interface Boss {
  id: string;
  name: string;
  speed: number;
  traits: string[];
  immunities: StatusId[];
  phases: BossPhase[];
}

export const bosses: Boss[] = [
  {
    id: 'guardian', name: '披着旧围巾的巨影', speed: 5,
    traits: ['half-health-truce', 'fairytale'], immunities: [],
    phases: [
      { name: '摇篮', hint: '她在护着身后的小女孩。将生命削至一半，小女孩就会走近。', hp: 68,
        attack: 9, defense: 4, moves: ['attack', 'defend', 'cradle'] },
    ],
  },
  {
    id: 'winter', name: '冬夜', speed: 6, traits: ['fairytale'], immunities: ['freeze'],
    phases: [
      { name: '熄灯街', hint: '雪会拖慢脚步。普通攻击可以积攒魔力。', hp: 38,
        attack: 10, defense: 4, moves: ['drift', 'attack', 'defend'] },
      { name: '冻土', hint: '寒潮冻结一回合。预先防御可挡住冻结。', hp: 46,
        attack: 11, defense: 5, moves: ['flood', 'attack', 'drift'] },
    ],
  },
  {
    id: 'wolf', name: '大灰狼', speed: 8, traits: ['fairytale'], immunities: ['fear', 'sleep'],
    phases: [
      { name: '工头的哨子', hint: '恐惧会封住技能与道具。趁他喘息时用普通攻击。', hp: 54,
        attack: 14, defense: 5, moves: ['wolf', 'attack', 'defend'] },
      { name: '断锁', hint: '扑咬会撞上举起的断链。防御可完全挡住它并反弹 8 点伤害。', hp: 54,
        attack: 16, defense: 4, moves: ['lunge', 'attack', 'name', 'lunge'] },
    ],
  },
  {
    id: 'greed', name: '贪婪的裂口女', speed: 7, traits: ['fairytale'], immunities: ['sleep'],
    phases: [
      { name: '满袋的石头', hint: '防御时夺回一颗石头，耗尽她的存石即可阻止掷石。', hp: 56,
        attack: 14, defense: 5, moves: ['stone', 'attack', 'stone'] },
      { name: '空口', hint: '她开始用毒牙咬人。余下的石头仍可被夺回。', hp: 62,
        attack: 15, defense: 6, moves: ['venom', 'stone', 'defend', 'attack'] },
    ],
  },
  {
    id: 'mermaid', name: '美人鱼', speed: 8, traits: ['fairytale'], immunities: ['freeze', 'fear'],
    phases: [
      { name: '潮汐敕令', hint: '逆流拖慢你的脚步。迟缓生效时双方顺序会改变。', hp: 60,
        attack: 15, defense: 6, moves: ['drift', 'attack', 'defend'] },
      { name: '闭海', hint: '寒潮会接连袭来。防御或佩戴抗冻装备可免于冻结。', hp: 70,
        attack: 17, defense: 6, moves: ['flood', 'attack', 'flood', 'hush'] },
    ],
  },
  {
    id: 'hunter', name: '猎人', speed: 7, traits: ['iron'], immunities: ['fear', 'sleep'],
    phases: [
      { name: '界线', hint: '猎人在路边布下绳圈。束缚会减慢速度。', hp: 68,
        attack: 16, defense: 7, moves: ['snare', 'attack', 'hex'] },
      { name: '封林', hint: '猎人封锁上一次攻击或技能。交替出招，防御可解除封锁。', hp: 70,
        attack: 18, defense: 8, moves: ['lunge', 'snare', 'attack'] },
    ],
  },
  {
    id: 'faceless', name: '无面镜像', speed: 8, traits: ['hidden', 'mirror'], immunities: ['fear', 'sleep'],
    phases: [
      { name: '借来的脸', hint: '它在防御后反射下一击。镜面发亮时适合恢复或施加异常。', hp: 66,
        attack: 17, defense: 7, moves: ['mirror', 'defend', 'attack', 'hush'] },
      { name: '谁的名字', hint: '它会偷学你刚使用的伤害技能，借别人的招式回击。', hp: 78,
        attack: 18, defense: 8, moves: ['mirror', 'hex', 'attack'] },
    ],
  },
  {
    id: 'kane', name: '死神凯恩', speed: 8, traits: ['death'], immunities: ['freeze', 'sleep', 'fear', 'silence'],
    phases: [
      { name: '倒数', hint: '钟摆将落。留意敌方意图，防御能削弱重击并恢复魔力。', hp: 78,
        attack: 18, defense: 8, moves: ['hex', 'pendulum', 'attack', 'defend'] },
      { name: '没有黎明', hint: '黑暗吞没所有伤害。点燃她留下的最后一根火柴。', hp: 54,
        attack: 20, defense: 9, moves: ['night', 'attack', 'night'] },
      { name: '破晓之前', hint: '趁光还在。最后一刻会造成重创，请留意生命和敌方意图。', hp: 90,
        attack: 22, defense: 9, moves: ['midnight', 'attack', 'hex', 'pendulum'] },
    ],
  },
];

export const bossSkills: SkillDefinition[] = [
  { id: 'cradle', name: '围巾缠绕', mpCost: 2, target: 'opponent', statusId: 'slow', description: '降低速度。' },
  { id: 'drift', name: '逆流', mpCost: 2, target: 'opponent', power: 1, statusId: 'slow', description: '伤害并降低速度。' },
  { id: 'flood', name: '寒潮', mpCost: 3, target: 'opponent', power: 1, statusId: 'freeze', description: '冻结一回合，可防御。' },
  { id: 'lunge', name: '扑咬', mpCost: 3, target: 'opponent', power: 6, description: '重创目标。' },
  { id: 'stone', name: '裂石', mpCost: 2, target: 'opponent', power: 10, description: '消耗一颗偷来的石头。' },
  { id: 'venom', name: '贪食', mpCost: 2, target: 'opponent', power: 1, statusId: 'poison', description: '使目标中毒。' },
  { id: 'snare', name: '绳圈', mpCost: 2, target: 'opponent', power: 1, statusId: 'slow', description: '缠住脚踝。' },
  { id: 'pendulum', name: '钟摆重击', mpCost: 3, target: 'opponent', power: 10, description: '重创目标。' },
  { id: 'night', name: '永夜', mpCost: 3, target: 'opponent', power: 5, statusId: 'weak', description: '黑暗使目标虚弱。' },
  { id: 'midnight', name: '最后一刻', mpCost: 4, target: 'opponent', power: 16, description: '造成极高伤害。' },
];

export function enemyMove(id: string): EnemyAction {
  return id === 'attack' || id === 'defend' ? { type: id } : { type: 'skill', skillId: id };
}

export const companions = {
  girl: { name: '小女孩', ability: '暖手', effect: '每两次行动恢复 5 HP' },
  pigs: { name: '三只小猪', ability: '合砌', effect: '每三次行动抵消下一次直接伤害' },
  red: { name: '小红帽', ability: '疾风', effect: '每两次行动追加 6 点伤害' },
  alice: { name: '爱丽丝', ability: '午茶', effect: '每两次行动恢复 3 MP 并解除沉默' },
};
export type Companion = keyof typeof companions;
