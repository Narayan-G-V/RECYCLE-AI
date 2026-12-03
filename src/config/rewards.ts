import { DEFAULT_REWARD_CONFIG, type RecoveryActionType, type RewardConfig } from '../../shared/types.ts';

export interface AchievementBadge {
  id: string;
  title: string;
  description: string;
  thresholdPoints?: number;
  checkUnlocked: (stats: {
    ecoPoints: number;
    totalScans: number;
    segregatedCount: number;
    reusedCount: number;
    recycledCount: number;
  }) => boolean;
}

export interface SustainabilityMilestone {
  level: number;
  name: string;
  minPoints: number;
  nextPoints: number | null;
}

export const REWARD_STORAGE_KEY = 'recycle_ai_reward_config_v1';

export function loadRewardConfig(): RewardConfig {
  try {
    const raw = localStorage.getItem(REWARD_STORAGE_KEY);
    if (!raw) return DEFAULT_REWARD_CONFIG;
    const parsed = JSON.parse(raw) as Partial<RewardConfig>;
    return {
      segregated: typeof parsed.segregated === 'number' && parsed.segregated >= 0 ? parsed.segregated : DEFAULT_REWARD_CONFIG.segregated,
      reused: typeof parsed.reused === 'number' && parsed.reused >= 0 ? parsed.reused : DEFAULT_REWARD_CONFIG.reused,
      recycled: typeof parsed.recycled === 'number' && parsed.recycled >= 0 ? parsed.recycled : DEFAULT_REWARD_CONFIG.recycled,
    };
  } catch {
    return DEFAULT_REWARD_CONFIG;
  }
}

export function saveRewardConfig(config: RewardConfig): void {
  localStorage.setItem(REWARD_STORAGE_KEY, JSON.stringify(config));
}

export const ACTION_LABELS: Record<RecoveryActionType, { label: string; verb: string; shortDesc: string }> = {
  segregated: {
    label: 'Correctly Segregated',
    verb: 'Segregated into proper bin',
    shortDesc: 'Placed in the recommended municipal stream after basic prep.',
  },
  reused: {
    label: 'Reused / Repaired',
    verb: 'Reused or upcycled item',
    shortDesc: 'Extended material life via reuse, repair, or upcycling.',
  },
  recycled: {
    label: 'Recovery / Recycling Completed',
    verb: 'Completed recycling handover',
    shortDesc: 'Delivered to DWCC, kabadiwala, or authorized e-waste/recycling drop-off.',
  },
};

export const SUSTAINABILITY_MILESTONES: SustainabilityMilestone[] = [
  { level: 1, name: 'Seedling Sorter', minPoints: 0, nextPoints: 50 },
  { level: 2, name: 'Circular Explorer', minPoints: 50, nextPoints: 120 },
  { level: 3, name: 'Zero-Waste Steward', minPoints: 120, nextPoints: 250 },
  { level: 4, name: 'Campus Recovery Champion', minPoints: 250, nextPoints: 500 },
  { level: 5, name: 'Greenovate Circular Pioneer', minPoints: 500, nextPoints: null },
];

export function getMilestoneProgress(ecoPoints: number) {
  let current = SUSTAINABILITY_MILESTONES[0];
  for (const milestone of SUSTAINABILITY_MILESTONES) {
    if (ecoPoints >= milestone.minPoints) {
      current = milestone;
    }
  }
  if (current.nextPoints === null) {
    return { current, progressPercent: 100, pointsToNext: 0 };
  }
  const span = current.nextPoints - current.minPoints;
  const gained = Math.max(0, ecoPoints - current.minPoints);
  const progressPercent = Math.min(100, Math.round((gained / span) * 100));
  return {
    current,
    progressPercent,
    pointsToNext: Math.max(0, current.nextPoints - ecoPoints),
  };
}

export const ACHIEVEMENT_BADGES: AchievementBadge[] = [
  {
    id: 'first-scan',
    title: 'First Eye on Waste',
    description: 'Identified your first waste item with AI or sample inspection.',
    checkUnlocked: (s) => s.totalScans >= 1,
  },
  {
    id: 'segregation-starter',
    title: 'Bin Discipline',
    description: 'Recorded at least 2 user-reported segregation actions.',
    checkUnlocked: (s) => s.segregatedCount >= 2,
  },
  {
    id: 'reuse-innovator',
    title: 'Second-Life Maker',
    description: 'Recorded at least 1 item reused, repaired, or upcycled.',
    checkUnlocked: (s) => s.reusedCount >= 1,
  },
  {
    id: 'circular-finisher',
    title: 'Loop Closer',
    description: 'Completed at least 2 recovery or recycling handovers.',
    checkUnlocked: (s) => s.recycledCount >= 2,
  },
  {
    id: 'eco-100',
    title: 'Century Steward',
    description: 'Earned 100+ demo eco-points through verified recovery logs.',
    checkUnlocked: (s) => s.ecoPoints >= 100,
  },
];
