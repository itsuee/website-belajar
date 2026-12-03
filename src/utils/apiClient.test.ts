import test from 'node:test';
import assert from 'node:assert/strict';
import { postStudyApi } from './apiClient';

test('postStudyApi handles HTML error pages gracefully without JSON syntax crash', async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = (async () =>
    new Response('<!doctype html><html><body>Warmup</body></html>', {
      status: 503,
      headers: { 'Content-Type': 'text/html' },
    })) as typeof fetch;

  try {
    await assert.rejects(
      () => postStudyApi('/api/study/generate', { topic: 'Nilai Pancasila' }),
      (err: Error) => {
        assert.ok(!err.message.includes('Unexpected token'));
        assert.ok(err.message.includes('Server AI sedang sibuk'));
        return true;
      }
    );
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('postStudyApi extracts Indonesian server error JSON message cleanly', async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = (async () =>
    new Response(
      JSON.stringify({
        error: 'Server AI lagi ramai sebentar karena banyak yang akses.',
      }),
      {
        status: 500,
        headers: { 'Content-Type': 'application/json' },
      }
    )) as typeof fetch;

  try {
    await assert.rejects(
      () => postStudyApi('/api/study/generate', { topic: 'Nilai Pancasila' }),
      (err: Error) => {
        assert.equal(
          err.message,
          'Server AI lagi ramai sebentar karena banyak yang akses.'
        );
        return true;
      }
    );
  } finally {
    globalThis.fetch = originalFetch;
  }
});
