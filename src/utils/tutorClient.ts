export const CLIENT_TUTOR_TIMEOUT_MS = 32_000;
export const CLIENT_MAX_HISTORY_MESSAGES = 20;
export const CLIENT_MAX_MESSAGE_CHARS = 2000;

export type TutorClientParseResult =
  | { ok: true; reply: string }
  | { ok: false; error: string };

interface TutorApiJson {
  reply?: unknown;
  error?: unknown;
}

function fallbackHttpError(status: number): string {
  if (status === 400) {
    return 'Please check your question and try again.';
  }
  if (status === 403) {
    return 'Access to the AI instructor was rejected by the server.';
  }
  if (status === 413) {
    return 'Your conversation or message is too long. Reset the chat or shorten your question.';
  }
  if (status === 429) {
    return 'Too many requests. Please wait a moment and try again.';
  }
  if (status === 503) {
    return 'The AI instructor is currently unavailable. Verify server API key configuration.';
  }
  if (status === 504) {
    return 'The AI instructor timed out before responding. Please try again.';
  }
  if (status >= 500) {
    return `The server encountered an error (HTTP ${status}). Please try again in a moment.`;
  }
  return `Request failed (HTTP ${status}). Please try again.`;
}

/**
 * Safely parses raw HTTP response text from `/api/tutor` without ever
 * misreporting server HTTP errors or non-JSON gateway pages as network errors.
 */
export function parseTutorApiResponse(
  status: number,
  ok: boolean,
  rawText: string
): TutorClientParseResult {
  let parsed: TutorApiJson | null = null;
  if (rawText.trim().length > 0) {
    try {
      const candidate = JSON.parse(rawText) as unknown;
      if (typeof candidate === 'object' && candidate !== null && !Array.isArray(candidate)) {
        parsed = candidate as TutorApiJson;
      }
    } catch {
      parsed = null;
    }
  }

  const serverError =
    parsed && typeof parsed.error === 'string' && parsed.error.trim().length > 0
      ? parsed.error.trim()
      : null;

  if (!ok) {
    return {
      ok: false,
      error: serverError ?? fallbackHttpError(status),
    };
  }

  if (!parsed) {
    return {
      ok: false,
      error: 'Received an unexpected non-JSON response from the AI instructor. Please try again.',
    };
  }

  if (typeof parsed.reply !== 'string' || parsed.reply.trim().length === 0) {
    return {
      ok: false,
      error: serverError ?? 'The AI instructor returned an empty response. Please try again.',
    };
  }

  return {
    ok: true,
    reply: parsed.reply.trim(),
  };
}
