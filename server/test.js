import test from 'node:test';
import assert from 'node:assert/strict';
import { app } from './index.js';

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
