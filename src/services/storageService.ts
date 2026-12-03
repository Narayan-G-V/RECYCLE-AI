import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  increment,
  orderBy,
  query,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import type {
  RecoveryActionRecord,
  RecoveryActionType,
  RewardConfig,
  ScanRecord,
  UserProfile,
} from '../../shared/types.ts';
import { createInitialSampleActions, createInitialSampleScans } from '../data/demoData.ts';
import { ensureFirebaseUser, getFirebaseServices, isFirebaseConfigured } from './firebase.ts';

const LOCAL_KEYS = {
  profile: 'recycle_ai_user_profile_v1',
  scans: 'recycle_ai_scans_v1',
  actions: 'recycle_ai_actions_v1',
  seeded: 'recycle_ai_demo_seeded_v1',
};

export interface PersistenceState {
  mode: 'firebase' | 'local-fallback';
  userId: string;
  profile: UserProfile;
  scans: ScanRecord[];
  actions: RecoveryActionRecord[];
  firebaseError?: string;
}

function getLocalProfile(defaultUserId = 'local-demo-user'): UserProfile {
  try {
    const raw = localStorage.getItem(LOCAL_KEYS.profile);
    if (raw) return JSON.parse(raw) as UserProfile;
  } catch {
    // ignore corrupted localStorage
  }
  const fresh: UserProfile = {
    userId: defaultUserId,
    name: 'Greenovate Participant',
    email: 'participant@greenovate.demo',
    ecoPoints: 45, // matches initial 3 sample actions (10 + 15 + 20)
    role: 'admin-demo',
    createdAt: new Date().toISOString(),
  };
  localStorage.setItem(LOCAL_KEYS.profile, JSON.stringify(fresh));
  return fresh;
}

function getLocalScans(userId: string): ScanRecord[] {
  try {
    const raw = localStorage.getItem(LOCAL_KEYS.scans);
    if (raw) return JSON.parse(raw) as ScanRecord[];
  } catch {
    // ignore
  }
  const seeded = localStorage.getItem(LOCAL_KEYS.seeded);
  if (!seeded) {
    const initial = createInitialSampleScans(userId);
    localStorage.setItem(LOCAL_KEYS.scans, JSON.stringify(initial));
    return initial;
  }
  return [];
}

function getLocalActions(userId: string): RecoveryActionRecord[] {
  try {
    const raw = localStorage.getItem(LOCAL_KEYS.actions);
    if (raw) return JSON.parse(raw) as RecoveryActionRecord[];
  } catch {
    // ignore
  }
  const seeded = localStorage.getItem(LOCAL_KEYS.seeded);
  if (!seeded) {
    const initial = createInitialSampleActions(userId);
    localStorage.setItem(LOCAL_KEYS.actions, JSON.stringify(initial));
    localStorage.setItem(LOCAL_KEYS.seeded, 'true');
    return initial;
  }
  return [];
}

function saveLocalState(
  profile: UserProfile,
  scans: ScanRecord[],
  actions: RecoveryActionRecord[],
): void {
  localStorage.setItem(LOCAL_KEYS.profile, JSON.stringify(profile));
  localStorage.setItem(LOCAL_KEYS.scans, JSON.stringify(scans));
  localStorage.setItem(LOCAL_KEYS.actions, JSON.stringify(actions));
  localStorage.setItem(LOCAL_KEYS.seeded, 'true');
}

