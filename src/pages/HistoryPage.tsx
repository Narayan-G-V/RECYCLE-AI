import React, { useMemo, useState } from 'react';
import {
  ArrowUpDown,
  Camera,
  CheckCircle2,
  Eye,
  Search,
  ShieldAlert,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { WASTE_CATEGORIES, type ScanRecord } from '../../shared/types.ts';
import { RecoveryLogger } from '../components/RecoveryLogger.tsx';
import { useApp } from '../context/AppContext.tsx';

export const HistoryPage: React.FC = () => {
  const { scans, actions, deleteScanRecord, setActivePage, openScanInReuse } = useApp();

  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [sortOrder, setSortOrder] = useState<'newest' | 'oldest'>('newest');
  const [detailScanId, setDetailScanId] = useState<string | null>(null);

  const actionsByScan = useMemo(() => {
    const map = new Map<string, string[]>();
    for (const a of actions) {
      const list = map.get(a.scanId) ?? [];
      list.push(a.actionType);
      map.set(a.scanId, list);
    }
    return map;
  }, [actions]);

  const filteredScans = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    const list = scans.filter((scan) => {
      if (categoryFilter !== 'all' && scan.category !== categoryFilter) {
        return false;
      }
      if (!q) return true;
      return (
        scan.itemName.toLowerCase().includes(q) ||
        scan.material.toLowerCase().includes(q) ||
        scan.category.toLowerCase().includes(q) ||
        scan.segregationCategory.toLowerCase().includes(q)
      );
    });

    return [...list].sort((a, b) => {
      const ta = new Date(a.createdAt).getTime();
      const tb = new Date(b.createdAt).getTime();
      return sortOrder === 'newest' ? tb - ta : ta - tb;
    });
  }, [scans, searchTerm, categoryFilter, sortOrder]);

  const detailScan: ScanRecord | null = useMemo(() => {
    if (!detailScanId) return null;
    return scans.find((s) => s.scanId === detailScanId) ?? null;
  }, [scans, detailScanId]);

  const formatDateTime = (iso: string) => {
    try {
      return new Date(iso).toLocaleString(undefined, {
        dateStyle: 'medium',
        timeStyle: 'short',
      });
    } catch {
      return iso;
    }
  };

  return (
    <div className="space-y-6">
      {/* Filter Controls */}
      <section className="rounded-2xl bg-white border border-slate-200/80 shadow-2xs p-4 sm:p-5 space-y-3">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-6 relative">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search item, material, or segregation stream..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50/70 pl-10 pr-4 py-2.5 text-sm focus:bg-white focus:border-forest-500 focus:outline-none"
            />
          </div>

          <div className="md:col-span-4">
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              aria-label="Filter by waste category"
              className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2.5 text-sm text-slate-700 focus:bg-white focus:border-forest-500 focus:outline-none"
            >
              <option value="all">All Waste Categories</option>
              {WASTE_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <button
              type="button"
              onClick={() => setSortOrder((prev) => (prev === 'newest' ? 'oldest' : 'newest'))}
              className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs sm:text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              <ArrowUpDown className="h-4 w-4 text-slate-500" />
              {sortOrder === 'newest' ? 'Newest' : 'Oldest'}
            </button>
          </div>
        </div>

        <div className="flex items-center justify-between text-xs text-slate-500">
          <span>
            Showing {filteredScans.length} of {scans.length} scan records
          </span>
          {scans.some((s) => s.isSampleData) && (
            <span className="text-amber-700 font-medium">
              Items marked SAMPLE are demonstration presets
            </span>
          )}
        </div>
      </section>

      {/* Scan List */}
      {filteredScans.length === 0 ? (
        <div className="rounded-2xl bg-white border border-slate-200/80 p-10 text-center space-y-3">
          <Camera className="mx-auto h-9 w-9 text-slate-300" />
          <h3 className="font-display text-base font-bold text-slate-900">
            No matching scan records
          </h3>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            {scans.length === 0
              ? 'Your scan history is empty. Scan a waste item to start tracking materials and recovery.'
              : 'Try clearing your search or category filter.'}
          </p>
          {scans.length === 0 && (
            <button
              type="button"
              onClick={() => setActivePage('scanner')}
              className="inline-flex items-center gap-2 rounded-xl bg-forest-700 px-4 py-2 text-xs font-semibold text-white hover:bg-forest-800"
            >
              <Camera className="h-4 w-4" /> Scan First Item
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredScans.map((scan) => {
            const recorded = actionsByScan.get(scan.scanId) ?? [];
            return (
              <article
                key={scan.scanId}
                className="rounded-2xl bg-white border border-slate-200/80 shadow-2xs p-4 flex flex-col justify-between gap-4 hover:border-forest-200 transition-colors"
              >
                <div className="flex gap-3.5">
                  <img
                    src={scan.imageReference}
                    alt={scan.itemName}
                    className="h-20 w-20 rounded-xl object-cover border border-slate-200 bg-slate-50 shrink-0"
                  />
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="rounded-full bg-forest-100 px-2 py-0.5 text-[10px] font-semibold text-forest-800">
                        {scan.category}
                      </span>
                      {scan.isSampleData && (
                        <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                          SAMPLE
                        </span>
                      )}
                      {scan.isHazardous && (
                        <span className="rounded-full bg-rose-100 px-2 py-0.5 text-[10px] font-semibold text-rose-800 inline-flex items-center gap-0.5">
                          <ShieldAlert className="h-3 w-3" /> Hazardous
                        </span>
                      )}
                    </div>
                    <h3 className="font-display text-sm sm:text-base font-bold text-slate-900 truncate">
                      {scan.itemName}
                    </h3>
                    <p className="text-xs text-slate-600 truncate">{scan.material}</p>
                    <p className="text-[11px] text-slate-400">{formatDateTime(scan.createdAt)}</p>
                  </div>
                </div>

                <div className="space-y-2 border-t border-slate-100 pt-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="text-slate-600">
                      <strong>Recyclability:</strong> {scan.recyclability}
                    </span>
                    {recorded.length > 0 ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-800">
                        <CheckCircle2 className="h-3 w-3" />
                        {recorded.join(', ')}
                      </span>
                    ) : (
                      <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-slate-600">
                        Scanned only (not yet logged)
                      </span>
                    )}
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-1">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setDetailScanId(scan.scanId)}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-forest-50 border border-forest-200 px-2.5 py-1.5 text-xs font-semibold text-forest-800 hover:bg-forest-100"
                      >
                        <Eye className="h-3.5 w-3.5" /> Details &amp; Log
                      </button>
                      <button
                        type="button"
                        onClick={() => openScanInReuse(scan.scanId)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                      >
                        <Sparkles className="h-3.5 w-3.5 text-forest-600" /> Reuse
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => deleteScanRecord(scan.scanId)}
                      className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-100"
                      title="Delete scan record"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Detail Modal */}
      {detailScan && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs">
          <div className="bg-white rounded-3xl max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl border border-slate-200 p-5 sm:p-6 space-y-5">
            <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-4">
              <div className="flex items-center gap-3.5">
                <img
                  src={detailScan.imageReference}
                  alt={detailScan.itemName}
                  className="h-16 w-16 rounded-xl object-cover border border-slate-200"
                />
                <div>
                  <h3 className="font-display text-lg font-bold text-slate-900">
                    {detailScan.itemName}
                  </h3>
                  <p className="text-xs text-slate-500">
                    {detailScan.material} · {detailScan.category} ·{' '}
                    {formatDateTime(detailScan.createdAt)}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setDetailScanId(null)}
                className="rounded-xl p-1.5 text-slate-500 hover:bg-slate-100"
                aria-label="Close scan details"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="rounded-xl bg-slate-50 p-3 border border-slate-200/70">
                <span className="text-slate-500 block">Segregation Stream</span>
                <span className="font-semibold text-slate-900">{detailScan.segregationCategory}</span>
              </div>
              <div className="rounded-xl bg-slate-50 p-3 border border-slate-200/70">
                <span className="text-slate-500 block">Contamination</span>
                <span className="font-semibold text-slate-900">{detailScan.contamination}</span>
              </div>
              <div className="rounded-xl bg-slate-50 p-3 border border-slate-200/70">
                <span className="text-slate-500 block">Recyclability</span>
                <span className="font-semibold text-slate-900">{detailScan.recyclability}</span>
              </div>
              <div className="rounded-xl bg-slate-50 p-3 border border-slate-200/70">
                <span className="text-slate-500 block">Source</span>
                <span className="font-semibold text-slate-900">
                  {detailScan.source === 'gemini-ai' ? 'Live Gemini Vision' : 'Demo Sample Preset'}
                </span>
              </div>
            </div>

            <div className="space-y-2 text-xs">
              <h4 className="font-bold text-slate-900">Disposal Instructions</h4>
              <ul className="list-disc pl-5 space-y-1 text-slate-700">
                {detailScan.recommendations.disposalInstructions.map((step, idx) => (
                  <li key={idx}>{step}</li>
                ))}
              </ul>
            </div>

            <RecoveryLogger scan={detailScan} compact />
          </div>
        </div>
      )}
    </div>
  );
};
