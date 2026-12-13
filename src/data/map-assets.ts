import type { TiledMapAsset } from '../world/tiledGarden';

export const regions = [
  ['moonlit-garden', '月光花园', '序章'],
  ['winter', '冬夜小镇', '第一章'],
  ['wolf', '狼之森林', '第二章'],
  ['sea', '精卫之海', '第三章'],
  ['palace', '沉没王国', '第四章'],
  ['red', '赤色森林', '第五章'],
  ['mirror', '镜中世界', '第六章'],
  ['death', '死亡', '终章'],
] as const;

export function chapterMap(index: number,inside=false): TiledMapAsset {
  const key = inside ? "hearth" : regions[index][0];
  return { key, file: `assets/maps/${key}.tmj`, tileset: key, image: `assets/maps/${key}.png` };
}
