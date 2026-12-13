import { imageUrl, tileData } from '../data/media';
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
  walls: {x:number;y:number;width:number;height:number}[];
  spawn: Phaser.Math.Vector2;
  interactions: GardenInteraction[];
  enemies: (GardenInteraction & {mode:string})[];
  hazards: GardenInteraction[];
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
    scene.load.tilemapTiledJSON(asset.key, tileData(asset.file));
  }
  if (!scene.textures.exists(asset.tileset)) {
    scene.load.image(asset.tileset, imageUrl(asset.image));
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

  for (const object of objectsFrom(map, 'Decor')) {
    if (object.gid === undefined) continue;
    scene.add.image(object.x ?? 0, object.y ?? 0, asset.tileset, object.gid - tileset.firstgid)
      .setOrigin(0, 1).setDepth((object.y ?? 0) * depthScale + object.id);
  }
  map.createLayer('Foreground', tileset, 0, 0)?.setDepth(map.heightInPixels * depthScale + 1000);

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
    walls: collisionObjects.map(o => rectangleFrom(o, o.name)),
    spawn: new Phaser.Math.Vector2(spawnObject.x, spawnObject.y),
    interactions,
    enemies: (map.getObjectLayer('Enemies')?.objects??[]).map(o=>({
      ...rectangleFrom(o,o.name),id:o.name,kind:o.type,dataId:o.name,mode:getProperty(o,'mode')??'guard',
    })),
    hazards:(map.getObjectLayer('Hazards')?.objects??[]).map(o=>({
      ...rectangleFrom(o,o.name),id:o.name,kind:o.type,dataId:o.name,
    })),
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
