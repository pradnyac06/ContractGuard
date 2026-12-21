import assert from 'node:assert/strict';
import test from 'node:test';
import request from 'supertest';
import { createApp } from '../app.js';

test('health endpoint reports disconnected database with HTTP 503', async () => {
  const app = createApp({ connection: { readyState: 0 } });
  const response = await request(app).get('/api/health');

  assert.equal(response.status, 503);
  assert.deepEqual(response.body, {
    error: {
      code: 'DATABASE_UNAVAILABLE',
      message: 'The database is not connected. Check MongoDB and retry.',
    },
  });
});

test('malformed JSON is rejected with a safe client error', async () => {
  const app = createApp({ connection: { readyState: 0 } });
  const response = await request(app)
    .post('/api/apis')
    .set('Content-Type', 'application/json')
    .send('{"name":');

  assert.equal(response.status, 400);
  assert.deepEqual(response.body, {
    error: {
      code: 'INVALID_JSON',
      message: 'Request body must contain valid JSON.',
    },
  });
});
