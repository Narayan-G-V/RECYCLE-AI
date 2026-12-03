import React, { useMemo, useState } from 'react';
import {
  Award,
  BarChart3,
  Camera,
  CheckCircle2,
  Info,
  Lock,
  Recycle,
  Scale,
  Sparkles,
  Trophy,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  ACHIEVEMENT_BADGES,
  ACTION_LABELS,
  SUSTAINABILITY_MILESTONES,
  getMilestoneProgress,
} from '../config/rewards.ts';
import { useApp } from '../context/AppContext.tsx';

type DateRangeFilter = '7d' | '30d' | 'all';

const CHART_COLORS = [
  '#1e653a',
  '#10b981',
  '#0284c7',
  '#f59e0b',
  '#8b5cf6',
  '#ec4899',
  '#ef4444',
  '#64748b',
  '#14b8a6',
];

export const ImpactPage: React.FC = () => {
  const { scans, actions, profile, hasSampleData } = useApp();
  const [dateFilter, setDateFilter] = useState<DateRangeFilter>('all');

  const cutoffMs = useMemo(() => {
    if (dateFilter === 'all') return 0;
    const days = dateFilter === '7d' ? 7 : 30;
    return Date.now() - days * 24 * 60 * 60 * 1000;
  }, [dateFilter]);

  const filteredScans = useMemo(
    () => scans.filter((s) => new Date(s.createdAt).getTime() >= cutoffMs),
    [scans, cutoffMs],
  );

  const filteredActions = useMemo(
    () => actions.filter((a) => new Date(a.createdAt).getTime() >= cutoffMs),
    [actions, cutoffMs],
  );

  const segregatedCount = filteredActions.filter((a) => a.actionType === 'segregated').length;
  const reusedCount = filteredActions.filter((a) => a.actionType === 'reused').length;
  const recycledCount = filteredActions.filter((a) => a.actionType === 'recycled').length;

  const uniqueCategories = useMemo(
    () => new Set(filteredScans.map((s) => s.category)).size,
    [filteredScans],
  );

  const weightStats = useMemo(() => {
    const withWeight = filteredActions.filter(
      (a) => typeof a.estimatedWeightKg === 'number' && a.estimatedWeightKg > 0,
    );
    const totalKg = withWeight.reduce((sum, a) => sum + (a.estimatedWeightKg ?? 0), 0);
    return { countWithWeight: withWeight.length, totalKg };
  }, [filteredActions]);

  // Pie Chart + Category Distribution data
  const categoryChartData = useMemo(() => {
    const counts = new Map<string, number>();
    for (const s of filteredScans) {
      counts.set(s.category, (counts.get(s.category) ?? 0) + 1);
    }
    return Array.from(counts.entries())
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value);
  }, [filteredScans]);

  // Weekly / Daily Activity Chart (last 7 days)
  const weeklyActivityData = useMemo(() => {
    const days: Array<{ label: string; key: string; scans: number; actions: number }> = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const key = d.toISOString().slice(0, 10);
      const label = d.toLocaleDateString(undefined, { weekday: 'short', day: 'numeric' });
      days.push({ label, key, scans: 0, actions: 0 });
    }
    const dayMap = new Map(days.map((d) => [d.key, d]));
    for (const s of filteredScans) {
      const key = s.createdAt.slice(0, 10);
      const bucket = dayMap.get(key);
      if (bucket) bucket.scans += 1;
    }
    for (const a of filteredActions) {
      const key = a.createdAt.slice(0, 10);
      const bucket = dayMap.get(key);
      if (bucket) bucket.actions += 1;
    }
    return days;
  }, [filteredScans, filteredActions]);

  // Recovery Activity Breakdown
  const recoveryBreakdownData = useMemo(
    () => [
      { action: 'Segregated', count: segregatedCount, fill: '#0284c7' },
      { action: 'Reused', count: reusedCount, fill: '#10b981' },
      { action: 'Recycled', count: recycledCount, fill: '#1e653a' },
    ],
    [segregatedCount, reusedCount, recycledCount],
  );

  // Gamification totals (all-time)
  const allSegregated = actions.filter((a) => a.actionType === 'segregated').length;
  const allReused = actions.filter((a) => a.actionType === 'reused').length;
  const allRecycled = actions.filter((a) => a.actionType === 'recycled').length;
  const milestone = getMilestoneProgress(profile.ecoPoints);

  return (
    <div className="space-y-6">
      {/* Transparency & Date Filter Header */}
      <section className="rounded-2xl bg-white border border-slate-200/80 shadow-2xs p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 flex-wrap">
            <h2 className="font-display text-base font-bold text-slate-900">
              Impact &amp; Recovery Analytics
            </h2>
            {hasSampleData && (
              <span className="rounded-full bg-amber-100 border border-amber-200 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800">
                Includes Sample Demo Records
              </span>
            )}
          </div>
          <p className="text-xs text-slate-500 flex items-center gap-1.5">
            <Info className="h-3.5 w-3.5 text-forest-600 shrink-0" />
            Metrics separate AI scans from user-reported recovery actions. Weight reflects only
            user-entered estimates.
          </p>
        </div>

        <div className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-1 self-start">
          {(
            [
              { id: '7d', label: 'Last 7 days' },
              { id: '30d', label: 'Last 30 days' },
              { id: 'all', label: 'All time' },
            ] as const
          ).map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setDateFilter(opt.id)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                dateFilter === opt.id
                  ? 'bg-forest-700 text-white shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </section>

      {/* Metric Cards */}
      <section className="grid grid-cols-2 lg:grid-cols-6 gap-3.5">
        <div className="rounded-2xl bg-white border border-slate-200/80 p-4 shadow-2xs">
          <span className="text-[11px] font-medium text-slate-500 flex items-center gap-1">
            <Camera className="h-3.5 w-3.5 text-forest-600" /> Items Scanned
          </span>
          <p className="mt-1.5 font-display text-2xl font-bold text-slate-900">
            {filteredScans.length}
          </p>
        </div>
        <div className="rounded-2xl bg-white border border-slate-200/80 p-4 shadow-2xs">
          <span className="text-[11px] font-medium text-slate-500 flex items-center gap-1">
            <BarChart3 className="h-3.5 w-3.5 text-sky-600" /> Categories
          </span>
          <p className="mt-1.5 font-display text-2xl font-bold text-slate-900">
            {uniqueCategories}
          </p>
        </div>
        <div className="rounded-2xl bg-white border border-slate-200/80 p-4 shadow-2xs">
          <span className="text-[11px] font-medium text-slate-500 flex items-center gap-1">
            <CheckCircle2 className="h-3.5 w-3.5 text-sky-600" /> Segregated
          </span>
          <p className="mt-1.5 font-display text-2xl font-bold text-slate-900">
            {segregatedCount}
          </p>
        </div>
        <div className="rounded-2xl bg-white border border-slate-200/80 p-4 shadow-2xs">
          <span className="text-[11px] font-medium text-slate-500 flex items-center gap-1">
            <Sparkles className="h-3.5 w-3.5 text-emerald-600" /> Reused
          </span>
          <p className="mt-1.5 font-display text-2xl font-bold text-slate-900">{reusedCount}</p>
        </div>
        <div className="rounded-2xl bg-white border border-slate-200/80 p-4 shadow-2xs">
          <span className="text-[11px] font-medium text-slate-500 flex items-center gap-1">
            <Recycle className="h-3.5 w-3.5 text-forest-700" /> Recycled
          </span>
          <p className="mt-1.5 font-display text-2xl font-bold text-slate-900">{recycledCount}</p>
        </div>
        <div className="rounded-2xl bg-white border border-slate-200/80 p-4 shadow-2xs">
          <span className="text-[11px] font-medium text-slate-500 flex items-center gap-1">
            <Scale className="h-3.5 w-3.5 text-amber-600" /> Reported kg
          </span>
          <p className="mt-1.5 font-display text-2xl font-bold text-slate-900">
            {weightStats.countWithWeight > 0 ? `${weightStats.totalKg.toFixed(2)}` : '—'}
          </p>
        </div>
      </section>

      {/* Recharts Visualizations */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* 1. Waste Classification Pie Chart */}
        <div className="rounded-2xl bg-white border border-slate-200/80 shadow-2xs p-5">
          <h3 className="font-display text-sm font-bold text-slate-900">
            Waste Classification Breakdown
          </h3>
          <p className="text-xs text-slate-500 mb-3">Share of scanned items by material category</p>
          {categoryChartData.length === 0 ? (
            <div className="h-64 flex items-center justify-center text-xs text-slate-400">
              No scan data in selected date window.
            </div>
          ) : (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={categoryChartData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={52}
                    outerRadius={86}
                    paddingAngle={3}
                  >
                    {categoryChartData.map((_, idx) => (
                      <Cell key={idx} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: '11px' }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* 2. Weekly Scanning & Recovery Activity */}
        <div className="rounded-2xl bg-white border border-slate-200/80 shadow-2xs p-5">
          <h3 className="font-display text-sm font-bold text-slate-900">
            Weekly Scanning vs. Recovery Activity
          </h3>
          <p className="text-xs text-slate-500 mb-3">Last 7 days comparison</p>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={weeklyActivityData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: '11px' }} />
                <Bar dataKey="scans" name="AI Scans" fill="#4f9e6a" radius={[4, 4, 0, 0]} />
                <Bar dataKey="actions" name="Recovery Actions" fill="#164e2d" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* 3. Waste Category Distribution */}
        <div className="rounded-2xl bg-white border border-slate-200/80 shadow-2xs p-5">
          <h3 className="font-display text-sm font-bold text-slate-900">
            Waste Category Distribution
          </h3>
          <p className="text-xs text-slate-500 mb-3">Item count across material streams</p>
          {categoryChartData.length === 0 ? (
            <div className="h-64 flex items-center justify-center text-xs text-slate-400">
              No category data in selected date window.
            </div>
          ) : (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={categoryChartData} layout="vertical" margin={{ left: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11 }} />
                  <YAxis dataKey="name" type="category" width={120} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="value" name="Scans" fill="#2f804d" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* 4. Recovery Activity Breakdown */}
        <div className="rounded-2xl bg-white border border-slate-200/80 shadow-2xs p-5">
          <h3 className="font-display text-sm font-bold text-slate-900">
            User-Reported Recovery Breakdown
          </h3>
          <p className="text-xs text-slate-500 mb-3">
            Verified completion logs (excludes unactioned scans)
          </p>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={recoveryBreakdownData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="action" tick={{ fontSize: 12 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="count" name="Completed Actions" radius={[6, 6, 0, 0]}>
                  {recoveryBreakdownData.map((entry, idx) => (
                    <Cell key={idx} fill={entry.fill} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </section>

      {/* Eco-Points, Milestones, Badges & Activity History */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 rounded-2xl bg-white border border-slate-200/80 shadow-2xs p-5 space-y-5">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-display text-base font-bold text-slate-900 flex items-center gap-2">
                <Trophy className="h-4 w-4 text-amber-500" />
                Eco-Points &amp; Milestones
              </h3>
              <p className="text-xs text-slate-500">Demo sustainability reward progression</p>
            </div>
            <span className="font-display text-2xl font-extrabold text-forest-800">
              {profile.ecoPoints} pts
            </span>
          </div>

          <div className="rounded-xl bg-forest-50 border border-forest-100 p-4 space-y-2">
            <div className="flex items-center justify-between text-xs font-semibold text-forest-900">
              <span>
                Level {milestone.current.level}: {milestone.current.name}
              </span>
              <span>{milestone.progressPercent}%</span>
            </div>
            <div className="h-2.5 w-full rounded-full bg-white overflow-hidden border border-forest-200">
              <div
                className="h-full rounded-full bg-forest-600 transition-all duration-500"
                style={{ width: `${milestone.progressPercent}%` }}
              />
            </div>
            <p className="text-[11px] text-forest-800">
              {milestone.current.nextPoints !== null
                ? `${milestone.pointsToNext} more demo eco-points to reach the next milestone.`
                : 'Highest sustainability milestone unlocked!'}
            </p>
          </div>

          <div className="space-y-2">
            <p className="text-xs font-semibold text-slate-700">Milestone Tiers</p>
            <div className="space-y-1.5">
              {SUSTAINABILITY_MILESTONES.map((m) => {
                const reached = profile.ecoPoints >= m.minPoints;
                return (
                  <div
                    key={m.level}
                    className={`flex items-center justify-between rounded-lg px-3 py-2 text-xs ${
                      reached
                        ? 'bg-emerald-50 text-emerald-900 font-medium'
                        : 'bg-slate-50 text-slate-500'
                    }`}
                  >
                    <span>
                      Lv.{m.level} · {m.name}
                    </span>
                    <span>{m.minPoints}+ pts</span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        <div className="lg:col-span-7 space-y-6">
          {/* Achievement Badges */}
          <div className="rounded-2xl bg-white border border-slate-200/80 shadow-2xs p-5 space-y-3">
            <h3 className="font-display text-base font-bold text-slate-900 flex items-center gap-2">
              <Award className="h-4 w-4 text-forest-600" />
              Achievement Badges
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {ACHIEVEMENT_BADGES.map((badge) => {
                const unlocked = badge.checkUnlocked({
                  ecoPoints: profile.ecoPoints,
                  totalScans: scans.length,
                  segregatedCount: allSegregated,
                  reusedCount: allReused,
                  recycledCount: allRecycled,
                });
                return (
                  <div
                    key={badge.id}
                    className={`rounded-xl border p-3.5 flex items-start gap-3 ${
                      unlocked
                        ? 'border-emerald-200 bg-emerald-50/60'
                        : 'border-slate-200 bg-slate-50 opacity-75'
                    }`}
                  >
                    <div
                      className={`h-8 w-8 rounded-lg flex items-center justify-center shrink-0 ${
                        unlocked ? 'bg-emerald-600 text-white' : 'bg-slate-200 text-slate-500'
                      }`}
                    >
                      {unlocked ? <Award className="h-4 w-4" /> : <Lock className="h-4 w-4" />}
                    </div>
                    <div>
                      <p className="text-xs font-bold text-slate-900">{badge.title}</p>
                      <p className="text-[11px] text-slate-600 mt-0.5">{badge.description}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Activity History */}
          <div className="rounded-2xl bg-white border border-slate-200/80 shadow-2xs p-5 space-y-3">
            <h3 className="font-display text-base font-bold text-slate-900">
              Eco-Points Activity History
            </h3>
            {actions.length === 0 ? (
              <p className="text-xs text-slate-500">
                No recovery actions recorded yet. Scan an item and log segregation, reuse, or
                recycling to earn Eco-Points.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500">
                      <th className="py-2 pr-3 font-semibold">Item</th>
                      <th className="py-2 pr-3 font-semibold">Action</th>
                      <th className="py-2 pr-3 font-semibold">Weight</th>
                      <th className="py-2 font-semibold text-right">Points</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {actions.slice(0, 10).map((act) => (
                      <tr key={act.actionId}>
                        <td className="py-2.5 pr-3 font-medium text-slate-900">
                          {act.itemName}
                          {act.isSampleData && (
                            <span className="ml-1.5 rounded bg-amber-100 px-1 py-0.5 text-[9px] font-bold text-amber-800">
                              SAMPLE
                            </span>
                          )}
                        </td>
                        <td className="py-2.5 pr-3 text-slate-600">
                          {ACTION_LABELS[act.actionType].label}
                        </td>
                        <td className="py-2.5 pr-3 text-slate-500">
                          {act.estimatedWeightKg ? `${act.estimatedWeightKg} kg` : '—'}
                        </td>
                        <td className="py-2.5 font-bold text-emerald-700 text-right">
                          +{act.pointsAwarded}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
};