export async function loadInitialPersistence(): Promise<PersistenceState> {
  if (isFirebaseConfigured) {
    try {
      const fbUser = await ensureFirebaseUser();
      const { db } = getFirebaseServices();
      if (fbUser && db) {
        const userId = fbUser.uid;
        const userRef = doc(db, 'users', userId);
        const userSnap = await getDoc(userRef);

        let profile: UserProfile;
        if (userSnap.exists()) {
          profile = userSnap.data() as UserProfile;
        } else {
          profile = {
            userId,
            name: fbUser.displayName || 'Greenovate User',
            email: fbUser.email || 'anonymous@recycle-ai.app',
            ecoPoints: 0,
            role: 'user',
            createdAt: new Date().toISOString(),
          };
          await setDoc(userRef, profile);
        }

        const scansSnap = await getDocs(
          query(
            collection(db, 'scans'),
            where('userId', '==', userId),
            orderBy('createdAt', 'desc'),
          ),
        );
        const actionsSnap = await getDocs(
          query(
            collection(db, 'recoveryActions'),
            where('userId', '==', userId),
            orderBy('createdAt', 'desc'),
          ),
        );

        const scans = scansSnap.docs.map((d) => d.data() as ScanRecord);
        const actions = actionsSnap.docs.map((d) => d.data() as RecoveryActionRecord);

        return {
          mode: 'firebase',
          userId,
          profile,
          scans,
          actions,
        };
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Firebase connection failed';
      const userId = 'local-demo-user';
      const profile = getLocalProfile(userId);
      const scans = getLocalScans(userId);
      const actions = getLocalActions(userId);
      return {
        mode: 'local-fallback',
        userId,
        profile,
        scans,
        actions,
        firebaseError: `Firebase unavailable (${msg}). Using localStorage fallback.`,
      };
    }
  }

  const userId = 'local-demo-user';
  const profile = getLocalProfile(userId);
  const scans = getLocalScans(userId);
  const actions = getLocalActions(userId);
  return {
    mode: 'local-fallback',
    userId,
    profile,
    scans,
    actions,
  };
}

export async function persistScan(
  mode: 'firebase' | 'local-fallback',
  scan: ScanRecord,
): Promise<void> {
  if (mode === 'firebase') {
    const { db } = getFirebaseServices();
    if (db) {
      await setDoc(doc(db, 'scans', scan.scanId), scan);
      return;
    }
  }
  const current = getLocalScans(scan.userId);
  const updated = [scan, ...current.filter((s) => s.scanId !== scan.scanId)];
  localStorage.setItem(LOCAL_KEYS.scans, JSON.stringify(updated));
  localStorage.setItem(LOCAL_KEYS.seeded, 'true');
}

export async function removeScan(
  mode: 'firebase' | 'local-fallback',
  userId: string,
  scanId: string,
): Promise<void> {
  if (mode === 'firebase') {
    const { db } = getFirebaseServices();
    if (db) {
      await deleteDoc(doc(db, 'scans', scanId));
      return;
    }
  }
  const current = getLocalScans(userId);
  const updated = current.filter((s) => s.scanId !== scanId);
  localStorage.setItem(LOCAL_KEYS.scans, JSON.stringify(updated));
}

export async function recordRecoveryAction(params: {
  mode: 'firebase' | 'local-fallback';
  userId: string;
  scan: ScanRecord;
  actionType: RecoveryActionType;
  estimatedWeightKg: number | null;
  rewardConfig: RewardConfig;
  existingActions: RecoveryActionRecord[];
}): Promise<{ action: RecoveryActionRecord; pointsAwarded: number }> {
  const { mode, userId, scan, actionType, estimatedWeightKg, rewardConfig, existingActions } =
    params;

  const deterministicId = `${scan.scanId}_${actionType}`;
  const duplicate = existingActions.find(
    (a) =>
      a.actionId === deterministicId ||
      (a.scanId === scan.scanId && a.actionType === actionType),
  );
  if (duplicate) {
    throw new Error(
      `You already recorded "${actionType}" for "${scan.itemName}". Duplicate eco-point claims are disabled.`,
    );
  }

  const pointsAwarded = rewardConfig[actionType];
  const newAction: RecoveryActionRecord = {
    actionId: deterministicId,
    userId,
    scanId: scan.scanId,
    itemName: scan.itemName,
    category: scan.category,
    actionType,
    estimatedWeightKg,
    completionStatus: 'completed',
    pointsAwarded,
    isSampleData: scan.isSampleData,
    createdAt: new Date().toISOString(),
  };

  if (mode === 'firebase') {
    const { db } = getFirebaseServices();
    if (db) {
      const actionRef = doc(db, 'recoveryActions', deterministicId);
      const existingSnap = await getDoc(actionRef);
      if (existingSnap.exists()) {
        throw new Error('This recovery action was already recorded.');
      }
      await setDoc(actionRef, newAction);
      await updateDoc(doc(db, 'users', userId), {
        ecoPoints: increment(pointsAwarded),
      });
      return { action: newAction, pointsAwarded };
    }
  }

  const profile = getLocalProfile(userId);
  const updatedProfile: UserProfile = {
    ...profile,
    ecoPoints: profile.ecoPoints + pointsAwarded,
  };
  const updatedActions = [newAction, ...existingActions];
  const currentScans = getLocalScans(userId);
  saveLocalState(updatedProfile, currentScans, updatedActions);
  return { action: newAction, pointsAwarded };
}

export function resetLocalDemoData(userId: string): {
  profile: UserProfile;
  scans: ScanRecord[];
  actions: RecoveryActionRecord[];
} {
  const scans = createInitialSampleScans(userId);
  const actions = createInitialSampleActions(userId);
  const totalSamplePoints = actions.reduce((sum, a) => sum + a.pointsAwarded, 0);
  const profile: UserProfile = {
    userId,
    name: 'Greenovate Participant',
    email: 'participant@greenovate.demo',
    ecoPoints: totalSamplePoints,
    role: 'admin-demo',
    createdAt: new Date().toISOString(),
  };
  saveLocalState(profile, scans, actions);
  return { profile, scans, actions };
}

export function clearLocalHistoryOnly(userId: string): {
  profile: UserProfile;
  scans: ScanRecord[];
  actions: RecoveryActionRecord[];
} {
  const profile: UserProfile = {
    userId,
    name: 'Greenovate Participant',
    email: 'participant@greenovate.demo',
    ecoPoints: 0,
    role: 'admin-demo',
    createdAt: new Date().toISOString(),
  };
  saveLocalState(profile, [], []);
  return { profile, scans: [], actions: [] };
}
