const test = require('node:test');
const assert = require('node:assert/strict');
const { generatePlan, planSignature, roadmapInput } = require('../src/services/roadmap-plan');

const track = { name: 'Frontend', description: 'Build user interfaces.' };
const resources = [
  { id: 7, title: 'HTML', type: 'ARTICLE', level: 'BEGINNER', url: 'https://example.test/html' },
  { id: 22, title: 'Build a UI', type: 'PROJECT', level: 'INTERMEDIATE', url: 'https://example.test/project' },
];
const actions = [
  { resourceId: 7, action: 'List the landmarks in a familiar page.' },
  { resourceId: 22, action: 'Build a small screen using those landmarks.' },
];
const input = roadmapInput(track, resources, { weeklyHours: 2, hasLaptop: false });

test('uses study constraints and preserves the catalog order even if the model reorders items', async () => {
  const result = await generatePlan(input, async ({ user, jsonSchema }) => {
    const data = JSON.parse(user);
    assert.equal(data.preferences.hasLaptop, false);
    assert.equal(data.preferences.hoursPerWeek, 2);
    assert.equal(data.steps[0].url, undefined);
    assert.ok(jsonSchema.properties.steps);
    return JSON.stringify({ steps: [...actions].reverse() });
  });
  assert.deepEqual(result, actions);
});

test('rejects added, missing, duplicate and unsafe actions', async () => {
  for (const steps of [[], [actions[0], actions[0]], [actions[0], { ...actions[1], resourceId: 50 }],
    [actions[0], { ...actions[1], action: 'See https://example.test/a for the assignment.' }]]) {
    await assert.rejects(() => generatePlan(input, async () => JSON.stringify({ steps })), /roadmap/);
  }
});

test('a reordered catalog or changed preference invalidates a saved plan', () => {
  assert.notEqual(planSignature(input), planSignature(roadmapInput(track, [...resources].reverse(), { weeklyHours: 2, hasLaptop: false })));
  assert.notEqual(planSignature(input), planSignature(roadmapInput(track, resources, { weeklyHours: 5, hasLaptop: true })));
});
