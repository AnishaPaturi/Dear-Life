import test from 'node:test';
import assert from 'node:assert/strict';
import { ILLUSTRATED_ROOMS } from '../src/components/world/WorldArtwork';

test('My Little World provides seven distinct, furnished rooms with module destinations', () => {
  const expected = ['bedroom', 'kitchen', 'library', 'fitness', 'study', 'garden', 'sanctuary'];
  assert.deepEqual(ILLUSTRATED_ROOMS.map((room) => room.id), expected);

  for (const room of ILLUSTRATED_ROOMS) {
    assert.ok(room.name.trim().length > 0);
    assert.ok(room.subtitle.trim().length > 0);
    assert.ok(room.furniture.length >= 3, `${room.name} should have several interactive fixtures`);
    assert.ok(new Set(room.furniture.map((item) => item.kind)).size >= 3, `${room.name} should have distinct furniture`);
    assert.ok(room.furniture.some((item) => item.destination), `${room.name} should open a related module`);
    assert.ok(new Set([room.wall, room.floor, room.accent]).size === 3, `${room.name} should define its own wall, floor and accent`);
  }
});
