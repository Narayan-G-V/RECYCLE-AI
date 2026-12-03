import React, { useMemo, useState } from 'react';
import { AlertCircle, CheckCircle2, Info, Recycle, Scale, ShieldAlert, Sparkles } from 'lucide-react';
import type { RecoveryActionType, ScanRecord } from '../../shared/types.ts';
import { ACTION_LABELS } from '../config/rewards.ts';
import { useApp } from '../context/AppContext.tsx';

interface RecoveryLoggerProps {
  scan: ScanRecord;
  compact?: boolean;
}

export const RecoveryLogger: React.FC<RecoveryLoggerProps> = ({ scan, compact = false }) => {
  const { actions, rewardConfig, claimRecoveryAction } = useApp();
  const [weightInput, setWeightInput] = useState<string>('');
  const [submittingType, setSubmittingType] = useState<RecoveryActionType | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(
    null,
  );

  const claimedTypes = useMemo(() => {
    const map = new Set<RecoveryActionType>();
    for (const a of actions) {
      if (a.scanId === scan.scanId) {
        map.add(a.actionType);
      }
    }
    return map;
  }, [actions, scan.scanId]);

  const handleClaim = async (actionType: RecoveryActionType) => {
    setFeedback(null);
    let parsedWeight: number | null = null;
    if (weightInput.trim() !== '') {
      const val = Number(weightInput);
      if (Number.isNaN(val) || val <= 0 || val > 500) {
        setFeedback({
          type: 'error',
          message: 'Please enter a valid positive weight in kg (e.g. 0.05) or leave blank.',
        });
        return;
      }
      parsedWeight = Math.round(val * 1000) / 1000;
    }

    setSubmittingType(actionType);
    try {
      const res = await claimRecoveryAction(scan, actionType, parsedWeight);
      setFeedback({
        type: 'success',
        message: `Recorded "${ACTION_LABELS[actionType].label}" (+${res.pointsAwarded} demo eco-points).`,
      });
    } catch (err: unknown) {
      setFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : 'Could not record action.',
      });
    } finally {
      setSubmittingType(null);
    }
  };

  const actionOptions: Array<{
    type: RecoveryActionType;
    icon: React.FC<{ className?: string }>;
    disabledReason?: string;
  }> = [
    { type: 'segregated', icon: ShieldAlert },
    {
      type: 'reused',
      icon: Sparkles,
      disabledReason: scan.isHazardous
        ? 'Reuse logging disabled for hazardous items.'
        : undefined,
    },
    { type: 'recycled', icon: Recycle },
  ];

  return (
    <div
      className={`rounded-2xl border border-emerald-200/80 bg-emerald-50/50 ${
        compact ? 'p-4' : 'p-5'
      } space-y-3.5`}
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h4 className="font-display text-sm font-bold text-forest-900 flex items-center gap-2">
            Log Completed Recovery Action
          </h4>
          <p className="text-xs text-slate-600 mt-0.5 flex items-center gap-1.5">
            <Info className="h-3.5 w-3.5 text-forest-600 shrink-0" />
            Scanning alone earns 0 points. Record an action only after you complete it.
          </p>
        </div>

        <label className="flex items-center gap-1.5 text-xs text-slate-700 bg-white border border-slate-200 rounded-lg px-2.5 py-1.5">
          <Scale className="h-3.5 w-3.5 text-slate-400" />
          <input
            type="number"
            min="0.001"
            max="500"
            step="0.01"
            value={weightInput}
            onChange={(e) => setWeightInput(e.target.value)}
            placeholder="Est. kg (optional)"
            className="w-28 bg-transparent text-xs focus:outline-none"
          />
        </label>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
        {actionOptions.map(({ type, icon: Icon, disabledReason }) => {
          const isClaimed = claimedTypes.has(type);
          const pts = rewardConfig[type];
          const isDisabled = isClaimed || Boolean(disabledReason) || submittingType !== null;
          return (
            <button
              key={type}
              type="button"
              disabled={isDisabled}
              onClick={() => handleClaim(type)}
              title={disabledReason || ACTION_LABELS[type].shortDesc}
              className={`flex flex-col items-start justify-between rounded-xl border p-3 text-left transition-all ${
                isClaimed
                  ? 'border-emerald-300 bg-emerald-100/80 text-emerald-900 cursor-default'
                  : disabledReason
                    ? 'border-slate-200 bg-slate-100 text-slate-400 cursor-not-allowed'
                    : 'border-slate-200 bg-white hover:border-forest-500 hover:shadow-xs text-slate-800'
              }`}
            >
              <div className="flex w-full items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold">
                  {isClaimed ? (
                    <CheckCircle2 className="h-4 w-4 text-emerald-700" />
                  ) : (
                    <Icon className="h-4 w-4 text-forest-600" />
                  )}
                  {ACTION_LABELS[type].label}
                </span>
                <span
                  className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                    isClaimed
                      ? 'bg-emerald-200 text-emerald-900'
                      : 'bg-forest-100 text-forest-800'
                  }`}
                >
                  {isClaimed ? 'Recorded' : `+${pts} pts`}
                </span>
              </div>
              <p className="mt-1.5 text-[11px] text-slate-500 leading-snug">
                {disabledReason || ACTION_LABELS[type].shortDesc}
              </p>
            </button>
          );
        })}
      </div>

      {feedback && (
        <div
          className={`flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium ${
            feedback.type === 'success'
              ? 'bg-emerald-100 text-emerald-900 border border-emerald-200'
              : 'bg-rose-50 text-rose-800 border border-rose-200'
          }`}
        >
          {feedback.type === 'success' ? (
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-700" />
          ) : (
            <AlertCircle className="h-4 w-4 shrink-0 text-rose-600" />
          )}
          <span>{feedback.message}</span>
        </div>
      )}
    </div>
  );
};
