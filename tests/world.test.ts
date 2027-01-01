import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  clampFurniturePosition,
  clampWorldCharacterPosition,
  getPetPosition,
  moveWorldCharacter,
} from '../src/lib/world';

describe('My Little World movement', () => {
  it('keeps character movement inside the room bounds', () => {
    assert.deepEqual(moveWorldCharacter({ x: 50, y: 18 }, -100, 100), { x: 18, y: 38 });
    assert.deepEqual(moveWorldCharacter({ x: 50, y: 18 }, 100, -100), { x: 82, y: 10 });
  });

  it('normalizes restored character and furniture positions', () => {
    assert.deepEqual(clampWorldCharacterPosition({ x: -20, y: 90 }), { x: 18, y: 38 });
    assert.deepEqual(clampFurniturePosition({ x: 150, y: -12 }), { x: 88, y: 42 });
  });

  it('keeps the companion near the character', () => {
    assert.deepEqual(getPetPosition({ x: 50, y: 18 }), { x: 58, y: 14 });
    assert.deepEqual(getPetPosition({ x: 82, y: 38 }), { x: 88, y: 34 });
  });
});
