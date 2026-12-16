import React, { useState, useEffect } from 'react';
import {
  Trophy,
  Award,
  Upload,
  Zap,
  Crown,
  Medal,
  Sparkles,
  RefreshCw,
  Clock,
  Flame,
} from 'lucide-react';
import { DailyQuizLeaderboardEntry, LeaderboardEntry } from '../types.js';
import { getActiveUserKey, getDailyQuizLeaderboard, getLeaderboard, getStudentProfile } from '../services/api.js';
import { DailyQuizModal } from './DailyQuizModal.js';

export const LeaderboardView: React.FC = () => {
  const [boardTab, setBoardTab] = useState<'daily' | 'alltime'>('daily');
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [dailyEntries, setDailyEntries] = useState<DailyQuizLeaderboardEntry[]>([]);
  const [dailyDateKey, setDailyDateKey] = useState<string>('');
  const [countdownSeconds, setCountdownSeconds] = useState<number>(0);
  const [isDailyQuizOpen, setIsDailyQuizOpen] = useState<boolean>(false);
  const [dailyBranch, setDailyBranch] = useState<'CSE' | 'DSAI' | 'ECE'>('CSE');
  const [dailySemester, setDailySemester] = useState<number>(3);
  const [profileName, setProfileName] = useState<string>('');
  const [branchFilter, setBranchFilter] = useState<string>('All');
  const [yearFilter, setYearFilter] = useState<'All' | '1' | '2' | '3' | '4'>('All');
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const fetchBoard = async (branch: string, year: string = yearFilter) => {
    setLoading(true);
    setError(null);
    try {
      const [allTimeData, dailyData] = await Promise.all([
        getLeaderboard(branch, year),
        getDailyQuizLeaderboard().catch(() => ({
          dateKey: new Date().toISOString().slice(0, 10),
          countdownSeconds: 0,
          entries: [],
        })),
      ]);
      setEntries(allTimeData);
      setDailyEntries(dailyData.entries || []);
      setDailyDateKey(dailyData.dateKey || '');
      setCountdownSeconds(dailyData.countdownSeconds || 0);
    } catch (err: any) {
      setError(err.message || 'Could not load leaderboard.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const syncProfile = () => {
      void getStudentProfile()
        .then((profile) => {
          if (profile?.name && profile.name.trim()) {
            setProfileName(profile.name.trim());
          }
          if (profile?.branch === 'CSE' || profile?.branch === 'DSAI' || profile?.branch === 'ECE') {
            setDailyBranch(profile.branch);
          }
          const sem = Number(profile?.semester);
          if (sem >= 1 && sem <= 8) {
            setDailySemester(sem);
          }
        })
        .catch(() => {});
    };
    syncProfile();
    window.addEventListener('academia-profile-updated', syncProfile);
    return () => window.removeEventListener('academia-profile-updated', syncProfile);
  }, []);

  useEffect(() => {
    fetchBoard(branchFilter, yearFilter);
  }, [branchFilter, yearFilter]);

  useEffect(() => {
    if (countdownSeconds <= 0) return;
    const id = window.setInterval(() => {
      setCountdownSeconds((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(id);
  }, [countdownSeconds > 0]);

  const formatCountdown = (sec: number) => {
    const h = Math.floor(sec / 3600)
      .toString()
      .padStart(2, '0');
    const m = Math.floor((sec % 3600) / 60)
      .toString()
      .padStart(2, '0');
    const s = (sec % 60).toString().padStart(2, '0');
    return `${h}:${m}:${s}`;
  };

  const getYearFromSem = (sem?: number): number => {
    const s = Number(sem || 1);
    if (s <= 2) return 1;
    if (s <= 4) return 2;
    if (s <= 6) return 3;
    return 4;
  };

  const formatYearLabel = (year: number): string => {
    if (year === 1) return '1st Year';
    if (year === 2) return '2nd Year';
    if (year === 3) return '3rd Year';
    return '4th Year';
  };

  const branches = ['All', 'CSE', 'DSAI', 'ECE'];
  const years: Array<{ key: 'All' | '1' | '2' | '3' | '4'; label: string }> = [
    { key: 'All', label: 'All Years' },
    { key: '1', label: '1st Year' },
    { key: '2', label: '2nd Year' },
    { key: '3', label: '3rd Year' },
    { key: '4', label: '4th Year' },
  ];
  const yearFilteredEntries = entries.filter(
    (entry) => yearFilter === 'All' || String(getYearFromSem(entry.semester)) === yearFilter
  );
  const topThree = yearFilteredEntries.slice(0, 3);

  const getBadgeStyle = (badge: string) => {
    if (badge === 'Top Contributor') {
      return 'bg-amber-50 text-amber-800 border-amber-200';
    }
    if (badge === 'Quiz Master') {
      return 'bg-violet-50 text-violet-800 border-violet-200';
    }
    return 'bg-indigo-50 text-indigo-800 border-indigo-200';
  };

  const getBranchStyle = (branch: string) => {
    switch (branch) {
      case 'CSE':
        return 'bg-blue-50 text-blue-700 border-blue-200';
      case 'DSAI':
        return 'bg-purple-50 text-purple-700 border-purple-200';
      case 'ECE':
        return 'bg-emerald-50 text-emerald-700 border-emerald-200';
      default:
        return 'bg-slate-100 text-slate-700 border-slate-200';
    }
  };

  // Order podium as #2, #1, #3 on desktop for visual hierarchy
  const podiumOrder = [
    topThree[1] ? { entry: topThree[1], rank: 2 } : null,
    topThree[0] ? { entry: topThree[0], rank: 1 } : null,
    topThree[2] ? { entry: topThree[2], rank: 3 } : null,
  ].filter(Boolean) as Array<{ entry: LeaderboardEntry; rank: 1 | 2 | 3 }>;

  const podiumStyles: Record<1 | 2 | 3, { card: string; badge: string; medal: string; label: string }> = {
    1: {
      card: 'bg-white/95 dark:bg-slate-950/85 backdrop-blur-md border-2 border-[#F59E0B] shadow-md dark:shadow-[0_0_24px_rgba(245,158,11,0.18)] -mt-3 sm:-mt-4',
      badge: 'bg-gradient-to-br from-[#FDE047] via-[#F59E0B] to-[#D97706] text-[#0F172A] shadow-sm',
      medal: 'bg-gradient-to-br from-[#FDE047] via-[#F59E0B] to-[#B45309] text-[#0F172A] ring-2 ring-white dark:ring-slate-950 shadow-[0_0_12px_rgba(245,158,11,0.65)]',
      label: '#1 Gold',
    },
    2: {
      card: 'bg-white/95 dark:bg-slate-950/80 backdrop-blur-md border-2 border-[#94A3B8] shadow-sm',
      badge: 'bg-gradient-to-br from-[#F1F5F9] via-[#CBD5E1] to-[#64748B] text-[#0F172A] shadow-xs',
      medal: 'bg-gradient-to-br from-[#F8FAFC] via-[#CBD5E1] to-[#64748B] text-[#0F172A] ring-2 ring-white dark:ring-slate-950 shadow-[0_0_10px_rgba(148,163,184,0.55)]',
      label: '#2 Silver',
    },
    3: {
      card: 'bg-white/95 dark:bg-slate-950/80 backdrop-blur-md border-2 border-[#D97706] shadow-sm',
      badge: 'bg-gradient-to-br from-[#FDBA74] via-[#D97706] to-[#92400E] text-white shadow-xs',
      medal: 'bg-gradient-to-br from-[#FDBA74] via-[#D97706] to-[#78350F] text-white ring-2 ring-white dark:ring-slate-950 shadow-[0_0_10px_rgba(217,119,6,0.55)]',
      label: '#3 Bronze',
    },
  };

  return (
    <div className="space-y-5 sm:space-y-8 animate-in fade-in duration-300">
      {/* Top Banner */}
      <div className="bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 dark:bg-none dark:bg-slate-950/80 dark:backdrop-blur-md rounded-2xl sm:rounded-3xl p-4 sm:p-8 text-white shadow-lg border border-indigo-900/40 dark:border-white/10 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3.5 sm:gap-6">
        <div className="space-y-1.5 sm:space-y-2">
          <div className="inline-flex items-center space-x-1.5 sm:space-x-2 px-2.5 sm:px-3 py-1 rounded-full bg-amber-400/15 border border-amber-300/30 text-amber-300 text-[11px] sm:text-xs font-bold">
            <Trophy className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
            <span>Student Contributor & AI Quiz Leaderboard</span>
          </div>
          <h1 className="text-lg sm:text-3xl font-extrabold tracking-tight">
            Campus Academic Champions
          </h1>
          <p className="text-[11px] sm:text-sm text-slate-300 max-w-2xl">
            Earn points by sharing verified PYQs & notes (<strong className="text-white">+50 pts</strong>),
            getting upvotes from peers (<strong className="text-white">+2 pts</strong>), and scoring 80%+ on
            5-Min AI Quizzes (<strong className="text-white">+10 pts</strong>).
          </p>
        </div>

        {/* Branch Filter Pills & Board Mode Switcher */}
        <div className="flex flex-col sm:items-end gap-2.5 shrink-0">
          <div className="inline-flex rounded-xl bg-white/10 p-1 border border-white/15">
            <button
              type="button"
              onClick={() => setBoardTab('daily')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                boardTab === 'daily'
                  ? 'bg-[#84CC16] text-[#0F172A] shadow-xs'
                  : 'text-slate-200 hover:text-white'
              }`}
            >
              <Flame className="w-3.5 h-3.5" />
              <span>Daily Quiz (12 AM Reset)</span>
            </button>
            <button
              type="button"
              onClick={() => setBoardTab('alltime')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                boardTab === 'alltime'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-200 hover:text-white'
              }`}
            >
              <Trophy className="w-3.5 h-3.5" />
              <span>All-Time</span>
            </button>
          </div>

          <div className="flex flex-col items-start sm:items-end gap-2">
            <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap">
              {branches.map((b) => (
                <button
                  key={b}
                  id={`leaderboard-branch-${b.toLowerCase()}`}
                  onClick={() => setBranchFilter(b)}
                  className={`px-2.5 py-1.5 sm:px-3.5 sm:py-2 rounded-xl text-[11px] sm:text-xs font-bold transition border cursor-pointer ${
                    branchFilter === b
                      ? 'bg-white text-slate-900 border-white shadow-sm'
                      : 'bg-white/10 text-slate-200 border-white/15 hover:bg-white/20'
                  }`}
                >
                  {b === 'All' ? 'All Branches' : b}
                </button>
              ))}
              <button
                onClick={() => fetchBoard(branchFilter, yearFilter)}
                className="p-1.5 sm:p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white border border-white/15 transition cursor-pointer"
                title="Refresh Leaderboard"
              >
                <RefreshCw className={`w-3.5 h-3.5 sm:w-4 sm:h-4 ${loading ? 'animate-spin' : ''}`} />
              </button>
            </div>
            <div className="flex items-center gap-1.5 flex-wrap">
              {years.map((y) => (
                <button
                  key={y.key}
                  id={`leaderboard-year-${y.key.toLowerCase()}`}
                  onClick={() => setYearFilter(y.key)}
                  className={`px-2.5 py-1 rounded-lg text-[10px] sm:text-xs font-bold transition border cursor-pointer ${
                    yearFilter === y.key
                      ? 'bg-emerald-400 text-slate-950 border-emerald-300 shadow-sm'
                      : 'bg-white/10 text-slate-200 border-white/15 hover:bg-white/20'
                  }`}
                >
                  {y.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Separate Daily Mixed-PDF Quiz & Midnight Reset Banner */}
      {boardTab === 'daily' && (
        <div className="space-y-5">
          <div className="bg-white/95 dark:bg-slate-950/85 backdrop-blur-md rounded-2xl p-4 sm:p-6 border border-indigo-200/80 dark:border-cyan-400/30 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-indigo-600 dark:text-cyan-400">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Gemini Daily Mixed-PDF Quiz • {dailyDateKey || 'Today'}</span>
              </div>
              <h2 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white">
                5 Mixed Questions Analyzed From All Uploaded PDFs
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-300 flex items-center gap-2 flex-wrap">
                <span className="inline-flex items-center gap-1 font-mono font-bold text-amber-600 dark:text-amber-300">
                  <Clock className="w-3.5 h-3.5" />
                  <span>Resets at 12:00 Midnight ({formatCountdown(countdownSeconds)})</span>
                </span>
              </p>
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Target:
                </span>
                {(['CSE', 'DSAI', 'ECE'] as const).map((b) => (
                  <button
                    key={b}
                    type="button"
                    onClick={() => setDailyBranch(b)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition cursor-pointer ${
                      dailyBranch === b
                        ? 'bg-indigo-600 text-white dark:bg-[#22D3EE] dark:text-slate-950'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    {b}
                  </button>
                ))}
                <select
                  aria-label="Select year for Daily Quiz"
                  value={getYearFromSem(dailySemester)}
                  onChange={(e) => {
                    const yr = Number(e.target.value);
                    setDailySemester(yr * 2 - 1);
                  }}
                  className="px-2.5 py-1 rounded-lg text-xs font-bold bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-100 border border-slate-200 dark:border-white/10"
                >
                  {[1, 2, 3, 4].map((yr) => (
                    <option key={yr} value={yr}>
                      {formatYearLabel(yr)}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {(() => {
              const myKey = getActiveUserKey();
              const myEntry = dailyEntries.find((e) => e.userKey === myKey);
              return (
                <button
                  type="button"
                  onClick={() => setIsDailyQuizOpen(true)}
                  className={`min-h-[44px] inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl text-xs sm:text-sm font-extrabold shadow-md transition cursor-pointer shrink-0 ${
                    myEntry
                      ? 'bg-emerald-600/15 dark:bg-lime-400/20 text-emerald-700 dark:text-lime-300 border border-emerald-300 dark:border-lime-400/40'
                      : 'bg-gradient-to-r from-indigo-600 to-emerald-600 hover:brightness-105 text-white'
                  }`}
                >
                  <Zap className="w-4 h-4 fill-amber-300 text-amber-300" />
                  <span>
                    {myEntry
                      ? `Completed Today (${myEntry.score}/${myEntry.totalQuestions})`
                      : "Play Today's Gemini Quiz"}
                  </span>
                </button>
              );
            })()}
          </div>

          {dailyEntries.length === 0 ? (
            <div className="bg-white/95 dark:bg-slate-950/80 rounded-2xl border border-slate-200 dark:border-white/10 p-8 text-center space-y-2">
              <p className="text-sm font-bold text-slate-800 dark:text-white">
                No Daily Quiz scores posted yet today!
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Be the first student to take today&apos;s Gemini Mixed-PDF Challenge before 12:00 midnight.
              </p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {dailyEntries
                .filter(
                  (d) =>
                    (branchFilter === 'All' || d.branch === branchFilter) &&
                    (yearFilter === 'All' || String(getYearFromSem(d.semester)) === yearFilter)
                )
                .map((d, idx) => (
                  <div
                    key={d._id}
                    className="bg-white/95 dark:bg-slate-950/80 rounded-xl sm:rounded-2xl px-4 py-3 border border-sky-100 dark:border-white/10 shadow-xs flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className={`w-8 h-8 rounded-xl font-extrabold text-xs flex items-center justify-center shrink-0 ${
                          idx === 0
                            ? 'bg-amber-400 text-slate-950'
                            : idx === 1
                            ? 'bg-slate-300 text-slate-950'
                            : idx === 2
                            ? 'bg-amber-700 text-white'
                            : 'bg-slate-100 dark:bg-slate-900 text-slate-700 dark:text-cyan-300'
                        }`}
                      >
                        #{idx + 1}
                      </span>
                      <div className="min-w-0">
                        <div className="font-bold text-xs sm:text-sm text-slate-900 dark:text-white truncate">
                          {d.userKey === getActiveUserKey() && profileName ? profileName : d.studentName}
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400">
                          {d.branch}
                          {d.semester ? ` • ${formatYearLabel(getYearFromSem(d.semester))}` : ''} • {d.accuracy}% accuracy • {d.timeTakenSeconds}s
                        </div>
                      </div>
                    </div>
                    <span className="px-3 py-1 rounded-full bg-indigo-50 dark:bg-cyan-500/15 text-indigo-700 dark:text-cyan-300 border border-indigo-200 dark:border-cyan-400/35 text-xs font-extrabold font-mono">
                      {d.score}/{d.totalQuestions}
                    </span>
                  </div>
                ))}
            </div>
          )}
        </div>
      )}

      {/* Loading / Error */}
      {loading && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4 animate-pulse">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-36 sm:h-48 bg-white dark:bg-slate-950/80 rounded-xl sm:rounded-2xl border border-slate-200 dark:border-white/10 p-3 sm:p-6" />
          ))}
        </div>
      )}

      {!loading && error && (
        <div className="p-4 sm:p-6 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs sm:text-sm font-medium">
          {error}
        </div>
      )}

      {/* Top 3 Podium (Responsive 1-col on mobile, 3-col on sm+) */}
      {boardTab === 'alltime' && !loading && !error && podiumOrder.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-5 items-end pt-3 sm:pt-2">
          {podiumOrder.map(({ entry, rank }) => {
            const style = podiumStyles[rank];
            return (
              <div
                key={entry._id}
                className={`rounded-xl sm:rounded-3xl border p-2 sm:p-6 text-center space-y-1.5 sm:space-y-4 transition min-w-0 ${style.card}`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span
                    className={`inline-flex items-center space-x-0.5 sm:space-x-1 px-1.5 sm:px-2.5 py-0.5 sm:py-1 rounded-full text-[9px] sm:text-[11px] font-extrabold ${style.badge}`}
                  >
                    {rank === 1 ? <Crown className="w-2.5 h-2.5 sm:w-3.5 sm:h-3.5" /> : <Medal className="w-2.5 h-2.5 sm:w-3.5 sm:h-3.5" />}
                    <span className="sm:hidden">#{rank}</span>
                    <span className="hidden sm:inline">{style.label}</span>
                  </span>
                  <span
                    className={`text-[8px] sm:text-[11px] font-bold px-1 sm:px-2 py-0.5 rounded-md border ${getBranchStyle(
                      entry.branch
                    )}`}
                  >
                    {entry.branch}
                  </span>
                </div>

                <div className="space-y-0.5 sm:space-y-1">
                  <div className="relative w-9 h-9 sm:w-14 sm:h-14 mx-auto">
                    <div className="w-9 h-9 sm:w-14 sm:h-14 rounded-xl sm:rounded-2xl bg-indigo-600 text-white font-extrabold text-xs sm:text-lg flex items-center justify-center shadow-sm">
                      {entry.name
                        .split(' ')
                        .map((n) => n[0])
                        .join('')
                        .slice(0, 2)
                        .toUpperCase()}
                    </div>
                    <span
                      title={style.label}
                      className={`absolute -right-1.5 -bottom-1 sm:-right-2.5 sm:-bottom-1.5 w-4 h-4 sm:w-7 sm:h-7 rounded-full flex items-center justify-center ${style.medal}`}
                    >
                      {rank === 1 ? <Crown className="w-2.5 h-2.5 sm:w-3.5 sm:h-3.5" /> : <Medal className="w-2.5 h-2.5 sm:w-3.5 sm:h-3.5" />}
                    </span>
                  </div>
                  <h3 className="text-[11px] sm:text-base font-extrabold text-slate-900 dark:text-[#F8FAFC] pt-0.5 sm:pt-1 truncate">
                    {entry.name}
                  </h3>
                  <p className="text-[9px] sm:text-xs text-slate-500 dark:text-[#94A3B8]">
                    {formatYearLabel(getYearFromSem(entry.semester))}
                  </p>
                </div>

                <div className="text-sm sm:text-2xl font-extrabold text-indigo-600 dark:text-cyan-300">
                  {entry.points} <span className="text-[9px] sm:text-xs font-bold text-slate-400">PTS</span>
                </div>

                <div className="flex items-center justify-center gap-1.5 sm:gap-4 text-[9px] sm:text-xs text-slate-600 dark:text-[#CBD5E1] pt-1.5 sm:pt-2 border-t border-slate-100 dark:border-white/10">
                  <span className="inline-flex items-center space-x-0.5 sm:space-x-1">
                    <Upload className="w-2.5 h-2.5 sm:w-3.5 sm:h-3.5 text-indigo-500" />
                    <span>{entry.uploadsCount}</span>
                    <span className="hidden sm:inline">uploads</span>
                  </span>
                  <span className="inline-flex items-center space-x-0.5 sm:space-x-1">
                    <Zap className="w-2.5 h-2.5 sm:w-3.5 sm:h-3.5 text-amber-500" />
                    <span>{entry.quizzesCompleted}</span>
                    <span className="hidden sm:inline">quizzes</span>
                  </span>
                </div>

                {entry.badges.length > 0 && (
                  <div className="hidden sm:flex flex-wrap justify-center gap-1.5">
                    {entry.badges.map((badge) => (
                      <span
                        key={badge}
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-md border ${getBadgeStyle(
                          badge
                        )}`}
                      >
                        {badge}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Floating Glass Ranks (#4 - #15 / Full List) */}
      {boardTab === 'alltime' && !loading && !error && (
        <div className="space-y-3">
          <div className="px-2 flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <Sparkles className="w-4 h-4 text-indigo-600 dark:text-cyan-400" />
              <h2 className="text-sm sm:text-base font-bold text-slate-900 dark:text-[#F8FAFC]">
                Top {yearFilteredEntries.length} Student Rankings
              </h2>
            </div>
            <span className="text-xs text-slate-500 dark:text-[#94A3B8] font-medium">Sorted by total points</span>
          </div>

          {yearFilteredEntries.length === 0 ? (
            <div className="bg-white/95 dark:bg-slate-950/80 backdrop-blur-md rounded-3xl border border-sky-100 dark:border-white/10 p-10 text-center text-sm text-slate-500 dark:text-[#CBD5E1]">
              No student entries found for {branchFilter} ({yearFilter === 'All' ? 'All Years' : formatYearLabel(Number(yearFilter))}) yet. Upload a PYQ or pass an AI quiz to claim #1!
            </div>
          ) : (
            <div className="space-y-2.5">
              {(yearFilteredEntries.length > 3 ? yearFilteredEntries.slice(3) : yearFilteredEntries).map((entry, idx) => {
                const rankNumber = yearFilteredEntries.length > 3 ? idx + 4 : idx + 1;
                return (
                  <div
                    key={entry._id}
                    className="bg-white/95 dark:bg-slate-950/80 backdrop-blur-md rounded-xl sm:rounded-2xl px-3 sm:px-5 py-2.5 sm:py-3.5 border border-sky-100 dark:border-white/10 shadow-sm hover:shadow-md hover:border-indigo-300 dark:hover:border-cyan-400/50 transition flex items-center justify-between gap-2 sm:gap-3"
                  >
                    <div className="flex items-center space-x-2.5 sm:space-x-3.5 min-w-0 flex-1">
                      <span className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg sm:rounded-xl bg-slate-100 dark:bg-[#090D16] border border-slate-200 dark:border-white/10 text-slate-700 dark:text-cyan-300 font-extrabold text-[11px] sm:text-xs flex items-center justify-center shrink-0">
                        #{rankNumber}
                      </span>
                      <div className="min-w-0">
                        <div className="font-bold text-xs sm:text-sm text-slate-900 dark:text-[#F8FAFC] truncate">
                          {entry.name}
                        </div>
                        <div className="text-[10px] sm:text-[11px] text-slate-500 dark:text-[#94A3B8] truncate">
                          {formatYearLabel(getYearFromSem(entry.semester))} • {entry.uploadsCount} up • {entry.quizzesCompleted} quiz
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
                      <span
                        className={`text-[10px] sm:text-[11px] font-bold px-2 sm:px-2.5 py-0.5 rounded-full border ${getBranchStyle(
                          entry.branch
                        )}`}
                      >
                        {entry.branch}
                      </span>
                      {entry.badges.slice(0, 2).map((b) => (
                        <span
                          key={b}
                          className={`hidden sm:inline-flex items-center space-x-1 text-[10px] font-bold px-2 py-0.5 rounded-md border ${getBadgeStyle(
                            b
                          )}`}
                        >
                          <Award className="w-2.5 h-2.5" />
                          <span>{b}</span>
                        </span>
                      ))}
                      <span className="px-2 sm:px-3 py-0.5 sm:py-1 rounded-full bg-indigo-50 dark:bg-cyan-500/15 text-indigo-700 dark:text-cyan-300 border border-indigo-200 dark:border-cyan-400/35 text-[11px] sm:text-xs font-extrabold font-mono tabular-nums">
                        {entry.points} PTS
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Gemini Daily Mixed-PDF Quiz Modal */}
      <DailyQuizModal
        isOpen={isDailyQuizOpen}
        onClose={() => setIsDailyQuizOpen(false)}
        onSubmitted={() => fetchBoard(branchFilter, yearFilter)}
        defaultName={profileName || undefined}
        defaultBranch={dailyBranch}
        defaultSemester={dailySemester}
      />
    </div>
  );
};
