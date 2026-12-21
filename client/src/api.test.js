import assert from 'node:assert/strict';
import test from 'node:test';
import { api } from './api.js';

test('API client reports a useful message when the server cannot be reached', async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => {
    throw new TypeError('connection refused');
  };
  try {
    await assert.rejects(
      api.listApis(),
      { message: 'Could not reach the server. Check your connection and retry.' },
    );
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('API client preserves safe HTTP error details for form feedback', async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => new Response(JSON.stringify({
    error: { code: 'INVALID_COMPARISON', message: 'Versions must be different.' },
  }), {
    status: 422,
    headers: { 'Content-Type': 'application/json' },
  });
  try {
    await assert.rejects(api.listApis(), (error) => {
      assert.equal(error.status, 422);
      assert.equal(error.code, 'INVALID_COMPARISON');
      assert.equal(error.message, 'Versions must be different.');
      return true;
    });
  } finally {
    globalThis.fetch = originalFetch;
  }
});
