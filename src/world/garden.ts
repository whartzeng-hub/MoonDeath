import Phaser from 'phaser';
import map from '../data/moonlight-garden.json';

export interface GardenObject { name: string; type: string; x: number; y: number; width: number; height: number }
export const gardenSize = { width: map.width * map.tilewidth, height: map.height * map.tileheight };
export const spawn = map.layers.find((layer) => layer.name === 'Spawns')!.objects.find((object) => object.name === 'player')!;
export const well = map.layers.find((layer) => layer.name === 'Interactions')!.objects.find((object) => object.name === 'old-well')!;
const objects: GardenObject[] = map.layers.filter((layer) => layer.name !== 'Spawns').flatMap((layer) => layer.objects);

/** Stable procedural art: both scenes share the same garden, without asset downloads. */
export function createGarden(scene: Phaser.Scene, collision: boolean): Phaser.Physics.Arcade.StaticGroup | undefined {
  const ground = scene.add.graphics().setDepth(-100);
  const random = new Phaser.Math.RandomDataGenerator(['moondeath-garden-m0']);
  ground.fillStyle(0x121f23).fillRect(0, 0, gardenSize.width, gardenSize.height);
  for (let i = 0; i < 3100; i++) {
    const x = random.between(40, 1880), y = random.between(40, 1400);
    ground.lineStyle(1, random.pick([0x293a39, 0x1c302f, 0x34413a]), random.realInRange(0.12, 0.4));
    ground.lineBetween(x, y, x + random.between(-3, 3), y - random.between(2, 7));
  }
  // Two crossing flagstone paths, with an open ring around the old well.
  ground.fillStyle(0x2b3738, 0.6).fillRect(864, 320, 192, 1010).fillRect(360, 790, 1200, 130);
  ground.fillEllipse(960, 840, 400, 340);
  for (let y = 345; y < 1310; y += 43) {
    for (let x = 875; x < 1040; x += 52) {
      ground.fillStyle(random.pick([0x354241, 0x3d4946, 0x303c3b]), random.realInRange(0.5, 0.9));
      ground.fillRoundedRect(x + random.between(-4, 4), y, random.between(38, 46), 34, 5);
    }
  }
  for (let x = 375; x < 1560; x += 58) {
    for (let y = 804; y < 900; y += 43) {
      ground.fillStyle(random.pick([0x354241, 0x3d4946, 0x303c3b]), 0.8).fillRoundedRect(x, y, 46, 32, 5);
    }
  }
  // A visible low perimeter matches the actual world collision boundary.
  ground.lineStyle(22, 0x283739).strokeRect(11, 11, gardenSize.width - 22, gardenSize.height - 22);
  ground.lineStyle(2, 0x60706a, 0.35).strokeRect(25, 25, gardenSize.width - 50, gardenSize.height - 50);
  const blockers = collision ? scene.physics.add.staticGroup() : undefined;
  for (const object of objects) {
    drawObject(scene, object, random);
    if (blockers) {
      const body = scene.add.zone(object.x + object.width / 2, object.y + object.height / 2, object.width, object.height);
      blockers.add(body);
    }
  }
  for (const [x, y] of [[825, 600], [1095, 600], [825, 1080], [1095, 1080]]) {
    const glow = scene.add.ellipse(x, y, 90, 90, 0xe1d29b, 0.025).setDepth(-1);
    scene.add.rectangle(x, y, 6, 23, 0x61736a).setDepth(y);
    scene.add.circle(x, y - 17, 5, 0xffe2a1).setDepth(y);
    scene.tweens.add({ targets: glow, alpha: 0.45, duration: 1500, yoyo: true, repeat: -1, delay: x % 400 });
  }
  for (let i = 0; i < 23; i++) {
    const x = random.between(420, 1500), y = random.between(420, 1180);
    const mote = scene.add.circle(x, y, random.realInRange(1, 2), 0xc3dfba, 0.35).setDepth(3000);
    scene.tweens.add({ targets: mote, y: y - 28, x: x + 15, alpha: 0.05, duration: random.between(2200, 4700), yoyo: true, repeat: -1 });
  }
  return blockers;
}

