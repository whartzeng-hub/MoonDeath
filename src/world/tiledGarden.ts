import Phaser from 'phaser';

export interface GardenInteraction {
  id: string;
  kind: string;
  dataId: string;
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface GardenExit {
  id: string;
  kind: string;
  destination?: string;
  spawnId?: string;
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface TiledGarden {
  map: Phaser.Tilemaps.Tilemap;
  obstacles: Phaser.Physics.Arcade.StaticGroup;
  spawn: Phaser.Math.Vector2;
  interactions: GardenInteraction[];
  exits: GardenExit[];
}

type TiledObject = Phaser.Types.Tilemaps.TiledObject;

const depthScale = 100;

const requiredTileLayers = ['Ground', 'Paths', 'GroundDetails'] as const;
const requiredObjectLayers = ['Decor', 'Collision', 'Spawns', 'Interactions', 'Exits'] as const;

export interface TiledMapAsset {
  key: string;
  file: string;
  tileset: string;
  image: string;
}

export function preloadTiledMap(scene: Phaser.Scene, asset: TiledMapAsset): void {
  if (!scene.cache.tilemap.exists(asset.key)) {
    scene.load.tilemapTiledJSON(asset.key, import.meta.env.BASE_URL + asset.file);
  }
  if (!scene.textures.exists(asset.tileset)) {
    scene.load.image(asset.tileset, import.meta.env.BASE_URL + asset.image);
  }
}

export function createTiledMap(scene: Phaser.Scene, asset: TiledMapAsset, spawnId = 'player'): TiledGarden {
  const map = scene.make.tilemap({ key: asset.key });
  const tileset = map.addTilesetImage(asset.tileset, asset.tileset);
  if (!tileset) throw new Error(`Map "${asset.key}" is missing tileset "${asset.tileset}".`);

  for (const layerName of requiredTileLayers) {
    const layer = map.createLayer(layerName, tileset, 0, 0);
    if (!layer) throw new Error(`Map "${asset.key}" is missing tile layer "${layerName}".`);
  }
  for (const layerName of requiredObjectLayers) objectsFrom(map, layerName);

  const collisionObjects = objectsFrom(map, 'Collision');
  const obstacles = scene.physics.add.staticGroup();
  for (const object of collisionObjects) {
    const rect = rectangleFrom(object, `Collision object ${object.name || object.id}`);
    if (object.rotation && object.rotation !== 0) {
      throw new Error(`Collision object "${object.name || object.id}" must not be rotated.`);
    }
    const body = scene.add.zone(rect.x + rect.width / 2, rect.y + rect.height / 2, rect.width, rect.height);
    obstacles.add(body);
  }

  const spawnObject = objectsFrom(map, 'Spawns').find((object) => {
    return object.name === spawnId || getProperty(object, 'spawnId') === spawnId;
  });
  if (!spawnObject || spawnObject.x === undefined || spawnObject.y === undefined) {
    throw new Error(`Map "${asset.key}" is missing spawn "${spawnId}".`);
  }

  for (const object of objectsFrom(map, 'Decor')) drawDecor(scene, object);

  const interactions = objectsFrom(map, 'Interactions').map((object) => {
    const rect = rectangleFrom(object, `Interaction object ${object.name || object.id}`);
    return {
      id: getProperty(object, 'interactionId') || object.name || String(object.id),
      kind: getProperty(object, 'kind') || object.type || 'environment',
      dataId: getProperty(object, 'dataId') || object.name || String(object.id),
      ...rect,
    };
  });

  const exits = objectsFrom(map, 'Exits').map((object) => {
    const rect = rectangleFrom(object, `Exit object ${object.name || object.id}`);
    return {
      id: getProperty(object, 'exitId') || object.name || String(object.id),
      kind: getProperty(object, 'kind') || object.type || 'exit',
      destination: getProperty(object, 'destination'),
      spawnId: getProperty(object, 'spawnId'),
      ...rect,
    };
  });

  scene.physics.world.setBounds(0, 0, map.widthInPixels, map.heightInPixels);
  return {
    map,
    obstacles,
    spawn: new Phaser.Math.Vector2(spawnObject.x, spawnObject.y),
    interactions,
    exits,
  };
}

function objectsFrom(map: Phaser.Tilemaps.Tilemap, layerName: string): TiledObject[] {
  const layer = map.getObjectLayer(layerName);
  if (!layer) throw new Error(`Missing Tiled object layer "${layerName}".`);
  return layer.objects;
}

function getProperty(object: TiledObject, name: string): string | undefined {
  if (!Array.isArray(object.properties)) return undefined;
  const property = object.properties.find((entry: { name?: string }) => entry.name === name) as { value?: unknown } | undefined;
  return typeof property?.value === 'string' ? property.value : undefined;
}

function rectangleFrom(object: TiledObject, label: string): { x: number; y: number; width: number; height: number } {
  const { x, y, width, height } = object;
  if (x === undefined || y === undefined || width === undefined || height === undefined || width <= 0 || height <= 0) {
    throw new Error(`${label} must be a positive rectangle.`);
  }
  return { x, y, width, height };
}

function drawDecor(scene: Phaser.Scene, object: TiledObject): void {
  const x = object.x ?? 0;
  const rootY = object.y ?? 0;
  // Decor is sorted by its bottom-center root. The object ID is a stable
  // secondary key, so equal roots never depend on creation order.
  const depth = rootY * depthScale + object.id;
  const graphics = scene.add.graphics().setDepth(depth);
  const type = object.type || object.name;

  if (type === 'tree') {
    graphics.fillStyle(0x13221f, 0.9).fillEllipse(x, rootY - 112, 210, 135);
    graphics.fillStyle(0x1f3730, 0.95).fillEllipse(x - 52, rootY - 82, 125, 100);
    graphics.fillStyle(0x29453a, 0.9).fillEllipse(x + 50, rootY - 76, 135, 108);
    graphics.lineStyle(14, 0x2d3a31, 1).lineBetween(x, rootY, x - 8, rootY - 82);
    graphics.lineStyle(7, 0x3e4b3d, 1).lineBetween(x - 8, rootY - 66, x - 43, rootY - 104);
  } else if (type === 'well') {
    graphics.fillStyle(0x101b1d, 0.5).fillEllipse(x, rootY, 116, 28);
    graphics.fillStyle(0x53645e, 1).fillEllipse(x, rootY - 34, 112, 62);
    graphics.lineStyle(3, 0xa0ad99, 0.65).strokeEllipse(x, rootY - 34, 112, 62);
    graphics.fillStyle(0x0a1118, 1).fillEllipse(x, rootY - 37, 78, 34);
    graphics.lineStyle(4, 0x344943, 1).lineBetween(x - 40, rootY - 76, x - 40, rootY - 3).lineBetween(x + 40, rootY - 76, x + 40, rootY - 3);
  } else if (type === 'marker') {
    graphics.fillStyle(0x344a44, 1).fillEllipse(x, rootY, 52, 18);
    graphics.fillStyle(0x9aaf8b, 1).fillCircle(x, rootY - 25, 10);
    graphics.fillStyle(0xc6d3a1, 0.7).fillCircle(x + 12, rootY - 37, 6);
  } else if (type === 'gate') {
    graphics.lineStyle(5, 0x607267, 1).strokeRoundedRect(x - 72, rootY - 48, 144, 48, 24);
    graphics.lineStyle(3, 0x3e514b, 1).lineBetween(x - 48, rootY - 30, x - 48, rootY).lineBetween(x, rootY - 38, x, rootY).lineBetween(x + 48, rootY - 30, x + 48, rootY);
  } else if (type === 'flowerbed') {
    const width = object.width ?? 0;
    const height = object.height ?? 0;
    graphics.fillStyle(0x354346, 1).fillRoundedRect(x - width / 2, rootY - height, width, height, 12);
    graphics.fillStyle(0x192827, 1).fillRoundedRect(x - width / 2 + 8, rootY - height + 8, width - 16, height - 16, 8);
    for (let i = 0; i < 18; i++) {
      const flowerX = x - width / 2 + 16 + (i * 37) % Math.max(1, width - 32);
      const flowerY = rootY - height + 18 + (i * 53) % Math.max(1, height - 36);
      graphics.lineStyle(2, 0x526e58, 0.8).lineBetween(flowerX, flowerY + 7, flowerX - 2, flowerY - 5);
      graphics.fillStyle(i % 3 === 0 ? 0xb8c6a6 : 0x788f83, 0.9).fillCircle(flowerX - 2, flowerY - 7, 3);
    }
  } else if (type === 'npc') {
    graphics.fillStyle(0x090e11, 0.42).fillEllipse(x, rootY, 30, 12);
    graphics.fillStyle(0x485b5b, 1).fillTriangle(x, rootY - 43, x - 13, rootY - 4, x + 13, rootY - 4);
    graphics.fillStyle(0xb4b99f, 1).fillCircle(x, rootY - 41, 8);
  }
}
