import type { Express, NextFunction, Request, Response } from 'express';
import { handleAwarenessGenerate } from '../handlers/awareness';
import { handleChat } from '../handlers/chat';
import { handleHospitalsNearby } from '../handlers/hospitals';
import { handleSymptomsAnalyze } from '../handlers/symptoms';
import { handleHealth, handleVideoRoomInfo } from '../handlers/system';
import { formatReadableError } from '../lib/gemini';
import { applySecurityHeaders } from '../lib/security';

export function attachApiMiddlewares(app: Express): void {
  // Ensure all /api/* requests are logged and include safe security + JSON headers
  app.use('/api', (req, res, next) => {
    applySecurityHeaders(res);
    const startedAt = Date.now();
    res.on('finish', () => {
      console.log(
        `[API] ${req.method} ${req.originalUrl} -> ${res.statusCode} (${Date.now() - startedAt}ms)`
      );
    });
    next();
  });

  app.get('/api/health', handleHealth);
  app.get('/api/video/room', handleVideoRoomInfo);
  app.post('/api/symptoms/analyze', handleSymptomsAnalyze);
  app.post('/api/hospitals/nearby', handleHospitalsNearby);
  app.post('/api/chat', handleChat);
  app.post('/api/awareness/generate', handleAwarenessGenerate);

  // Ensure unknown /api/* paths always return JSON instead of falling through to SPA HTML
  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'API route not found.' });
  });

  // JSON error handler for Express middleware errors (e.g. malformed JSON body)
  app.use((err: unknown, req: Request, res: Response, next: NextFunction) => {
    if (req.path.startsWith('/api')) {
      const formatted = formatReadableError(err);
      res.status(formatted.status).json({ error: formatted.message });
      return;
    }
    next(err);
  });
}

// Vercel Serverless Function adapter (zero extra npm dependencies required)
export async function runVercelHandler(
  req: Request,
  res: Response,
  allowedMethod: 'GET' | 'POST',
  handler: (req: Request, res: Response) => void | Promise<void>
): Promise<void> {
  applySecurityHeaders(res);

  if (typeof res.status !== 'function') {
    (res as unknown as { status: (code: number) => Response }).status = function (code: number) {
      res.statusCode = code;
      return res;
    };
  }
  if (typeof res.json !== 'function') {
    (res as unknown as { json: (data: unknown) => Response }).json = function (data: unknown) {
      if (!res.headersSent) {
        applySecurityHeaders(res);
      }
      res.end(JSON.stringify(data));
      return res;
    };
  }

  if (req.method !== allowedMethod) {
    res.status(405).json({ error: `Method ${req.method || 'UNKNOWN'} not allowed.` });
    return;
  }

  if (allowedMethod === 'POST' && typeof req.body === 'string') {
    try {
      req.body = req.body.trim() ? JSON.parse(req.body) : {};
    } catch {
      res.status(400).json({ error: 'Invalid JSON request body.' });
      return;
    }
  }

  try {
    await handler(req, res);
  } catch (err) {
    console.error('[Vercel API Handler Error]:', err);
    const formatted = formatReadableError(err);
    if (!res.headersSent) {
      res.status(formatted.status).json({ error: formatted.message });
    }
  }
}
