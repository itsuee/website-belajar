import test from 'node:test';
import assert from 'node:assert/strict';
import {
  classifyModelError,
  computeCooldownMs,
  executeWithModelFailover,
  extractRetryDelayMs,
  FREE_TIER_MODEL_POOL,
  orderCandidatesByHealth,
} from './modelFailover';

test('classifyModelError separates quota_exhausted, server_busy, auth, unsupported, and bad_request', () => {
  assert.equal(
    classifyModelError(new Error('503 UNAVAILABLE high demand')),
    'server_busy'
  );
  assert.equal(
    classifyModelError(Object.assign(new Error('RESOURCE_EXHAUSTED'), { status: 429 })),
    'quota_exhausted'
  );
  assert.equal(
    classifyModelError(Object.assign(new Error('API_KEY_INVALID'), { status: 400 })),
    'auth'
  );
  assert.equal(
    classifyModelError(Object.assign(new Error('NOT_FOUND'), { status: 404 })),
    'model_unsupported'
  );
  assert.equal(
    classifyModelError(Object.assign(new Error('INVALID_ARGUMENT'), { status: 400 })),
    'bad_request'
  );
});

test('extractRetryDelayMs parses retryDelay JSON and human duration strings', () => {
  assert.equal(extractRetryDelayMs(new Error('"retryDelay":"12.5s"')), 12_500);
  assert.equal(extractRetryDelayMs(new Error('Please retry in 1h2m3s.')), 3_723_000);
  assert.equal(extractRetryDelayMs(new Error('random error')), null);
});

test('computeCooldownMs applies long cooldown for daily free-tier quota exhaustion', () => {
  const dailyErr = new Error(
    'GenerateRequestsPerDayPerProjectPerModel-FreeTier "retryDelay":"57162s"'
  );
  const cooldown = computeCooldownMs(dailyErr, 'quota_exhausted', 20_000);
  assert.equal(cooldown, 21_600_000);
});

test('orderCandidatesByHealth puts healthy models ahead of cooling-down models and filters multimodal when needed', () => {
  const now = 100_000;
  const cooldown = {
    'gemini-4-hydrogen': now + 21_600_000,
    'gemini-3.5-flash-lite': now - 5_000, // expired
  };
  const ordered = orderCandidatesByHealth(FREE_TIER_MODEL_POOL, cooldown, now);
  assert.equal(ordered[0].id, 'gemini-3.5-flash-lite');
  assert.equal(ordered[ordered.length - 1].id, 'gemini-4-hydrogen');

  const multimodalOnly = orderCandidatesByHealth(FREE_TIER_MODEL_POOL, cooldown, now, {
    requireMultimodalFile: true,
  });
  assert.equal(
    multimodalOnly.some((c) => c.id.startsWith('gemma-')),
    false
  );
});

test('executeWithModelFailover switches immediately to live fallback when primary hits 429 or 503', async () => {
  const cooldown: Record<string, number> = {};
  const tried: string[] = [];

  const result = await executeWithModelFailover(
    FREE_TIER_MODEL_POOL,
    cooldown,
    async (candidate) => {
      tried.push(candidate.id);
      if (candidate.id === 'gemini-4-hydrogen') {
        throw Object.assign(new Error('GenerateRequestsPerDay RESOURCE_EXHAUSTED'), {
          status: 429,
        });
      }
      if (candidate.id === 'gemini-3.5-flash-lite') {
        throw Object.assign(new Error('UNAVAILABLE high demand'), { status: 503 });
      }
      return { ok: true, model: candidate.id };
    },
    { now: () => 50_000, sleep: async () => {} }
  );

  assert.deepEqual(tried, [
    'gemini-4-hydrogen',
    'gemini-3.5-flash-lite',
    'gemini-3.1-flash-lite',
  ]);
  assert.equal(result.modelUsed, 'gemini-3.1-flash-lite');
  assert.equal(cooldown['gemini-4-hydrogen'], 50_000 + 21_600_000);
});

test('executeWithModelFailover prefers server_busy over an earlier model daily 429 and retries busy models once', async () => {
  const cooldown: Record<string, number> = {};
  let busyAttempts = 0;

  const result = await executeWithModelFailover(
    FREE_TIER_MODEL_POOL.slice(0, 2),
    cooldown,
    async (candidate) => {
      if (candidate.id === 'gemini-4-hydrogen') {
        throw Object.assign(new Error('RESOURCE_EXHAUSTED'), { status: 429 });
      }
      busyAttempts += 1;
      if (busyAttempts === 1) {
        throw Object.assign(new Error('UNAVAILABLE high demand'), { status: 503 });
      }
      return { ok: true };
    },
    { retryBusyDelayMs: 0, sleep: async () => {} }
  );

  assert.equal(result.modelUsed, 'gemini-3.5-flash-lite');
  assert.equal(busyAttempts, 2);

  // If retry also fails with 503, throw 503 rather than 429 from exhausted first model
  const cooldown2: Record<string, number> = {};
  await assert.rejects(
    () =>
      executeWithModelFailover(
        FREE_TIER_MODEL_POOL.slice(0, 2),
        cooldown2,
        async (candidate) => {
          if (candidate.id === 'gemini-4-hydrogen') {
            throw Object.assign(new Error('RESOURCE_EXHAUSTED'), { status: 429 });
          }
          throw Object.assign(new Error('UNAVAILABLE high demand'), { status: 503 });
        },
        { retryBusyDelayMs: 0, sleep: async () => {} }
      ),
    (err: Error & { status?: number }) => {
      assert.equal(err.status, 503);
      return true;
    }
  );
});

test('executeWithModelFailover stops immediately on auth error', async () => {
  const cooldown: Record<string, number> = {};
  const tried: string[] = [];

  await assert.rejects(() =>
    executeWithModelFailover(FREE_TIER_MODEL_POOL, cooldown, async (candidate) => {
      tried.push(candidate.id);
      throw Object.assign(new Error('PERMISSION_DENIED'), { status: 403 });
    })
  );

  assert.deepEqual(tried, ['gemini-4-hydrogen']);
});

test('executeWithModelFailover aborts timed-out attempts and skips quick-retry for timeouts', async () => {
  const cooldown: Record<string, number> = {};
  const attempts: string[] = [];
  let abortedCount = 0;

  const result = await executeWithModelFailover(
    FREE_TIER_MODEL_POOL.slice(0, 2),
    cooldown,
    (candidate, abortSignal) =>
      new Promise((resolve, reject) => {
        attempts.push(candidate.id);
        if (candidate.id === 'gemini-4-hydrogen') {
          abortSignal.addEventListener('abort', () => {
            abortedCount += 1;
            reject(new Error('aborted'));
          });
          return;
        }
        resolve({ ok: true });
      }),
    { attemptTimeoutMs: 25, retryBusyDelayMs: 0, sleep: async () => {} }
  );

  assert.equal(result.modelUsed, 'gemini-3.5-flash-lite');
  assert.equal(abortedCount, 1);
  assert.deepEqual(attempts, ['gemini-4-hydrogen', 'gemini-3.5-flash-lite']);
});
