const test = require('node:test');
const assert = require('node:assert/strict');
const { calculateProgress } = require('../src/services/progress');

test('calculates weighted progress for 1/1/2/5 resources', () => {
  const resources = [
    { id: 1, type: 'VIDEO', weight: 1, isActive: true },
    { id: 2, type: 'ARTICLE', weight: 1, isActive: true },
    { id: 3, type: 'TASK', weight: 2, isActive: true },
    { id: 4, type: 'PROJECT', weight: 5, isActive: true },
  ];
  assert.deepEqual(calculateProgress(resources, [1, 2, 3]), {
    completedWeight: 4,
    totalWeight: 9,
    percent: 44,
    completedCount: 3,
    totalCount: 4,
  });
});

test('empty active track returns zero progress', () => {
  assert.deepEqual(calculateProgress([], []), {
    completedWeight: 0,
    totalWeight: 0,
    percent: 0,
    completedCount: 0,
    totalCount: 0,
  });
});

test('hidden and foreign resources are ignored', () => {
  const resources = [
    { id: 1, type: 'TASK', weight: 2, isActive: true },
    { id: 2, type: 'PROJECT', weight: 5, isActive: false },
  ];
  assert.deepEqual(calculateProgress(resources, [1, 2, 99]), {
    completedWeight: 2,
    totalWeight: 2,
    percent: 100,
    completedCount: 1,
    totalCount: 1,
  });
});

test('fallback weights and rounding edge are handled', () => {
  const resources = [{ id: 1, type: 'PROJECT', weight: null, isActive: true }];
  assert.equal(calculateProgress(resources, [1]).completedWeight, 5);

  const edgeResources = [
    { id: 1, type: 'TASK', weight: 2491, isActive: true },
    { id: 2, type: 'TASK', weight: 10, isActive: true },
  ];
  assert.equal(calculateProgress(edgeResources, [1]).percent, 99);
});
