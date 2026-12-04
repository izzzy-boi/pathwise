const test = require('node:test');
const assert = require('node:assert/strict');
const { once } = require('node:events');
const jwt = require('jsonwebtoken');
process.env.JWT_SECRET ||= 'track-progress-test-secret';
const app = require('../src/app');
const prisma = require('../src/db');

function mockPrisma(t, owner, key, implementation) {
  const original = owner[key];
  const mock = t.mock.fn(implementation);
  owner[key] = mock;
  t.after(() => { owner[key] = original; });
  return mock;
}

async function withServer(run) {
  const server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const url = `http://127.0.0.1:${server.address().port}`;
  const token = jwt.sign({ sub: 'student-1', role: 'STUDENT' }, process.env.JWT_SECRET);
  try {
    await run((path, { auth = true, method = 'GET' } = {}) => fetch(url + path, {
      method,
      headers: auth ? { Authorization: `Bearer ${token}` } : {},
    }));
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
}

test('my tracks calculates each weighted percentage in three queries', async (t) => {
  const earlier = new Date('2026-11-28');
  const latest = new Date('2026-11-30');
  mockPrisma(t, prisma.userTrack, 'findMany', async ({ where }) => {
    assert.equal(where.userId, 'student-1');
    return [
      { trackId: 1, isCurrent: true, isRecommended: false, reason: null, startedAt: earlier },
      { trackId: 2, isCurrent: false, isRecommended: true, reason: 'Build APIs', startedAt: earlier },
    ];
  });
  const raw = mockPrisma(t, prisma, '$queryRaw', async (sql) => {
    if (sql[0].includes('FROM progress')) {
      return [
        { trackId: 1, resourceId: 10, completedAt: earlier },
        { trackId: 1, resourceId: 12, completedAt: latest },
        { trackId: 3, resourceId: 30, completedAt: earlier },
      ];
    }
    assert.match(sql[0], /r.is_active/);
    return [
      { trackId: 1, name: 'Frontend', description: 'Web', id: 10, type: 'ARTICLE', weight: 1 },
      { trackId: 1, name: 'Frontend', description: 'Web', id: 11, type: 'PROJECT', weight: 5 },
      { trackId: 2, name: 'Backend', description: 'APIs', id: null, type: null, weight: null },
      { trackId: 3, name: 'Mobile', description: 'Apps', id: 30, type: 'TASK', weight: 2 },
    ];
  });
  await withServer(async (request) => {
    const response = await request('/tracks/mine');
    assert.equal(response.status, 200);
    const { current, tracks } = await response.json();
    assert.equal(current, 1);
    assert.deepEqual(tracks.map((row) => row.progress.percent), [16, 0, 100]);
    assert.equal(tracks[0].lastActivityAt, latest.toISOString());
    assert.equal(tracks[1].reason, 'Build APIs');
    assert.equal(tracks[2].startedAt, earlier.toISOString());
    assert.equal(raw.mock.callCount(), 2);
  });
});

test('switching and resuming preserves proof and reuses the saved track', async (t) => {
  const saved = new Map([[1, true]]);
  const oldProgress = [{ resourceId: 10, proof: 'The semantic HTML proof already saved.' }];
  mockPrisma(t, prisma.track, 'findUnique', async ({ where: { id } }) =>
    id <= 2 ? { id, name: `Track ${id}`, description: 'Practice' } : null);
  mockPrisma(t, prisma, '$transaction', async (work) => work({
    $queryRaw: async () => [],
    userTrack: {
      updateMany: async () => { for (const id of saved.keys()) saved.set(id, false); },
      upsert: async ({ where: { userId_trackId } }) => saved.set(userId_trackId.trackId, true),
    },
  }));
  const progress = mockPrisma(t, prisma.progress, 'findMany', async () => oldProgress);
  await withServer(async (request) => {
    assert.equal((await request('/tracks/2/select', { method: 'POST' })).status, 200);
    assert.deepEqual([...saved], [[1, false], [2, true]]);
    assert.equal((await request('/tracks/1/select', { method: 'POST' })).status, 200);
    assert.deepEqual([...saved], [[1, true], [2, false]]);
    assert.equal(progress.mock.callCount(), 0);
    assert.equal((await prisma.progress.findMany())[0].proof, 'The semantic HTML proof already saved.');
    assert.equal((await request('/tracks/99/select', { method: 'POST' })).status, 404);
  });
});

test('profile history uses stable newest-first ordering, bounded limits, and full totals', async (t) => {
  const history = mockPrisma(t, prisma.progress, 'findMany', async ({ where, orderBy }) => {
    assert.deepEqual(where, { userId: 'student-1' });
    assert.deepEqual(orderBy, [{ completedAt: 'desc' }, { resourceId: 'desc' }]);
    return [{ resourceId: 7, proof: 'https://example.com/repo', completedAt: new Date('2026-12-03'),
      resource: { title: 'Portfolio', type: 'PROJECT', weight: 5, track: { id: 2, name: 'Backend' } } }];
  });
  mockPrisma(t, prisma, '$queryRaw', async () => [{ completedCount: 202, points: 401 }]);
  await withServer(async (request) => {
    for (const [query, limit] of [['', 50], ['?limit=2', 2], ['?limit=200', 100], ['?limit=-8', 1], ['?limit=bad', 50]]) {
      const response = await request('/me/progress' + query);
      assert.equal(response.status, 200);
      assert.equal(history.mock.calls.at(-1).arguments[0].take, limit);
      const result = await response.json();
      assert.deepEqual(result.totals, { completedCount: 202, points: 401 });
      assert.equal(result.completions[0].track.name, 'Backend');
    }
  });
});

test('track selection, saved tracks, and activity require a signed-in student', async () => {
  await withServer(async (request) => {
    for (const path of ['/tracks/mine', '/me/progress']) {
      assert.equal((await request(path, { auth: false })).status, 401);
    }
    assert.equal((await request('/tracks/1/select', { auth: false, method: 'POST' })).status, 401);
  });
});
