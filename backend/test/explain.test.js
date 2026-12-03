const test = require('node:test');
const assert = require('node:assert/strict');
const { explainRecommendations } = require('../src/services/explain');

const recommendation = {
  id: 1,
  name: 'Frontend and Web Development',
  description: 'Build user interfaces.',
  matchedKeywords: ['design', 'websites'],
};

test('uses a valid Gemini explanation', async () => {
  const result = await explainRecommendations([recommendation], 'beginner', async () =>
    JSON.stringify({ 1: 'You enjoy design and websites, which fit this track.' }),
  );
  assert.equal(result[0].reason, 'You enjoy design and websites, which fit this track.');
});

test('replaces explanations that promise jobs or omit matched keywords', async () => {
  const result = await explainRecommendations([recommendation], 'beginner', async () =>
    JSON.stringify({ 1: 'You will get a job after this track.' }),
  );
  assert.equal(result[0].reason, 'You mentioned design and websites, which fit Frontend and Web Development.');
});
