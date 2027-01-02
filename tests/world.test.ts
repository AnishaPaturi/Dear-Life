import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  clampFurniturePosition,
  clampWorldCharacterPosition,
  createDefaultWorldCustomization,
  findWorldPath,
  getWorldDepthKey,
  getPetPosition,
  isWorldFurniturePositionClear,
  isWorldPositionWalkable,
  moveWorldCharacter,
  normalizeWorldCustomization,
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

  it('routes around furniture without crossing its collision footprint', () => {
    const furniture = [{ id: 'sofa', kind: 'sofa' as const, x: 50, y: 78 }];
    const path = findWorldPath({ x: 38, y: 22 }, { x: 62, y: 22 }, furniture);
    assert.ok(path);
    assert.ok(path.some((point) => point.y > 26 || point.y < 18));
    for (const point of path) {
      assert.ok(Math.abs(point.x - 50) > 7 || Math.abs(point.y - 22) > 4);
    }
  });

  it('rejects blocked destinations and destinations isolated by furniture', () => {
    assert.equal(
      findWorldPath({ x: 38, y: 22 }, { x: 50, y: 22 }, [{ id: 'plant', kind: 'plant', x: 50, y: 78 }]),
      null,
    );
    const enclosure = [
      { id: 'left', kind: 'plant' as const, x: 46, y: 74 },
      { id: 'right', kind: 'plant' as const, x: 54, y: 74 },
      { id: 'above', kind: 'plant' as const, x: 50, y: 70 },
      { id: 'below', kind: 'plant' as const, x: 50, y: 78 },
    ];
    assert.equal(findWorldPath({ x: 30, y: 26 }, { x: 50, y: 26 }, enclosure), null);
  });

  it('uses rotated collision footprints and keeps furniture clear of the character', () => {
    const character = { x: 56, y: 22 };
    assert.equal(isWorldPositionWalkable(character, [
      { id: 'bed', kind: 'bed', x: 50, y: 78, rotation: 0 },
    ]), false);
    assert.equal(isWorldPositionWalkable(character, [
      { id: 'bed', kind: 'bed', x: 50, y: 78, rotation: 90 },
    ]), true);
  });

  it('prevents overlapping furniture and accounts for rotation', () => {
    const plant = { id: 'plant', kind: 'plant' as const, x: 58, y: 65, rotation: 0 };
    const bed = { id: 'bed', kind: 'bed' as const, x: 50, y: 65, rotation: 0 };
    assert.equal(isWorldFurniturePositionClear(plant, [bed]), false);
    assert.equal(isWorldFurniturePositionClear(plant, [{ ...bed, rotation: 90 }]), true);
  });

  it('normalizes account world data and produces stable depth keys', () => {
    const normalized = normalizeWorldCustomization({
      ...createDefaultWorldCustomization(),
      selectedRoom: 'not-a-room',
      characterPositions: { bedroom: { x: 1000, y: -4 } },
      furnitureByRoom: { bedroom: [
        { id: 'same', kind: 'plant', x: 500, y: 0, rotation: -15 },
        { id: 'same', kind: 'lamp', x: 50, y: 65, rotation: 0 },
      ] },
    });
    assert.equal(normalized.selectedRoom, 'bedroom');
    assert.deepEqual(normalized.characterPositions.bedroom, { x: 82, y: 10 });
    assert.deepEqual(normalized.furnitureByRoom.bedroom, [
      { id: 'same', kind: 'plant', x: 88, y: 42, rotation: 345 },
    ]);
    assert.equal(getWorldDepthKey(52, 'character'), getWorldDepthKey(52, 'character'));
    assert.notEqual(getWorldDepthKey(52, 'character'), getWorldDepthKey(52, 'pet'));
  });
});
