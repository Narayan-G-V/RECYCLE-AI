import crypto from 'node:crypto';
import os from 'node:os';
import express, { type Request, type Response } from 'express';
import { AnalyzeWasteRequestSchema, MAX_IMAGE_BYTES } from '../shared/schemas.ts';

export type PhoneSessionStatus =
  | 'waiting'
  | 'phone_connected'
  | 'image_received'
  | 'cancelled'
  | 'expired';

interface LanInterfaceInfo {
  name: string;
  address: string;
}

interface PhoneSession {
  sessionId: string;
  token: string;
  status: PhoneSessionStatus;
  createdAt: number;
  expiresAt: number;
  sseClients: Set<Response>;
}

const SESSION_TTL_MS = 10 * 60 * 1000; // 10 minutes
const sessions = new Map<string, PhoneSession>();

function scoreInterface(name: string, address: string): number {
  const lower = name.toLowerCase();
  let score = 0;

  if (address.startsWith('169.254.')) score -= 100; // link-local
  if (
    lower.includes('vethernet') ||
    lower.includes('wsl') ||
    lower.includes('hyper-v') ||
    lower.includes('virtualbox') ||
    lower.includes('vmware') ||
    lower.includes('docker') ||
    lower.includes('loopback') ||
    lower.includes('tailscale') ||
    lower.includes('zerotier')
  ) {
    score -= 50;
  }

  if (lower.includes('wi-fi') || lower.includes('wifi') || lower.includes('wlan')) {
    score += 40;
  } else if (lower.includes('ethernet') || lower.startsWith('en')) {
    score += 25;
  }

  if (address.startsWith('192.168.')) score += 20;
  else if (address.startsWith('10.')) score += 15;
  else if (/^172\.(1[6-9]|2\d|3[0-1])\./.test(address)) score += 10;

  return score;
}

export function getLanInterfaces(): {
  primaryIp: string | null;
  interfaces: LanInterfaceInfo[];
} {
  const nets = os.networkInterfaces();
  const candidates: Array<LanInterfaceInfo & { score: number }> = [];

  for (const [name, entries] of Object.entries(nets)) {
    if (!entries) continue;
    for (const entry of entries) {
      if (entry.family === 'IPv4' && !entry.internal) {
        candidates.push({
          name,
          address: entry.address,
          score: scoreInterface(name, entry.address),
        });
      }
    }
  }

  candidates.sort((a, b) => b.score - a.score);
  const interfaces = candidates.map(({ name, address }) => ({ name, address }));
  return {
    primaryIp: interfaces[0]?.address ?? null,
    interfaces,
  };
}

function sendSseEvent(res: Response, event: string, data: unknown): void {
  res.write(`event: ${event}\n`);
  res.write(`data: ${JSON.stringify(data)}\n\n`);
}

function broadcastSse(session: PhoneSession, event: string, data: unknown): void {
  for (const client of session.sseClients) {
    try {
      sendSseEvent(client, event, data);
    } catch {
      session.sseClients.delete(client);
    }
  }
}

function closeAllClients(session: PhoneSession): void {
  for (const client of session.sseClients) {
    try {
      client.end();
    } catch {
      // ignore closed stream
    }
  }
  session.sseClients.clear();
}

// Sweep expired sessions periodically
const cleanupTimer = setInterval(() => {
  const now = Date.now();
  for (const [id, session] of sessions.entries()) {
    if (now > session.expiresAt) {
      session.status = 'expired';
      broadcastSse(session, 'session_expired', { sessionId: id });
      closeAllClients(session);
      sessions.delete(id);
    }
  }
}, 30_000);
cleanupTimer.unref();

function validateActiveSession(
  sessionId: string,
  token: string,
): { ok: true; session: PhoneSession } | { ok: false; status: number; code: string; message: string } {
  const session = sessions.get(sessionId);
  if (!session) {
    return {
      ok: false,
      status: 404,
      code: 'SESSION_NOT_FOUND',
      message: 'Pairing session not found or has expired. Generate a new QR code on your PC.',
    };
  }
  if (Date.now() > session.expiresAt) {
    session.status = 'expired';
    closeAllClients(session);
    sessions.delete(sessionId);
    return {
      ok: false,
      status: 410,
      code: 'SESSION_EXPIRED',
      message: 'This pairing QR code has expired. Generate a new QR code on your PC.',
    };
  }
  if (session.status === 'cancelled') {
    return {
      ok: false,
      status: 410,
      code: 'SESSION_CANCELLED',
      message: 'This connection was cancelled on the PC.',
    };
  }
  if (!token || token !== session.token) {
    return {
      ok: false,
      status: 403,
      code: 'INVALID_TOKEN',
      message: 'Invalid pairing token. Please rescan the QR code on your PC.',
    };
  }
  return { ok: true, session };
}

