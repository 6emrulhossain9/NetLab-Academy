import 'dotenv/config';
import express, { NextFunction, Request, Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { handleHealthHttpRequest, handleTutorHttpRequest } from './api/_lib/httpHandlers.js';
import { applyApiSecurityHeaders, MAX_BODY_BYTES } from './api/_lib/security.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production';

function getExpressHeader(req: Request, name: string): string | undefined {
  const value = req.headers[name.toLowerCase()];
  if (Array.isArray(value)) return value.join(', ');
  return typeof value === 'string' ? value : undefined;
}

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);

  // Baseline security headers for all responses (preserving iframe preview compatibility)
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    next();
  });

  app.use('/api', express.json({ limit: MAX_BODY_BYTES }));

  // Safely handle malformed JSON and oversized bodies on /api/* without leaking stack traces
  app.use('/api', (err: unknown, _req: Request, res: Response, next: NextFunction) => {
    if (!err) {
      next();
      return;
    }
    applyApiSecurityHeaders((name, value) => res.setHeader(name, value));
    const errorRecord = err as { type?: string; status?: number };
    if (errorRecord.type === 'entity.too.large' || errorRecord.status === 413) {
      res.status(413).json({
        error: 'Request payload is too large. Please shorten your message or reset the chat.',
        code: 'PAYLOAD_TOO_LARGE',
      });
      return;
    }
    if (errorRecord.type === 'entity.parse.failed' || err instanceof SyntaxError) {
      res.status(400).json({
        error: 'Request body contains invalid JSON.',
        code: 'INVALID_JSON',
      });
      return;
    }
    res.status(400).json({
      error: 'Invalid request payload.',
      code: 'BAD_REQUEST',
    });
  });

  app.all('/api/health', (req, res) => {
    handleHealthHttpRequest({
      method: req.method,
      getHeader: (name) => getExpressHeader(req, name),
      setHeader: (name, value) => res.setHeader(name, value),
      sendJson: (status, payload) => {
        res.status(status).json(payload);
      },
      sendEmpty: (status) => {
        res.status(status).end();
      },
    });
  });

  app.all('/api/tutor', async (req, res) => {
    await handleTutorHttpRequest({
      method: req.method,
      getHeader: (name) => getExpressHeader(req, name),
      remoteAddress: req.socket?.remoteAddress,
      readJsonBody: async () => ({ ok: true, body: req.body }),
      setHeader: (name, value) => res.setHeader(name, value),
      sendJson: (status, payload) => {
        res.status(status).json(payload);
      },
      sendEmpty: (status) => {
        res.status(status).end();
      },
    });
  });

  // Never serve SPA index.html for unmatched /api/* routes
  app.all('/api/*', (_req, res) => {
    applyApiSecurityHeaders((name, value) => res.setHeader(name, value));
    res.status(404).json({
      error: 'API endpoint not found.',
      code: 'NOT_FOUND',
    });
  });

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`NetLab Academy listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
