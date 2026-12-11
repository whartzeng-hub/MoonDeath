export interface GardenInteractionCopy {
  prompt: string;
  title: string;
  text: string;
}

/** Temporary, replaceable copy keyed by the stable IDs stored in the Tiled map. */
export const gardenInteractionCopy: Record<string, GardenInteractionCopy> = {
  'old-well': {
    prompt: '调查旧井',
    title: '旧井',
    text: '井沿泛着冷意，水面映着一轮没有波纹的月亮。',
  },
  'west-marker': {
    prompt: '调查石碑',
    title: '西侧石碑',
    text: '石面被苔痕覆盖，只留下几道浅浅的刻痕。',
  },
  'test-npc-placeholder': {
    prompt: '交谈',
    title: '临时对话',
    text: '……月色很亮。',
  },
};
