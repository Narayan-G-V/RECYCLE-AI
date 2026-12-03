import React from 'react';
import {
  ArrowRight,
  Award,
  BookOpen,
  Camera,
  CheckCircle2,
  Database,
  Leaf,
  Recycle,
  ShieldAlert,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import { ACHIEVEMENT_BADGES, getMilestoneProgress } from '../config/rewards.ts';
import { useApp } from '../context/AppContext.tsx';

export const OverviewPage: React.FC = () => {
  const {
    setActivePage,
    openScanInReuse,
    profile,
    scans,
    actions,
    backendHealth,
    persistenceMode,
    hasSampleData,
    restoreDemoSamples,
  } = useApp();

  const milestone = getMilestoneProgress(profile.ecoPoints);
  const segregatedCount = actions.filter((a) => a.actionType === 'segregated').length;
  const reusedCount = actions.filter((a) => a.actionType === 'reused').length;
  const recycledCount = actions.filter((a) => a.actionType === 'recycled').length;
  const totalRecoveredKg = actions.reduce((sum, a) => sum + (a.estimatedWeightKg ?? 0), 0);

  const unlockedBadges = ACHIEVEMENT_BADGES.filter((b) =>
    b.checkUnlocked({
      ecoPoints: profile.ecoPoints,
      totalScans: scans.length,
      segregatedCount,
      reusedCount,
      recycledCount,
    }),
  );

  return (
    <div className="space-y-6">
      {/* Hero Banner */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-forest-900 via-forest-800 to-emerald-800 p-6 sm:p-8 text-white shadow-md">
        <div className="relative z-10 max-w-3xl space-y-4">
          <div className="inline-flex items-center gap-2 rounded-full bg-white/10 backdrop-blur-xs px-3 py-1 text-xs font-medium text-emerald-100 border border-white/15">
            <Leaf className="h-3.5 w-3.5 text-emerald-300" />
            <span>GREENOVATE &apos;26 · IISc Bengaluru Sustainability MVP</span>
          </div>

          <h2 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight leading-tight">
            Don&apos;t Just Dispose. Discover, Reuse &amp; Recycle.
          </h2>
          <p className="text-sm sm:text-base text-emerald-100/90 leading-relaxed max-w-2xl">
            Upload or capture a photo of any waste item. RE:CYCLE AI identifies the material,
            flags contamination or hazards, maps it to Indian municipal segregation streams, and
            surfaces safe reuse and recovery paths.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="button"
              onClick={() => setActivePage('scanner')}
              className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-forest-900 shadow-sm hover:bg-emerald-50 transition-colors"
            >
              <Camera className="h-4 w-4 text-forest-700" />
              Launch AI Waste Scanner
              <ArrowRight className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setActivePage('segregation')}
              className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-4 py-2.5 text-sm font-semibold text-white hover:bg-white/20 transition-colors"
            >
              <BookOpen className="h-4 w-4" />
              Segregation Lookup
            </button>
            {scans.length === 0 && (
              <button
                type="button"
                onClick={restoreDemoSamples}
                className="inline-flex items-center gap-2 rounded-xl border border-emerald-300/40 bg-emerald-500/20 px-4 py-2.5 text-sm font-semibold text-emerald-100 hover:bg-emerald-500/30 transition-colors"
              >
                Load Demo Sample Data
              </button>
            )}
          </div>
        </div>

        {/* Subtle decorative circles */}
        <div className="pointer-events-none absolute -right-12 -top-12 h-64 w-64 rounded-full bg-emerald-400/10 blur-2xl" />
        <div className="pointer-events-none absolute right-20 -bottom-16 h-48 w-48 rounded-full bg-emerald-300/10 blur-xl" />
      </section>

      {/* Transparency / Mode Banner */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-xs text-slate-600 shadow-2xs">
        <div className="flex flex-wrap items-center gap-3">
          <span className="inline-flex items-center gap-1.5 font-medium text-slate-800">
            <Sparkles className="h-3.5 w-3.5 text-forest-600" />
            Gemini Vision:{' '}
            {backendHealth?.geminiConfigured ? (
              <span className="text-emerald-700 font-semibold">Connected ({backendHealth.model})</span>
            ) : (
              <span className="text-amber-700 font-semibold">API key not set — Demo presets ready</span>
            )}
          </span>
          <span className="text-slate-300">|</span>
          <span className="inline-flex items-center gap-1.5 font-medium text-slate-800">
            <Database className="h-3.5 w-3.5 text-forest-600" />
            Persistence:{' '}
            <span className="font-semibold">
              {persistenceMode === 'firebase' ? 'Firebase Firestore' : 'LocalStorage Fallback'}
            </span>
          </span>
        </div>
        {hasSampleData && (
          <span className="rounded-full bg-amber-50 border border-amber-200 px-2.5 py-0.5 text-[11px] font-medium text-amber-800">
            Includes clearly labelled demo sample items
          </span>
        )}
      </div>

      {/* Key Metrics */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="rounded-2xl bg-white p-5 border border-slate-200/80 shadow-2xs">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Total Items Scanned</span>
            <Camera className="h-4 w-4 text-forest-600" />
          </div>
          <p className="mt-2 font-display text-3xl font-bold text-slate-900">{scans.length}</p>
          <p className="mt-1 text-xs text-slate-500">
            {scans.filter((s) => s.source === 'gemini-ai').length} live AI ·{' '}
            {scans.filter((s) => s.source === 'demo-sample').length} sample
          </p>
        </div>

        <div className="rounded-2xl bg-white p-5 border border-slate-200/80 shadow-2xs">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Reported Recovery Actions</span>
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
          </div>
          <p className="mt-2 font-display text-3xl font-bold text-slate-900">{actions.length}</p>
          <p className="mt-1 text-xs text-slate-500">
            {segregatedCount} segregated · {reusedCount} reused · {recycledCount} recycled
          </p>
        </div>

        <div className="rounded-2xl bg-white p-5 border border-slate-200/80 shadow-2xs">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Demo Eco-Points</span>
            <Award className="h-4 w-4 text-amber-600" />
          </div>
          <p className="mt-2 font-display text-3xl font-bold text-forest-800">{profile.ecoPoints}</p>
          <p className="mt-1 text-xs text-slate-500">
            {milestone.current.name} · {unlockedBadges.length}/{ACHIEVEMENT_BADGES.length} badges
          </p>
        </div>

        <div className="rounded-2xl bg-white p-5 border border-slate-200/80 shadow-2xs">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>User-Reported Weight</span>
            <TrendingUp className="h-4 w-4 text-sky-600" />
          </div>
          <p className="mt-2 font-display text-3xl font-bold text-slate-900">
            {totalRecoveredKg > 0 ? `${totalRecoveredKg.toFixed(2)} kg` : '—'}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Recorded only when weight is entered
          </p>
        </div>
      </section>

      {/* Two-Column Activity & Quick Workflows */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Recent Scans */}
        <div className="lg:col-span-2 rounded-2xl bg-white border border-slate-200/80 shadow-2xs p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-display text-base font-bold text-slate-900">Recent Waste Scans</h3>
              <p className="text-xs text-slate-500">
                Inspect classification results or launch reuse intelligence for any item.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setActivePage('history')}
              className="text-xs font-semibold text-forest-700 hover:text-forest-900 inline-flex items-center gap-1"
            >
              View all <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          {scans.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-200 p-8 text-center">
              <Recycle className="mx-auto h-8 w-8 text-slate-300" />
              <p className="mt-2 text-sm font-medium text-slate-700">No scans recorded yet</p>
              <p className="mt-1 text-xs text-slate-500">
                Scan a waste item or load sample data to explore RE:CYCLE AI.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {scans.slice(0, 4).map((scan) => (
                <div
                  key={scan.scanId}
                  className="flex items-center justify-between gap-4 rounded-xl border border-slate-100 bg-slate-50/70 p-3 hover:border-forest-200 transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <img
                      src={scan.imageReference}
                      alt={scan.itemName}
                      className="h-12 w-12 rounded-lg object-cover border border-slate-200 bg-white shrink-0"
                    />
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="text-sm font-semibold text-slate-900 truncate">
                          {scan.itemName}
                        </p>
                        {scan.isSampleData && (
                          <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800">
                            SAMPLE
                          </span>
                        )}
                        {scan.isHazardous && (
                          <span className="rounded bg-rose-100 px-1.5 py-0.5 text-[10px] font-semibold text-rose-800 inline-flex items-center gap-0.5">
                            <ShieldAlert className="h-3 w-3" /> Hazard
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-500 truncate">
                        {scan.category} · {scan.segregationCategory}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => openScanInReuse(scan.scanId)}
                    className="shrink-0 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-forest-800 hover:bg-forest-50"
                  >
                    Reuse Ideas
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Workflow Principles Card */}
        <div className="rounded-2xl bg-white border border-slate-200/80 shadow-2xs p-5 space-y-4">
          <h3 className="font-display text-base font-bold text-slate-900">
            How RE:CYCLE AI Works
          </h3>
          <ol className="space-y-3.5 text-xs text-slate-600">
            <li className="flex gap-3">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-forest-100 font-bold text-forest-800">
                1
              </span>
              <div>
                <p className="font-semibold text-slate-900">Capture &amp; Classify</p>
                <p>
                  Gemini Vision analyzes the actual photo for material, condition, contamination,
                  and uncertainty.
                </p>
              </div>
            </li>
            <li className="flex gap-3">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-forest-100 font-bold text-forest-800">
                2
              </span>
              <div>
                <p className="font-semibold text-slate-900">Prioritize Safe Reuse</p>
                <p>
                  Non-hazardous items receive step-by-step repair and upcycling ideas before
                  disposal.
                </p>
              </div>
            </li>
            <li className="flex gap-3">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-forest-100 font-bold text-forest-800">
                3
              </span>
              <div>
                <p className="font-semibold text-slate-900">Segregate &amp; Verify</p>
                <p>
                  Follow Indian municipal bin guidance, then log your completed recovery action to
                  earn Eco-Points.
                </p>
              </div>
            </li>
          </ol>

          <div className="rounded-xl bg-forest-50 border border-forest-100 p-3 text-[11px] text-forest-900">
            <strong>Integrity Guard:</strong> Scanning alone never counts as verified recycling.
            Points and recovery metrics update only when you record a completed action.
          </div>
        </div>
      </section>
    </div>
  );
};
