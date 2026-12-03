import { GoogleGenAI, Type, type Schema } from '@google/genai';
import {
  AnalyzeWasteRequestSchema,
  GeminiWasteOutputSchema,
  MAX_IMAGE_BYTES,
  MoreReuseIdeasOutputSchema,
  MoreReuseIdeasRequestSchema,
} from '../../shared/schemas.ts';
import {
  SEGREGATION_CATEGORIES,
  WASTE_CATEGORIES,
  type MoreReuseIdeasRequest,
  type ReuseIdea,
  type WasteAnalysisResult,
} from '../../shared/types.ts';

export class ApiError extends Error {
  statusCode: number;
  code: string;

  constructor(statusCode: number, code: string, message: string) {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
  }
}

const DEFAULT_MODEL = process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite';

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'your_gemini_api_key_here') {
    throw new ApiError(
      503,
      'GEMINI_API_KEY_MISSING',
      'Gemini API key is not configured on the server. Add GEMINI_API_KEY to your .env file (or Vercel environment variables), or switch to Demonstration Mode to preview sample scans.',
    );
  }
  return new GoogleGenAI({ apiKey });
}

const reuseIdeaSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    title: { type: Type.STRING },
    description: { type: Type.STRING },
    difficulty: { type: Type.STRING, enum: ['Easy', 'Medium', 'Advanced'] },
    materialsRequired: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
    },
    instructions: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
    },
    safetyNote: { type: Type.STRING, nullable: true },
  },
  required: ['title', 'description', 'difficulty', 'materialsRequired', 'instructions'],
};

const wasteAnalysisResponseSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    objectName: { type: Type.STRING },
    category: { type: Type.STRING, enum: [...WASTE_CATEGORIES] },
    material: { type: Type.STRING },
    materialSubtype: { type: Type.STRING, nullable: true },
    condition: { type: Type.STRING },
    confidence: { type: Type.NUMBER },
    recyclability: { type: Type.STRING },
    contamination: { type: Type.STRING },
    isContaminated: { type: Type.BOOLEAN },
    isHazardous: { type: Type.BOOLEAN },
    isUncertain: { type: Type.BOOLEAN },
    uncertaintyReason: { type: Type.STRING, nullable: true },
    segregationCategory: { type: Type.STRING, enum: [...SEGREGATION_CATEGORIES] },
    disposalInstructions: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
    },
    cautionaryGuidance: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
    },
    reuseIdeas: {
      type: Type.ARRAY,
      items: reuseIdeaSchema,
    },
    repairPossibilities: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
    },
    environmentalTip: { type: Type.STRING },
  },
  required: [
    'objectName',
    'category',
    'material',
    'materialSubtype',
    'condition',
    'confidence',
    'recyclability',
    'contamination',
    'isContaminated',
    'isHazardous',
    'isUncertain',
    'uncertaintyReason',
    'segregationCategory',
    'disposalInstructions',
    'cautionaryGuidance',
    'reuseIdeas',
    'repairPossibilities',
    'environmentalTip',
  ],
};

const moreReuseIdeasSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    ideas: {
      type: Type.ARRAY,
      items: reuseIdeaSchema,
    },
    safetySummary: { type: Type.STRING },
  },
  required: ['ideas'],
};

function stripDataUrlPrefix(base64Input: string): string {
  const commaIdx = base64Input.indexOf(',');
  if (base64Input.startsWith('data:') && commaIdx !== -1) {
    return base64Input.slice(commaIdx + 1);
  }
  return base64Input;
}

