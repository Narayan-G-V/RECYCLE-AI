import { z } from 'zod';
import { SEGREGATION_CATEGORIES, WASTE_CATEGORIES } from './types.ts';

export const ALLOWED_IMAGE_MIME_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
] as const;

export const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB

export const AnalyzeWasteRequestSchema = z.object({
  imageBase64: z
    .string()
    .min(32, 'Image payload is too small or empty.')
    .max(8_000_000, 'Image payload exceeds maximum allowed size (5 MB).'),
  mimeType: z.enum(ALLOWED_IMAGE_MIME_TYPES),
  notes: z.string().max(300).optional(),
});

export const ReuseIdeaSchema = z.object({
  title: z.string().min(2).max(120),
  description: z.string().min(5).max(400),
  difficulty: z.enum(['Easy', 'Medium', 'Advanced']),
  materialsRequired: z.array(z.string().min(1).max(120)).max(10).default([]),
  instructions: z.array(z.string().min(2).max(300)).min(1).max(8),
  safetyNote: z.string().max(300).nullable().optional(),
});

export const GeminiWasteOutputSchema = z.object({
  objectName: z.string().min(2).max(120),
  category: z.enum(WASTE_CATEGORIES),
  material: z.string().min(2).max(120),
  materialSubtype: z.string().max(160).nullable(),
  condition: z.string().min(2).max(100),
  confidence: z.number().min(0).max(1),
  recyclability: z.string().min(2).max(120),
  contamination: z.string().min(2).max(200),
  isContaminated: z.boolean(),
  isHazardous: z.boolean(),
  isUncertain: z.boolean(),
  uncertaintyReason: z.string().max(350).nullable(),
  segregationCategory: z.enum(SEGREGATION_CATEGORIES),
  disposalInstructions: z.array(z.string().min(2).max(300)).min(1).max(8),
  cautionaryGuidance: z.array(z.string().min(2).max(300)).max(6).default([]),
  reuseIdeas: z.array(ReuseIdeaSchema).max(6).default([]),
  repairPossibilities: z.array(z.string().min(2).max(240)).max(5).default([]),
  environmentalTip: z.string().min(4).max(350),
});

export const MoreReuseIdeasRequestSchema = z.object({
  objectName: z.string().min(2).max(120),
  category: z.enum(WASTE_CATEGORIES),
  material: z.string().min(2).max(120),
  condition: z.string().min(1).max(100),
  isContaminated: z.boolean(),
  isHazardous: z.boolean(),
  existingTitles: z.array(z.string()).max(20).default([]),
});

export const MoreReuseIdeasOutputSchema = z.object({
  ideas: z.array(ReuseIdeaSchema).min(1).max(5),
  safetySummary: z.string().max(300).optional(),
});
