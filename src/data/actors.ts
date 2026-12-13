export const illustrations = {cover:'assets/title.png',ending:'assets/dawn.png'};
export function iconFile(id:string) { return 'assets/icons/' + id + '.png'; }

export const playerArt = {
  key: 'walker', file: 'assets/actors/traveller-female.png', frameWidth: 24, frameHeight: 32,
  origin: [0.5, 0.9375], scale: 2, frameTime: 135,
  rows: { down: 0, left: 1, right: 2, up: 3 }, walk: [0, 1, 2, 1], idle: 1,
};
export function walker(male:boolean) {
  return male ? {...playerArt, key:'walker-male', file:'assets/actors/traveller-male.png'} : playerArt;
}
export const characters: Record<string, string> = {
  traveller: '旅人', girl: '卖火柴的小女孩', pigs: '三姐妹', jingwei: '精卫', greed: '贪婪的裂口女',
  mermaid: '美人鱼', hunter: '猎人', red: '小红帽', alice: '爱丽丝', faceless: '无面镜像',
  kane: '凯恩', wolf: '大灰狼', guardian: '雪中的祖母', winter: '冬夜',
};
export const folio = ['pigs','wolf','alice'];
export const actorArt = Object.fromEntries(Object.keys(characters).map(id => [id, {
  sprite: folio.includes(id) ? 'assets/folio/'+id+'.png' : 'assets/actors/' + (id === 'traveller' ? 'traveller-female-still' : id) + '.png',
  origin: [0.5, 0.9375], scale: id==='wolf' ? 1.25 : folio.includes(id) ? .8 : 2,
  portrait: 'assets/portraits/' + id + '.png',
}]));
