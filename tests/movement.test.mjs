import test from 'node:test';
import assert from 'node:assert/strict';
import { clampDirection, joystickDirection } from '../src/input/movement.ts';

test('diagonal movement cannot exceed cardinal speed', () => {
  const diagonal = clampDirection(1, -1);
  assert.ok(Math.abs(Math.hypot(diagonal.x, diagonal.y) - 1) < 1e-10);
  assert.ok(diagonal.x > 0 && diagonal.y < 0);
});
test('analog input preserves partial speed and stops at rest', () => {
  assert.deepEqual(clampDirection(0.3, 0.4), { x: 0.3, y: 0.4 });
  assert.deepEqual(joystickDirection(0, 0, 40), { x: 0, y: 0 });
  assert.deepEqual(joystickDirection(2, 2, 40), { x: 0, y: 0 });
});
test('dragging beyond the pad remains bounded', () => {
  assert.deepEqual(joystickDirection(160, 0, 40), { x: 1, y: 0 });
  const direction = joystickDirection(-100, 100, 40);
  assert.ok(Math.abs(Math.hypot(direction.x, direction.y) - 1) < 1e-10);
});
test('zero-size controls cannot introduce NaN velocity', () => {
  assert.deepEqual(joystickDirection(10, 10, 0), { x: 0, y: 0 });
});