function drawObject(scene: Phaser.Scene, o: GardenObject, random: Phaser.Math.RandomDataGenerator): void {
  const g = scene.add.graphics().setDepth(o.y + o.height);
  const cx = o.x + o.width / 2, bottom = o.y + o.height;
  g.fillStyle(0x020708, 0.35).fillEllipse(cx + 8, bottom, o.width + 24, 26);
  if (o.type === 'flowerbed') {
    g.fillStyle(0x344345).fillRoundedRect(o.x - 5, o.y - 5, o.width + 10, o.height + 10, 9);
    g.fillStyle(0x111e20).fillRoundedRect(o.x, o.y, o.width, o.height, 7);
    g.lineStyle(2, 0x57655c, 0.5).strokeRoundedRect(o.x - 5, o.y - 5, o.width + 10, o.height + 10, 9);
    for (let i = 0; i < 48; i++) {
      const x = random.between(o.x + 12, o.x + o.width - 12), y = random.between(o.y + 12, bottom - 12);
      g.lineStyle(1, 0x56705e, 0.65).lineBetween(x, y, x - 3, y - 9);
      g.fillStyle(random.pick([0xaec9bd, 0x7c9f94, 0xc3cfb8, 0x8492a7]), 0.8).fillCircle(x - 3, y - 10, random.between(2, 4));
    }
  } else if (o.type === 'well') {
    g.fillStyle(0x405252).fillEllipse(cx, o.y + 28, 108, 70);
    g.fillStyle(0x63716a).fillEllipse(cx, o.y + 7, 110, 58);
    g.lineStyle(3, 0x899487, 0.65).strokeEllipse(cx, o.y + 7, 110, 58);
    g.fillStyle(0x070f16).fillEllipse(cx, o.y + 5, 77, 35);
    g.lineStyle(1, 0xabc4bd, 0.4).lineBetween(cx - 18, o.y + 7, cx + 14, o.y + 7);
    g.lineStyle(2, 0x263b3b).lineBetween(o.x + 19, o.y + 41, o.x + 19, bottom - 1).lineBetween(cx + 14, o.y + 50, cx + 14, bottom - 1);
    g.fillStyle(0x789883, 0.6).fillCircle(o.x + 2, o.y + 26, 8).fillCircle(o.x + 12, o.y + 39, 5);
  } else if (o.type === 'tree') {
    const root = bottom;
    g.lineStyle(15, 0x283231).lineBetween(cx, root, cx - 7, root - 86);
    g.lineStyle(8, 0x303d38).lineBetween(cx - 7, root - 70, cx - 43, root - 112).lineBetween(cx - 5, root - 50, cx + 37, root - 102);
    g.lineStyle(4, 0x3d4b42).lineBetween(cx - 43, root - 112, cx - 55, root - 149).lineBetween(cx - 34, root - 100, cx - 73, root - 110).lineBetween(cx + 37, root - 102, cx + 48, root - 142).lineBetween(cx + 29, root - 93, cx + 68, root - 102).lineBetween(cx - 7, root - 86, cx + 9, root - 149);
  } else if (o.type === 'bench') {
    g.fillStyle(0x53615a).fillRoundedRect(o.x, o.y - 17, o.width, 17, 3);
    g.fillStyle(0x394b48).fillRect(o.x, o.y + 6, o.width, 18);
    g.fillStyle(0x263b3b).fillRect(o.x + 12, bottom - 12, 9, 14).fillRect(o.x + o.width - 21, bottom - 12, 9, 14);
  } else if (o.type === 'wall') {
    g.fillStyle(0x293b3b).fillRect(o.x, o.y, o.width, o.height);
    g.lineStyle(2, 0x607066, 0.5).lineBetween(o.x, o.y, o.x + o.width, o.y);
    for (let x = o.x; x <= o.x + o.width; x += 32) g.lineBetween(x, o.y, x, bottom);
    // A closed, ornamental gate is scenery in M0, not a level transition.
    g.lineStyle(5, 0x687568).strokeRoundedRect(cx - 58, o.y - 130, 116, 155, 55);
    for (let x = cx - 42; x < cx + 50; x += 21) g.lineStyle(3, 0x526359).lineBetween(x, o.y - 90, x, o.y + 23);
  } else {
    g.fillStyle(0x4c5b56).fillEllipse(cx, o.y + 15, o.width, o.height);
    g.lineStyle(2, 0x728078, 0.5).lineBetween(o.x + 15, o.y + 4, cx + 10, o.y + 1);
  }
}

export function createPlayerTexture(scene: Phaser.Scene): void {
  const directions = ['down', 'up', 'left', 'right'] as const;
  for (const direction of directions) {
    for (let frame = 0; frame < 3; frame++) {
      const key = `traveller-${direction}-${frame}`;
      if (scene.textures.exists(key)) continue;
      const g = scene.add.graphics();
      const step = frame === 1 ? 0 : frame === 0 ? -2 : 2;
      const bob = frame === 1 ? 0 : frame === 0 ? -1 : 1;
      const leftLeg = direction === 'left' ? step : -step;
      const rightLeg = direction === 'left' ? -step : step;
      g.fillStyle(0x26313a).fillRoundedRect(13 + leftLeg, 43 + bob, 7, 11, 2);
      g.fillStyle(0x26313a).fillRoundedRect(24 + rightLeg, 43 + bob, 7, 11, 2);
      g.fillStyle(0x111b25).fillTriangle(22, 14 + bob, 6, 48 + bob, 38, 48 + bob);
      g.fillStyle(0x87969a).fillTriangle(22, 17 + bob, 9, 45 + bob, 35, 45 + bob);
      g.fillStyle(0x596d78).fillTriangle(22, 20 + bob, 22, 45 + bob, 35, 45 + bob);
      g.fillStyle(0xe2d3a1).fillRoundedRect(direction === 'left' ? 5 : 32, 30 + bob, 6, 9, 2);
      g.fillStyle(0xbcc3ad).fillCircle(22, 16 + bob, 11);
      g.fillStyle(0x263641).fillEllipse(22, 18 + bob, 15, 13);
      if (direction === 'down') {
        g.fillStyle(0xd6c8a5).fillCircle(18, 19 + bob, 2).fillCircle(26, 19 + bob, 2);
      } else if (direction === 'left' || direction === 'right') {
        g.fillStyle(0xd6c8a5).fillCircle(direction === 'left' ? 17 : 27, 19 + bob, 2);
      }
      g.generateTexture(key, 44, 58);
      g.destroy();
    }
  }
}
