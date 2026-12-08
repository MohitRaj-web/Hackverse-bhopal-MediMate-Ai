import type { Request, Response } from 'express';
import { getGeminiClient } from '../lib/gemini';
import { checkRateLimit } from '../lib/security';

export function handleHealth(_req: Request, res: Response): void {
  res.json({ ok: true, geminiKeyConfigured: Boolean(getGeminiClient()) });
}

export function handleVideoRoomInfo(req: Request, res: Response): void {
  if (!checkRateLimit(req)) {
    res.status(429).json({
      error: 'Too many requests in a short window. Please wait a minute and try again.',
    });
    return;
  }
  const rawRoom = typeof req.query?.roomId === 'string' ? req.query.roomId.trim() : '';
  const safeRoom = rawRoom.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 80) || 'medimate_consult';
  const isVercel = Boolean(process.env.VERCEL);
  res.json({
    roomId: safeRoom,
    wsSupported: !isVercel,
    wsPath: '/ws/video',
    backupUrl: `https://meet.jit.si/MediMate-${safeRoom}`,
  });
}
