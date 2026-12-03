export interface ModelCandidate {
  id: string;
  supportsThinkingLow: boolean;
  supportsMultimodalFile: boolean;
}

export const FREE_TIER_MODEL_POOL: ModelCandidate[] = [
  { id: 'gemini-4-hydrogen', supportsThinkingLow: true, supportsMultimodalFile: true },
  { id: 'gemini-3.5-flash-lite', supportsThinkingLow: false, supportsMultimodalFile: true },
  { id: 'gemini-3.1-flash-lite', supportsThinkingLow: false, supportsMultimodalFile: true },
  { id: 'gemini-3.8-flash', supportsThinkingLow: false, supportsMultimodalFile: true },
  { id: 'gemini-3.7-flash', supportsThinkingLow: false, supportsMultimodalFile: true },
  { id: 'gemini-3.6-flash', supportsThinkingLow: false, supportsMultimodalFile: true },
  { id: 'gemini-3.5-flash', supportsThinkingLow: false, supportsMultimodalFile: true },
  { id: 'gemma-4-31b-it', supportsThinkingLow: false, supportsMultimodalFile: false },
  { id: 'gemma-4-26b-a4b-it', supportsThinkingLow: false, supportsMultimodalFile: false },
];

export type FailureKind =
  | 'auth'
  | 'bad_request'
  | 'quota_exhausted'
  | 'server_busy'
  | 'model_unsupported'
  | 'unknown';

export function extractRetryDelayMs(err: unknown): number | null {
  const raw = err instanceof Error ? err.message : String(err);
  const jsonDelayMatch = raw.match(/"retryDelay"\s*:\s*"(\d+(?:\.\d+)?)s"/i);
  if (jsonDelayMatch) {
    return Math.ceil(Number(jsonDelayMatch[1]) * 1000);
  }
  const textDelayMatch = raw.match(/retry in\s+(?:(\d+)h)?(?:(\d+)m)?(\d+(?:\.\d+)?)s/i);
  if (textDelayMatch) {
    const hours = Number(textDelayMatch[1] ?? 0);
    const mins = Number(textDelayMatch[2] ?? 0);
    const secs = Number(textDelayMatch[3] ?? 0);
    return Math.ceil((hours * 3600 + mins * 60 + secs) * 1000);
  }
  return null;
}

export function classifyModelError(err: unknown): FailureKind {
  const raw = err instanceof Error ? err.message : String(err);
  const errStatus =
    typeof err === 'object' &&
    err !== null &&
    'status' in err &&
    typeof (err as { status?: unknown }).status === 'number'
      ? (err as { status: number }).status
      : undefined;

  if (
    raw.includes('API_KEY_INVALID') ||
    raw.includes('API key not valid') ||
    raw.includes('PERMISSION_DENIED') ||
    raw.includes('ACCESS_TOKEN_SCOPE_INSUFFICIENT') ||
    errStatus === 401 ||
    errStatus === 403
  ) {
    return 'auth';
  }

  if (
    errStatus === 429 ||
    raw.includes('RESOURCE_EXHAUSTED') ||
    raw.includes('"code":429') ||
    raw.includes('quota')
  ) {
    return 'quota_exhausted';
  }

  if (
    errStatus === 503 ||
    errStatus === 504 ||
    raw.includes('UNAVAILABLE') ||
    raw.includes('high demand') ||
    raw.includes('MODEL_TIMEOUT') ||
    raw.includes('"code":503')
  ) {
    return 'server_busy';
  }

  if (errStatus === 404 || raw.includes('NOT_FOUND')) {
    return 'model_unsupported';
  }

  if (errStatus === 400 || raw.includes('INVALID_ARGUMENT')) {
    return 'bad_request';
  }

  return 'unknown';
}

export function computeCooldownMs(
  err: unknown,
  kind: FailureKind,
  baseCooldownMs: number
): number {
  if (kind === 'model_unsupported') {
    return Math.max(baseCooldownMs * 24, 600_000);
  }
  if (kind === 'quota_exhausted') {
    const raw = err instanceof Error ? err.message : String(err);
    const parsedDelay = extractRetryDelayMs(err);
    const isDailyQuota =
      raw.includes('PerDay') || (parsedDelay !== null && parsedDelay >= 300_000);
    if (isDailyQuota) {
      return Math.min(parsedDelay ?? 21_600_000, 21_600_000);
    }
    return Math.min(Math.max(parsedDelay ?? 45_000, 30_000), 120_000);
  }
  if (kind === 'server_busy') {
    return baseCooldownMs;
  }
  return baseCooldownMs;
}

export function orderCandidatesByHealth(
  candidates: ModelCandidate[],
  cooldownUntil: Record<string, number>,
  nowMs: number = Date.now(),
  options: { requireMultimodalFile?: boolean } = {}
): ModelCandidate[] {
  const eligible = options.requireMultimodalFile
    ? candidates.filter((c) => c.supportsMultimodalFile)
    : candidates;

  const healthy: ModelCandidate[] = [];
  const coolingDown: ModelCandidate[] = [];

  for (const candidate of eligible) {
    const until = cooldownUntil[candidate.id] ?? 0;
    if (until <= nowMs) {
      healthy.push(candidate);
    } else {
      coolingDown.push(candidate);
    }
  }

  // Try healthy models first, then cooling-down models sorted by earliest expiry
  coolingDown.sort(
    (a, b) => (cooldownUntil[a.id] ?? 0) - (cooldownUntil[b.id] ?? 0)
  );
  return [...healthy, ...coolingDown];
}

