export const WASTE_CATEGORIES = [
  'Plastic',
  'Paper and cardboard',
  'Metal',
  'Glass',
  'Organic waste',
  'Electronic waste',
  'Textile waste',
  'Hazardous or special waste',
  'Mixed or uncertain waste',
] as const;

export type WasteCategory = (typeof WASTE_CATEGORIES)[number];

export const SEGREGATION_CATEGORIES = [
  'Wet waste',
  'Dry recyclable waste',
  'Domestic hazardous waste',
  'E-waste',
  'Sanitary waste',
  'Special or mixed waste',
] as const;

export type SegregationCategory = (typeof SEGREGATION_CATEGORIES)[number];

export type ReuseDifficulty = 'Easy' | 'Medium' | 'Advanced';

export interface ReuseIdea {
  title: string;
  description: string;
  difficulty: ReuseDifficulty;
  materialsRequired: string[];
  instructions: string[];
  safetyNote?: string | null;
}

export type AnalysisSource = 'gemini-ai' | 'demo-sample';

export interface WasteAnalysisResult {
  objectName: string;
  category: WasteCategory;
  material: string;
  materialSubtype: string | null;
  condition: string;
  confidence: number;
  recyclability: string;
  contamination: string;
  isContaminated: boolean;
  isHazardous: boolean;
  isUncertain: boolean;
  uncertaintyReason: string | null;
  segregationCategory: SegregationCategory;
  disposalInstructions: string[];
  cautionaryGuidance: string[];
  reuseIdeas: ReuseIdea[];
  repairPossibilities: string[];
  environmentalTip: string;
  source: AnalysisSource;
  modelUsed?: string;
}

export type RecoveryActionType = 'segregated' | 'reused' | 'recycled';

export interface ScanRecord {
  scanId: string;
  userId: string;
  imageReference: string;
  itemName: string;
  material: string;
  materialSubtype: string | null;
  category: WasteCategory;
  condition: string;
  recyclability: string;
  contamination: string;
  isContaminated: boolean;
  isHazardous: boolean;
  isUncertain: boolean;
  uncertaintyReason: string | null;
  segregationCategory: SegregationCategory;
  confidence: number;
  recommendations: {
    disposalInstructions: string[];
    cautionaryGuidance: string[];
    reuseIdeas: ReuseIdea[];
    repairPossibilities: string[];
    environmentalTip: string;
  };
  source: AnalysisSource;
  isSampleData?: boolean;
  createdAt: string; // ISO 8601 timestamp
}

export interface RecoveryActionRecord {
  actionId: string;
  userId: string;
  scanId: string;
  itemName: string;
  category: WasteCategory;
  actionType: RecoveryActionType;
  estimatedWeightKg: number | null;
  completionStatus: 'completed';
  pointsAwarded: number;
  isSampleData?: boolean;
  createdAt: string; // ISO 8601 timestamp
}

export interface UserProfile {
  userId: string;
  name: string;
  email: string;
  ecoPoints: number;
  role: 'user' | 'admin-demo';
  createdAt: string;
}

export interface RewardConfig {
  segregated: number;
  reused: number;
  recycled: number;
}

export const DEFAULT_REWARD_CONFIG: RewardConfig = {
  segregated: 10,
  reused: 15,
  recycled: 20,
};

export type NavPage =
  | 'overview'
  | 'scanner'
  | 'segregation'
  | 'reuse'
  | 'history'
  | 'impact'
  | 'admin';

export interface AnalyzeWasteRequest {
  imageBase64: string;
  mimeType: 'image/jpeg' | 'image/png' | 'image/webp';
  notes?: string;
}

export interface MoreReuseIdeasRequest {
  objectName: string;
  category: WasteCategory;
  material: string;
  condition: string;
  isContaminated: boolean;
  isHazardous: boolean;
  existingTitles: string[];
}
