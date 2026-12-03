import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type {
  NavPage,
  RecoveryActionRecord,
  RecoveryActionType,
  ReuseIdea,
  RewardConfig,
  ScanRecord,
  UserProfile,
  WasteAnalysisResult,
} from '../../shared/types.ts';
import { loadRewardConfig, saveRewardConfig } from '../config/rewards.ts';
import { fetchBackendHealth, type BackendHealth } from '../services/apiClient.ts';
import {
  clearLocalHistoryOnly,
  loadInitialPersistence,
  persistScan,
  recordRecoveryAction,
  removeScan,
  resetLocalDemoData,
} from '../services/storageService.ts';

interface AppContextValue {
  activePage: NavPage;
  setActivePage: (page: NavPage) => void;
  selectedScanId: string | null;
  setSelectedScanId: (id: string | null) => void;
  openScanInReuse: (scanId: string) => void;

  isLoadingApp: boolean;
  persistenceMode: 'firebase' | 'local-fallback';
  persistenceNotice: string | null;
  backendHealth: BackendHealth | null;
  refreshBackendHealth: () => Promise<void>;

  profile: UserProfile;
  scans: ScanRecord[];
  actions: RecoveryActionRecord[];
  rewardConfig: RewardConfig;
  updateRewardConfig: (next: RewardConfig) => void;

  hasSampleData: boolean;
  isDemoBannerVisible: boolean;

  addScanRecord: (analysis: WasteAnalysisResult, imageReference: string) => Promise<ScanRecord>;
  deleteScanRecord: (scanId: string) => Promise<void>;
  appendReuseIdeasToScan: (scanId: string, ideas: ReuseIdea[]) => Promise<void>;
  claimRecoveryAction: (
    scan: ScanRecord,
    actionType: RecoveryActionType,
    estimatedWeightKg: number | null,
  ) => Promise<{ action: RecoveryActionRecord; pointsAwarded: number }>;

  restoreDemoSamples: () => void;
  clearAllData: () => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [activePage, setActivePage] = useState<NavPage>('overview');
  const [selectedScanId, setSelectedScanId] = useState<string | null>(null);
  const [isLoadingApp, setIsLoadingApp] = useState(true);
  const [persistenceMode, setPersistenceMode] = useState<'firebase' | 'local-fallback'>(
    'local-fallback',
  );
  const [persistenceNotice, setPersistenceNotice] = useState<string | null>(null);
  const [backendHealth, setBackendHealth] = useState<BackendHealth | null>(null);

  const [profile, setProfile] = useState<UserProfile>({
    userId: 'local-demo-user',
    name: 'Greenovate Participant',
    email: 'participant@greenovate.demo',
    ecoPoints: 0,
    role: 'admin-demo',
    createdAt: new Date().toISOString(),
  });
  const [scans, setScans] = useState<ScanRecord[]>([]);
  const [actions, setActions] = useState<RecoveryActionRecord[]>([]);
  const [rewardConfig, setRewardConfig] = useState<RewardConfig>(() => loadRewardConfig());

