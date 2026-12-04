process.env.JWT_SECRET = process.env.JWT_SECRET || 'steps-proof-test-secret';

const test = require('node:test');
const assert = require('node:assert/strict');
const jwt = require('jsonwebtoken');
const app = require('../src/app');
const prisma = require('../src/db');
const { validateProof } = require('../src/services/progress');

function withMock(methodName, mock, action) {
  const target = methodName.split('.');
  const original = target.reduce((object, key) => object[key], prisma);
  let owner = prisma;
  for (let index = 0; index < target.length - 1; index += 1) owner = owner[target[index]];
  owner[target[target.length - 1]] = mock;
  return Promise.resolve(action()).finally(() => {
    owner[target[target.length - 1]] = original;
  });
}

async function startServer() {
  return new Promise((resolve) => {
    const server = app.listen(0, '127.0.0.1', () => {
      resolve({ server, baseUrl: `http://127.0.0.1:${server.address().port}` });
    });
  });
}

test('proof rules validate every resource type', () => {
  assert.equal(validateProof('VIDEO', 'a'.repeat(19)).valid, false);
  assert.equal(validateProof('ARTICLE', 'I learned the full HTTP lifecycle').valid, true);
  assert.equal(validateProof('TASK', 'https://github.com/example/repo').valid, true);
  assert.equal(validateProof('TASK', 'a'.repeat(29)).valid, false);
  assert.equal(validateProof('PROJECT', 'javascript:alert(1)').valid, false);
  assert.equal(validateProof('PROJECT', 'https://github.com/example/repo').valid, true);
  assert.equal(validateProof('PROJECT', 'http://example.com/demo').valid, true);
  assert.equal(validateProof('TASK', 'a'.repeat(30)).valid, true);
});

test('proof rejects javascript and other non-http URLs', () => {
  assert.equal(validateProof('PROJECT', 'javascript:alert(1)').error.includes('valid'), true);
  assert.equal(validateProof('PROJECT', 'data:text/plain,hello').valid, false);
  assert.equal(validateProof('PROJECT', 'file:///tmp/index.html').valid, false);
});

test('unauthenticated requests return 401', async () => {
  const { server, baseUrl } = await startServer();
  try {
    const response = await fetch(`${baseUrl}/tracks/1/steps`);
    assert.equal(response.status, 401);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});

test('wrong-track or missing resource returns 404', async () => {
  const { server, baseUrl } = await startServer();
  const token = jwt.sign({ sub: 'student-1', role: 'STUDENT' }, process.env.JWT_SECRET);
  try {
    await withMock('resource.findFirst', async () => null, async () => {
      const response = await fetch(`${baseUrl}/tracks/1/steps/99/complete`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ proof: 'https://github.com/example/repo' }),
      });
      assert.equal(response.status, 404);
      assert.equal((await response.json()).error, 'Step not found.');
    });
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});

test('duplicate completion returns 409 from precheck and Prisma P2002', async () => {
  const { server, baseUrl } = await startServer();
  const token = jwt.sign({ sub: 'student-1', role: 'STUDENT' }, process.env.JWT_SECRET);
  try {
    await withMock('resource.findFirst', async () => ({
      id: 11, trackId: 2, type: 'PROJECT', isActive: true,
    }), async () => {
      await withMock('progress.findUnique', async () => ({ id: 'existing' }), async () => {
        const response = await fetch(`${baseUrl}/tracks/2/steps/11/complete`, {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
          body: JSON.stringify({ proof: 'https://github.com/example/repo' }),
        });
        assert.equal(response.status, 409);
      });
    });

    await withMock('resource.findFirst', async () => ({
      id: 11, trackId: 2, type: 'PROJECT', isActive: true,
    }), async () => {
      await withMock('progress.findUnique', async () => null, async () => {
        await withMock('progress.create', async () => {
          const error = new Error('duplicate');
          error.code = 'P2002';
          throw error;
        }, async () => {
          const response = await fetch(`${baseUrl}/tracks/2/steps/11/complete`, {
            method: 'POST',
            headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
            body: JSON.stringify({ proof: 'https://github.com/example/repo' }),
          });
          assert.equal(response.status, 409);
        });
      });
    });
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});
