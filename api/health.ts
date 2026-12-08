import type { IncomingMessage, ServerResponse } from 'http';
import { handleHealthHttpRequest } from './_lib/httpHandlers.js';

interface VercelNodeResponse extends ServerResponse {
  status?: (code: number) => VercelNodeResponse;
  json?: (data: unknown) => void;
}

function getHeaderValue(req: IncomingMessage, name: string): string | undefined {
  const value = req.headers[name.toLowerCase()];
  if (Array.isArray(value)) return value.join(', ');
  return typeof value === 'string' ? value : undefined;
}

export default function handler(req: IncomingMessage, res: VercelNodeResponse): void {
  handleHealthHttpRequest({
    method: req.method ?? 'GET',
    getHeader: (name) => getHeaderValue(req, name),
    setHeader: (name, value) => {
      res.setHeader(name, value);
    },
    sendJson: (status, payload) => {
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
    },
    sendEmpty: (status) => {
      res.statusCode = status;
      res.end();
    },
  });
}
