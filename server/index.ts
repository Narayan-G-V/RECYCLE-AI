import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import {
  analyzeWasteImage,
  ApiError,
  generateMoreReuseIdeas,
  getHealthStatus,
} from '../api/_lib/geminiService.ts';
import { createPhoneBridgeRouter } from './phoneBridge.ts';

const app = express();
const PORT = Number(process.env.PORT || 3001);

app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use('/api', createPhoneBridgeRouter());

app.get('/api/health', (_req, res) => {
  res.json(getHealthStatus());
});

app.post('/api/analyze-waste', async (req, res) => {
  try {
    const result = await analyzeWasteImage(req.body);
    res.json(result);
  } catch (err: unknown) {
    if (err instanceof ApiError) {
      res.status(err.statusCode).json({ error: err.code, message: err.message });
      return;
    }
    const message = err instanceof Error ? err.message : 'Unexpected server error.';
    res.status(500).json({ error: 'INTERNAL_ERROR', message });
  }
});

app.post('/api/more-reuse-ideas', async (req, res) => {
  try {
    const result = await generateMoreReuseIdeas(req.body);
    res.json(result);
  } catch (err: unknown) {
    if (err instanceof ApiError) {
      res.status(err.statusCode).json({ error: err.code, message: err.message });
      return;
    }
    const message = err instanceof Error ? err.message : 'Unexpected server error.';
    res.status(500).json({ error: 'INTERNAL_ERROR', message });
  }
});

app.listen(PORT, '0.0.0.0', () => {
  const status = getHealthStatus();
  console.log(
    `[RE:CYCLE AI API] Listening on http://0.0.0.0:${PORT} (Gemini configured: ${status.geminiConfigured}, model: ${status.model})`,
  );
});
