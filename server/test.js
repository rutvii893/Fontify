import test from 'node:test';
import assert from 'node:assert/strict';
import { app, callGemini } from './index.js';

let server;
let baseUrl;

test.before(async () => {
  await new Promise((resolve) => {
    server = app.listen(0, () => {
      const { port } = server.address();
      baseUrl = `http://127.0.0.1:${port}`;
      resolve();
    });
  });
});

test.after(async () => {
  await new Promise((resolve) => server.close(resolve));
});

test('GET /api/health returns ok and aiConfigured boolean', async () => {
  const res = await fetch(`${baseUrl}/api/health`);
  assert.equal(res.status, 200);
  const body = await res.json();
  assert.equal(body.ok, true);
  assert.equal(typeof body.aiConfigured, 'boolean');
});

test('POST /api/ai/generate-font rejects empty prompt with 400', async () => {
  const res = await fetch(`${baseUrl}/api/ai/generate-font`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ prompt: '   ', chars: ['A'] }),
  });
  assert.equal(res.status, 400);
  const body = await res.json();
  assert.equal(body.ok, false);
});

test('POST /api/ai/regenerate-glyph rejects missing char with 400', async () => {
  const res = await fetch(`${baseUrl}/api/ai/regenerate-glyph`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ prompt: 'playful rounded font' }),
  });
  assert.equal(res.status, 400);
  const body = await res.json();
  assert.equal(body.ok, false);
});

test('callGemini succeeds on first attempt', async () => {
  let calls = 0;
  const mockFetch = async () => {
    calls++;
    return {
      ok: true,
      status: 200,
      json: async () => ({
        candidates: [{ content: { parts: [{ text: JSON.stringify({ glyphs: { A: { strokes: [] } } }) }] } }],
      }),
    };
  };

  const result = await callGemini('test', {
    fetchImpl: mockFetch,
    sleepImpl: async () => {},
    apiKey: 'mock-key',
  });
  assert.equal(calls, 1);
  assert.ok(result.glyphs.A);
});

test('callGemini retries 503 and succeeds on second attempt', async () => {
  let calls = 0;
  const mockFetch = async () => {
    calls++;
    if (calls === 1) {
      return { ok: false, status: 503, headers: new Headers() };
    }
    return {
      ok: true,
      status: 200,
      json: async () => ({
        candidates: [{ content: { parts: [{ text: JSON.stringify({ glyphs: { B: { strokes: [] } } }) }] } }],
      }),
    };
  };

  const result = await callGemini('test', {
    fetchImpl: mockFetch,
    sleepImpl: async () => {},
    apiKey: 'mock-key',
  });
  assert.equal(calls, 2);
  assert.ok(result.glyphs.B);
});

test('callGemini retries 429 and respects Retry-After', async () => {
  let calls = 0;
  const delays = [];
  const mockFetch = async () => {
    calls++;
    if (calls === 1) {
      return { ok: false, status: 429, headers: new Headers({ 'retry-after': '2' }) };
    }
    return {
      ok: true,
      status: 200,
      json: async () => ({
        candidates: [{ content: { parts: [{ text: JSON.stringify({ glyphs: { C: { strokes: [] } } }) }] } }],
      }),
    };
  };

  await callGemini('test', {
    fetchImpl: mockFetch,
    sleepImpl: async (ms) => delays.push(ms),
    apiKey: 'mock-key',
  });
  assert.equal(calls, 2);
  assert.equal(delays[0], 2000);
});

test('callGemini exhausts max 3 attempts on repeated 503', async () => {
  let calls = 0;
  const mockFetch = async () => {
    calls++;
    return { ok: false, status: 503, headers: new Headers() };
  };

  await assert.rejects(
    () =>
      callGemini('test', {
        fetchImpl: mockFetch,
        sleepImpl: async () => {},
        apiKey: 'mock-key',
      }),
    (err) => err.status === 503
  );
  assert.equal(calls, 3);
});

test('callGemini does NOT retry 401/403 invalid API key', async () => {
  let calls = 0;
  const mockFetch = async () => {
    calls++;
    return { ok: false, status: 401, headers: new Headers() };
  };

  await assert.rejects(
    () =>
      callGemini('test', {
        fetchImpl: mockFetch,
        sleepImpl: async () => {},
        apiKey: 'bad-key',
      }),
    (err) => err.status === 401
  );
  assert.equal(calls, 1);
});
