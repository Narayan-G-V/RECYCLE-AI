import type { VercelRequest, VercelResponse } from '@vercel/node';
import { ApiError, generateMoreReuseIdeas } from './_lib/geminiService.ts';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'METHOD_NOT_ALLOWED', message: 'Use POST.' });
  }

  try {
    const result = await generateMoreReuseIdeas(req.body);
    return res.status(200).json(result);
  } catch (err: unknown) {
    if (err instanceof ApiError) {
      return res.status(err.statusCode).json({ error: err.code, message: err.message });
    }
    const message = err instanceof Error ? err.message : 'Unexpected server error.';
    return res.status(500).json({ error: 'INTERNAL_ERROR', message });
  }
}
