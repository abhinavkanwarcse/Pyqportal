import React, { useState, useEffect } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import {
  FileText,
  ExternalLink,
  ThumbsUp,
  GraduationCap,
  ShieldCheck,
  Sparkles,
  Bookmark,
  Download,
  Zap,
  QrCode,
  MessagesSquare,
  HardDriveDownload,
  Check,
  Crown,
  Gamepad2,
  Lock,
  Unlock,
} from 'lucide-react';
import {
  getOfflineResourceIds,
  openOfflineResource,
  removeResourceOffline,
  saveResourceOffline,
} from '../services/offlineVault.js';
import { ResourceDoc, UserDoc, UserAccessStatus } from '../types.js';
import {
  getResourceFileUrl,
  hasUserUpvotedResource,
  isResourceBookmarked,
  toggleResourceBookmark,
} from '../services/api.js';
import { isCapacitorApk, openExternalUrl, downloadExternalUrl } from '../services/nativeBridge.js';

interface ResourceCardProps {
  resource: ResourceDoc;
  onUpvote: (id: string) => Promise<void>;
  onAskAi?: (resource: ResourceDoc) => void;
  onStartQuiz?: (resource: ResourceDoc) => void;
  onShareQr?: (resource: ResourceDoc) => void;
  onOpenDoubts?: (resource: ResourceDoc) => void;
  onBookmarkChange?: () => void;
  accessStatus?: UserAccessStatus;
  onUnlockMilestone?: (resource: ResourceDoc) => void;
  onOpenProModal?: () => void;
  viewMode?: 'grid' | 'list';
}