export async function analyzeWasteImage(rawBody: unknown): Promise<WasteAnalysisResult> {
  const parsedReq = AnalyzeWasteRequestSchema.safeParse(rawBody);
  if (!parsedReq.success) {
    throw new ApiError(
      400,
      'INVALID_REQUEST',
      parsedReq.error.issues[0]?.message || 'Invalid image upload request.',
    );
  }

  const { imageBase64, mimeType, notes } = parsedReq.data;
  const cleanBase64 = stripDataUrlPrefix(imageBase64).replace(/\s+/g, '');

  const estimatedBytes = Math.floor((cleanBase64.length * 3) / 4);
  if (estimatedBytes > MAX_IMAGE_BYTES) {
    throw new ApiError(
      400,
      'IMAGE_TOO_LARGE',
      'Image exceeds the 5 MB limit. Please upload a smaller image.',
    );
  }

  const ai = getGeminiClient();

  const systemPrompt = `You are RE:CYCLE AI, an expert sustainability and waste-segregation vision analyst built for Indian urban and campus waste systems (following India's Solid Waste Management Rules 2016 and municipal dry/wet/hazardous/e-waste/sanitary guidelines, while noting local municipal rules vary).

Analyze the uploaded image carefully and honestly. Follow these strict rules:
1. NEVER fabricate certainty. Only identify materials and subtypes that are visually supported by the image. If resin code or exact alloy/polymer cannot be confirmed visually, state that clearly (e.g., "Likely PET (not confirmed by visible resin mark)" or null).
2. If the image is blurry, dark, obstructed, contains no identifiable waste item, or is too ambiguous, set isUncertain=true, category="Mixed or uncertain waste", segregationCategory="Special or mixed waste", recyclability="Uncertain - clearer image needed", confidence<=0.45, and explain clearly in uncertaintyReason asking the user to upload a clearer, well-lit photo.
3. Hazardous or special items (batteries, electronics/e-waste, CFL/tube lights, chemical bottles, paint/solvent containers, sharp/broken glass, medical/sanitary items): set isHazardous=true (for hazardous/e-waste/medical/sharp items), provide clear cautionaryGuidance (e.g., do not crush, do not mix with regular dry/wet bins, use authorized e-waste or domestic hazardous collection), and NEVER suggest unsafe DIY reuse ideas for hazardous, sanitary, or heavily contaminated items (leave reuseIdeas empty if unsafe).
4. Contamination check: inspect for food, oil, liquid, mold, or chemical residue. Note it in contamination and isContaminated.
5. Segregation mapping: map to the closest of the 6 Indian segregation categories: "Wet waste", "Dry recyclable waste", "Domestic hazardous waste", "E-waste", "Sanitary waste", "Special or mixed waste".
6. Disposal instructions: provide practical, actionable preparation steps (e.g., empty, rinse, flatten, remove cap if required locally, verify local municipal collection rules).
7. Reuse & repair: when safe and practical, suggest 2-3 creative, realistic reuse/upcycling ideas with materialsRequired and step-by-step instructions, plus repairPossibilities if repairable (e.g., electronics, textiles, furniture, containers).
8. confidence is a rough visual clarity indicator between 0.0 and 1.0, not a calibrated scientific measurement.`;

  const userPrompt = notes
    ? `Analyze this waste item image. Additional user context: "${notes}". Return structured JSON matching the schema.`
    : `Analyze this waste item image and return structured JSON matching the schema.`;

  let rawText: string | undefined;
  try {
    const response = await ai.models.generateContent({
      model: DEFAULT_MODEL,
      contents: [
        {
          role: 'user',
          parts: [
            {
              inlineData: {
                mimeType,
                data: cleanBase64,
              },
            },
            { text: userPrompt },
          ],
        },
      ],
      config: {
        systemInstruction: systemPrompt,
        responseMimeType: 'application/json',
        responseSchema: wasteAnalysisResponseSchema,
        temperature: 0.2,
      },
    });
    rawText = response.text;
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Unknown Gemini API error';
    if (msg.includes('API_KEY_INVALID') || msg.includes('401') || msg.includes('403')) {
      throw new ApiError(
        401,
        'GEMINI_AUTH_FAILED',
        'Gemini API key was rejected. Please verify GEMINI_API_KEY in your server configuration.',
      );
    }
    if (msg.includes('429') || msg.toLowerCase().includes('quota') || msg.toLowerCase().includes('rate')) {
      throw new ApiError(
        429,
        'GEMINI_RATE_LIMITED',
        'Gemini API rate limit or quota reached. Please wait a moment and try again.',
      );
    }
    throw new ApiError(
      502,
      'GEMINI_REQUEST_FAILED',
      `Failed to analyze image with Gemini Vision: ${msg}`,
    );
  }

  if (!rawText) {
    throw new ApiError(
      502,
      'EMPTY_AI_RESPONSE',
      'Gemini returned an empty response. Please try another clearer image.',
    );
  }

  let parsedJson: unknown;
  try {
    parsedJson = JSON.parse(rawText);
  } catch {
    throw new ApiError(
      502,
      'INVALID_AI_RESPONSE',
      'Gemini returned malformed JSON that could not be parsed.',
    );
  }

  const validated = GeminiWasteOutputSchema.safeParse(parsedJson);
  if (!validated.success) {
    throw new ApiError(
      502,
      'INVALID_AI_SCHEMA',
      `AI response failed safety/schema validation: ${validated.error.issues[0]?.message || 'invalid structure'}`,
    );
  }

  // Enforce safety invariant: never return DIY reuse ideas for hazardous items
  const safeData = validated.data;
  if (safeData.isHazardous && safeData.reuseIdeas.length > 0) {
    safeData.reuseIdeas = [];
  }

  return {
    ...safeData,
    source: 'gemini-ai',
    modelUsed: DEFAULT_MODEL,
  };
}

