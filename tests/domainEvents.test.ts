import assert from 'node:assert/strict';
import test from 'node:test';
import { domainEvents } from '../src/events/domainEvents';

test('domainEvents emits and receives typed events', () => {
  let received = 0;
  const unsub = domainEvents.subscribe('food.logged', () => {
    received += 1;
  });
  domainEvents.emit('food.logged', { calories: 250 }, 'test');
  unsub();
  assert.equal(received, 1);
});

test('domainEvents prevents infinite recursive loops', () => {
  let count = 0;
  const unsub = domainEvents.subscribe('goal.updated', () => {
    count += 1;
    domainEvents.emit('goal.updated', {}, 'recursive-test');
  });
  domainEvents.emit('goal.updated', {}, 'test');
  unsub();
  assert.equal(count, 5, 'Should cap recursion at maxDepth=5');
});
