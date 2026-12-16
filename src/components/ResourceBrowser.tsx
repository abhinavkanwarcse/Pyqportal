import React, { useEffect, useState, useMemo } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import {
  FolderOpen,
  RefreshCw,
  LayoutGrid,
  List,
  Sparkles,
  ArrowUpDown,
  FileQuestion,
  BookOpen,
  Layers,
  Cpu,
  BrainCircuit,
  Radio,
  X,
  SlidersHorizontal,
  Bookmark,
  HardDriveDownload,
  QrCode,
} from 'lucide-react';
import { ResourceDoc, UserAccessStatus } from '../types.js';
import { ResourceCard } from './ResourceCard.js';
import { ProBooksShelf } from './ProBooksShelf.js';
import { getBookmarkedResourceIds } from '../services/api.js';
import { getOfflineResourceIds } from '../services/offlineVault.js';

interface ResourceBrowserProps {
  resources: ResourceDoc[];
  loading: boolean;
  search: string;
  setSearch: (val: string) => void;
  branch: string;
  setBranch: (val: string) => void;
  semester: string;
  setSemester: (val: string) => void;
  subjectCode?: string;
  setSubjectCode?: (val: string) => void;
  category: string;
  setCategory: (val: string) => void;
  year: string;
  setYear: (val: string) => void;
  courseType: string;
  setCourseType: (val: string) => void;
  sort: string;
  setSort: (val: string) => void;
  onReset: () => void;
  onUpvote: (id: string) => Promise<void>;
  onAskAi: (resource: ResourceDoc) => void;
  onStartQuiz?: (resource: ResourceDoc) => void;
  onShareQr?: (resource: ResourceDoc) => void;
  onOpenDoubts?: (resource: ResourceDoc) => void;
  onOpenQrScanner?: () => void;
  accessStatus?: UserAccessStatus;
  onUnlockMilestone?: (resource: ResourceDoc) => void;
  onOpenProModal?: () => void;
  onOpenUpload: () => void;
}