export const ResourceCard: React.FC<ResourceCardProps> = ({
  resource,
  onUpvote,
  onAskAi,
  onStartQuiz,
  onShareQr,
  onOpenDoubts,
  onBookmarkChange,
  accessStatus,
  onUnlockMilestone,
  onOpenProModal,
  viewMode = 'grid',
}) => {
  const [upvoting, setUpvoting] = useState(false);
  const [localUpvotes, setLocalUpvotes] = useState(resource.upvotes);
  const [hasUpvoted, setHasUpvoted] = useState(() =>
    hasUserUpvotedResource(resource._id, resource.upvotedBy)
  );
  const [bookmarked, setBookmarked] = useState(() => isResourceBookmarked(resource._id));
  const [isOfflineSaved, setIsOfflineSaved] = useState(false);
  const [savingOffline, setSavingOffline] = useState(false);
  const [spotlight, setSpotlight] = useState({ x: 0, y: 0, active: false });
  const shouldReduceMotion = useReducedMotion();

  useEffect(() => {
    setLocalUpvotes(resource.upvotes);
    if (hasUserUpvotedResource(resource._id, resource.upvotedBy)) {
      setHasUpvoted(true);
    }
    setBookmarked(isResourceBookmarked(resource._id));
    getOfflineResourceIds().then((ids) => setIsOfflineSaved(ids.has(resource._id)));
  }, [resource._id, resource.upvotes, resource.upvotedBy]);

  const handleToggleOffline = async () => {
    if (savingOffline) return;
    setSavingOffline(true);
    try {
      if (isOfflineSaved) {
        await removeResourceOffline(resource._id);
        setIsOfflineSaved(false);
      } else {
        await saveResourceOffline(resource, viewUrl);
        setIsOfflineSaved(true);
      }
    } finally {
      setSavingOffline(false);
    }
  };

  const handleOpenClick = async (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (!navigator.onLine && isOfflineSaved) {
      e.preventDefault();
      await openOfflineResource(resource._id);
      return;
    }
    if (isCapacitorApk()) {
      e.preventDefault();
      await openExternalUrl(viewUrl, resource.fileUrl);
    }
  };

  const handleDownloadClick = async (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (!navigator.onLine && isOfflineSaved) {
      e.preventDefault();
      await openOfflineResource(resource._id);
      return;
    }
    if (isCapacitorApk()) {
      e.preventDefault();
      await downloadExternalUrl(downloadUrl);
    }
  };

  const handleCardMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (shouldReduceMotion) return;
    const rect = e.currentTarget.getBoundingClientRect();
    setSpotlight({
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
      active: true,
    });
  };

  const handleCardMouseLeave = () => {
    setSpotlight((prev) => ({ ...prev, active: false }));
  };

  const viewUrl = getResourceFileUrl(resource, 'view');
  const downloadUrl = getResourceFileUrl(resource, 'download');
  const accessTier = resource.accessTier || 'free';
  const isTierUnlocked =
    accessTier === 'free' ||
    (accessTier === 'milestone' &&
      Boolean(accessStatus?.unlockedResourceIds?.includes(resource._id))) ||
    (accessTier === 'pro' && Boolean(accessStatus?.isProSubscriber));

  const renderTierBadge = () => {
    if (accessTier === 'pro') {
      return isTierUnlocked ? (
        <span className="inline-flex items-center gap-1 text-[9px] sm:text-[10px] font-extrabold px-1.5 sm:px-2 py-0.5 rounded-full bg-amber-100 dark:bg-amber-400/20 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-400/40">
          <Unlock className="w-2.5 h-2.5" />
          <span>PRO UNLOCKED</span>
        </span>
      ) : (
        <span className="inline-flex items-center gap-1 text-[9px] sm:text-[10px] font-extrabold px-1.5 sm:px-2 py-0.5 rounded-full bg-gradient-to-r from-amber-400 to-orange-400 text-slate-950 shadow-2xs">
          <Crown className="w-2.5 h-2.5" />
          <span>PRO</span>
        </span>
      );
    }
    if (accessTier === 'milestone') {
      return isTierUnlocked ? (
        <span className="inline-flex items-center gap-1 text-[9px] sm:text-[10px] font-extrabold px-1.5 sm:px-2 py-0.5 rounded-full bg-cyan-50 dark:bg-cyan-500/20 text-cyan-800 dark:text-cyan-300 border border-cyan-300 dark:border-cyan-400/40">
          <Unlock className="w-2.5 h-2.5" />
          <span>UNLOCKED</span>
        </span>
      ) : (
        <span className="inline-flex items-center gap-1 text-[9px] sm:text-[10px] font-extrabold px-1.5 sm:px-2 py-0.5 rounded-full bg-indigo-600/10 dark:bg-cyan-500/20 text-indigo-700 dark:text-cyan-300 border border-indigo-300 dark:border-cyan-400/40">
          <Gamepad2 className="w-2.5 h-2.5" />
          <span>PLAY TO UNLOCK</span>
        </span>
      );
    }
    return (
      <span className="inline-flex items-center text-[9px] sm:text-[10px] font-extrabold px-1.5 sm:px-2 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-400/30">
        FREE
      </span>
    );
  };

  const handleLockedClick = (e: React.MouseEvent) => {
    if (isTierUnlocked) return;
    e.preventDefault();
    if (accessTier === 'milestone') {
      onUnlockMilestone?.(resource);
    } else if (accessTier === 'pro') {
      onOpenProModal?.();
    }
  };

  const handleUpvoteClick = async () => {
    if (upvoting || hasUpvoted) return;
    setUpvoting(true);
    setHasUpvoted(true);
    setLocalUpvotes((prev) => prev + 1);
    try {
      await onUpvote(resource._id);
    } catch {
      setHasUpvoted(false);
      setLocalUpvotes(resource.upvotes);
    } finally {
      setUpvoting(false);
    }
  };

  const handleToggleBookmark = () => {
    const next = toggleResourceBookmark(resource._id);
    setBookmarked(next);
    if (onBookmarkChange) {
      onBookmarkChange();
    }
  };

  const getTopBorderColor = (cat: string) => {
    switch (cat) {
      case 'PYQ':
        return 'border-t-indigo-500';
      case 'Lecture Notes':
        return 'border-t-emerald-500';
      case 'Lab Manual':
        return 'border-t-amber-500';
      default:
        return 'border-t-indigo-500';
    }
  };

  const getCategoryStyle = (cat: string) => {
    switch (cat) {
      case 'PYQ':
        return 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-[#F59E0B]/15 dark:text-[#F59E0B] dark:border-[#F59E0B]/40';
      case 'Lecture Notes':
        return 'bg-indigo-50 text-indigo-800 border-indigo-200 dark:bg-[#10B981]/15 dark:text-[#10B981] dark:border-[#10B981]/40';
      case 'Lab Manual':
        return 'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-[#10B981]/15 dark:text-[#10B981] dark:border-[#10B981]/40';
      case 'Syllabus':
        return 'bg-purple-50 text-purple-800 border-purple-200 dark:bg-[#7C3AED]/15 dark:text-[#D946EF] dark:border-[#D946EF]/40';
      default:
        return 'bg-slate-50 text-slate-700 border-slate-200 dark:bg-[#111827] dark:text-[#CBD5E1] dark:border-[#334155]';
    }
  };

  const getBranchBadgeStyle = (branch?: string) => {
    switch (branch) {
      case 'CSE':
        return 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-[#2563EB]/20 dark:text-[#22D3EE] dark:border-[#22D3EE]/40';
      case 'DSAI':
        return 'bg-purple-50 text-purple-700 border-purple-200 dark:bg-[#2563EB]/20 dark:text-[#22D3EE] dark:border-[#22D3EE]/40';
      case 'ECE':
        return 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-[#10B981]/15 dark:text-[#10B981] dark:border-[#10B981]/40';
      default:
        return 'bg-slate-50 text-slate-600 border-slate-200 dark:bg-[#111827] dark:text-[#CBD5E1] dark:border-[#334155]';
    }
  };

  const uploader: UserDoc | null =
    typeof resource.uploadedBy === 'object' && resource.uploadedBy !== null
      ? (resource.uploadedBy as UserDoc)
      : null;

  // List / Table-row view
  if (viewMode === 'list') {
    return (
      <motion.div
        id={`resource-card-${resource._id}`}
        onMouseMove={handleCardMouseMove}
        onMouseLeave={handleCardMouseLeave}
        whileHover={shouldReduceMotion ? undefined : { y: -2 }}
        transition={{ type: 'spring', stiffness: 320, damping: 24 }}
        className={`relative overflow-hidden bg-white/95 dark:bg-slate-950/80 backdrop-blur-md rounded-xl p-4 border border-sky-100 border-t-4 ${getTopBorderColor(
          resource.category
        )} dark:border-white/10 dark:border-t dark:border-t-white/10 shadow-sm dark:shadow-lg hover:shadow-xl hover:-translate-y-1 dark:hover:translate-y-0 dark:hover:border-cyan-400/50 transition-all duration-150 flex flex-col md:flex-row md:items-center md:justify-between gap-4 group`}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-0 inset-x-0 h-px bg-gradient-to-r from-transparent via-indigo-400/45 dark:via-cyan-400/70 to-transparent -translate-y-full group-hover:translate-y-[320px] transition-transform duration-1000 ease-out z-20"
        />
        <div
          aria-hidden="true"
          className="hidden dark:block pointer-events-none absolute inset-0 transition-opacity duration-300"
          style={{
            opacity: spotlight.active ? 1 : 0,
            background: `radial-gradient(280px circle at ${spotlight.x}px ${spotlight.y}px, rgba(34, 211, 238, 0.14), rgba(79, 70, 229, 0.08) 45%, transparent 75%)`,
          }}
        />
        {/* Core details: Branch, Category, Semester, Year, Title, Resource Type */}
        <div className="flex-1 min-w-0 space-y-1.5">
          <div className="flex items-center space-x-2 flex-wrap gap-y-1">
            <span
              className={`text-[11px] font-bold px-2 py-0.5 rounded-md border ${getBranchBadgeStyle(
                resource.branch
              )}`}
            >
              {resource.branch || 'CSE'}
            </span>
            <span
              className={`text-xs font-semibold px-2.5 py-0.5 rounded-md border ${getCategoryStyle(
                resource.category
              )}`}
            >
              {resource.category}
            </span>
            <span className="text-[11px] font-semibold text-slate-600 dark:text-[#CBD5E1] bg-slate-100 dark:bg-[#111827] dark:border dark:border-[#334155] px-2.5 py-0.5 rounded-full">
              Sem {resource.semester}
            </span>
            {resource.year && (
              <span className="text-xs font-medium px-2.5 py-0.5 rounded-full bg-slate-50 dark:bg-[#111827] text-slate-600 dark:text-[#CBD5E1] border border-slate-200 dark:border-[#334155] font-mono tabular-nums">
                {resource.year}
              </span>
            )}
            {renderTierBadge()}
            {resource.subjectCode && (
              <span className="text-[11px] font-mono font-bold text-slate-700 dark:text-[#22D3EE] bg-slate-100 dark:bg-[#090D16] px-2 py-0.5 rounded-md border border-slate-200 dark:border-[#334155]">
                {resource.subjectCode}
              </span>
            )}
            {resource.courseType && (
              <span className="text-[11px] font-medium text-slate-500 dark:text-[#CBD5E1] bg-slate-50 dark:bg-[#111827] border border-slate-200/60 dark:border-[#334155] px-2 py-0.5 rounded-md">
                {resource.courseType}
              </span>
            )}
          </div>

          <h3 className="text-sm sm:text-base font-semibold text-slate-900 dark:text-[#F8FAFC] leading-snug truncate group-hover:text-indigo-600 dark:group-hover:text-[#22D3EE] transition-colors">
            {resource.title}
          </h3>

          <div className="flex items-center space-x-2 text-[11px] text-slate-500 dark:text-[#94A3B8]">
            <span className="truncate">
              Uploaded by <span className="font-medium text-slate-700 dark:text-[#CBD5E1]">{uploader?.name || resource.uploaderName || 'Student Contributor'}</span>
            </span>
            {resource.createdAt && (
              <>
                <span>•</span>
                <span>
                  {new Date(resource.createdAt).toLocaleDateString(undefined, {
                    month: 'short',
                    day: 'numeric',
                    year: 'numeric',
                  })}
                </span>
              </>
            )}
          </div>
        </div>

        {/* Action buttons */}
        <div className="flex items-center gap-2 shrink-0 flex-wrap">
          {onStartQuiz && (
            <button
              id={`quiz-btn-${resource._id}`}
              onClick={() => onStartQuiz(resource)}
              className="cyber-beam inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-white bg-gradient-to-r from-violet-600 to-fuchsia-600 dark:from-[#6D28D9] dark:to-[#7C3AED] hover:opacity-95 transition shadow-sm border border-fuchsia-400/40 dark:border-[#D946EF]/40 cursor-pointer"
              title="Take a 5-Min AI Quiz on this resource"
            >
              <Zap className="w-3.5 h-3.5 text-amber-300 fill-amber-300 dark:text-[#84CC16] dark:fill-[#84CC16]" />
              <span>5-Min AI Quiz</span>
            </button>
          )}

          {onAskAi && (
            <button
              onClick={() => onAskAi(resource)}
              className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-indigo-700 dark:text-[#22D3EE] bg-indigo-50/80 dark:bg-[#090D16] hover:bg-indigo-100 dark:hover:border-[#22D3EE] transition border border-indigo-200/60 dark:border-[#22D3EE]/40 cursor-pointer"
              title="Ask AI about this resource"
            >
              <Sparkles className="w-3.5 h-3.5 text-indigo-600 dark:text-[#22D3EE]" />
              <span className="hidden sm:inline">Ask AI</span>
            </button>
          )}

          {!isTierUnlocked ? (
            <button
              id={`view-resource-${resource._id}`}
              type="button"
              onClick={handleLockedClick}
              className={`inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition shadow-xs cursor-pointer ${
                accessTier === 'pro'
                  ? 'bg-gradient-to-r from-amber-400 to-orange-400 text-slate-950 hover:brightness-105'
                  : 'bg-indigo-600 dark:bg-cyan-500 text-white dark:text-slate-950 hover:opacity-95'
              }`}
            >
              <Lock className="w-3.5 h-3.5" />
              <span>{accessTier === 'pro' ? 'Unlock Pro' : 'Play Game'}</span>
            </button>
          ) : (
            <a
              id={`view-resource-${resource._id}`}
              href={viewUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={handleOpenClick}
              className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-white bg-indigo-600 dark:bg-gradient-to-r dark:from-[#4F46E5] dark:to-[#2563EB] hover:bg-indigo-700 dark:hover:opacity-95 transition shadow-xs dark:shadow-md"
              title="Open and read document in browser"
            >
              <FileText className="w-3.5 h-3.5" />
              <span>Open</span>
              <ExternalLink className="w-3 h-3 ml-0.5 opacity-80" />
            </a>
          )}

          <a
            id={`download-resource-${resource._id}`}
            href={downloadUrl}
            download
            onClick={handleDownloadClick}
            className="p-1.5 text-slate-500 dark:text-[#CBD5E1] hover:text-indigo-600 dark:hover:text-[#F8FAFC] hover:bg-indigo-50 dark:hover:bg-[#111827] rounded-lg transition border border-slate-200 dark:border-[#334155] dark:bg-[#090D16]"
            title="Download document file"
          >
            <Download className="w-3.5 h-3.5" />
          </a>

          {onOpenDoubts && (
            <button
              type="button"
              onClick={() => onOpenDoubts(resource)}
              className="flex items-center space-x-1 px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-600 dark:text-[#22D3EE] bg-slate-50 dark:bg-[#090D16] hover:bg-indigo-50 hover:text-indigo-700 transition border border-slate-200 dark:border-[#334155] cursor-pointer"
              title="Open Doubts & Peer Solutions"
            >
              <MessagesSquare className="w-3.5 h-3.5 text-indigo-600 dark:text-[#22D3EE]" />
              <span className="hidden sm:inline">Doubts</span>
            </button>
          )}

          {onShareQr && (
            <button
              type="button"
              onClick={() => onShareQr(resource)}
              className="p-1.5 text-slate-500 dark:text-[#CBD5E1] hover:text-indigo-600 dark:hover:text-[#22D3EE] hover:bg-indigo-50 dark:hover:bg-[#111827] rounded-lg transition border border-slate-200 dark:border-[#334155] dark:bg-[#090D16] cursor-pointer"
              title="Share via QR Code"
              aria-label="Share via QR Code"
            >
              <QrCode className="w-3.5 h-3.5" />
            </button>
          )}

          <button
            type="button"
            onClick={handleToggleOffline}
            disabled={savingOffline}
            title={isOfflineSaved ? 'Saved in Offline Vault (Click to remove)' : 'Save to Offline Vault'}
            aria-label={isOfflineSaved ? 'Saved Offline' : 'Save Offline'}
            className={`p-1.5 rounded-lg transition border dark:bg-[#090D16] cursor-pointer ${
              isOfflineSaved
                ? 'text-emerald-600 dark:text-lime-400 bg-emerald-50 border-emerald-200 dark:border-lime-400/50'
                : 'text-slate-500 dark:text-[#94A3B8] hover:text-emerald-600 dark:hover:text-lime-300 hover:bg-emerald-50 dark:hover:bg-[#111827] border-slate-200 dark:border-[#334155]'
            }`}
          >
            {isOfflineSaved ? <Check className="w-3.5 h-3.5" /> : <HardDriveDownload className="w-3.5 h-3.5" />}
          </button>

          <button
            onClick={handleToggleBookmark}
            title={bookmarked ? 'Remove from Saved PYQs' : 'Save to Bookmarks'}
            aria-label={bookmarked ? 'Remove from Saved PYQs' : 'Save to Bookmarks'}
            className={`p-1.5 rounded-lg transition border dark:bg-[#090D16] cursor-pointer ${
              bookmarked
                ? 'text-indigo-600 dark:text-[#22D3EE] bg-indigo-50 border-indigo-200 dark:border-[#22D3EE]/50'
                : 'text-slate-500 dark:text-[#94A3B8] hover:text-slate-800 dark:hover:text-[#22D3EE] hover:bg-slate-100 dark:hover:bg-[#111827] border-slate-200 dark:border-[#334155]'
            }`}
          >
            <Bookmark className={`w-3.5 h-3.5 ${bookmarked ? 'fill-current' : ''}`} />
          </button>

          <button
            id={`upvote-btn-${resource._id}`}
            onClick={handleUpvoteClick}
            disabled={upvoting || hasUpvoted}
            className={`flex items-center space-x-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition border ${
              hasUpvoted
                ? 'bg-amber-50 dark:bg-[#090D16] text-amber-900 dark:text-[#22D3EE] border-amber-300 dark:border-[#22D3EE] cursor-default'
                : localUpvotes > 0
                ? 'bg-amber-50 dark:bg-[#090D16] text-amber-900 dark:text-[#22D3EE] border-amber-200 dark:border-[#22D3EE] hover:bg-amber-100 cursor-pointer'
                : 'bg-slate-50 dark:bg-[#090D16] text-slate-700 dark:text-[#F8FAFC] border-slate-200 dark:border-[#334155] hover:bg-slate-100 dark:hover:border-[#22D3EE]/60 cursor-pointer'
            }`}
            title={hasUpvoted ? 'Already upvoted' : 'Upvote resource'}
          >
            <ThumbsUp
              className={`w-3.5 h-3.5 ${
                upvoting ? 'animate-bounce' : ''
              } ${hasUpvoted || localUpvotes > 0 ? 'fill-amber-600 text-amber-600 dark:fill-[#22D3EE] dark:text-[#22D3EE]' : ''}`}
            />
            <span>{localUpvotes}</span>
          </button>
        </div>
      </motion.div>
    );
  }

  // Grid view (Default)
  return (
    <motion.div
      id={`resource-card-${resource._id}`}
      onMouseMove={handleCardMouseMove}
      onMouseLeave={handleCardMouseLeave}
      whileHover={shouldReduceMotion ? undefined : { y: -3 }}
      transition={{ type: 'spring', stiffness: 320, damping: 24 }}
      className={`relative h-full overflow-hidden bg-white/95 dark:bg-slate-950/80 backdrop-blur-md rounded-xl sm:rounded-2xl p-2.5 sm:p-5 border border-sky-100 border-t-4 ${getTopBorderColor(
        resource.category
      )} dark:border-white/10 dark:border-t dark:border-t-white/10 shadow-sm dark:shadow-lg hover:shadow-xl hover:-translate-y-1 dark:hover:translate-y-0 dark:hover:border-cyan-400/50 transition-all duration-200 flex flex-col justify-between space-y-2 sm:space-y-4 group`}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-0 inset-x-0 h-px bg-gradient-to-r from-transparent via-indigo-400/45 dark:via-cyan-400/70 to-transparent -translate-y-full group-hover:translate-y-[320px] transition-transform duration-1000 ease-out z-20"
      />
      <div
        aria-hidden="true"
        className="hidden dark:block pointer-events-none absolute inset-0 transition-opacity duration-300"
        style={{
          opacity: spotlight.active ? 1 : 0,
          background: `radial-gradient(280px circle at ${spotlight.x}px ${spotlight.y}px, rgba(34, 211, 238, 0.15), rgba(79, 70, 229, 0.09) 45%, transparent 75%)`,
        }}
      />
      <div className="space-y-2 sm:space-y-3">
        {/* Top Badges: Soft Tinted Header Strip in Day Mode */}
        <div className="flex items-center justify-between gap-1 sm:gap-2 flex-wrap px-1.5 py-1 sm:px-2.5 sm:py-2 -mx-0.5 sm:-mx-1 rounded-lg sm:rounded-xl bg-gradient-to-r from-indigo-50/80 to-sky-50/80 dark:bg-none dark:px-0 dark:py-0 dark:mx-0">
          <div className="flex items-center space-x-1 sm:space-x-1.5 flex-wrap gap-y-1">
            <span
              className={`text-[9px] sm:text-[11px] font-bold px-1.5 sm:px-2 py-0.5 rounded-md border ${getBranchBadgeStyle(
                resource.branch
              )}`}
            >
              {resource.branch || 'CSE'}
            </span>
            <span
              className={`text-[9px] sm:text-xs font-semibold px-1.5 sm:px-2.5 py-0.5 rounded-md border ${getCategoryStyle(
                resource.category
              )}`}
            >
              {resource.category}
            </span>
            {resource.year && (
              <span className="hidden sm:inline-block text-xs font-medium px-2.5 py-0.5 rounded-full bg-slate-50 dark:bg-[#111827] text-slate-600 dark:text-[#CBD5E1] border border-slate-200 dark:border-[#334155] font-mono tabular-nums">
                {resource.year}
              </span>
            )}
          </div>

          <div className="flex items-center space-x-1">
            {resource.subjectCode && (
              <span className="hidden sm:inline-block text-[10px] font-mono font-bold text-slate-700 dark:text-[#22D3EE] bg-slate-100 dark:bg-[#090D16] px-1.5 py-0.5 rounded border border-slate-200 dark:border-[#334155]">
                {resource.subjectCode}
              </span>
            )}
            <span className="text-[9px] sm:text-[11px] font-semibold text-slate-600 dark:text-[#CBD5E1] bg-slate-100 dark:bg-[#111827] dark:border dark:border-[#334155] px-1.5 sm:px-2.5 py-0.5 rounded-full">
              S{resource.semester}
            </span>
            {renderTierBadge()}
          </div>
        </div>

        {/* Title & Resource Type */}
        <div>
          <h3 className="text-xs sm:text-base font-semibold text-slate-900 dark:text-[#F8FAFC] leading-snug line-clamp-2 group-hover:text-indigo-600 dark:group-hover:text-[#22D3EE] transition-colors">
            {resource.title}
          </h3>
          {resource.courseType && (
            <p className="hidden sm:block text-[11px] text-slate-500 dark:text-[#CBD5E1] mt-1 font-medium">
              {resource.courseType}
            </p>
          )}
        </div>

        {/* Uploader & Metadata */}
        <div className="flex items-center justify-between text-[10px] sm:text-xs text-slate-500 dark:text-[#94A3B8] pt-1.5 sm:pt-2 border-t border-slate-100 dark:border-[#334155]/70">
          <div className="flex items-center space-x-1 sm:space-x-1.5 truncate">
            <div className="w-4 h-4 sm:w-5 sm:h-5 rounded-full bg-slate-100 dark:bg-[#111827] flex items-center justify-center shrink-0 text-slate-600 dark:text-[#CBD5E1]">
              {uploader?.role === 'admin' ? (
                <ShieldCheck className="w-2.5 h-2.5 sm:w-3 sm:h-3 text-indigo-600 dark:text-[#22D3EE]" />
              ) : (
                <GraduationCap className="w-2.5 h-2.5 sm:w-3 sm:h-3 text-slate-600 dark:text-[#CBD5E1]" />
              )}
            </div>
            <span className="font-medium text-slate-700 dark:text-[#CBD5E1] truncate">
              {uploader?.name || resource.uploaderName || 'Student Contributor'}
            </span>
          </div>

          {resource.createdAt && (
            <span className="hidden sm:inline text-[11px] text-slate-400 dark:text-[#94A3B8] shrink-0">
              {new Date(resource.createdAt).toLocaleDateString(undefined, {
                month: 'short',
                day: 'numeric',
              })}
            </span>
          )}
        </div>
      </div>

      {/* Footer Actions */}
      <div className="space-y-1.5 sm:space-y-2 pt-1.5 sm:pt-2 border-t border-slate-100 dark:border-[#334155]/70">
        <div className="flex items-center justify-between gap-1 sm:gap-2">
          {/* View & Download Links */}
          <div className="flex items-center gap-1 sm:gap-1.5 flex-1 min-w-0">
            {!isTierUnlocked ? (
              <button
                id={`view-resource-${resource._id}`}
                type="button"
                onClick={handleLockedClick}
                className={`flex-1 min-w-0 inline-flex items-center justify-center space-x-1 px-1.5 sm:px-3 py-1 sm:py-1.5 rounded-lg text-[10px] sm:text-xs font-bold transition shadow-xs cursor-pointer ${
                  accessTier === 'pro'
                    ? 'bg-gradient-to-r from-amber-400 to-orange-400 text-slate-950 hover:brightness-105'
                    : 'bg-indigo-600 dark:bg-cyan-500 text-white dark:text-slate-950 hover:opacity-95'
                }`}
              >
                <Lock className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0" />
                <span>{accessTier === 'pro' ? 'Unlock Pro' : 'Play Game'}</span>
              </button>
            ) : (
              <a
                id={`view-resource-${resource._id}`}
                href={viewUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={handleOpenClick}
                className="flex-1 min-w-0 inline-flex items-center justify-center space-x-1 px-1.5 sm:px-3 py-1 sm:py-1.5 rounded-lg text-[10px] sm:text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 dark:bg-gradient-to-r dark:from-[#4F46E5] dark:to-[#2563EB] dark:hover:opacity-95 transition shadow-xs dark:shadow-md"
                title="Open and read document in browser"
              >
                <FileText className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0" />
                <span>Open</span>
                <ExternalLink className="hidden sm:inline w-3 h-3 ml-0.5 opacity-70" />
              </a>
            )}

            <a
              id={`download-resource-${resource._id}`}
              href={downloadUrl}
              download
              onClick={handleDownloadClick}
              className="p-1 sm:p-1.5 text-slate-500 dark:text-[#CBD5E1] hover:text-indigo-600 dark:hover:text-[#F8FAFC] hover:bg-indigo-50 dark:hover:bg-[#111827] rounded-lg transition border border-slate-200 dark:border-[#334155] dark:bg-[#090D16] shrink-0"
              title="Download document file"
            >
              <Download className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
            </a>
          </div>

          <div className="flex items-center space-x-1 sm:space-x-1.5 shrink-0">
            {/* Save Offline Vault Button */}
            <button
              type="button"
              onClick={handleToggleOffline}
              disabled={savingOffline}
              title={isOfflineSaved ? 'Saved in Offline Vault (Click to remove)' : 'Save to Offline Vault'}
              aria-label={isOfflineSaved ? 'Saved Offline' : 'Save Offline'}
              className={`p-1 sm:p-1.5 rounded-lg transition cursor-pointer ${
                isOfflineSaved
                  ? 'text-emerald-600 dark:text-lime-400 bg-emerald-50 dark:bg-lime-400/15'
                  : 'text-slate-500 dark:text-[#94A3B8] hover:text-emerald-600 dark:hover:text-lime-300 hover:bg-slate-100 dark:hover:bg-[#111827]'
              }`}
            >
              {isOfflineSaved ? (
                <Check className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
              ) : (
                <HardDriveDownload className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
              )}
            </button>

            {/* QR Share Button */}
            {onShareQr && (
              <button
                type="button"
                onClick={() => onShareQr(resource)}
                title="Share via QR Code"
                aria-label="Share via QR Code"
                className="p-1 sm:p-1.5 rounded-lg transition cursor-pointer text-slate-500 dark:text-[#94A3B8] hover:text-indigo-600 dark:hover:text-[#22D3EE] hover:bg-slate-100 dark:hover:bg-[#111827]"
              >
                <QrCode className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
              </button>
            )}

            {/* Bookmark Button */}
            <button
              onClick={handleToggleBookmark}
              title={bookmarked ? 'Remove from Saved PYQs' : 'Save to Bookmarks'}
              aria-label={bookmarked ? 'Remove from Saved PYQs' : 'Save to Bookmarks'}
              className={`p-1 sm:p-1.5 rounded-lg transition cursor-pointer ${
                bookmarked
                  ? 'text-indigo-600 dark:text-[#22D3EE] bg-indigo-50 dark:bg-[#22D3EE]/15'
                  : 'text-slate-500 dark:text-[#94A3B8] hover:text-slate-800 dark:hover:text-[#22D3EE] hover:bg-slate-100 dark:hover:bg-[#111827]'
              }`}
            >
              <Bookmark className={`w-3 h-3 sm:w-3.5 sm:h-3.5 ${bookmarked ? 'fill-current' : ''}`} />
            </button>

            {/* Upvote Button */}
            <button
              id={`upvote-btn-${resource._id}`}
              onClick={handleUpvoteClick}
              disabled={upvoting || hasUpvoted}
              className={`flex items-center space-x-0.5 sm:space-x-1 px-1.5 sm:px-2.5 py-1 sm:py-1.5 rounded-full text-[10px] sm:text-xs font-semibold transition border ${
                hasUpvoted
                  ? 'bg-amber-50 dark:bg-[#090D16] text-amber-900 dark:text-[#22D3EE] border-amber-300 dark:border-[#22D3EE] cursor-default'
                  : localUpvotes > 0
                  ? 'bg-amber-50 dark:bg-[#090D16] text-amber-900 dark:text-[#22D3EE] border-amber-200 dark:border-[#22D3EE] hover:bg-amber-100 cursor-pointer'
                  : 'bg-slate-50 dark:bg-[#090D16] text-slate-700 dark:text-[#F8FAFC] border-slate-200 dark:border-[#334155] hover:bg-slate-100 dark:hover:border-[#22D3EE]/60 cursor-pointer'
              }`}
              title={hasUpvoted ? 'Already upvoted' : 'Upvote resource'}
            >
              <ThumbsUp
                className={`w-3 h-3 sm:w-3.5 sm:h-3.5 ${
                  upvoting ? 'animate-bounce' : ''
                } ${hasUpvoted || localUpvotes > 0 ? 'fill-amber-600 text-amber-600 dark:fill-[#22D3EE] dark:text-[#22D3EE]' : ''}`}
              />
              <span className="font-mono tabular-nums">{localUpvotes}</span>
            </button>
          </div>
        </div>

        {/* AI Quiz, Ask AI & Doubts Contextual Shortcuts */}
        {(onStartQuiz || onAskAi || onOpenDoubts) && (
          <div className="flex items-center flex-wrap gap-1 sm:gap-1.5">
            {onStartQuiz && (
              <button
                id={`quiz-btn-${resource._id}`}
                onClick={() => onStartQuiz(resource)}
                className="cyber-beam flex-1 min-w-[64px] flex items-center justify-center space-x-1 py-1 sm:py-1.5 px-1.5 sm:px-2 rounded-lg text-[10px] sm:text-[11px] font-bold text-white bg-gradient-to-r from-violet-600 to-fuchsia-600 dark:from-[#6D28D9] dark:to-[#7C3AED] hover:opacity-95 transition shadow-sm border border-fuchsia-400/40 dark:border-[#D946EF]/40 cursor-pointer"
              >
                <Zap className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-amber-300 fill-amber-300 dark:text-[#84CC16] dark:fill-[#84CC16] shrink-0" />
                <span className="sm:hidden">Quiz</span>
                <span className="hidden sm:inline">5-Min AI Quiz</span>
              </button>
            )}
            {onAskAi && (
              <button
                onClick={() => onAskAi(resource)}
                className="flex-1 min-w-[56px] flex items-center justify-center space-x-1 py-1 sm:py-1.5 px-1.5 sm:px-2 rounded-lg text-[10px] sm:text-[11px] font-medium text-slate-600 dark:text-[#22D3EE] bg-slate-50 dark:bg-[#090D16] hover:bg-indigo-50 dark:hover:border-[#22D3EE] hover:text-indigo-700 transition border border-dashed border-slate-200 dark:border-solid dark:border-[#22D3EE]/40 cursor-pointer"
              >
                <Sparkles className="w-2.5 h-2.5 sm:w-3 sm:h-3 text-indigo-500 dark:text-[#22D3EE] shrink-0" />
                <span>Ask AI</span>
              </button>
            )}
            {onOpenDoubts && (
              <button
                type="button"
                onClick={() => onOpenDoubts(resource)}
                className="flex-1 min-w-[60px] flex items-center justify-center space-x-1 py-1 sm:py-1.5 px-1.5 sm:px-2 rounded-lg text-[10px] sm:text-[11px] font-medium text-slate-600 dark:text-lime-300 bg-slate-50 dark:bg-[#090D16] hover:bg-emerald-50 dark:hover:border-lime-400 hover:text-emerald-700 transition border border-slate-200 dark:border-lime-400/30 cursor-pointer"
                title="Peer Mentorship Doubts & Solutions"
              >
                <MessagesSquare className="w-2.5 h-2.5 sm:w-3 sm:h-3 text-emerald-600 dark:text-lime-400 shrink-0" />
                <span>Doubts</span>
              </button>
            )}
          </div>
        )}
      </div>
    </motion.div>
  );
};
