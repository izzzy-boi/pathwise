const test = require('node:test');
const assert = require('node:assert/strict');
const { callModel } = require('../src/services/llm');

test('calls Gemini generateContent with system and user content', async () => {
  const originalFetch = global.fetch;
  const originalKey = process.env.LLM_API_KEY;
  const originalModel = process.env.LLM_MODEL;
  let request;
  process.env.LLM_API_KEY = 'test-key';
  process.env.LLM_MODEL = 'gemini-test';
  global.fetch = async (url, options) => {
    request = { url, options };
    return {
      ok: true,
      json: async () => ({
        candidates: [{ content: { parts: [
          { text: 'internal thought', thought: true },
          { text: 'first ' },
          { text: 'second' },
        ] } }],
      }),
    };
  };

  try {
    const text = await callModel({ system: 'Rules', user: 'Input', maxTokens: 123 });
    assert.equal(text, 'first second');
    assert.equal(request.url, 'https://generativelanguage.googleapis.com/v1beta/models/gemini-test:generateContent');
    assert.equal(request.options.headers['X-goog-api-key'], 'test-key');
    assert.deepEqual(JSON.parse(request.options.body), {
      systemInstruction: { parts: [{ text: 'Rules' }] },
      contents: [{ role: 'user', parts: [{ text: 'Input' }] }],
      generationConfig: { maxOutputTokens: 123, temperature: 0.2 },
    });
  } finally {
    global.fetch = originalFetch;
    if (originalKey === undefined) delete process.env.LLM_API_KEY;
    else process.env.LLM_API_KEY = originalKey;
    if (originalModel === undefined) delete process.env.LLM_MODEL;
    else process.env.LLM_MODEL = originalModel;
  }
});

test('does not retry non-network Gemini errors', async () => {
  const originalFetch = global.fetch;
  const originalKey = process.env.LLM_API_KEY;
  const originalModel = process.env.LLM_MODEL;
  let calls = 0;
  process.env.LLM_API_KEY = 'test-key';
  process.env.LLM_MODEL = 'gemini-test';
  global.fetch = async () => {
    calls += 1;
    return { ok: false, status: 400 };
  };

  try {
    await assert.rejects(() => callModel({ system: '', user: '' }), /status 400/);
    assert.equal(calls, 1);
  } finally {
    global.fetch = originalFetch;
    if (originalKey === undefined) delete process.env.LLM_API_KEY;
    else process.env.LLM_API_KEY = originalKey;
    if (originalModel === undefined) delete process.env.LLM_MODEL;
    else process.env.LLM_MODEL = originalModel;
  }
});

test('retries temporary Gemini server errors', async () => {
  const originalFetch = global.fetch;
  const originalKey = process.env.LLM_API_KEY;
  const originalModel = process.env.LLM_MODEL;
  let calls = 0;
  process.env.LLM_API_KEY = 'test-key';
  process.env.LLM_MODEL = 'gemini-test';
  global.fetch = async () => {
    calls += 1;
    if (calls === 1) return { ok: false, status: 503 };
    return {
      ok: true,
      json: async () => ({ candidates: [{ content: { parts: [{ text: 'ready' }] } }] }),
    };
  };

  try {
    assert.equal(await callModel({ system: '', user: '' }), 'ready');
    assert.equal(calls, 2);
  } finally {
    global.fetch = originalFetch;
    if (originalKey === undefined) delete process.env.LLM_API_KEY;
    else process.env.LLM_API_KEY = originalKey;
    if (originalModel === undefined) delete process.env.LLM_MODEL;
    else process.env.LLM_MODEL = originalModel;
  }
});
