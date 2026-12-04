const test = require('node:test');
const assert = require('node:assert/strict');
const { scoreTracks, pickRecommendations, findAnswerKeywords } = require('../src/services/matching');
const { extractProfile } = require('../src/services/profile');

const TRACKS = [
  { id: 1, name: 'Frontend and Web Development', tags: ['design', 'websites', 'creativity', 'visual'] },
  { id: 2, name: 'Backend Development', tags: ['databases', 'apis', 'logic'] },
  { id: 3, name: 'Mobile App Development', tags: ['phone apps', 'android', 'ios'] },
  { id: 4, name: 'QA and Testing', tags: ['testing', 'breaking things', 'quality'] },
  { id: 5, name: 'DevOps and Cloud', tags: ['servers', 'automation', 'cloud'] },
];

const profiles = [
  [['design', 'websites', 'creativity'], 'Frontend and Web Development'],
  [['databases', 'apis', 'logic'], 'Backend Development'],
  [['phone apps', 'android', 'ios'], 'Mobile App Development'],
  [['testing', 'breaking things', 'quality'], 'QA and Testing'],
  [['servers', 'automation', 'cloud'], 'DevOps and Cloud'],
];

for (const [keywords, expected] of profiles) {
  test(`profile recommends ${expected}`, () => {
    const scored = scoreTracks(keywords, TRACKS);
    assert.equal(scored[0].name, expected);
  });
}

test('no matching keywords returns no recommendations', () => {
  assert.deepEqual(pickRecommendations(scoreTracks(['unknown'], TRACKS)), []);
});

test('a single strong track is still recommended', () => {
  const result = pickRecommendations(scoreTracks(['android', 'kotlin'], TRACKS));
  assert.deepEqual(result.map(({id}) => id), [3]);
});

test('offline matching ignores negated interests and preserves distinct tags', () => {
  const keywords = findAnswerKeywords([{text: 'I dislike React but enjoy Node.js and APIs.'}], ['react', 'node.js', 'apis', 'ai']);
  assert.deepEqual(keywords, ['node.js', 'apis']);
});

test('tie is resolved by lower track id', () => {
  const tracks = [
    { id: 8, name: 'Eight', tags: ['design'] },
    { id: 3, name: 'Three', tags: ['design'] },
  ];
  const scored = scoreTracks(['design'], tracks);
  assert.equal(scored[0].id, 3);
});

test('invalid model JSON is rejected', async () => {
  await assert.rejects(
    () => extractProfile('My answers', ['design'], async () => 'not json'),
    /invalid JSON/,
  );
});

test('incomplete model output is rejected', async () => {
  await assert.rejects(
    () => extractProfile('My answers', ['design'], async () => JSON.stringify({ keywords: [] })),
    /incomplete data/,
  );
});

test('profile validation removes unknown keywords and normalizes enums', async () => {
  const result = await extractProfile('My answers', ['design', 'websites'], async () => JSON.stringify({
    motivation: 'unknown',
    experience_level: 'beginner',
    keywords: ['design', 'hacking', 'DESIGN'],
    work_style: 'unknown',
    goals: 'remote',
  }));
  assert.deepEqual(result.signals.keywords, ['design']);
  assert.equal(result.signals.motivation, 'unsure');
  assert.equal(result.signals.work_style, 'unsure');
  assert.deepEqual(result.missing, ['motivation', 'work_style']);
});
