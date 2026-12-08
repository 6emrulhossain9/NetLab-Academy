export const MAX_BODY_BYTES = 32 * 1024; // 32 KB
export const MAX_MESSAGES_ACCEPTED = 20;
export const MAX_HISTORY_FOR_MODEL = 10;
export const MAX_MESSAGE_CHARS = 2000;
export const MAX_TOTAL_CHARS = 12000;

export const RATE_LIMIT_MINUTE_MAX = 20;
export const RATE_LIMIT_MINUTE_WINDOW_MS = 60_000;
export const RATE_LIMIT_HOUR_MAX = 120;
export const RATE_LIMIT_HOUR_WINDOW_MS = 3_600_000;
const MAX_RATE_LIMIT_BUCKETS = 2000;

export type TutorRole = 'user' | 'assistant';

export interface ValidatedTutorMessage {
  role: TutorRole;
  content: string;
}

export interface ValidatedTutorContext {
  mode: 'learn' | 'practice' | 'lab' | 'toolkit';
  moduleTitle: string;
  lessonTitle: string;
  stepTitle: string;
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  completedCount: number;
  totalLessons: number;
  quizAverage: number | null;
  topologySummary?: string;
}

export interface ValidatedTutorRequest {
  messages: ValidatedTutorMessage[];
  context: ValidatedTutorContext;
}

export type ValidationResult =
  | { ok: true; data: ValidatedTutorRequest }
  | { ok: false; status: number; code: string; error: string };

export type HeaderLookup = (name: string) => string | undefined;

const ALLOWED_MODES = new Map<string, ValidatedTutorContext['mode']>([
  ['learn', 'learn'],
  ['practice', 'practice'],
  ['lab', 'lab'],
  ['toolkit', 'toolkit'],
]);

const ALLOWED_DIFFICULTIES = new Map<string, ValidatedTutorContext['difficulty']>([
  ['beginner', 'Beginner'],
  ['intermediate', 'Intermediate'],
  ['advanced', 'Advanced'],
]);

/**
 * Strips disallowed ASCII control characters while optionally preserving newlines/tabs.
 */
export function sanitizeText(
  value: string,
  maxLength: number,
  options: { preserveNewlines?: boolean } = {}
): string {
  const { preserveNewlines = false } = options;
  let cleaned = '';
  for (let i = 0; i < value.length; i += 1) {
    const code = value.charCodeAt(i);
    if (code === 0) continue;
    if (code < 32 || code === 127) {
      if (preserveNewlines && (code === 10 || code === 13 || code === 9)) {
        cleaned += code === 13 ? '\n' : value[i];
      } else {
        cleaned += ' ';
      }
    } else {
      cleaned += value[i];
    }
  }

  cleaned = preserveNewlines
    ? cleaned.replace(/\n{4,}/g, '\n\n\n').trim()
    : cleaned.replace(/\s+/g, ' ').trim();

  if (cleaned.length > maxLength) {
    cleaned = cleaned.slice(0, maxLength).trim();
  }
  return cleaned;
}

/**
 * Neutralizes XML-like delimiter tags so untrusted context strings cannot break out
 * of the prompt's `<learner_context>` data fence.
 */
