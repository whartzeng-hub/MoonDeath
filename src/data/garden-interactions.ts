export interface GardenInteractionCopy {
  prompt: string;
  title: string;
  text: string;
  observation?: boolean;
}

/** Copy and discovery rewards keyed by the stable IDs stored in the Tiled map. */
export const gardenInteractionCopy: Record<string, GardenInteractionCopy> = {
  'old-well': {
    prompt: '调查旧井',
    title: '旧井',
    text: '井水里有一座钟。风掠过井口，浮萍散开，那根秒针仍指着十二。',
    observation: true,
  },
  'west-marker': {
    prompt: '调查石碑',
    title: '西侧石碑',
    text: '石碑上刻着「北」。旁边的花面朝地底，花茎却长得笔直。',
    observation: true,
  },
  'test-npc-placeholder': {
    prompt: '靠近提灯的身影',
    title: '树下',
    text: '你抬手时，那人已经站在下一株树下。两株树之间的泥地没有脚印。',
    observation: true,
  },
};
