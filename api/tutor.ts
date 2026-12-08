import type { IncomingMessage, ServerResponse } from 'http';
import { handleTutorHttpRequest } from './_lib/httpHandlers.js';
import { MAX_BODY_BYTES } from './_lib/security.js';

interface VercelNodeRequest extends IncomingMessage {
  body?: unknown;
}

interface VercelNodeResponse extends ServerResponse {
  status?: (code: number) => VercelNodeResponse;
  json?: (data: unknown) => void;
}

function getHeaderValue(req: VercelNodeRequest, name: string): string | undefined {
  const value = req.headers[name.toLowerCase()];
  if (Array.isArray(value)) return value.join(', ');
  return typeof value === 'string' ? value : undefined;
}

async function readStreamLimited(
  req: VercelNodeRequest,
  maxBytes: number
): Promise<{ ok: true; text: string } | { ok: false; status: number; code: string; error: string }> {
  const chunks: Buffer[] = [];
  let totalBytes = 0;

  try {
    for await (const chunk of req) {
      const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
      totalBytes += buf.byteLength;
      if (totalBytes > maxBytes) {
        return {
          ok: false,
          status: 413,
          code: 'PAYLOAD_TOO_LARGE',
          error: 'Request payload is too large. Please shorten your message or reset the chat.',
        };
      }
      chunks.push(buf);
    }
    return { ok: true, text: Buffer.concat(chunks).toString('utf8') };
  } catch {
    return {
      ok: false,
      status: 400,
      code: 'BODY_READ_ERROR',
      error: 'Unable to read request body.',
    };
  }
}

async function parseVercelJsonBody(
  req: VercelNodeRequest
): Promise<
  | { ok: true; body: unknown }
  | { ok: false; status: number; code: string; error: string }
> {
  let preParsedBody: unknown;
  try {
    preParsedBody = req.body;
  } catch {
    return {
      ok: false,
      status: 400,
      code: 'INVALID_JSON',
      error: 'Request body contains invalid JSON.',
    };
  }

  if (preParsedBody !== undefined) {
    if (typeof preParsedBody === 'string') {
      if (Buffer.byteLength(preParsedBody, 'utf8') > MAX_BODY_BYTES) {
        return {
          ok: false,
          status: 413,
          code: 'PAYLOAD_TOO_LARGE',
          error: 'Request payload is too large. Please shorten your message or reset the chat.',
        };
      }
      try {
        return { ok: true, body: JSON.parse(preParsedBody) as unknown };
      } catch {
        return {
          ok: false,
          status: 400,
          code: 'INVALID_JSON',
          error: 'Request body contains invalid JSON.',
        };
      }
    }

    if (Buffer.isBuffer(preParsedBody)) {
      if (preParsedBody.byteLength > MAX_BODY_BYTES) {
        return {
          ok: false,
          status: 413,
          code: 'PAYLOAD_TOO_LARGE',
          error: 'Request payload is too large. Please shorten your message or reset the chat.',
        };
      }
      try {
        return { ok: true, body: JSON.parse(preParsedBody.toString('utf8')) as unknown };
      } catch {
        return {
          ok: false,
          status: 400,
          code: 'INVALID_JSON',
          error: 'Request body contains invalid JSON.',
        };
      }
    }

    try {
      const serializedSize = Buffer.byteLength(JSON.stringify(preParsedBody), 'utf8');
      if (serializedSize > MAX_BODY_BYTES) {
        return {
          ok: false,
          status: 413,
          code: 'PAYLOAD_TOO_LARGE',
          error: 'Request payload is too large. Please shorten your message or reset the chat.',
        };
      }
    } catch {
      return {
        ok: false,
        status: 400,
        code: 'INVALID_JSON',
        error: 'Request body contains invalid JSON.',
      };
    }

    return { ok: true, body: preParsedBody };
  }

  const raw = await readStreamLimited(req, MAX_BODY_BYTES);
  if (!raw.ok) return raw;
  if (!raw.text.trim()) {
    return {
      ok: false,
      status: 400,
      code: 'EMPTY_BODY',
      error: 'Request body is required.',
    };
  }

  try {
    return { ok: true, body: JSON.parse(raw.text) as unknown };
  } catch {
    return {
      ok: false,
      status: 400,
      code: 'INVALID_JSON',
      error: 'Request body contains invalid JSON.',
    };
  }
}

function sendJsonResponse(res: VercelNodeResponse, status: number, payload: unknown): void {
  if (typeof res.status === 'function') {
    const statusRes = res.status(status);
    if (typeof statusRes.json === 'function') {
      statusRes.json(payload);
      return;
    }
  }
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(payload));
}

export default async function handler(
  req: VercelNodeRequest,
  res: VercelNodeResponse
): Promise<void> {
  await handleTutorHttpRequest({
    method: req.method ?? 'GET',
    getHeader: (name) => getHeaderValue(req, name),
    remoteAddress: req.socket?.remoteAddress,
    readJsonBody: () => parseVercelJsonBody(req),
    setHeader: (name, value) => {
      res.setHeader(name, value);
    },
    sendJson: (status, payload) => {
      sendJsonResponse(res, status, payload);
    },
    sendEmpty: (status) => {
      res.statusCode = status;
      res.end();
    },
  });
}
