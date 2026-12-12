import Phaser from 'phaser';

/** Original stage silhouettes drawn into Phaser textures once per encounter. */
export function fairyTexture(scene: Phaser.Scene, id: string): string {
  const key = 'fairy-' + id;
  if (scene.textures.exists(key)) return key;
  const g = scene.make.graphics({x:0,y:0});
  const wool = 0x65576b, brass = 0xd4ac6a, bone = 0xded4c9;
  if (id === 'wick') {
    g.fillStyle(0x56384c).fillTriangle(63,43,14,143,114,143);
    g.fillStyle(0x986b70).fillTriangle(64,52,51,143,81,143);
    g.lineStyle(2,brass).lineBetween(28,133,61,61).lineBetween(61,61,103,133);
    g.fillStyle(0x352c3e).fillRoundedRect(40,13,49,48,9);
    g.lineStyle(3,brass).strokeRect(46,18,36,36).strokeCircle(64,11,8);
    g.fillStyle(0xf5cf84).fillTriangle(64,25,57,48,69,48);
    g.lineStyle(3,bone).lineBetween(88,95,119,51).lineBetween(96,93,106,49).strokeCircle(87,99,6).strokeCircle(97,100,5);
  } else if (id === 'seamstress') {
    g.fillStyle(0x51435e).fillTriangle(61,105,4,45,49,66).fillTriangle(61,105,123,31,84,71);
    g.fillStyle(0x806c7a).fillEllipse(64,90,39,75).fillCircle(74,55,18);
    g.fillStyle(brass).fillTriangle(84,49,111,57,83,61);
    g.lineStyle(2,bone).lineBetween(29,55,53,87).lineBetween(92,63,79,88);
    g.lineStyle(2,brass).lineBetween(55,118,49,145).lineBetween(72,118,77,145);
  } else if (id === 'hare' || id === 'hound') {
    g.fillStyle(id === 'hare' ? bone : 0xa26c5c).fillEllipse(66,107,78,54).fillCircle(39,79,22);
    if (id === 'hare') g.fillEllipse(31,48,11,51).fillEllipse(46,47,11,49);
    else g.fillTriangle(22,72,19,40,40,63).fillTriangle(69,98,116,69,98,108);
    g.fillEllipse(49,132,29,13).fillEllipse(86,131,30,15).fillStyle(0x322b36).fillCircle(31,76,3);
  } else if (id === 'puppet') {
    g.fillStyle(0x956e54).fillRoundedRect(41,32,46,36,7).fillRect(45,76,38,39);
    g.lineStyle(7,brass).lineBetween(43,77,24,108).lineBetween(83,77,103,102).lineBetween(53,116,45,141).lineBetween(77,116,81,141);
    g.lineStyle(1,bone).lineBetween(25,102,22,5).lineBetween(102,96,107,5);
    g.fillStyle(0x322b36).fillCircle(54,49,4).fillCircle(74,49,4);
  } else if (id === 'shadow') {
    g.fillStyle(0x6f9090).fillEllipse(64,79,72,113).lineStyle(5,brass).strokeEllipse(64,79,81,122);
    g.fillStyle(0x344755).fillTriangle(62,57,40,113,88,111).lineStyle(2,bone).lineBetween(43,42,71,79).lineBetween(71,79,53,109);
  } else {
    g.fillStyle(wool).fillTriangle(63,31,16,142,108,142).fillCircle(62,51,23);
    g.fillStyle(0x322b36).fillEllipse(61,52,28,21).fillStyle(brass).fillCircle(55,51,2).fillCircle(67,51,2);
    g.lineStyle(3,brass).lineBetween(93,58,95,143).strokeCircle(93,52,7);
  }
  g.generateTexture(key,128,150); g.destroy(); return key;
}
