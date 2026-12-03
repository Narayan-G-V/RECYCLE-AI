import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Info,
  Search,
  Sparkles,
  XCircle,
} from 'lucide-react';
import {
  SEARCHABLE_WASTE_ITEMS,
  SEGREGATION_GUIDE,
} from '../data/segregationGuide.ts';

export const SegregationPage: React.FC = () => {
  const [query, setQuery] = useState('');
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>('all');

  const searchResults = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return SEARCHABLE_WASTE_ITEMS.filter(
      (entry) =>
        entry.item.toLowerCase().includes(q) ||
        entry.category.toLowerCase().includes(q) ||
        entry.aliases.some((alias) => alias.toLowerCase().includes(q)),
    );
  }, [query]);

  const visibleCategories = useMemo(() => {
    if (selectedCategoryId === 'all') return SEGREGATION_GUIDE;
    return SEGREGATION_GUIDE.filter((c) => c.id === selectedCategoryId);
  }, [selectedCategoryId]);

  return (
    <div className="space-y-6">
      {/* Search & Local Guidance Header */}
      <section className="rounded-2xl bg-white border border-slate-200/80 shadow-2xs p-5 sm:p-6 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-bold text-slate-900">
              Instant Waste Item Segregation Lookup
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
              Search everyday items (e.g., pizza box, milk pouch, CFL bulb, coconut shell, charger)
              for Indian waste stream guidance.
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 self-start rounded-full bg-forest-50 border border-forest-200 px-3 py-1 text-xs font-medium text-forest-800">
            <Info className="h-3.5 w-3.5" />
            Municipal collection rules vary by city
          </span>
        </div>

        <div className="relative">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search a waste item... e.g. 'tetra pak', 'battery', 'pizza box', 'diaper'"
            className="w-full rounded-xl border border-slate-200 bg-slate-50/70 pl-10 pr-4 py-3 text-sm focus:bg-white focus:border-forest-500 focus:outline-none"
          />
        </div>

        {query.trim() !== '' && (
          <div className="space-y-2.5 pt-1">
            {searchResults.length === 0 ? (
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs text-slate-600">
                No exact item match for &ldquo;{query}&rdquo;. Try uploading a photo in the{' '}
                <strong>AI Waste Scanner</strong> or review the 6 stream categories below.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {searchResults.map((res) => (
                  <div
                    key={res.item}
                    className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-4 space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-sm font-bold text-slate-900">{res.item}</h3>
                      <span className="rounded-full bg-forest-700 px-2.5 py-0.5 text-[11px] font-semibold text-white shrink-0">
                        {res.category}
                      </span>
                    </div>
                    <p className="text-xs text-slate-700">
                      <strong>Preparation:</strong> {res.prepTip}
                    </p>
                    <p className="text-[11px] text-slate-500">{res.municipalityNote}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </section>

      {/* Category Filter Pills */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setSelectedCategoryId('all')}
          className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
            selectedCategoryId === 'all'
              ? 'bg-forest-700 text-white'
              : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
          }`}
        >
          All 6 Categories
        </button>
        {SEGREGATION_GUIDE.map((cat) => (
          <button
            key={cat.id}
            type="button"
            onClick={() => setSelectedCategoryId(cat.id)}
            className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
              selectedCategoryId === cat.id
                ? 'bg-forest-700 text-white'
                : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
            }`}
          >
            {cat.name}
          </button>
        ))}
      </div>

      {/* Category Detail Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {visibleCategories.map((cat) => (
          <article
            key={cat.id}
            className="rounded-2xl bg-white border border-slate-200/80 shadow-2xs overflow-hidden flex flex-col"
          >
            <div className={`${cat.accentBg} border-b ${cat.accentBorder} px-5 py-4`}>
              <div className="flex items-center justify-between gap-2">
                <h3 className={`font-display text-lg font-bold ${cat.accentText}`}>{cat.name}</h3>
                <span
                  className={`${cat.badgeBg} rounded-full px-2.5 py-0.5 text-[11px] font-semibold text-white`}
                >
                  {cat.binColorLabel}
                </span>
              </div>
              <p className="mt-1 text-xs text-slate-700 leading-relaxed">{cat.summary}</p>
            </div>

            <div className="p-5 space-y-4 text-xs flex-1">
              <div>
                <p className="font-semibold text-slate-900 mb-1.5">Common Examples</p>
                <div className="flex flex-wrap gap-1.5">
                  {cat.examples.map((ex) => (
                    <span
                      key={ex}
                      className="rounded-lg bg-slate-100 px-2.5 py-1 text-[11px] font-medium text-slate-700"
                    >
                      {ex}
                    </span>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="rounded-xl bg-emerald-50/50 border border-emerald-100 p-3 space-y-1.5">
                  <p className="font-semibold text-emerald-900 flex items-center gap-1.5">
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" /> What Belongs
                  </p>
                  <ul className="space-y-1 text-slate-700 list-disc pl-4">
                    {cat.whatBelongs.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                </div>

                <div className="rounded-xl bg-rose-50/50 border border-rose-100 p-3 space-y-1.5">
                  <p className="font-semibold text-rose-900 flex items-center gap-1.5">
                    <XCircle className="h-3.5 w-3.5 text-rose-600" /> Do Not Mix
                  </p>
                  <ul className="space-y-1 text-slate-700 list-disc pl-4">
                    {cat.doNotMix.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                </div>
              </div>

              <div>
                <p className="font-semibold text-slate-900 mb-1 flex items-center gap-1.5">
                  <Sparkles className="h-3.5 w-3.5 text-forest-600" /> Preparation Instructions
                </p>
                <ul className="space-y-1 text-slate-600 list-disc pl-4">
                  {cat.preparation.map((step) => (
                    <li key={step}>{step}</li>
                  ))}
                </ul>
              </div>

              <div className="rounded-xl bg-slate-50 border border-slate-200/70 p-3 space-y-1">
                <p className="font-semibold text-slate-900">Disposal Guidance</p>
                <p className="text-slate-600 leading-relaxed">{cat.disposalGuidance}</p>
                <p className="text-[11px] text-slate-500 pt-1 flex items-start gap-1.5">
                  <AlertCircle className="h-3.5 w-3.5 text-slate-400 shrink-0 mt-0.5" />
                  <span>{cat.indiaContextNote}</span>
                </p>
              </div>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
};
