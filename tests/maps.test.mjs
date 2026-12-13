import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { chapterMap, regions } from '../src/data/map-assets.ts';
import { fits, route } from '../src/world/route.ts';

const events = {
  'moonlit-garden': ['old-well', 'west-marker', 'test-npc', 'rest','foe'],
  winter: ['bakery', 'guardian', 'lamp', 'winter', 'door','desk','mittens','frost-pane', 'sled', 'rest', 'foe'],
  wolf: ['straw', 'wood', 'brick', 'wolf', 'chain', 'rest', 'foe'],
  sea: ['jingwei', 'stones', 'greed', 'nest','shell','tidebell', 'drift', 'rest', 'foe'],
  palace: ['letter', 'statue', 'mermaid', 'chest', 'pearl', 'rest', 'foe'],
  red: ['red', 'ribbon', 'fence', 'hunter', 'choice', 'basket', 'rest', 'foe'],
  mirror: ['alice', 'past', 'future', 'faceless', 'tea', 'reflection', 'rest', 'foe'],
  death: ['wrist', 'record', 'lock', 'kane', 'window', 'rest','foe'],
};

const publicFile = path => readFileSync(new URL('../public/' + path, import.meta.url));

// Routes are compressed to corner points, so inspect the segments in between.
function* steps(from, path) {
  for (const to of path) {
    const dx = to.x - from.x, dy = to.y - from.y;
    const total = Math.ceil(Math.hypot(dx, dy) / 4);
    for (let i = 1; i <= total; i++) {
      yield { x: from.x + dx * i / total, y: from.y + dy * i / total };
    }
    from = to;
  }
}

// Flood-fill at 12 px with the real foot rectangle (20 × 14, bottom +2).
// Each step is shorter than either side, so a thin wall cannot be jumped.
function visitMap(map, spawn, walls) {
  const step = 12;
  const width = map.width * map.tilewidth;
  const height = map.height * map.tileheight;
  const seen = new Set();
  const path = [];
  function add(x, y) {
    const key = y * width + x;
    if (x < 10 || x > width - 10 || y < 12 || y > height - 2 || seen.has(key)) return;
    seen.add(key);
    if (walls.some(rect => x + 10 > rect.x && x - 10 < rect.x + rect.width
        && y + 2 > rect.y && y - 12 < rect.y + rect.height)) return;
    path.push({ x, y });
  }
  add(spawn.x, spawn.y);
  for (const { x, y } of path) {
    add(x + step, y);
    add(x - step, y);
    add(x, y + step);
    add(x, y - step);
  }
  return path;
}

for (const [index, [key]] of regions.entries()) {
  const asset = chapterMap(index);
  const map = JSON.parse(publicFile(asset.file));
  const layers = Object.fromEntries(map.layers.map(layer => [layer.name, layer]));
  test(key + ' can navigate between every pair of landmarks without clipping walls', () => {
    const walls = layers.Collision.objects;
    const width = map.width * map.tilewidth, height = map.height * map.tileheight;
    const targets = ['Spawns', 'Interactions', 'Exits']
      .flatMap(layer => layers[layer].objects)
      .map(area => ({ id: area.name, x: area.x + area.width / 2, y: area.y + area.height / 2 }));
    for (const start of targets) for (const end of targets) {
      if (start === end) continue;
      const name = start.id + ' to ' + end.id;
      const path = route(start, end, walls, width, height);
      const last = path.at(-1);
      assert.ok(last && Math.hypot(last.x - end.x, last.y - end.y) <= 18, name);
      for (const point of steps(start, path)) assert.ok(fits(point, walls, width, height), name);
    }
  });
  const secretId = { sea: 'drift', mirror: 'reflection' }[key];
  if (secretId) {
    test(key + ' secret has a reversible path across the concealed ledge', () => {
      const secret = layers.Interactions.objects.find(area => area.name === secretId);
      assert.equal(secret.type, 'secret');
      const target = { x: secret.x + secret.width / 2, y: secret.y + secret.height / 2 };
      const [spawn] = layers.Spawns.objects;
      for (const [start, end] of [[spawn, target], [target, spawn]]) {
        const path = route(start, end, layers.Collision.objects,
          map.width * map.tilewidth, map.height * map.tileheight);
        const last = path.at(-1);
        assert.ok(last && Math.hypot(last.x - end.x, last.y - end.y) <= 18);
        assert.ok([...steps(start, path)].some(({ x, y }) => {
          const index = Math.floor(y / map.tileheight) * map.width + Math.floor(x / map.tilewidth);
          return !layers.Paths.data[index] && layers.GroundDetails.data[index];
        }));
      }
    });
  }
  test(key + ' loads its own sheet and every tile has a valid frame', () => {
    const sheet = map.tilesets[0];
    const png = publicFile(asset.image);
    assert.equal(sheet.name, asset.tileset);
    assert.equal(sheet.image, asset.image.split('/').pop());
    assert.equal(png.toString('ascii', 1, 4), 'PNG');
    assert.equal(png.readUInt32BE(16), sheet.imagewidth);
    assert.equal(png.readUInt32BE(20), sheet.imageheight);
    assert.equal(sheet.imagewidth / map.tilewidth, sheet.columns);
    assert.equal(sheet.columns * sheet.imageheight / map.tileheight, sheet.tilecount);
    for (const name of ['Ground', 'Paths', 'GroundDetails', 'Foreground']) {
      const cells = layers[name].data;
      assert.equal(cells.length, map.width * map.height);
      assert.ok(cells.some(id => id > 0));
      assert.ok(cells.every(id => Number.isInteger(id) && id >= 0 && id <= sheet.tilecount));
    }
    for (const name of ['Collision', 'Decor', 'Spawns', 'Interactions', 'Exits']) {
      assert.equal(layers[name].type, 'objectgroup');
    }
  });
  test(key + ' has a walkable spawn, all story points, discoveries and the correct gate', () => {
    const [spawn] = layers.Spawns.objects;
    assert.equal(spawn.name, 'player');
    const path = visitMap(map, spawn, layers.Collision.objects);
    assert.ok(path.length > 0, 'spawn blocked');
    const points = layers.Interactions.objects;
    assert.deepEqual(points.map(obj => obj.name).sort(), [...events[key]].sort());
    const gates = layers.Exits.objects;
    const forward = gates.filter(gate => gate.name === 'next');
    assert.equal(forward.length, index === regions.length - 1 ? 0 : 1);
    if (forward.length) {
      const to = forward[0].properties.find(prop => prop.name === 'destination');
      assert.equal(to.value, regions[index + 1][0]);
    }
    for (const area of [...points, ...gates]) {
      const x = area.x + area.width / 2;
      const y = area.y + area.height / 2;
      assert.ok(path.some(point => Math.abs(point.x - x) <= 12 && Math.abs(point.y - y) <= 12),
        area.name + ' is unreachable');
    }
  });
}
