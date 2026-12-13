import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { existsSync, readFileSync } from 'node:fs';
import { playerArt, actorArt } from '../src/data/actors.ts';
import { combatArt } from '../src/data/combat-art.ts';
import { regions, chapterMap } from '../src/data/map-assets.ts';
import { tales } from '../src/data/tales.ts';
import { bosses } from '../src/data/campaign-combat.ts';
import { items } from '../src/combat/items.ts';
import { gear } from '../src/story/progress.ts';
import formal from '../src/data/fairy-combat.json' with { type: 'json' };

const image = (file, width, height) => {
  const path = new URL('../public/' + file, import.meta.url);
  assert.ok(existsSync(path), 'missing artwork ' + file);
  const buffer = readFileSync(path);
  assert.equal(buffer.toString('hex', 0, 8), '89504e470d0a1a0a', file);
  assert.equal(buffer.readUInt32BE(16), width, file + ' width');
  assert.equal(buffer.readUInt32BE(20), height, file + ' height');
};

test('the garden apparition is a single frame, while the playable traveller uses a walk cycle', () => {
  const walk = playerArt;
  image(walk.file, walk.frameWidth * 3, walk.frameHeight * Object.keys(walk.rows).length);
  for (const [id, actor] of Object.entries(actorArt)) {
    if (['pigs','wolf','alice'].includes(id)) image(actor.sprite, id==='pigs'?132:78,84);
    else image(actor.sprite, walk.frameWidth, walk.frameHeight);
    image(actor.portrait, 600, 800);
    assert.notEqual(actor.portrait, combatArt(id).file);
    assert.ok(existsSync(new URL('../art/characters/plates/portraits/' + id + '.svg', import.meta.url)));
  }
  image('assets/title.png', 720, 405);
  image('assets/dawn.png', 720, 405);
});

test('every story appearance has registered, independent character art', () => {
  function checkLines(lines = []) {
    for (const line of lines) {
      if (Array.isArray(line)) assert.ok(actorArt[line[0]], line[0]);
    }
  }
  for (const tale of tales) {
    checkLines(tale.intro);
    for (const encounter of Object.values(tale.events)) {
      if (encounter.actor) assert.ok(actorArt[encounter.actor], encounter.actor);
      if (encounter.joins) assert.ok(actorArt[encounter.joins], encounter.joins);
      checkLines(encounter.before);
      checkLines(encounter.after);
      if (encounter.insight) checkLines([encounter.insight[1]]);
      for (const choice of encounter.options ?? []) {
        if (choice.ally) assert.ok(actorArt[choice.ally], choice.ally);
        checkLines(choice.reply);
      }
    }
  }
});

test('all battle, gear and item art referenced by the current catalogues exists', () => {
  const ids = [...bosses, ...formal.enemies].map(enemy => enemy.id);
  for (const id of ['traveller','girl',...ids]) {
    image(combatArt(id).file, 600, 800);
    assert.ok(existsSync(new URL('../art/characters/plates/battle/' + id + '.svg', import.meta.url)));
  }
  const charms = Object.keys(gear).map(id => id === 'feather' ? 'plume' : id);
  const all = ['last-match','key',...charms,...items.map(item => item.id)];
  for (const id of new Set(all)) image('assets/icons/' + id + '.png', 32, 32);
});

test('the runtime map registry agrees with the embedded Tiled tilesets', () => {
  for (const index of regions.keys()) {
    const art = chapterMap(index);
    const map = JSON.parse(readFileSync(new URL('../public/' + art.file, import.meta.url)));
    const tileset = map.tilesets.find(entry => entry.name === art.tileset);
    assert.ok(tileset, art.tileset);
    assert.equal(tileset.image, art.image.split('/').at(-1));
    image(art.image, tileset.imagewidth, tileset.imageheight);
  }
});
