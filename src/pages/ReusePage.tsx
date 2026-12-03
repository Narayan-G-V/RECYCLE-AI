import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  Loader2,
  Recycle,
  ShieldAlert,
  Sparkles,
  Wrench,
} from 'lucide-react';
import { useApp } from '../context/AppContext.tsx';
import { ApiClientError, requestMoreReuseIdeas } from '../services/apiClient.ts';

export const ReusePage: React.FC = () => {
  const {
    scans,
    selectedScanId,
    setSelectedScanId,
    setActivePage,
    appendReuseIdeasToScan,
  } = useApp();

  const [isGenerating, setIsGenerating] = useState(false);
  const [genError, setGenError] = useState<string | null>(null);
  const [genSuccess, setGenSuccess] = useState<string | null>(null);

  const activeScan = useMemo(() => {
    if (scans.length === 0) return null;
    return scans.find((s) => s.scanId === selectedScanId) ?? scans[0];
  }, [scans, selectedScanId]);

  const handleGenerateMore = async () => {
    if (!activeScan) return;
    setGenError(null);
    setGenSuccess(null);
    setIsGenerating(true);
    try {
      const res = await requestMoreReuseIdeas({
        objectName: activeScan.itemName,
        category: activeScan.category,
        material: activeScan.material,
        condition: activeScan.condition,
        isContaminated: activeScan.isContaminated,
        isHazardous: activeScan.isHazardous,
        existingTitles: activeScan.recommendations.reuseIdeas.map((i) => i.title),
      });
      await appendReuseIdeasToScan(activeScan.scanId, res.ideas);
      setGenSuccess(`Added ${res.ideas.length} new Gemini reuse ideas for "${activeScan.itemName}".`);
    } catch (err: unknown) {
      if (err instanceof ApiClientError) {
        setGenError(err.message);
      } else {
        setGenError(err instanceof Error ? err.message : 'Could not generate more ideas.');
      }
    } finally {
      setIsGenerating(false);
    }
  };

  if (!activeScan) {
    return (
      <div className="rounded-2xl bg-white border border-slate-200/80 shadow-2xs p-10 text-center space-y-4">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-forest-50 text-forest-700">
          <Sparkles className="h-7 w-7" />
        </div>
        <h2 className="font-display text-lg font-bold text-slate-900">
          No Scanned Item Selected Yet
        </h2>
        <p className="text-sm text-slate-500 max-w-md mx-auto">
          Scan a waste item or load a sample item in the AI Waste Scanner to generate personalized
          reuse, repair, and responsible recovery pathways.
        </p>
        <button
          type="button"
          onClick={() => setActivePage('scanner')}
          className="inline-flex items-center gap-2 rounded-xl bg-forest-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-forest-800"
        >
          <Camera className="h-4 w-4" />
          Go to AI Waste Scanner
        </button>
      </div>
    );
  }

  const ideas = activeScan.recommendations.reuseIdeas;
  const repairs = activeScan.recommendations.repairPossibilities;

  return (
    <div className="space-y-6">
      {/* Item Selector Header */}
      <section className="rounded-2xl bg-white border border-slate-200/80 shadow-2xs p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-4 min-w-0">
          <img
            src={activeScan.imageReference}
            alt={activeScan.itemName}
            className="h-16 w-16 rounded-xl object-cover border border-slate-200 bg-white shrink-0"
          />
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="rounded-full bg-forest-100 px-2.5 py-0.5 text-[11px] font-semibold text-forest-800">
                {activeScan.category}
              </span>
              {activeScan.isSampleData && (
                <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                  SAMPLE ITEM
                </span>
              )}
            </div>
            <h2 className="mt-1 font-display text-lg font-bold text-slate-900 truncate">
              {activeScan.itemName}
            </h2>
            <p className="text-xs text-slate-500">
              {activeScan.material} · Condition: {activeScan.condition}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={activeScan.scanId}
            onChange={(e) => {
              setSelectedScanId(e.target.value);
              setGenError(null);
              setGenSuccess(null);
            }}
            aria-label="Select scanned item"
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs sm:text-sm font-medium text-slate-800 focus:border-forest-500 focus:outline-none"
          >
            {scans.map((s) => (
              <option key={s.scanId} value={s.scanId}>
                {s.itemName} ({s.category})
              </option>
            ))}
          </select>

          <button
            type="button"
            disabled={isGenerating || activeScan.isHazardous}
            onClick={handleGenerateMore}
            className="inline-flex items-center gap-2 rounded-xl bg-forest-700 px-4 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-forest-800 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            {isGenerating ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Generating...
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4" />
                Generate More Ideas (Gemini)
              </>
            )}
          </button>
        </div>
      </section>

      {genError && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-xs text-rose-800 flex items-start gap-2.5">
          <AlertTriangle className="h-4 w-4 text-rose-600 shrink-0 mt-0.5" />
          <span>{genError}</span>
        </div>
      )}

      {genSuccess && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-xs text-emerald-900 flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
          <span>{genSuccess}</span>
        </div>
      )}

      {/* Safety Guard Banner */}
      {(activeScan.isHazardous || activeScan.isContaminated) && (
        <div
          className={`rounded-2xl border p-4 flex items-start gap-3 ${
            activeScan.isHazardous
              ? 'border-rose-300 bg-rose-50 text-rose-900'
              : 'border-amber-300 bg-amber-50 text-amber-900'
          }`}
        >
          <ShieldAlert className="h-5 w-5 shrink-0 mt-0.5" />
          <div className="text-xs sm:text-sm space-y-1">
            <p className="font-bold">
              {activeScan.isHazardous
                ? 'Unsafe Reuse Blocked — Hazardous Material Detected'
                : 'Contamination Detected — Clean Thoroughly or Use Non-Food Reuse Only'}
            </p>
            <p>
              {activeScan.isHazardous
                ? 'RE:CYCLE AI never recommends DIY upcycling for hazardous, sharp, chemical, or lithium-battery e-waste. Prioritize safe collection or certified repair instead.'
                : `Contamination note: ${activeScan.contamination}. Avoid food or skin contact reuse unless completely sanitized.`}
            </p>
          </div>
        </div>
      )}

      {/* Reuse & Upcycling Cards */}
      <section className="space-y-3">
        <h3 className="font-display text-base font-bold text-slate-900">
          Creative Reuse &amp; Upcycling Opportunities
        </h3>

        {ideas.length === 0 ? (
          <div className="rounded-2xl bg-white border border-slate-200 p-6 text-sm text-slate-600">
            {activeScan.isHazardous
              ? 'No DIY reuse ideas are shown for safety. Follow the authorized disposal and repair options below.'
              : 'No reuse ideas recorded yet for this item. Click "Generate More Ideas (Gemini)" above when your API key is active, or proceed with recycling.'}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {ideas.map((idea, idx) => (
              <div
                key={`${idea.title}-${idx}`}
                className="rounded-2xl bg-white border border-slate-200/80 shadow-2xs p-5 flex flex-col justify-between space-y-4"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <h4 className="font-display text-base font-bold text-forest-900">
                      {idea.title}
                    </h4>
                    <span
                      className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                        idea.difficulty === 'Easy'
                          ? 'bg-emerald-100 text-emerald-800'
                          : idea.difficulty === 'Medium'
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-slate-200 text-slate-800'
                      }`}
                    >
                      {idea.difficulty}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed">{idea.description}</p>

                  {idea.materialsRequired.length > 0 && (
                    <div>
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1">
                        Materials Required
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {idea.materialsRequired.map((mat) => (
                          <span
                            key={mat}
                            className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] text-slate-700"
                          >
                            {mat}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1">
                      Step-by-Step Instructions
                    </p>
                    <ol className="list-decimal pl-4 space-y-1 text-xs text-slate-700">
                      {idea.instructions.map((step, sIdx) => (
                        <li key={sIdx}>{step}</li>
                      ))}
                    </ol>
                  </div>
                </div>

                {idea.safetyNote && (
                  <div className="rounded-xl bg-amber-50 border border-amber-200 px-3 py-2 text-[11px] text-amber-900">
                    <strong>Safety Note:</strong> {idea.safetyNote}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Repair, Recycling & Responsible Disposal Strip */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div className="rounded-2xl bg-white border border-slate-200/80 shadow-2xs p-5 space-y-3">
          <h3 className="font-display text-base font-bold text-slate-900 flex items-center gap-2">
            <Wrench className="h-4 w-4 text-forest-600" />
            Repair Possibilities
          </h3>
          {repairs.length > 0 ? (
            <ul className="space-y-2 text-xs sm:text-sm text-slate-700 list-disc pl-5">
              {repairs.map((r, i) => (
                <li key={i}>{r}</li>
              ))}
            </ul>
          ) : (
            <p className="text-xs text-slate-500">
              Single-use or structurally degraded items typically have limited repair value —
              prioritize clean recycling or safe reuse if non-hazardous.
            </p>
          )}
        </div>

        <div className="rounded-2xl bg-white border border-slate-200/80 shadow-2xs p-5 space-y-3">
          <h3 className="font-display text-base font-bold text-slate-900 flex items-center gap-2">
            <Recycle className="h-4 w-4 text-emerald-600" />
            Recycling &amp; Responsible Disposal
          </h3>
          <p className="text-xs font-semibold text-forest-800">
            Recommended Stream: {activeScan.segregationCategory} · {activeScan.recyclability}
          </p>
          <ul className="space-y-1.5 text-xs text-slate-700 list-disc pl-5">
            {activeScan.recommendations.disposalInstructions.map((step, idx) => (
              <li key={idx}>{step}</li>
            ))}
          </ul>
        </div>
      </section>
    </div>
  );
};
