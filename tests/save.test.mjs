import test from 'node:test';
import assert from 'node:assert/strict';
import { parseSave } from '../src/save.ts';

const save = {
  version: 1,
  journey: { hp: 0, mp: 12, bag: { match: 1 } },
  collected: true,
  observations: ['old-well', 'west-marker'],
  position: { x: 107.5, y: 286 },
};

test('garden save restores resources, reward state and position together', () => {
  assert.deepEqual(parseSave(JSON.stringify(save)), save);
});

test('missing, malformed and unsupported saves are ignored', () => {
  for (const raw of [null, '{', 'null', '{}', JSON.stringify({ ...save, version: 2 })]) {
    assert.equal(parseSave(raw), undefined);
  }
});

test('save rejects invalid resource counts and positions', () => {
  for (const patch of [
    { position: { x: '107.5', y: 286 } },
    { journey: { hp: -1, mp: 0 } },
    { journey: { hp: 0, mp: 0, bag: [] } },
    { journey: { hp: 0, mp: 0, bag: { match: 1.5 } } },
    { observations: [1] },
  ]) {
    assert.equal(parseSave(JSON.stringify({ ...save, ...patch })), undefined);
  }
});