export const ResourceBrowser: React.FC<ResourceBrowserProps> = ({
  resources,
  loading,
  search,
  setSearch,
  branch,
  setBranch,
  semester,
  setSemester,
  category,
  setCategory,
  sort,
  setSort,
  onReset,
  onUpvote,
  onAskAi,
  onStartQuiz,
  onShareQr,
  onOpenDoubts,
  onOpenQrScanner,
  accessStatus,
  onUnlockMilestone,
  onOpenProModal,
  onOpenUpload,
}) => {
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [savedOnly, setSavedOnly] = useState(false);
  const [offlineOnly, setOfflineOnly] = useState(false);
  const [tierFilter, setTierFilter] = useState<'all' | 'free' | 'milestone' | 'pro'>('all');
  const [showBooksShelf, setShowBooksShelf] = useState(false);
  const [bookmarkedIds, setBookmarkedIds] = useState<Set<string>>(() => getBookmarkedResourceIds());
  const [offlineIds, setOfflineIds] = useState<Set<string>>(new Set());
  const [debouncedSearch, setDebouncedSearch] = useState(search);

  useEffect(() => {
    const id = window.setTimeout(() => setDebouncedSearch(search), 220);
    return () => window.clearTimeout(id);
  }, [search]);

  useEffect(() => {
    const syncOffline = () => {
      getOfflineResourceIds().then(setOfflineIds);
    };
    syncOffline();
    window.addEventListener('academia-offline-updated', syncOffline);
    return () => window.removeEventListener('academia-offline-updated', syncOffline);
  }, []);

  const refreshBookmarks = () => {
    setBookmarkedIds(getBookmarkedResourceIds());
  };

  // Client-side filtering
  const filteredResources = useMemo(() => {
    let list = [...resources];

    if (savedOnly) {
      list = list.filter((r) => bookmarkedIds.has(r._id));
    }

    if (offlineOnly) {
      list = list.filter((r) => offlineIds.has(r._id));
    }

    if (tierFilter !== 'all') {
      list = list.filter((r) => (r.accessTier || 'free') === tierFilter);
    }

    if (branch && branch !== 'all') {
      list = list.filter((r) => r.branch && r.branch.toUpperCase() === branch.toUpperCase());
    }

    if (category) {
      list = list.filter((r) => r.category === category);
    }

    if (semester) {
      list = list.filter((r) => String(r.semester) === String(semester));
    }

    if (debouncedSearch.trim()) {
      const q = debouncedSearch.trim().toLowerCase();
      list = list.filter(
        (r) =>
          r.title.toLowerCase().includes(q) ||
          (r.subjectCode && r.subjectCode.toLowerCase().includes(q)) ||
          (r.branch && r.branch.toLowerCase().includes(q)) ||
          (r.courseType && r.courseType.toLowerCase().includes(q))
      );
    }

    if (sort === 'upvotes') {
      list.sort((a, b) => (b.upvotes || 0) - (a.upvotes || 0));
    } else if (sort === 'oldest') {
      list.sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
    } else {
      list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    }

    return list;
  }, [resources, debouncedSearch, branch, category, semester, sort, savedOnly, offlineOnly, tierFilter, bookmarkedIds, offlineIds]);

  const branches = [
    { id: '', label: 'All Branches', icon: Layers },
    { id: 'CSE', label: 'CSE', icon: Cpu },
    { id: 'DSAI', label: 'DSAI', icon: BrainCircuit },
    { id: 'ECE', label: 'ECE', icon: Radio },
  ];

  const categories = [
    { id: '', label: 'All Types' },
    { id: 'PYQ', label: 'Past Papers (PYQs)' },
    { id: 'Lecture Notes', label: 'Lecture Notes' },
    { id: 'Lab Manual', label: 'Lab Manuals' },
  ];

  const semesters = ['1', '2', '3', '4', '5', '6', '7', '8'];
  const shouldReduceMotion = useReducedMotion();

  const hasActiveFilters = Boolean(search || branch || category || semester || savedOnly || sort !== 'latest');

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Streamlined Minimalist Control Strip */}
      <div className="bg-white/95 dark:bg-slate-950/80 backdrop-blur-lg rounded-xl sm:rounded-2xl p-3 sm:p-5 border border-sky-100 dark:border-white/10 shadow-sm dark:shadow-lg space-y-3 sm:space-y-4">
        {/* Top Row: Branch Pills & View Toggles */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 sm:gap-3">
          {/* Department / Branch Selector Chips */}
          <div className="flex items-center overflow-x-auto no-scrollbar gap-2 pb-1">
            {branches.map((b) => {
              const Icon = b.icon;
              const isSelected = (branch === '' && b.id === '') || branch === b.id;
              const dayTint =
                b.id === 'CSE'
                  ? 'bg-indigo-50 text-indigo-700 border border-indigo-200/70 hover:bg-indigo-100/80'
                  : b.id === 'DSAI'
                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200/70 hover:bg-emerald-100/80'
                  : b.id === 'ECE'
                  ? 'bg-amber-50 text-amber-700 border border-amber-200/70 hover:bg-amber-100/80'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200/70';
              return (
                <button
                  key={b.id || 'all'}
                  id={`filter-branch-${b.id || 'all'}`}
                  onClick={() => setBranch(b.id)}
                  className={`relative shrink-0 inline-flex items-center space-x-1 sm:space-x-1.5 px-3 py-1.5 rounded-full text-[11px] sm:text-xs font-semibold transition-colors cursor-pointer ${
                    isSelected
                      ? 'text-white font-bold'
                      : `${dayTint} dark:bg-[#090D16] dark:border dark:border-[#334155] dark:text-[#CBD5E1] dark:hover:bg-[#131C2E] dark:hover:text-[#F8FAFC] dark:hover:border-[#22D3EE]/50`
                  }`}
                >
                  {isSelected && (
                    <motion.span
                      layoutId="browseBranchPill"
                      transition={{ type: 'spring', stiffness: 360, damping: 28 }}
                      className="absolute inset-0 rounded-full bg-indigo-600 dark:bg-gradient-to-r dark:from-[#4F46E5] dark:to-[#2563EB] dark:border dark:border-[#22D3EE]/40 shadow-2xs"
                    />
                  )}
                  <Icon className="relative z-10 w-3.5 h-3.5" />
                  <span className="relative z-10">{b.label}</span>
                </button>
              );
            })}
          </div>

          {/* Right Controls: Sort & Grid/List View Mode */}
          <div className="flex items-center justify-between sm:justify-end space-x-2 shrink-0 w-full sm:w-auto">
            <div className="flex items-center space-x-1.5 bg-slate-100 dark:bg-[#090D16] dark:border dark:border-[#334155] px-2.5 py-1.5 rounded-xl text-xs text-slate-600 dark:text-[#CBD5E1]">
              <ArrowUpDown className="w-3 h-3 text-slate-400 dark:text-[#94A3B8]" />
              <select
                id="filter-sort-select"
                value={sort}
                onChange={(e) => setSort(e.target.value)}
                aria-label="Sort resources"
                className="bg-transparent text-xs font-semibold text-slate-800 dark:text-[#F8FAFC] dark:bg-[#090D16] focus:outline-none cursor-pointer"
              >
                <option value="latest">Latest First</option>
                <option value="upvotes">Most Upvoted</option>
                <option value="oldest">Oldest First</option>
              </select>
            </div>

            <div className="inline-flex rounded-xl bg-slate-100 dark:bg-[#090D16] p-1 border border-slate-200/60 dark:border-[#334155]">
              <button
                id="view-mode-grid-btn"
                onClick={() => setViewMode('grid')}
                title="Grid View"
                aria-label="Grid View"
                className={`p-1.5 rounded-lg transition cursor-pointer ${
                  viewMode === 'grid'
                    ? 'bg-white dark:bg-[#131C2E] text-indigo-600 dark:text-[#22D3EE] shadow-xs'
                    : 'text-slate-400 dark:text-[#CBD5E1] hover:text-slate-600 dark:hover:text-[#F8FAFC]'
                }`}
              >
                <LayoutGrid className="w-3.5 h-3.5" />
              </button>
              <button
                id="view-mode-list-btn"
                onClick={() => setViewMode('list')}
                title="List View"
                aria-label="List View"
                className={`p-1.5 rounded-lg transition cursor-pointer ${
                  viewMode === 'list'
                    ? 'bg-white dark:bg-[#131C2E] text-indigo-600 dark:text-[#22D3EE] shadow-xs'
                    : 'text-slate-400 dark:text-[#CBD5E1] hover:text-slate-600 dark:hover:text-[#F8FAFC]'
                }`}
              >
                <List className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>

        {/* Secondary Row: Category Tabs (Own clean row) */}
        <div className="pt-2.5 border-t border-slate-100 dark:border-[#334155]/80 space-y-2.5">
          {/* Category Tabs */}
          <div className="flex items-center overflow-x-auto no-scrollbar gap-2 pb-1">
            {categories.map((c) => {
              const isSelected = (category === '' && c.id === '') || category === c.id;
              return (
                <button
                  key={c.id || 'all'}
                  id={`filter-cat-${c.id || 'all'}`}
                  onClick={() => setCategory(c.id)}
                  className={`relative shrink-0 px-3 py-1.5 rounded-full text-[11px] sm:text-xs font-medium transition-colors cursor-pointer ${
                    isSelected
                      ? 'text-white dark:text-[#090D16] font-bold'
                      : 'text-slate-500 dark:text-[#CBD5E1] dark:bg-[#090D16] dark:border dark:border-[#334155] hover:text-slate-800 dark:hover:text-[#F8FAFC] hover:bg-slate-100 dark:hover:bg-[#131C2E] dark:hover:border-[#22D3EE]/50'
                  }`}
                >
                  {isSelected && (
                    <motion.span
                      layoutId="browseCategoryPill"
                      transition={{ type: 'spring', stiffness: 360, damping: 28 }}
                      className="absolute inset-0 rounded-full bg-slate-900 dark:bg-[#F8FAFC]"
                    />
                  )}
                  <span className="relative z-10">{c.label}</span>
                </button>
              );
            })}

            {/* Saved Bookmarks Toggle Pill */}
            <button
              id="filter-saved-btn"
              onClick={() => setSavedOnly((prev) => !prev)}
              className={`shrink-0 inline-flex items-center space-x-1 sm:space-x-1.5 px-3 py-1.5 rounded-full text-[11px] sm:text-xs font-semibold transition border cursor-pointer ${
                savedOnly
                  ? 'bg-indigo-600 dark:bg-cyan-500/20 text-white dark:text-cyan-300 border-indigo-600 dark:border-cyan-400 shadow-2xs'
                  : 'bg-white dark:bg-[#090D16] text-slate-600 dark:text-[#CBD5E1] border-slate-200 dark:border-[#334155] hover:border-indigo-300 dark:hover:border-cyan-400/50'
              }`}
            >
              <Bookmark className={`w-3 h-3 ${savedOnly ? 'fill-current' : ''}`} />
              <span>Saved ({bookmarkedIds.size})</span>
            </button>

            {/* Offline Vault Filter Pill */}
            <button
              id="filter-offline-vault-btn"
              onClick={() => setOfflineOnly((prev) => !prev)}
              className={`shrink-0 inline-flex items-center space-x-1 sm:space-x-1.5 px-3 py-1.5 rounded-full text-[11px] sm:text-xs font-semibold transition border cursor-pointer ${
                offlineOnly
                  ? 'bg-emerald-600 dark:bg-lime-400/20 text-white dark:text-lime-300 border-emerald-600 dark:border-lime-400 shadow-2xs'
                  : 'bg-white dark:bg-[#090D16] text-slate-600 dark:text-[#CBD5E1] border-slate-200 dark:border-[#334155] hover:border-emerald-300 dark:hover:border-lime-400/50'
              }`}
            >
              <HardDriveDownload className="w-3 h-3" />
              <span>Offline Vault ({offlineIds.size})</span>
            </button>

            {/* Scan QR Button */}
            {onOpenQrScanner && (
              <button
                id="scan-qr-btn"
                type="button"
                onClick={onOpenQrScanner}
                className="shrink-0 inline-flex items-center space-x-1 sm:space-x-1.5 px-3 py-1.5 rounded-full text-[11px] sm:text-xs font-semibold transition border cursor-pointer bg-white dark:bg-[#090D16] text-indigo-600 dark:text-cyan-300 border-indigo-200 dark:border-cyan-400/40 hover:bg-indigo-50 dark:hover:bg-cyan-500/15"
              >
                <QrCode className="w-3 h-3" />
                <span>Scan QR</span>
              </button>
            )}
          </div>
        </div>

        {/* Tertiary Row: Access Tier & Semester Filter */}
        <div className="pt-2.5 border-t border-slate-100 dark:border-[#334155]/60 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-2.5 min-w-0 max-w-full">
        {/* Tier Filter Pill Row (All, Free, Game Unlocks, Pro Vault) */}
        <div className="flex flex-nowrap sm:flex-wrap items-center overflow-x-auto no-scrollbar gap-1.5 sm:gap-2 pb-1 min-w-0 max-w-full">
          <span className="shrink-0 text-[11px] font-semibold text-slate-400 dark:text-[#94A3B8]">
            Access Tier:
          </span>
          {(
            [
              { id: 'all', label: 'All Tiers' },
              { id: 'free', label: 'Free' },
              { id: 'milestone', label: 'Game Unlocks' },
              { id: 'pro', label: 'Pro Vault' },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                setTierFilter(t.id);
                if (t.id === 'pro') setShowBooksShelf(true);
              }}
              className={`shrink-0 px-3 py-1 rounded-full text-[11px] font-bold border transition cursor-pointer ${
                tierFilter === t.id
                  ? t.id === 'pro'
                    ? 'bg-gradient-to-r from-amber-400 to-orange-400 text-slate-950 border-transparent'
                    : t.id === 'milestone'
                    ? 'bg-indigo-600 dark:bg-cyan-500 text-white dark:text-slate-950 border-transparent'
                    : 'bg-slate-900 dark:bg-[#F8FAFC] text-white dark:text-slate-950 border-transparent'
                  : 'bg-white dark:bg-[#090D16] text-slate-600 dark:text-[#CBD5E1] border-slate-200 dark:border-[#334155]'
              }`}
            >
              {t.label}
            </button>
          ))}
          <button
            type="button"
            onClick={() => setShowBooksShelf((prev) => !prev)}
            className={`shrink-0 px-3 py-1 rounded-full text-[11px] font-bold border transition cursor-pointer ${
              showBooksShelf
                ? 'bg-amber-500/20 text-amber-700 dark:text-amber-300 border-amber-400/50'
                : 'bg-white dark:bg-[#090D16] text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-400/30'
            }`}
          >
            {showBooksShelf ? 'Hide Books & Novels' : 'Books & Novels (6)'}
          </button>
        </div>

          {/* Semester Chips & Reset */}
          <div className="flex flex-nowrap sm:flex-wrap items-center overflow-x-auto no-scrollbar gap-1.5 pb-1 min-w-0 max-w-full">
            <span className="shrink-0 text-[11px] font-semibold text-slate-400 dark:text-[#94A3B8] mr-1">Semester:</span>
            {semesters.map((sem) => {
              const isSelected = semester === sem;
              return (
                <button
                  key={sem}
                  id={`filter-sem-${sem}`}
                  onClick={() => setSemester(semester === sem ? '' : sem)}
                  className={`relative shrink-0 min-w-[34px] min-h-[34px] sm:w-7 sm:h-7 rounded-lg text-[11px] font-mono font-bold transition-colors flex items-center justify-center cursor-pointer ${
                    isSelected
                      ? 'text-white dark:text-[#22D3EE]'
                      : 'bg-slate-100 dark:bg-[#090D16] dark:border dark:border-[#334155] text-slate-600 dark:text-[#CBD5E1] hover:bg-slate-200 dark:hover:bg-[#131C2E] dark:hover:border-[#22D3EE] dark:hover:text-[#22D3EE]'
                  }`}
                >
                  {isSelected && (
                    <motion.span
                      layoutId="browseSemesterPill"
                      transition={{ type: 'spring', stiffness: 380, damping: 28 }}
                      className="absolute inset-0 rounded-sm bg-indigo-600 dark:bg-[#131C2E] dark:border dark:border-[#22D3EE] shadow-2xs"
                    />
                  )}
                  <span className="relative z-10">{sem}</span>
                </button>
              );
            })}

            {hasActiveFilters && (
              <button
                id="reset-all-filters-btn"
                onClick={() => {
                  setSavedOnly(false);
                  onReset();
                }}
                className="shrink-0 ml-1 inline-flex items-center space-x-1 px-2.5 py-1 rounded-full text-[11px] font-semibold text-rose-600 dark:text-[#FFB4AB] bg-rose-50 dark:bg-[#FFB4AB]/15 hover:bg-rose-100 dark:hover:bg-[#FFB4AB]/25 dark:border dark:border-[#FFB4AB]/40 transition cursor-pointer"
                title="Clear all active filters"
              >
                <X className="w-3 h-3" />
                <span>Reset</span>
              </button>
            )}
          </div>
        </div>

        {/* Pro Books & Novels Shelf */}
        {(showBooksShelf || tierFilter === 'pro') && (
          <ProBooksShelf
            isProSubscriber={Boolean(accessStatus?.isProSubscriber)}
            onOpenProModal={onOpenProModal}
          />
        )}
      </div>

      {/* Active Context / Search Banner if user searched */}
      {search.trim() && (
        <div className="flex items-center justify-between px-3 py-2 rounded-xl bg-indigo-50/60 dark:bg-[#090D16] border border-indigo-100 dark:border-[#22D3EE]/35 text-xs text-indigo-900 dark:text-[#F8FAFC]">
          <div className="flex items-center space-x-2">
            <span>
              Search results for <strong className="font-bold">"{search}"</strong>
            </span>
            <span className="text-slate-400 dark:text-[#94A3B8]">•</span>
            <span className="text-slate-600 dark:text-[#22D3EE]">{filteredResources.length} items found</span>
          </div>
          <button
            onClick={() => setSearch('')}
            className="font-bold text-indigo-700 dark:text-[#22D3EE] hover:text-indigo-950 underline text-[11px] cursor-pointer"
          >
            Clear Search
          </button>
        </div>
      )}

      {/* Clean Grid Layout with Skeleton Loaders */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-6">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div
              key={idx}
              className="rounded-3xl bg-white dark:bg-[#090D16]/80 border border-slate-200/80 dark:border-[#334155] p-5 space-y-3 animate-pulse"
            >
              <div className="flex items-center gap-2">
                <div className="h-5 w-14 rounded-full bg-slate-200 dark:bg-slate-800" />
                <div className="h-5 w-16 rounded-full bg-slate-200 dark:bg-slate-800" />
              </div>
              <div className="h-4 w-4/5 rounded bg-slate-200 dark:bg-slate-800" />
              <div className="h-4 w-2/3 rounded bg-slate-200 dark:bg-slate-800" />
              <div className="pt-4 flex items-center justify-between gap-2">
                <div className="h-9 w-24 rounded-xl bg-slate-200 dark:bg-slate-800" />
                <div className="h-9 w-24 rounded-xl bg-slate-200 dark:bg-slate-800" />
              </div>
            </div>
          ))}
        </div>
      ) : filteredResources.length > 0 ? (
        <div
          className={
            viewMode === 'grid'
              ? 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-6'
              : 'space-y-2.5 sm:space-y-3'
          }
        >
          {filteredResources.map((item, idx) => (
            <motion.div
              key={item._id}
              initial={shouldReduceMotion ? false : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{
                duration: 0.24,
                delay: shouldReduceMotion ? 0 : Math.min(idx * 0.035, 0.28),
                ease: [0.22, 1, 0.36, 1],
              }}
              className="h-full"
            >
              <ResourceCard
                resource={item}
                onUpvote={onUpvote}
                onAskAi={onAskAi}
                onStartQuiz={onStartQuiz}
                onShareQr={onShareQr}
                onOpenDoubts={onOpenDoubts}
                onBookmarkChange={refreshBookmarks}
                accessStatus={accessStatus}
                onUnlockMilestone={onUnlockMilestone}
                onOpenProModal={onOpenProModal}
                viewMode={viewMode}
              />
            </motion.div>
          ))}
        </div>
      ) : (
        /* Clean Empty State */
        <div className="bg-white dark:obsidian-card dark:backdrop-blur-md rounded-3xl p-12 text-center border border-slate-200/80 dark:border-[#334155] shadow-xs space-y-4 max-w-md mx-auto my-6">
          <div className="w-14 h-14 rounded-2xl bg-indigo-50 dark:bg-[#2563EB]/20 text-indigo-600 dark:text-[#22D3EE] flex items-center justify-center mx-auto shadow-inner">
            <FolderOpen className="w-7 h-7" />
          </div>
          <div className="space-y-1.5">
            <h3 className="text-base font-bold text-slate-900 dark:text-[#F8FAFC]">No Resources Found</h3>
            <p className="text-xs text-slate-500 dark:text-[#CBD5E1] leading-relaxed">
              No previous year questions or lecture notes match your active branch or search criteria.
            </p>
          </div>
          <div className="pt-2 flex items-center justify-center space-x-2">
            <button
              onClick={onReset}
              className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-[#090D16] dark:border dark:border-[#334155] hover:bg-slate-200 dark:hover:bg-[#131C2E] text-slate-700 dark:text-[#CBD5E1] text-xs font-bold transition cursor-pointer"
            >
              Reset Filters
            </button>
            <button
              onClick={onOpenUpload}
              className="px-4 py-2 rounded-xl bg-indigo-600 dark:bg-[#84CC16] hover:bg-indigo-700 dark:hover:opacity-90 text-white dark:text-[#0F172A] text-xs font-bold transition shadow-xs cursor-pointer"
            >
              Upload Material
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
