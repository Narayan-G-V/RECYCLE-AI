import type {
  AnalyzeWasteRequest,
  MoreReuseIdeasRequest,
  ReuseIdea,
  WasteAnalysisResult,
} from '../../shared/types.ts';

export interface BackendHealth {
  ok: boolean;
  service: string;
  geminiConfigured: boolean;
  model: string;
  timestamp: string;
}

export class ApiClientError extends Error {
  code: string;
  status: number;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export async function fetchBackendHealth(): Promise<BackendHealth | null> {
  try {
    const res = await fetch('/api/health');
    if (!res.ok) return null;
    return (await res.json()) as BackendHealth;
  } catch {
    return null;
  }
}

export async function requestWasteAnalysis(
  payload: AnalyzeWasteRequest,
): Promise<WasteAnalysisResult> {
  let res: Response;
  try {
    res = await fetch('/api/analyze-waste', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
  } catch {
    throw new ApiClientError(
      0,
      'NETWORK_ERROR',
      'Could not reach the RE:CYCLE AI backend server. Ensure the API server is running or check your network connection.',
    );
  }

  let body: Record<string, unknown> = {};
  try {
    body = (await res.json()) as Record<string, unknown>;
  } catch {
    throw new ApiClientError(
      res.status,
      'INVALID_SERVER_RESPONSE',
      'Server returned an unreadable response.',
    );
  }

  if (!res.ok) {
    throw new ApiClientError(
      res.status,
      String(body.error || 'API_ERROR'),
      String(body.message || 'Waste analysis failed.'),
    );
  }

  return body as unknown as WasteAnalysisResult;
}

export async function requestMoreReuseIdeas(
  payload: MoreReuseIdeasRequest,
): Promise<{ ideas: ReuseIdea[]; safetySummary?: string; modelUsed: string }> {
  let res: Response;
  try {
    res = await fetch('/api/more-reuse-ideas', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
  } catch {
    throw new ApiClientError(
      0,
      'NETWORK_ERROR',
      'Could not reach the backend to generate more reuse ideas.',
    );
  }

  let body: Record<string, unknown> = {};
  try {
    body = (await res.json()) as Record<string, unknown>;
  } catch {
    throw new ApiClientError(res.status, 'INVALID_SERVER_RESPONSE', 'Invalid response from server.');
  }

  if (!res.ok) {
    throw new ApiClientError(
      res.status,
      String(body.error || 'API_ERROR'),
      String(body.message || 'Could not generate more reuse ideas.'),
    );
  }

  return body as { ideas: ReuseIdea[]; safetySummary?: string; modelUsed: string };
}
