import {
  applyApiSecurityHeaders,
  evaluateCors,
  extractClientIp,
  HeaderLookup,
  InMemoryRateLimiter,
  MAX_BODY_BYTES,
  validateTutorPayload,
} from './security.js';
import {
  executeTutorRequest,
  GenerateTutorReplyFn,
  isApiKeyConfigured,
} from './tutorService.js';

export interface HttpAdapter {
  method: string;
  getHeader: HeaderLookup;
  remoteAddress?: string;
  readJsonBody: () => Promise<
    | { ok: true; body: unknown }
    | { ok: false; status: number; code: string; error: string }
  >;
  setHeader: (name: string, value: string) => void;
  sendJson: (status: number, payload: unknown) => void;
  sendEmpty: (status: number) => void;
}

const sharedRateLimiter = new InMemoryRateLimiter();

export function resetSharedRateLimiter(): void {
  sharedRateLimiter.reset();
}

export function handleHealthHttpRequest(
  adapter: Pick<HttpAdapter, 'method' | 'getHeader' | 'setHeader' | 'sendJson' | 'sendEmpty'>,
  env: Record<string, string | undefined> = process.env
): void {
  applyApiSecurityHeaders(adapter.setHeader);

  const method = adapter.method.toUpperCase();
  if (method === 'OPTIONS') {
    const cors = evaluateCors(adapter.getHeader, env);
    if (!cors.allowed) {
      adapter.sendJson(403, { error: 'Origin not allowed.', code: 'CORS_FORBIDDEN' });
      return;
    }
    if (cors.allowOrigin) {
      adapter.setHeader('Access-Control-Allow-Origin', cors.allowOrigin);
      adapter.setHeader('Vary', 'Origin');
    }
    adapter.setHeader('Access-Control-Allow-Methods', 'GET, HEAD, OPTIONS');
    adapter.sendEmpty(204);
    return;
  }

  if (method !== 'GET' && method !== 'HEAD') {
    adapter.setHeader('Allow', 'GET, HEAD, OPTIONS');
    adapter.sendJson(405, { error: 'Method not allowed. Use GET.', code: 'METHOD_NOT_ALLOWED' });
    return;
  }

  const cors = evaluateCors(adapter.getHeader, env);
  if (cors.allowOrigin) {
    adapter.setHeader('Access-Control-Allow-Origin', cors.allowOrigin);
    adapter.setHeader('Vary', 'Origin');
  }

  if (method === 'HEAD') {
    adapter.sendEmpty(200);
    return;
  }

  adapter.sendJson(200, {
    ok: true,
    aiConfigured: isApiKeyConfigured(env),
  });
}

export async function handleTutorHttpRequest(
  adapter: HttpAdapter,
  options?: {
    env?: Record<string, string | undefined>;
    rateLimiter?: InMemoryRateLimiter;
    timeoutMs?: number;
    generateFn?: GenerateTutorReplyFn;
  }
): Promise<void> {
  const env = options?.env ?? process.env;
  const limiter = options?.rateLimiter ?? sharedRateLimiter;

  applyApiSecurityHeaders(adapter.setHeader);

  const cors = evaluateCors(adapter.getHeader, env);
  if (!cors.allowed) {
    adapter.sendJson(403, { error: 'Origin not allowed.', code: 'CORS_FORBIDDEN' });
    return;
  }

  if (cors.allowOrigin) {
    adapter.setHeader('Access-Control-Allow-Origin', cors.allowOrigin);
    adapter.setHeader('Vary', 'Origin');
  }

  const method = adapter.method.toUpperCase();
  if (method === 'OPTIONS') {
    adapter.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
    adapter.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    adapter.setHeader('Access-Control-Max-Age', '600');
    adapter.sendEmpty(204);
    return;
  }

  if (method !== 'POST') {
    adapter.setHeader('Allow', 'POST, OPTIONS');
    adapter.sendJson(405, { error: 'Method not allowed. Use POST.', code: 'METHOD_NOT_ALLOWED' });
    return;
  }

  // Validate Content-Type header
  const contentType = adapter.getHeader('content-type')?.toLowerCase() ?? '';
  if (!contentType.includes('application/json')) {
    adapter.sendJson(415, {
      error: 'Content-Type must be application/json.',
      code: 'UNSUPPORTED_MEDIA_TYPE',
    });
    return;
  }

  // Reject clearly oversized payloads before parsing
  const rawContentLength = adapter.getHeader('content-length');
  if (rawContentLength) {
    const parsedLength = Number(rawContentLength);
    if (Number.isFinite(parsedLength) && parsedLength > MAX_BODY_BYTES) {
      adapter.sendJson(413, {
        error: 'Request payload is too large. Please shorten your message or reset the chat.',
        code: 'PAYLOAD_TOO_LARGE',
      });
      return;
    }
  }

  // Rate limit per client IP
  const clientIp = extractClientIp(adapter.getHeader, adapter.remoteAddress);
  const rate = limiter.check(clientIp);
  adapter.setHeader('X-RateLimit-Limit', String(rate.limit));
  adapter.setHeader('X-RateLimit-Remaining', String(rate.remaining));
  adapter.setHeader('X-RateLimit-Reset', String(rate.resetSeconds));

  if (!rate.allowed) {
    adapter.setHeader('Retry-After', String(rate.retryAfterSeconds));
    adapter.sendJson(429, {
      error: `Too many requests. Please wait ${rate.retryAfterSeconds} seconds and try again.`,
      code: 'RATE_LIMITED',
    });
    return;
  }

  // Parse JSON body safely
  const parsedBody = await adapter.readJsonBody();
  if (!parsedBody.ok) {
    adapter.sendJson(parsedBody.status, {
      error: parsedBody.error,
      code: parsedBody.code,
    });
    return;
  }

  // Validate and sanitize messages + context
  const validation = validateTutorPayload(parsedBody.body);
  if (!validation.ok) {
    adapter.sendJson(validation.status, {
      error: validation.error,
      code: validation.code,
    });
    return;
  }

  // Execute Gemini call with timeout & safe error mapping
  const result = await executeTutorRequest(validation.data, {
    env,
    timeoutMs: options?.timeoutMs,
    generateFn: options?.generateFn,
  });

  if (!result.ok) {
    adapter.sendJson(result.status, {
      error: result.error,
      code: result.code,
    });
    return;
  }

  adapter.sendJson(200, { reply: result.reply });
}