  const refreshBackendHealth = useCallback(async () => {
    const health = await fetchBackendHealth();
    setBackendHealth(health);
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      const [state, health] = await Promise.all([loadInitialPersistence(), fetchBackendHealth()]);
      if (!active) return;
      setPersistenceMode(state.mode);
      setPersistenceNotice(state.firebaseError ?? null);
      setProfile(state.profile);
      setScans(state.scans);
      setActions(state.actions);
      if (state.scans.length > 0) {
        setSelectedScanId(state.scans[0].scanId);
      }
      setBackendHealth(health);
      setIsLoadingApp(false);
    })();
    return () => {
      active = false;
    };
  }, []);

  const openScanInReuse = useCallback((scanId: string) => {
    setSelectedScanId(scanId);
    setActivePage('reuse');
  }, []);

  const updateRewardConfig = useCallback((next: RewardConfig) => {
    setRewardConfig(next);
    saveRewardConfig(next);
  }, []);

  const addScanRecord = useCallback(
    async (analysis: WasteAnalysisResult, imageReference: string): Promise<ScanRecord> => {
      const scanId = `scan_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      const record: ScanRecord = {
        scanId,
        userId: profile.userId,
        imageReference,
        itemName: analysis.objectName,
        material: analysis.material,
        materialSubtype: analysis.materialSubtype,
        category: analysis.category,
        condition: analysis.condition,
        recyclability: analysis.recyclability,
        contamination: analysis.contamination,
        isContaminated: analysis.isContaminated,
        isHazardous: analysis.isHazardous,
        isUncertain: analysis.isUncertain,
        uncertaintyReason: analysis.uncertaintyReason,
        segregationCategory: analysis.segregationCategory,
        confidence: analysis.confidence,
        recommendations: {
          disposalInstructions: analysis.disposalInstructions,
          cautionaryGuidance: analysis.cautionaryGuidance,
          reuseIdeas: analysis.reuseIdeas,
          repairPossibilities: analysis.repairPossibilities,
          environmentalTip: analysis.environmentalTip,
        },
        source: analysis.source,
        isSampleData: analysis.source === 'demo-sample',
        createdAt: new Date().toISOString(),
      };

      await persistScan(persistenceMode, record);
      setScans((prev) => [record, ...prev]);
      setSelectedScanId(record.scanId);
      return record;
    },
    [persistenceMode, profile.userId],
  );

  const deleteScanRecord = useCallback(
    async (scanId: string) => {
      await removeScan(persistenceMode, profile.userId, scanId);
      setScans((prev) => {
        const next = prev.filter((s) => s.scanId !== scanId);
        if (selectedScanId === scanId) {
          setSelectedScanId(next[0]?.scanId ?? null);
        }
        return next;
      });
    },
    [persistenceMode, profile.userId, selectedScanId],
  );

  const appendReuseIdeasToScan = useCallback(
    async (scanId: string, ideas: ReuseIdea[]) => {
      const target = scans.find((s) => s.scanId === scanId);
      if (!target) return;
      const updated: ScanRecord = {
        ...target,
        recommendations: {
          ...target.recommendations,
          reuseIdeas: [...target.recommendations.reuseIdeas, ...ideas],
        },
      };
      await persistScan(persistenceMode, updated);
      setScans((prev) => prev.map((s) => (s.scanId === scanId ? updated : s)));
    },
    [persistenceMode, scans],
  );

  const claimRecoveryAction = useCallback(
    async (
      scan: ScanRecord,
      actionType: RecoveryActionType,
      estimatedWeightKg: number | null,
    ) => {
      const result = await recordRecoveryAction({
        mode: persistenceMode,
        userId: profile.userId,
        scan,
        actionType,
        estimatedWeightKg,
        rewardConfig,
        existingActions: actions,
      });
      setActions((prev) => [result.action, ...prev]);
      setProfile((prev) => ({
        ...prev,
        ecoPoints: prev.ecoPoints + result.pointsAwarded,
      }));
      return result;
    },
    [actions, persistenceMode, profile.userId, rewardConfig],
  );

  const restoreDemoSamples = useCallback(() => {
    const fresh = resetLocalDemoData(profile.userId);
    setProfile(fresh.profile);
    setScans(fresh.scans);
    setActions(fresh.actions);
    setSelectedScanId(fresh.scans[0]?.scanId ?? null);
  }, [profile.userId]);

  const clearAllData = useCallback(() => {
    const cleared = clearLocalHistoryOnly(profile.userId);
    setProfile(cleared.profile);
    setScans(cleared.scans);
    setActions(cleared.actions);
    setSelectedScanId(null);
  }, [profile.userId]);

  const hasSampleData = useMemo(
    () => scans.some((s) => s.isSampleData) || actions.some((a) => a.isSampleData),
    [scans, actions],
  );

  const isDemoBannerVisible =
    hasSampleData || !backendHealth?.geminiConfigured || persistenceMode === 'local-fallback';

  return (
    <AppContext.Provider
      value={{
        activePage,
        setActivePage,
        selectedScanId,
        setSelectedScanId,
        openScanInReuse,
        isLoadingApp,
        persistenceMode,
        persistenceNotice,
        backendHealth,
        refreshBackendHealth,
        profile,
        scans,
        actions,
        rewardConfig,
        updateRewardConfig,
        hasSampleData,
        isDemoBannerVisible,
        addScanRecord,
        deleteScanRecord,
        appendReuseIdeasToScan,
        claimRecoveryAction,
        restoreDemoSamples,
        clearAllData,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
