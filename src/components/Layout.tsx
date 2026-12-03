import React, { useState } from 'react';
import {
  Award,
  BarChart3,
  BookOpen,
  Camera,
  Database,
  History,
  LayoutDashboard,
  Leaf,
  Menu,
  Recycle,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import type { NavPage } from '../../shared/types.ts';
import { getMilestoneProgress } from '../config/rewards.ts';
import { useApp } from '../context/AppContext.tsx';

interface NavItem {
  id: NavPage;
  label: string;
  icon: React.FC<{ className?: string }>;
  badge?: string;
}

const NAV_ITEMS: NavItem[] = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'scanner', label: 'AI Waste Scanner', icon: Camera, badge: 'AI' },
  { id: 'segregation', label: 'Segregation Guide', icon: BookOpen },
  { id: 'reuse', label: 'Reuse Intelligence', icon: Sparkles },
  { id: 'history', label: 'My Waste History', icon: History },
  { id: 'impact', label: 'Environmental Impact', icon: BarChart3 },
  { id: 'admin', label: 'Admin Dashboard', icon: ShieldCheck },
];

const PAGE_TITLES: Record<NavPage, { title: string; subtitle: string }> = {
  overview: {
    title: 'Sustainability Overview',
    subtitle: "Don't Just Dispose. Discover, Reuse & Recycle.",
  },
  scanner: {
    title: 'AI Waste Scanner',
    subtitle: 'Identify materials, contamination, segregation streams, and reuse paths.',
  },
  segregation: {
    title: 'Smart Segregation Guide',
    subtitle: 'Indian municipal waste segregation streams & item preparation lookup.',
  },
  reuse: {
    title: 'Reuse Intelligence',
    subtitle: 'Prioritize repair, safe upcycling, and resource recovery before disposal.',
  },
  history: {
    title: 'My Waste History',
    subtitle: 'Track scanned items, review guidance, and log completed recovery actions.',
  },
  impact: {
    title: 'Environmental Impact',
    subtitle: 'Distinguishing AI scans from user-reported recovery outcomes.',
  },
  admin: {
    title: 'Admin Analytics (Demo)',
    subtitle: 'Aggregated platform material breakdown, recovery rates, and reward config.',
  },
};