export async function generateMoreReuseIdeas(
  rawBody: unknown,
): Promise<{ ideas: ReuseIdea[]; safetySummary?: string; modelUsed: string }> {
  const parsedReq = MoreReuseIdeasRequestSchema.safeParse(rawBody);
  if (!parsedReq.success) {
    throw new ApiError(
      400,
      'INVALID_REQUEST',
      parsedReq.error.issues[0]?.message || 'Invalid reuse generation request.',
    );
  }

  const req: MoreReuseIdeasRequest = parsedReq.data;

  if (req.isHazardous) {
    throw new ApiError(
      400,
      'UNSAFE_REUSE_BLOCKED',
      'Reuse ideas cannot be generated for hazardous waste items. Follow safe collection and disposal guidance instead.',
    );
  }

  const ai = getGeminiClient();

  const prompt = `Generate 3 fresh, practical, and safe reuse or upcycling ideas for this waste item:
- Item: ${req.objectName}
- Category: ${req.category}
- Material: ${req.material}
- Condition: ${req.condition}
- Contaminated: ${req.isContaminated ? 'Yes (require thorough cleaning/sanitizing or non-food-contact uses only)' : 'No obvious contamination'}
- Already suggested (do NOT repeat these): ${req.existingTitles.join(', ') || 'None'}

If the item is contaminated or unsuitable for food/skin contact, include an explicit safetyNote and only propose safe utility/garden/craft uses after cleaning, or safe alternatives.`;

  let rawText: string | undefined;
  try {
    const response = await ai.models.generateContent({
      model: DEFAULT_MODEL,
      contents: prompt,
      config: {
        systemInstruction:
          'You are RE:CYCLE AI Reuse Intelligence. Provide realistic, practical, safe reuse/upcycling instructions with exact materials and clear steps. Never suggest unsafe reuse.',
        responseMimeType: 'application/json',
        responseSchema: moreReuseIdeasSchema,
        temperature: 0.5,
      },
    });
    rawText = response.text;
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Gemini request failed';
    throw new ApiError(502, 'GEMINI_REQUEST_FAILED', `Could not generate reuse ideas: ${msg}`);
  }

  if (!rawText) {
    throw new ApiError(502, 'EMPTY_AI_RESPONSE', 'Gemini returned an empty response.');
  }

  let parsedJson: unknown;
  try {
    parsedJson = JSON.parse(rawText);
  } catch {
    throw new ApiError(502, 'INVALID_AI_RESPONSE', 'Gemini returned malformed JSON.');
  }

  const validated = MoreReuseIdeasOutputSchema.safeParse(parsedJson);
  if (!validated.success) {
    throw new ApiError(502, 'INVALID_AI_SCHEMA', 'Generated ideas failed validation.');
  }

  return {
    ideas: validated.data.ideas,
    safetySummary: validated.data.safetySummary,
    modelUsed: DEFAULT_MODEL,
  };
}

export function getHealthStatus() {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  const geminiConfigured = Boolean(apiKey && apiKey !== 'your_gemini_api_key_here');
  return {
    ok: true,
    service: 'RE:CYCLE AI Backend',
    geminiConfigured,
    model: DEFAULT_MODEL,
    timestamp: new Date().toISOString(),
  };
}
