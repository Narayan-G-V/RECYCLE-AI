import type { VercelRequest, VercelResponse } from '@vercel/node';
import { getHealthStatus } from './_lib/geminiService.ts';

export default function handler(_req: VercelRequest, res: VercelResponse) {
  return res.status(200).json(getHealthStatus());
}