export interface FailoverResult<T> {
  value: T;
  modelUsed: string;
}

function withAttemptTimeout<T>(
  run: (abortSignal: AbortSignal) => Promise<T>,
  timeoutMs: number
): Promise<T> {
  const controller = new AbortController();
  if (!timeoutMs || timeoutMs <= 0) {
    return run(controller.signal);
  }
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => {
      controller.abort();
      reject(new Error('MODEL_TIMEOUT: UNAVAILABLE'));
    }, timeoutMs);
    run(controller.signal).then(
      (val) => {
        clearTimeout(timer);
        resolve(val);
      },
      (err) => {
        clearTimeout(timer);
        reject(err);
      }
    );
  });
}

function isTimeoutError(err: unknown): boolean {
  const raw = err instanceof Error ? err.message : String(err);
  return raw.includes('MODEL_TIMEOUT') || raw.includes('AbortError');
}

export async function executeWithModelFailover<T>(
  candidates: ModelCandidate[],
  cooldownUntil: Record<string, number>,
  invoke: (candidate: ModelCandidate, abortSignal: AbortSignal) => Promise<T>,
  options: {
    cooldownMs?: number;
    attemptTimeoutMs?: number;
    totalBudgetMs?: number;
    requireMultimodalFile?: boolean;
    retryBusyDelayMs?: number;
    now?: () => number;
    sleep?: (ms: number) => Promise<void>;
    onSwitch?: (failedModel: string, kind: FailureKind, err: unknown) => void;
  } = {}
): Promise<FailoverResult<T>> {
  const baseCooldownMs = options.cooldownMs ?? 20_000;
  const attemptTimeoutMs = options.attemptTimeoutMs ?? 32_000;
  const totalBudgetMs = options.totalBudgetMs ?? 85_000;
  const retryBusyDelayMs = options.retryBusyDelayMs ?? 600;
  const nowFn = options.now ?? (() => Date.now());
  const sleepFn =
    options.sleep ??
    ((ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms)));

  const startMs = nowFn();
  const ordered = orderCandidatesByHealth(candidates, cooldownUntil, startMs, {
    requireMultimodalFile: options.requireMultimodalFile,
  });

  let lastError: unknown;
  let preferredBusyError: unknown;
  let preferredQuotaError: unknown;
  const busyRetryCandidates: ModelCandidate[] = [];

  for (const candidate of ordered) {
    if (nowFn() - startMs >= totalBudgetMs && (preferredBusyError || preferredQuotaError)) {
      break;
    }

    try {
      const value = await withAttemptTimeout(
        (abortSignal) => invoke(candidate, abortSignal),
        attemptTimeoutMs
      );
      delete cooldownUntil[candidate.id];
      return { value, modelUsed: candidate.id };
    } catch (err) {
      lastError = err;
      const kind = classifyModelError(err);
      options.onSwitch?.(candidate.id, kind, err);

      if (kind === 'auth' || kind === 'bad_request') {
        throw err;
      }

      if (kind === 'server_busy') {
        cooldownUntil[candidate.id] =
          nowFn() + computeCooldownMs(err, kind, baseCooldownMs);
        if (!isTimeoutError(err)) {
          busyRetryCandidates.push(candidate);
        }
        if (!preferredBusyError) {
          preferredBusyError = err;
        }
      } else if (kind === 'quota_exhausted') {
        cooldownUntil[candidate.id] =
          nowFn() + computeCooldownMs(err, kind, baseCooldownMs);
        if (!preferredQuotaError) {
          preferredQuotaError = err;
        }
      } else if (kind === 'model_unsupported') {
        cooldownUntil[candidate.id] =
          nowFn() + computeCooldownMs(err, kind, baseCooldownMs);
      }
    }
  }

  // If at least one model only had transient 503 high demand (not timeout or daily quota)
  // and we still have budget left, give the top 2 busy models one quick retry after a brief pause.
  if (busyRetryCandidates.length > 0 && nowFn() - startMs < totalBudgetMs - 5_000) {
    if (retryBusyDelayMs > 0) {
      await sleepFn(retryBusyDelayMs);
    }
    for (const candidate of busyRetryCandidates.slice(0, 2)) {
      if (nowFn() - startMs >= totalBudgetMs) {
        break;
      }
      try {
        const value = await withAttemptTimeout(
          (abortSignal) => invoke(candidate, abortSignal),
          attemptTimeoutMs
        );
        delete cooldownUntil[candidate.id];
        return { value, modelUsed: candidate.id };
      } catch (err) {
        lastError = err;
        const kind = classifyModelError(err);
        options.onSwitch?.(candidate.id, kind, err);
        if (kind === 'auth' || kind === 'bad_request') {
          throw err;
        }
      }
    }
  }

  // Prefer server_busy (503) if any live model had capacity but was temporarily busy,
  // so an earlier model's daily 429 doesn't mislead the user when other models exist.
  throw preferredBusyError ?? preferredQuotaError ?? lastError;
}