export function createPhoneBridgeRouter() {
  const router = express.Router();

  // 1. Create temporary pairing session + return PC LAN IP info
  router.post('/phone-session', (_req: Request, res: Response) => {
    const sessionId = crypto.randomUUID();
    const token = crypto.randomBytes(24).toString('hex');
    const now = Date.now();
    const session: PhoneSession = {
      sessionId,
      token,
      status: 'waiting',
      createdAt: now,
      expiresAt: now + SESSION_TTL_MS,
      sseClients: new Set(),
    };
    sessions.set(sessionId, session);

    const lan = getLanInterfaces();
    res.status(201).json({
      sessionId,
      token,
      expiresAt: new Date(session.expiresAt).toISOString(),
      lanIp: lan.primaryIp,
      lanInterfaces: lan.interfaces,
    });
  });

  // 2. SSE stream for PC to receive live connection status + transferred photo
  router.get('/phone-session/:sessionId/events', (req: Request, res: Response) => {
    const sessionId = String(req.params.sessionId || '');
    const token = String(req.query.token || '');

    const check = validateActiveSession(sessionId, token);
    if (!check.ok) {
      res.status(check.status).json({ error: check.code, message: check.message });
      return;
    }

    const { session } = check;
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');
    res.flushHeaders?.();

    session.sseClients.add(res);
    sendSseEvent(res, 'status', {
      sessionId: session.sessionId,
      status: session.status,
    });

    const heartbeat = setInterval(() => {
      try {
        res.write(': ping\n\n');
      } catch {
        clearInterval(heartbeat);
      }
    }, 20_000);

    req.on('close', () => {
      clearInterval(heartbeat);
      session.sseClients.delete(res);
    });
  });

  // 3. Phone checks in on scan/open
  router.post('/phone-session/:sessionId/connect', (req: Request, res: Response) => {
    const sessionId = String(req.params.sessionId || '');
    const token = String((req.body as { token?: string })?.token || '');

    const check = validateActiveSession(sessionId, token);
    if (!check.ok) {
      res.status(check.status).json({ error: check.code, message: check.message });
      return;
    }

    const { session } = check;
    if (session.status === 'waiting') {
      session.status = 'phone_connected';
    }

    broadcastSse(session, 'phone_connected', {
      sessionId: session.sessionId,
      status: session.status,
      connectedAt: new Date().toISOString(),
    });

    res.json({
      ok: true,
      sessionId: session.sessionId,
      status: session.status,
      expiresAt: new Date(session.expiresAt).toISOString(),
    });
  });

  // 4. Phone uploads validated photo to transfer wirelessly to PC
  router.post('/phone-session/:sessionId/upload', (req: Request, res: Response) => {
    const sessionId = String(req.params.sessionId || '');
    const body = req.body as {
      token?: string;
      imageBase64?: string;
      mimeType?: string;
      fileName?: string;
    };
    const token = String(body?.token || '');

    const check = validateActiveSession(sessionId, token);
    if (!check.ok) {
      res.status(check.status).json({ error: check.code, message: check.message });
      return;
    }

    const parsedImage = AnalyzeWasteRequestSchema.safeParse({
      imageBase64: body.imageBase64,
      mimeType: body.mimeType,
    });
    if (!parsedImage.success) {
      res.status(400).json({
        error: 'INVALID_IMAGE',
        message: parsedImage.error.issues[0]?.message || 'Invalid image format or size.',
      });
      return;
    }

    const cleanBase64 = parsedImage.data.imageBase64.includes(',')
      ? parsedImage.data.imageBase64.slice(parsedImage.data.imageBase64.indexOf(',') + 1)
      : parsedImage.data.imageBase64;
    const estimatedBytes = Math.floor((cleanBase64.length * 3) / 4);
    if (estimatedBytes > MAX_IMAGE_BYTES) {
      res.status(400).json({
        error: 'IMAGE_TOO_LARGE',
        message: 'Uploaded photo exceeds the 5 MB limit.',
      });
      return;
    }

    const { session } = check;
    if (session.sseClients.size === 0) {
      res.status(409).json({
        error: 'PC_DISCONNECTED',
        message: 'The PC scanner is no longer waiting for a photo. Re-open Scan Using Phone on your PC.',
      });
      return;
    }

    const receivedAt = new Date().toISOString();
    session.status = 'image_received';

    broadcastSse(session, 'photo_received', {
      sessionId: session.sessionId,
      imageBase64: cleanBase64,
      mimeType: parsedImage.data.mimeType,
      fileName: typeof body.fileName === 'string' && body.fileName.trim() ? body.fileName.trim() : `phone-capture-${Date.now()}.jpg`,
      sizeBytes: estimatedBytes,
      receivedAt,
    });

    res.json({
      ok: true,
      receivedAt,
      message: 'Photo transferred to PC for Gemini AI analysis.',
    });
  });

  // 5. PC cancels pairing session
  router.delete('/phone-session/:sessionId', (req: Request, res: Response) => {
    const sessionId = String(req.params.sessionId || '');
    const token = String(req.query.token || '');
    const session = sessions.get(sessionId);

    if (!session) {
      res.json({ ok: true });
      return;
    }
    if (token && token !== session.token) {
      res.status(403).json({ error: 'INVALID_TOKEN', message: 'Invalid token.' });
      return;
    }

    session.status = 'cancelled';
    broadcastSse(session, 'session_cancelled', { sessionId });
    closeAllClients(session);
    sessions.delete(sessionId);
    res.json({ ok: true });
  });

  return router;
}
