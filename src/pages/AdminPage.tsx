import React, { useMemo, useState } from 'react';
import {
  Activity,
  CheckCircle2,
  Database,
  RotateCcw,
  Settings,
  ShieldAlert,
  Trash2,
} from 'lucide-react';
import { DEFAULT_REWARD_CONFIG, type RewardConfig } from '../../shared/types.ts';
import { ACTION_LABELS } from '../config/rewards.ts';
import { useApp } from '../context/AppContext.tsx';

export const AdminPage: React.FC = () => {
  const {
    scans,
    actions,
    profile,
    persistenceMode,
    rewardConfig,
    updateRewardConfig,
    restoreDemoSamples,
    clearAllData,
  } = useApp();

  const [draftRewards, setDraftRewards] = useState<RewardConfig>(rewardConfig);
  const [savedToast, setSavedToast] = useState<string | null>(null);

  const topMaterials = useMemo(() => {
    const counts = new Map<string, number>();
    for (const s of scans) {
      counts.set(s.material, (counts.get(s.material) ?? 0) + 1);
    }
    return Array.from(counts.entries())
      .map(([material, count]) => ({ material, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 6);
  }, [scans]);

  const categoryDistribution = useMemo(() => {
    const counts = new Map<string, number>();
    for (const s of scans) {
      counts.set(s.category, (counts.get(s.category) ?? 0) + 1);
    }
    return Array.from(counts.entries())
      .map(([category, count]) => ({
        category,
        count,
        percent: scans.length > 0 ? Math.round((count / scans.length) * 100) : 0,
      }))
      .sort((a, b) => b.count - a.count);
  }, [scans]);

  const recoveryRate = useMemo(() => {
    if (scans.length === 0) return 0;
    const recoveredScanIds = new Set(actions.map((a) => a.scanId));
    return Math.round((recoveredScanIds.size / scans.length) * 100);
  }, [scans, actions]);

  const recentFeed = useMemo(() => {
    const scanEvents = scans.map((s) => ({
      id: `s-${s.scanId}`,
      label: `Scanned "${s.itemName}" (${s.category})`,
      tag: s.source === 'gemini-ai' ? 'Live AI' : 'Sample',
      createdAt: s.createdAt,
    }));
    const actionEvents = actions.map((a) => ({
      id: `a-${a.actionId}`,
      label: `Logged ${ACTION_LABELS[a.actionType].label} for "${a.itemName}" (+${a.pointsAwarded} pts)`,
      tag: 'Recovery',
      createdAt: a.createdAt,
    }));
    return [...scanEvents, ...actionEvents]
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .slice(0, 8);
  }, [scans, actions]);

  const handleSaveRewards = (e: React.FormEvent) => {
    e.preventDefault();
    updateRewardConfig({
      segregated: Math.max(0, Number(draftRewards.segregated) || 0),
      reused: Math.max(0, Number(draftRewards.reused) || 0),
      recycled: Math.max(0, Number(draftRewards.recycled) || 0),
    });
    setSavedToast('Demo reward values updated.');
    setTimeout(() => setSavedToast(null), 3000);
  };

  return (
    <div className="space-y-6">
      {/* Honest Demonstration Disclaimer */}
      <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 flex items-start gap-3">
        <ShieldAlert className="h-5 w-5 text-amber-700 shrink-0 mt-0.5" />
        <div className="text-xs sm:text-sm text-amber-900">
          <p className="font-bold">Demonstration Administrative Dashboard</p>
          <p className="mt-0.5">
            This view aggregates current workspace data ({persistenceMode === 'firebase' ? 'Firestore user scope' : 'local demo storage'}) for hackathon demonstration purposes. Production multi-tenant admin access requires server-side role verification and Firebase Custom Claims.
          </p>
        </div>
      </div>

      {/* KPI Row */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl bg-white border border-slate-200/80 p-5 shadow-2xs">
          <span className="text-xs font-medium text-slate-500">Total Platform Scans</span>
          <p className="mt-1.5 font-display text-3xl font-bold text-slate-900">{scans.length}</p>
          <p className="mt-1 text-xs text-slate-500">Aggregated across current dataset</p>
        </div>

        <div className="rounded-2xl bg-white border border-slate-200/80 p-5 shadow-2xs">
          <span className="text-xs font-medium text-slate-500">Active User Profile</span>
          <p className="mt-1.5 font-display text-xl font-bold text-slate-900 truncate">
            {profile.name}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {actions.length} actions · {profile.ecoPoints} eco-points
          </p>
        </div>

        <div className="rounded-2xl bg-white border border-slate-200/80 p-5 shadow-2xs">
          <span className="text-xs font-medium text-slate-500">Scan-to-Recovery Rate</span>
          <p className="mt-1.5 font-display text-3xl font-bold text-forest-800">{recoveryRate}%</p>
          <p className="mt-1 text-xs text-slate-500">Scans with ≥1 logged action</p>
        </div>

        <div className="rounded-2xl bg-white border border-slate-200/80 p-5 shadow-2xs">
          <span className="text-xs font-medium text-slate-500">Hazardous Items Flagged</span>
          <p className="mt-1.5 font-display text-3xl font-bold text-rose-700">
            {scans.filter((s) => s.isHazardous).length}
          </p>
          <p className="mt-1 text-xs text-slate-500">Routed to cautionary handling</p>
        </div>
      </section>

      {/* Materials & Category Distribution */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-2xl bg-white border border-slate-200/80 p-5 shadow-2xs space-y-3">
          <h3 className="font-display text-base font-bold text-slate-900">
            Most Frequently Identified Materials
          </h3>
          {topMaterials.length === 0 ? (
            <p className="text-xs text-slate-500">No material records available yet.</p>
          ) : (
            <div className="space-y-2.5">
              {topMaterials.map((m) => (
                <div
                  key={m.material}
                  className="flex items-center justify-between rounded-xl bg-slate-50 border border-slate-100 px-3.5 py-2.5 text-xs"
                >
                  <span className="font-semibold text-slate-800">{m.material}</span>
                  <span className="rounded-full bg-forest-100 px-2.5 py-0.5 font-bold text-forest-800">
                    {m.count} {m.count === 1 ? 'scan' : 'scans'}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-2xl bg-white border border-slate-200/80 p-5 shadow-2xs space-y-3">
          <h3 className="font-display text-base font-bold text-slate-900">
            Category Distribution
          </h3>
          {categoryDistribution.length === 0 ? (
            <p className="text-xs text-slate-500">No category data available yet.</p>
          ) : (
            <div className="space-y-3">
              {categoryDistribution.map((c) => (
                <div key={c.category} className="space-y-1 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-medium text-slate-700">{c.category}</span>
                    <span className="font-semibold text-slate-900">
                      {c.count} ({c.percent}%)
                    </span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-forest-600"
                      style={{ width: `${c.percent}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Recent Activity & Config */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 rounded-2xl bg-white border border-slate-200/80 p-5 shadow-2xs space-y-3">
          <h3 className="font-display text-base font-bold text-slate-900 flex items-center gap-2">
            <Activity className="h-4 w-4 text-forest-600" />
            Recent Activity Feed
          </h3>
          {recentFeed.length === 0 ? (
            <p className="text-xs text-slate-500">No recent events.</p>
          ) : (
            <ul className="divide-y divide-slate-100 text-xs">
              {recentFeed.map((ev) => (
                <li key={ev.id} className="py-2.5 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-medium text-slate-800 truncate">{ev.label}</p>
                    <p className="text-[11px] text-slate-400">
                      {new Date(ev.createdAt).toLocaleString()}
                    </p>
                  </div>
                  <span className="shrink-0 rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-700">
                    {ev.tag}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="lg:col-span-5 space-y-5">
          {/* Configurable Reward Points */}
          <form
            onSubmit={handleSaveRewards}
            className="rounded-2xl bg-white border border-slate-200/80 p-5 shadow-2xs space-y-3.5"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-sm font-bold text-slate-900 flex items-center gap-2">
                <Settings className="h-4 w-4 text-forest-600" />
                Configurable Demo Reward Points
              </h3>
              <button
                type="button"
                onClick={() => setDraftRewards(DEFAULT_REWARD_CONFIG)}
                className="text-[11px] font-semibold text-forest-700 hover:underline"
              >
                Reset defaults
              </button>
            </div>

            <div className="grid grid-cols-3 gap-2.5 text-xs">
              <label className="space-y-1">
                <span className="block text-slate-600">Segregated</span>
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={draftRewards.segregated}
                  onChange={(e) =>
                    setDraftRewards((p) => ({ ...p, segregated: Number(e.target.value) }))
                  }
                  className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 font-semibold"
                />
              </label>
              <label className="space-y-1">
                <span className="block text-slate-600">Reused</span>
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={draftRewards.reused}
                  onChange={(e) =>
                    setDraftRewards((p) => ({ ...p, reused: Number(e.target.value) }))
                  }
                  className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 font-semibold"
                />
              </label>
              <label className="space-y-1">
                <span className="block text-slate-600">Recycled</span>
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={draftRewards.recycled}
                  onChange={(e) =>
                    setDraftRewards((p) => ({ ...p, recycled: Number(e.target.value) }))
                  }
                  className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 font-semibold"
                />
              </label>
            </div>

            <button
              type="submit"
              className="w-full rounded-xl bg-forest-700 px-3 py-2 text-xs font-semibold text-white hover:bg-forest-800"
            >
              Save Reward Config
            </button>

            {savedToast && (
              <p className="text-xs text-emerald-700 font-medium flex items-center gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5" /> {savedToast}
              </p>
            )}
          </form>

          {/* Local Demo Controls */}
          {persistenceMode === 'local-fallback' && (
            <div className="rounded-2xl bg-white border border-slate-200/80 p-5 shadow-2xs space-y-3">
              <h3 className="font-display text-sm font-bold text-slate-900 flex items-center gap-2">
                <Database className="h-4 w-4 text-forest-600" />
                Demo Dataset Controls (Local Storage)
              </h3>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={restoreDemoSamples}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                >
                  <RotateCcw className="h-3.5 w-3.5" /> Restore Sample Data
                </button>
                <button
                  type="button"
                  onClick={clearAllData}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                >
                  <Trash2 className="h-3.5 w-3.5" /> Clear All Records
                </button>
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
};