export const Layout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const {
    activePage,
    setActivePage,
    profile,
    backendHealth,
    persistenceMode,
    hasSampleData,
  } = useApp();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const milestone = getMilestoneProgress(profile.ecoPoints);
  const pageInfo = PAGE_TITLES[activePage];

  const handleSelectPage = (page: NavPage) => {
    setActivePage(page);
    setMobileMenuOpen(false);
  };

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between bg-white border-r border-slate-200/80">
      <div>
        {/* Brand */}
        <div className="flex items-center gap-3 px-5 py-5 border-b border-slate-100">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-forest-700 text-white shadow-sm">
            <Recycle className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <span className="font-display text-lg font-bold tracking-tight text-forest-900">
                RE:CYCLE
              </span>
              <span className="rounded-md bg-emerald-100 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-emerald-800">
                AI
              </span>
            </div>
            <p className="text-[11px] font-medium text-slate-500">GREENOVATE &apos;26 · IISc</p>
          </div>
        </div>

        {/* Navigation Links */}
        <nav className="px-3 py-4 space-y-1" aria-label="Primary Navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activePage === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelectPage(item.id)}
                className={`w-full flex items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-medium transition-all duration-150 ${
                  isActive
                    ? 'bg-forest-700 text-white shadow-sm'
                    : 'text-slate-600 hover:bg-forest-50 hover:text-forest-800'
                }`}
              >
                <span className="flex items-center gap-3">
                  <Icon className={`h-4 w-4 ${isActive ? 'text-emerald-200' : 'text-slate-400'}`} />
                  <span>{item.label}</span>
                </span>
                {item.badge && (
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                      isActive
                        ? 'bg-emerald-500/30 text-white'
                        : 'bg-emerald-100 text-emerald-800'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Bottom Eco-Points & System Status */}
      <div className="p-4 space-y-3 border-t border-slate-100">
        <div className="rounded-xl bg-gradient-to-br from-forest-800 to-forest-700 p-3.5 text-white shadow-sm">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1.5 text-xs font-medium text-emerald-100">
              <Award className="h-3.5 w-3.5 text-emerald-300" />
              Eco-Points
            </span>
            <span className="text-xs font-semibold text-emerald-200">Lv.{milestone.current.level}</span>
          </div>
          <div className="mt-1 flex items-baseline justify-between">
            <span className="font-display text-2xl font-bold">{profile.ecoPoints}</span>
            <span className="text-[11px] text-emerald-100/90">{milestone.current.name}</span>
          </div>
          <div className="mt-2.5 h-1.5 w-full rounded-full bg-forest-900/60 overflow-hidden">
            <div
              className="h-full rounded-full bg-emerald-400 transition-all duration-500"
              style={{ width: `${milestone.progressPercent}%` }}
            />
          </div>
          <p className="mt-1.5 text-[11px] text-emerald-100/80">
            {milestone.current.nextPoints !== null
              ? `${milestone.pointsToNext} pts to next milestone`
              : 'Top sustainability tier reached'}
          </p>
        </div>

        <div className="rounded-xl bg-slate-50 border border-slate-200/70 p-2.5 text-[11px] space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="text-slate-500 flex items-center gap-1.5">
              <Sparkles className="h-3 w-3 text-slate-400" />
              Gemini Vision
            </span>
            {backendHealth?.geminiConfigured ? (
              <span className="inline-flex items-center gap-1 font-medium text-emerald-700">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                Live
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 font-medium text-amber-700">
                <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
                Demo / Unset
              </span>
            )}
          </div>
          <div className="flex items-center justify-between">
            <span className="text-slate-500 flex items-center gap-1.5">
              <Database className="h-3 w-3 text-slate-400" />
              Storage
            </span>
            <span className="font-medium text-slate-700">
              {persistenceMode === 'firebase' ? 'Firestore' : 'Local Fallback'}
            </span>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#F6F8F6] text-slate-900">
      {/* Desktop Persistent Sidebar */}
      <aside className="hidden lg:block lg:w-68 lg:shrink-0 lg:sticky lg:top-0 lg:h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile Slide-Over Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative w-72 max-w-[85vw] h-full z-10 shadow-2xl">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              className="absolute right-3 top-4 rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
              aria-label="Close navigation menu"
            >
              <X className="h-5 w-5" />
            </button>
            {sidebarContent}
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Header */}
        <header className="sticky top-0 z-30 bg-white/90 backdrop-blur-md border-b border-slate-200/80 px-4 sm:px-6 lg:px-8 py-3.5">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                className="lg:hidden rounded-xl border border-slate-200 bg-white p-2 text-slate-700 hover:bg-slate-50"
                aria-label="Open navigation menu"
              >
                <Menu className="h-5 w-5" />
              </button>
              <div className="min-w-0">
                <h1 className="font-display text-lg sm:text-xl font-bold text-slate-900 truncate">
                  {pageInfo.title}
                </h1>
                <p className="text-xs sm:text-sm text-slate-500 truncate">{pageInfo.subtitle}</p>
              </div>
            </div>

            <div className="flex items-center gap-2.5 shrink-0">
              {(!backendHealth?.geminiConfigured || hasSampleData) && (
                <span
                  title="Sample data or unconfigured Gemini mode is visible. Live AI scans never use fake results."
                  className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-xs font-medium text-amber-800"
                >
                  <Leaf className="h-3.5 w-3.5 text-amber-600" />
                  {backendHealth?.geminiConfigured ? 'Sample Data Active' : 'Demo Mode'}
                </span>
              )}

              <button
                type="button"
                onClick={() => handleSelectPage('impact')}
                className="hidden md:inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-100 transition-colors"
              >
                <Award className="h-3.5 w-3.5 text-emerald-600" />
                {profile.ecoPoints} pts
              </button>

              {activePage !== 'scanner' && (
                <button
                  type="button"
                  onClick={() => handleSelectPage('scanner')}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-forest-700 px-3.5 py-2 text-xs sm:text-sm font-semibold text-white shadow-xs hover:bg-forest-800 transition-colors"
                >
                  <Camera className="h-4 w-4" />
                  <span className="hidden sm:inline">Scan Waste</span>
                </button>
              )}
            </div>
          </div>
        </header>

        {/* Page Body */}
        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
};