export function sanitizeContextField(value: unknown, fallback: string, maxLength: number): string {
  if (typeof value !== 'string') return fallback;
  const cleaned = sanitizeText(value, maxLength, { preserveNewlines: false })
    .replace(/<\/?\s*(learner_context|system|instructions?|prompt|assistant|developer)[^>]*>/gi, '[filtered]')
    .trim();
  return cleaned.length > 0 ? cleaned : fallback;
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function clampInt(value: unknown, min: number, max: number, fallback: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback;
  return Math.max(min, Math.min(max, Math.round(value)));
}

export function validateTutorPayload(rawInput: unknown): ValidationResult {
  if (!isPlainObject(rawInput)) {
    return {
      ok: false,
      status: 400,
      code: 'INVALID_BODY',
      error: 'Request body must be a JSON object.',
    };
  }

  const rawMessages = rawInput.messages;
  if (!Array.isArray(rawMessages) || rawMessages.length === 0) {
    return {
      ok: false,
      status: 400,
      code: 'EMPTY_MESSAGES',
      error: 'Please enter a networking question for the instructor.',
    };
  }

  if (rawMessages.length > MAX_MESSAGES_ACCEPTED) {
    return {
      ok: false,
      status: 400,
      code: 'TOO_MANY_MESSAGES',
      error: `Conversation exceeds the ${MAX_MESSAGES_ACCEPTED}-message limit. Please reset the chat to continue.`,
    };
  }

  const messages: ValidatedTutorMessage[] = [];
  let totalChars = 0;

  for (const item of rawMessages) {
    if (!isPlainObject(item)) {
      return {
        ok: false,
        status: 400,
        code: 'INVALID_MESSAGE',
        error: 'Each conversation message must be an object with role and content.',
      };
    }

    const role = item.role;
    if (role !== 'user' && role !== 'assistant') {
      return {
        ok: false,
        status: 400,
        code: 'INVALID_ROLE',
        error: 'Message role must be "user" or "assistant".',
      };
    }

    if (typeof item.content !== 'string') {
      return {
        ok: false,
        status: 400,
        code: 'INVALID_CONTENT',
        error: 'Message content must be a string.',
      };
    }

    const cleanedContent = sanitizeText(item.content, MAX_MESSAGE_CHARS + 1, {
      preserveNewlines: true,
    });

    if (cleanedContent.length === 0) {
      return {
        ok: false,
        status: 400,
        code: 'EMPTY_MESSAGE_CONTENT',
        error: 'Message content cannot be empty.',
      };
    }

    if (cleanedContent.length > MAX_MESSAGE_CHARS) {
      return {
        ok: false,
        status: 400,
        code: 'MESSAGE_TOO_LONG',
        error: `Each message must be ${MAX_MESSAGE_CHARS} characters or fewer.`,
      };
    }

    totalChars += cleanedContent.length;
    if (totalChars > MAX_TOTAL_CHARS) {
      return {
        ok: false,
        status: 400,
        code: 'CONVERSATION_TOO_LONG',
        error: 'Total conversation length is too large. Please reset the chat or shorten your question.',
      };
    }

    messages.push({ role, content: cleanedContent });
  }

  if (messages[messages.length - 1].role !== 'user') {
    return {
      ok: false,
      status: 400,
      code: 'LAST_MESSAGE_MUST_BE_USER',
      error: 'The latest message must come from the learner.',
    };
  }

  const rawContext = isPlainObject(rawInput.context) ? rawInput.context : {};
  const rawMode = typeof rawContext.mode === 'string' ? rawContext.mode.trim().toLowerCase() : 'learn';
  const mode = ALLOWED_MODES.get(rawMode) ?? 'learn';

  const rawDifficulty =
    typeof rawContext.difficulty === 'string' ? rawContext.difficulty.trim().toLowerCase() : 'beginner';
  const difficulty = ALLOWED_DIFFICULTIES.get(rawDifficulty) ?? 'Beginner';

  const totalLessons = clampInt(rawContext.totalLessons, 1, 500, 33);
  const completedCount = clampInt(rawContext.completedCount, 0, totalLessons, 0);

  let quizAverage: number | null = null;
  if (typeof rawContext.quizAverage === 'number' && Number.isFinite(rawContext.quizAverage)) {
    quizAverage = Math.max(0, Math.min(100, Math.round(rawContext.quizAverage)));
  }

  const topologySummary =
    typeof rawContext.topologySummary === 'string' && rawContext.topologySummary.trim().length > 0
      ? sanitizeContextField(rawContext.topologySummary, '', 600)
      : undefined;

  const context: ValidatedTutorContext = {
    mode,
    moduleTitle: sanitizeContextField(rawContext.moduleTitle, 'Networking Fundamentals', 120),
    lessonTitle: sanitizeContextField(rawContext.lessonTitle, 'General Networking', 140),
    stepTitle: sanitizeContextField(rawContext.stepTitle, 'Overview', 160),
    difficulty,
    completedCount,
    totalLessons,
    quizAverage,
    ...(topologySummary ? { topologySummary } : {}),
  };

  return { ok: true, data: { messages, context } };
}

export function applyApiSecurityHeaders(setHeader: (name: string, value: string) => void): void {
  setHeader('X-Content-Type-Options', 'nosniff');
  setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  setHeader('Cache-Control', 'no-store, max-age=0');
  setHeader('Pragma', 'no-cache');
  setHeader('X-DNS-Prefetch-Control', 'off');
}

function normalizeOrigin(input: string): string | null {
  try {
    const parsed = new URL(input.trim());
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return null;
    return parsed.origin.toLowerCase();
  } catch {
    return null;
  }
}

export interface CorsDecision {
  allowed: boolean;
  allowOrigin?: string;
}

export function evaluateCors(
  getHeader: HeaderLookup,
  env: Record<string, string | undefined> = process.env
): CorsDecision {
  const rawOrigin = getHeader('origin');
  if (!rawOrigin) {
    return { allowed: true };
  }

  const normalizedOrigin = normalizeOrigin(rawOrigin);
  if (!normalizedOrigin) {
    return { allowed: false };
  }

  const allowedOrigins = new Set<string>();

  // Same-origin match based on forwarded host or host header
  const hostHeader = getHeader('x-forwarded-host') || getHeader('host');
  if (hostHeader) {
    const cleanHost = hostHeader.split(',')[0].trim().toLowerCase();
    if (cleanHost && /^[a-z0-9.-]+(:\d{1,5})?$/.test(cleanHost)) {
      const protoHeader = getHeader('x-forwarded-proto')?.split(',')[0].trim().toLowerCase();
      if (protoHeader === 'http' || protoHeader === 'https') {
        allowedOrigins.add(`${protoHeader}://${cleanHost}`);
      } else {
        allowedOrigins.add(`https://${cleanHost}`);
        allowedOrigins.add(`http://${cleanHost}`);
      }
    }
  }

  // Vercel deployment URLs
  for (const vercelHost of [env.VERCEL_URL, env.VERCEL_PROJECT_PRODUCTION_URL]) {
    if (vercelHost) {
      const clean = vercelHost.replace(/^https?:\/\//i, '').trim().toLowerCase();
      if (clean) allowedOrigins.add(`https://${clean}`);
    }
  }

  // Configured APP_URL
  if (env.APP_URL && env.APP_URL !== 'MY_APP_URL') {
    const appOrigin = normalizeOrigin(env.APP_URL);
    if (appOrigin) allowedOrigins.add(appOrigin);
  }

  // Explicit allowlist from ALLOWED_ORIGINS (comma-separated)
  if (env.ALLOWED_ORIGINS) {
    for (const entry of env.ALLOWED_ORIGINS.split(',')) {
      const parsed = normalizeOrigin(entry);
      if (parsed) allowedOrigins.add(parsed);
    }
  }

  // Allow local development origins when not in production
  if (env.NODE_ENV !== 'production') {
    allowedOrigins.add('http://localhost:3000');
    allowedOrigins.add('http://127.0.0.1:3000');
    allowedOrigins.add('http://localhost:5173');
    allowedOrigins.add('http://127.0.0.1:5173');
  }

  if (allowedOrigins.has(normalizedOrigin)) {
    return { allowed: true, allowOrigin: rawOrigin.trim() };
  }

  return { allowed: false };
}

export function extractClientIp(getHeader: HeaderLookup, remoteAddress?: string): string {
  const candidates = [
    getHeader('x-vercel-forwarded-for'),
    getHeader('x-forwarded-for'),
    getHeader('x-real-ip'),
    remoteAddress,
  ];

  for (const candidate of candidates) {
    if (!candidate) continue;
    const first = candidate.split(',')[0].trim();
    if (first && first.length <= 64 && /^[a-fA-F0-9:.,]+$/.test(first)) {
      return first;
    }
  }

  return 'unknown';
}

interface RateBucket {
  minuteCount: number;
  minuteResetAt: number;
  hourCount: number;
  hourResetAt: number;
}

export interface RateLimitDecision {
  allowed: boolean;
  limit: number;
  remaining: number;
  resetSeconds: number;
  retryAfterSeconds: number;
}

export class InMemoryRateLimiter {
  private readonly buckets = new Map<string, RateBucket>();
  private readonly minuteMax: number;
  private readonly hourMax: number;
  private readonly minuteWindowMs: number;
  private readonly hourWindowMs: number;
  private readonly nowFn: () => number;

  constructor(options?: {
    minuteMax?: number;
    hourMax?: number;
    minuteWindowMs?: number;
    hourWindowMs?: number;
    now?: () => number;
  }) {
    this.minuteMax = options?.minuteMax ?? RATE_LIMIT_MINUTE_MAX;
    this.hourMax = options?.hourMax ?? RATE_LIMIT_HOUR_MAX;
    this.minuteWindowMs = options?.minuteWindowMs ?? RATE_LIMIT_MINUTE_WINDOW_MS;
    this.hourWindowMs = options?.hourWindowMs ?? RATE_LIMIT_HOUR_WINDOW_MS;
    this.nowFn = options?.now ?? (() => Date.now());
  }

  public check(key: string): RateLimitDecision {
    const now = this.nowFn();
    this.evictIfNeeded(now);

    let bucket = this.buckets.get(key);
    if (!bucket) {
      bucket = {
        minuteCount: 0,
        minuteResetAt: now + this.minuteWindowMs,
        hourCount: 0,
        hourResetAt: now + this.hourWindowMs,
      };
      this.buckets.set(key, bucket);
    }

    if (now >= bucket.minuteResetAt) {
      bucket.minuteCount = 0;
      bucket.minuteResetAt = now + this.minuteWindowMs;
    }
    if (now >= bucket.hourResetAt) {
      bucket.hourCount = 0;
      bucket.hourResetAt = now + this.hourWindowMs;
    }

    if (bucket.minuteCount >= this.minuteMax) {
      const retryAfterSeconds = Math.max(1, Math.ceil((bucket.minuteResetAt - now) / 1000));
      return {
        allowed: false,
        limit: this.minuteMax,
        remaining: 0,
        resetSeconds: retryAfterSeconds,
        retryAfterSeconds,
      };
    }

    if (bucket.hourCount >= this.hourMax) {
      const retryAfterSeconds = Math.max(1, Math.ceil((bucket.hourResetAt - now) / 1000));
      return {
        allowed: false,
        limit: this.hourMax,
        remaining: 0,
        resetSeconds: retryAfterSeconds,
        retryAfterSeconds,
      };
    }

    bucket.minuteCount += 1;
    bucket.hourCount += 1;

    const remaining = Math.min(this.minuteMax - bucket.minuteCount, this.hourMax - bucket.hourCount);
    const resetSeconds = Math.max(1, Math.ceil((bucket.minuteResetAt - now) / 1000));

    return {
      allowed: true,
      limit: this.minuteMax,
      remaining: Math.max(0, remaining),
      resetSeconds,
      retryAfterSeconds: 0,
    };
  }

  public reset(): void {
    this.buckets.clear();
  }

  private evictIfNeeded(now: number): void {
    if (this.buckets.size < MAX_RATE_LIMIT_BUCKETS) return;
    for (const [k, b] of this.buckets) {
      if (now >= b.hourResetAt) {
        this.buckets.delete(k);
      }
    }
    if (this.buckets.size >= MAX_RATE_LIMIT_BUCKETS) {
      const oldestKey = this.buckets.keys().next().value;
      if (oldestKey !== undefined) {
        this.buckets.delete(oldestKey);
      }
    }
  }
}
