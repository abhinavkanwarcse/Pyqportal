import React, { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  FileCheck,
  TrendingUp,
  Sparkles,
  Upload,
  Search,
  ArrowRight,
  GraduationCap,
  Clock,
  Layers,
  Award,
  Zap,
  Cpu,
  BrainCircuit,
  Radio,
  Target,
  Megaphone,
  X,
} from 'lucide-react';
import { QuizAttemptDoc, ResourceDoc, UserDoc, UserAccessStatus } from '../types.js';
import { getQuizAttempts } from '../services/api.js';
import { ResourceCard } from './ResourceCard.js';
import { EducationalSponsorsStrip } from './EducationalSponsorsStrip.js';

interface DashboardProps {
  resources: ResourceDoc[];
  users: UserDoc[];
  onNavigate: (
    section: 'browse' | 'upload' | 'ai-helper',
    filterParams?: { branch?: string; semester?: string; category?: string }
  ) => void;
  onUpvote: (id: string) => Promise<void>;
  onAskAi: (resource: ResourceDoc) => void;
  onStartQuiz?: (resource: ResourceDoc) => void;
  onDrillWeakTopic?: (resource: ResourceDoc, topic: string) => void;
  onShareQr?: (resource: ResourceDoc) => void;
  onOpenDoubts?: (resource: ResourceDoc) => void;
  accessStatus?: UserAccessStatus;
  onUnlockMilestone?: (resource: ResourceDoc) => void;
  onOpenProModal?: () => void;
  onOpenLeaderboard?: () => void;
  onOpenCircles?: () => void;
}

export const Dashboard: React.FC<DashboardProps> = ({
  resources,
  users,
  onNavigate,
  onUpvote,
  onAskAi,
  onStartQuiz,
  onDrillWeakTopic,
  onShareQr,
  onOpenDoubts,
  accessStatus,
  onUnlockMilestone,
  onOpenProModal,
  onOpenLeaderboard,
  onOpenCircles,
}) => {
  const [quizAttempts, setQuizAttempts] = useState<QuizAttemptDoc[]>([]);
  const [spotlightDismissed, setSpotlightDismissed] = useState<boolean>(() => {
    try {
      return localStorage.getItem('academia_spotlight_dismissed') === '1';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    let mounted = true;
    getQuizAttempts()
      .then((attempts) => {
        if (mounted) setQuizAttempts(attempts);
      })
      .catch(() => {
        if (mounted) setQuizAttempts([]);
      });
    return () => {
      mounted = false;
    };
  }, []);

  const quizSummary = useMemo(() => {
    if (quizAttempts.length === 0) return null;
    const totalScore = quizAttempts.reduce((acc, a) => acc + (a.score || 0), 0);
    const totalQ = quizAttempts.reduce((acc, a) => acc + (a.totalQuestions || 0), 0);
    const overallAccuracy = totalQ > 0 ? Math.round((totalScore / totalQ) * 100) : 0;

    const topicAgg = new Map<string, { correct: number; total: number; resourceId: string; resourceTitle: string }>();
    quizAttempts.forEach((attempt) => {
      (attempt.topicBreakdown || []).forEach((item) => {
        const existing = topicAgg.get(item.topic) || {
          correct: 0,
          total: 0,
          resourceId: attempt.resourceId,
          resourceTitle: attempt.resourceTitle,
        };
        existing.correct += item.correct || 0;
        existing.total += item.total || 0;
        topicAgg.set(item.topic, existing);
      });
    });

    const topics = Array.from(topicAgg.entries())
      .map(([topic, stats]) => ({
        topic,
        correct: stats.correct,
        total: stats.total,
        accuracy: stats.total > 0 ? Math.round((stats.correct / stats.total) * 100) : 0,
        resourceId: stats.resourceId,
      }))
      .sort((a, b) => a.accuracy - b.accuracy)
      .slice(0, 5);

    const weakest = topics.find((t) => t.accuracy < 70) || topics[0] || null;
    return {
      attemptCount: quizAttempts.length,
      overallAccuracy,
      topics,
      weakest,
    };
  }, [quizAttempts]);
  // Compute key academic metrics
  const pyqCount = resources.filter((r) => r.category === 'PYQ').length;
  const notesCount = resources.filter((r) => r.category === 'Lecture Notes').length;
  const manualsCount = resources.filter((r) => r.category === 'Lab Manual').length;
  const totalUpvotes = resources.reduce((acc, curr) => acc + (curr.upvotes || 0), 0);

  // Branch-wise counts
  const cseCount = resources.filter((r) => r.branch === 'CSE').length;
  const dsaiCount = resources.filter((r) => r.branch === 'DSAI').length;
  const eceCount = resources.filter((r) => r.branch === 'ECE').length;

  // Top 3 trending / most upvoted resources
  const trendingResources = [...resources]
    .sort((a, b) => (b.upvotes || 0) - (a.upvotes || 0))
    .slice(0, 3);

  // Recent uploads
  const recentResources = [...resources].slice(0, 3);

  return (
    <div className="space-y-5 sm:space-y-8">
      {/* 1. College Student Hero Banner */}
      <div className="relative overflow-hidden rounded-2xl sm:rounded-3xl bg-gradient-to-br from-indigo-950 via-slate-900 to-indigo-900 dark:bg-none dark:bg-slate-950/80 dark:backdrop-blur-md text-white p-4 sm:p-10 shadow-xl border border-indigo-800/40 dark:border-white/10">
        <div className="relative z-10 max-w-2xl space-y-2.5 sm:space-y-3">
          <div className="inline-flex items-center space-x-1.5 sm:space-x-2 px-2.5 sm:px-3 py-1 rounded-full bg-indigo-500/20 dark:bg-[#2563EB]/20 text-indigo-300 dark:text-[#22D3EE] text-[11px] sm:text-xs font-semibold border border-indigo-400/30 dark:border-[#22D3EE]/40">
            <Sparkles className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-indigo-400 dark:text-[#22D3EE]" />
            <span>Academic Semester & Exam Hub</span>
          </div>
          <h1 className="text-xl sm:text-4xl font-extrabold tracking-tight leading-tight text-white dark:text-[#F8FAFC]">
            Ace Your Semester Exams with Verified PYQs & Notes
          </h1>
          <p className="text-xs sm:text-base text-indigo-200/90 dark:text-[#CBD5E1] leading-relaxed">
            Instant access to previous year question papers, high-scoring classroom notes, and an AI study assistant powered by Gemini 3.8 Flash.
          </p>

          <div className="flex flex-wrap items-center gap-2 sm:gap-3 pt-1.5 sm:pt-2">
            <button
              id="dash-browse-btn"
              onClick={() => onNavigate('browse')}
              className="flex items-center space-x-1.5 sm:space-x-2 px-3.5 py-2 sm:px-5 sm:py-2.5 bg-indigo-600 dark:bg-gradient-to-r dark:from-[#4F46E5] dark:to-[#2563EB] hover:bg-indigo-500 text-white text-xs sm:text-sm font-semibold rounded-xl shadow-md transition transform active:scale-95 cursor-pointer"
            >
              <Search className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              <span>Browse All Resources</span>
            </button>
            <button
              id="dash-upload-btn"
              onClick={() => onNavigate('upload')}
              className="flex items-center space-x-1.5 sm:space-x-2 px-3.5 py-2 sm:px-5 sm:py-2.5 bg-white/10 dark:bg-[#84CC16] hover:bg-white/15 dark:hover:opacity-90 text-white dark:text-[#0F172A] text-xs sm:text-sm font-semibold rounded-xl border border-white/20 dark:border-transparent transition cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              <span>Upload PYQ / Notes</span>
            </button>
            <button
              id="dash-ai-btn"
              onClick={() => onNavigate('ai-helper')}
              className="flex items-center space-x-1.5 sm:space-x-2 px-3.5 py-2 sm:px-5 sm:py-2.5 bg-indigo-500/20 dark:bg-[#090D16] hover:bg-indigo-500/30 text-indigo-200 dark:text-[#22D3EE] text-xs sm:text-sm font-semibold rounded-xl border border-indigo-400/40 dark:border-[#22D3EE]/40 transition cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-indigo-300 dark:text-[#22D3EE]" />
              <span>AI Exam Helper</span>
            </button>
          </div>
        </div>

        {/* Decorative background gradients */}
        <div className="absolute right-0 top-0 -mr-20 -mt-20 w-80 h-80 rounded-full bg-indigo-500/10 dark:bg-[#22D3EE]/10 blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 right-1/4 -mb-20 w-64 h-64 rounded-full bg-indigo-600/10 dark:bg-[#4F46E5]/15 blur-2xl pointer-events-none" />
      </div>

      {/* 2. Key Academic Bento KPI Grid (4 Colored Top Accent Strips + Tinted Icon Badges) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {/* Total PYQs (Indigo) */}
        <div className="bg-white/95 dark:bg-slate-950/80 backdrop-blur-md rounded-xl sm:rounded-2xl p-3 sm:p-5 border border-sky-100 border-t-4 border-t-[#4F46E5] dark:border-white/10 dark:border-t-4 dark:border-t-[#4F46E5] shadow-sm dark:shadow-lg flex items-center space-x-2.5 sm:space-x-4">
          <div className="w-9 h-9 sm:w-12 sm:h-12 rounded-lg sm:rounded-xl bg-indigo-50 dark:bg-[#4F46E5]/20 text-[#4F46E5] dark:text-[#818CF8] flex items-center justify-center shrink-0 border border-indigo-100 dark:border-[#4F46E5]/30">
            <BookOpen className="w-4 h-4 sm:w-6 sm:h-6" />
          </div>
          <div className="min-w-0">
            <div className="text-lg sm:text-2xl font-bold text-slate-900 dark:text-[#F8FAFC]">{pyqCount}</div>
            <div className="text-[11px] sm:text-xs text-slate-500 dark:text-[#CBD5E1] font-medium leading-tight">Total PYQs</div>
          </div>
        </div>

        {/* Lecture Notes (Emerald-Mint) */}
        <div className="bg-white/95 dark:bg-slate-950/80 backdrop-blur-md rounded-xl sm:rounded-2xl p-3 sm:p-5 border border-sky-100 border-t-4 border-t-[#10B981] dark:border-white/10 dark:border-t-4 dark:border-t-[#10B981] shadow-sm dark:shadow-lg flex items-center space-x-2.5 sm:space-x-4">
          <div className="w-9 h-9 sm:w-12 sm:h-12 rounded-lg sm:rounded-xl bg-emerald-50 dark:bg-[#10B981]/20 text-[#10B981] dark:text-[#34D399] flex items-center justify-center shrink-0 border border-emerald-100 dark:border-[#10B981]/30">
            <FileCheck className="w-4 h-4 sm:w-6 sm:h-6" />
          </div>
          <div className="min-w-0">
            <div className="text-lg sm:text-2xl font-bold text-slate-900 dark:text-[#F8FAFC]">{notesCount}</div>
            <div className="text-[11px] sm:text-xs text-slate-500 dark:text-[#CBD5E1] font-medium leading-tight">Lecture Notes</div>
          </div>
        </div>

        {/* AI Quizzes & Lab Manuals (Fuchsia-Violet) */}
        <div className="bg-white/95 dark:bg-slate-950/80 backdrop-blur-md rounded-xl sm:rounded-2xl p-3 sm:p-5 border border-sky-100 border-t-4 border-t-[#D946EF] dark:border-white/10 dark:border-t-4 dark:border-t-[#D946EF] shadow-sm dark:shadow-lg flex items-center space-x-2.5 sm:space-x-4">
          <div className="w-9 h-9 sm:w-12 sm:h-12 rounded-lg sm:rounded-xl bg-fuchsia-50 dark:bg-[#D946EF]/20 text-[#D946EF] dark:text-[#E879F9] flex items-center justify-center shrink-0 border border-fuchsia-100 dark:border-[#D946EF]/30">
            <Zap className="w-4 h-4 sm:w-6 sm:h-6" />
          </div>
          <div className="min-w-0">
            <div className="text-lg sm:text-2xl font-bold text-slate-900 dark:text-[#F8FAFC]">{manualsCount + users.length}</div>
            <div className="text-[11px] sm:text-xs text-slate-500 dark:text-[#CBD5E1] font-medium leading-tight">AI Quizzes &amp; Manuals</div>
          </div>
        </div>

        {/* Active Contributors & Upvotes (Amber) */}
        <div className="bg-white/95 dark:bg-slate-950/80 backdrop-blur-md rounded-xl sm:rounded-2xl p-3 sm:p-5 border border-sky-100 border-t-4 border-t-[#F59E0B] dark:border-white/10 dark:border-t-4 dark:border-t-[#F59E0B] shadow-sm dark:shadow-lg flex items-center space-x-2.5 sm:space-x-4">
          <div className="w-9 h-9 sm:w-12 sm:h-12 rounded-lg sm:rounded-xl bg-amber-50 dark:bg-[#F59E0B]/20 text-[#F59E0B] flex items-center justify-center shrink-0 border border-amber-100 dark:border-[#F59E0B]/30">
            <Award className="w-4 h-4 sm:w-6 sm:h-6" />
          </div>
          <div className="min-w-0">
            <div className="text-lg sm:text-2xl font-bold text-slate-900 dark:text-[#F8FAFC]">{totalUpvotes}</div>
            <div className="text-[11px] sm:text-xs text-slate-500 dark:text-[#CBD5E1] font-medium leading-tight">Contributors &amp; Upvotes</div>
          </div>
        </div>
      </div>

      {/* 2.5 Branch-Wise Bifurcated Portals (CSE, DSAI, ECE) + Vibrant Progress Breakdown */}
      <div className="bg-white/95 dark:bg-slate-950/80 backdrop-blur-md rounded-xl sm:rounded-2xl p-4 sm:p-6 border border-sky-100 dark:border-white/10 shadow-sm dark:shadow-lg space-y-4 sm:space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div className="flex items-center space-x-2.5">
            <div className="w-8 h-8 rounded-lg bg-indigo-50 dark:bg-[#2563EB]/20 text-indigo-700 dark:text-[#22D3EE] flex items-center justify-center">
              <Layers className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-[#F8FAFC]">
                Branch-Wise Academic Material &amp; PYQs
              </h2>
              <p className="text-xs text-slate-500 dark:text-[#CBD5E1]">
                Dedicated archives curated specifically for CSE, DSAI, and ECE engineering streams
              </p>
            </div>
          </div>
          <button
            onClick={() => onNavigate('browse')}
            className="text-xs font-semibold text-indigo-600 dark:text-[#22D3EE] hover:text-indigo-800 self-start sm:self-auto cursor-pointer"
          >
            Explore all branches →
          </button>
        </div>

        {/* Vibrant Branch Breakdown Bar */}
        {resources.length > 0 && (
          <div className="space-y-2 p-3.5 rounded-xl bg-slate-50/90 dark:bg-[#090D16] border border-slate-200/80 dark:border-white/10">
            <div className="flex items-center justify-between text-[11px] font-semibold text-slate-600 dark:text-[#CBD5E1]">
              <span>Archive Distribution</span>
              <div className="flex items-center gap-3">
                <span className="inline-flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-[#4F46E5]" /> CSE ({cseCount})</span>
                <span className="inline-flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-[#06B6D4]" /> DSAI ({dsaiCount})</span>
                <span className="inline-flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-[#10B981]" /> ECE ({eceCount})</span>
              </div>
            </div>
            <div className="h-2.5 w-full rounded-full bg-slate-200/80 dark:bg-white/10 overflow-hidden flex">
              <div
                style={{ width: `${Math.max(6, (cseCount / Math.max(1, resources.length)) * 100)}%` }}
                className="h-full bg-[#4F46E5]"
              />
              <div
                style={{ width: `${Math.max(4, (dsaiCount / Math.max(1, resources.length)) * 100)}%` }}
                className="h-full bg-[#06B6D4]"
              />
              <div
                style={{ width: `${Math.max(4, (eceCount / Math.max(1, resources.length)) * 100)}%` }}
                className="h-full bg-[#10B981]"
              />
            </div>
          </div>
        )}

        <div className="grid grid-cols-3 gap-2 sm:gap-4 pt-1">
          {/* CSE Card */}
          <div
            id="branch-card-cse"
            onClick={() => onNavigate('browse', { branch: 'CSE' })}
            className="group relative cursor-pointer overflow-hidden rounded-xl sm:rounded-2xl border border-blue-100 dark:border-[#334155] bg-gradient-to-br from-blue-50/70 via-white to-blue-50/30 dark:bg-none dark:bg-[#090D16] p-2.5 sm:p-5 hover:border-blue-300 dark:hover:border-[#22D3EE]/60 hover:shadow-md transition duration-200 flex flex-col justify-between"
          >
            <div className="flex items-start justify-between gap-1">
              <div className="w-7 h-7 sm:w-10 sm:h-10 rounded-lg sm:rounded-xl bg-blue-600 dark:bg-gradient-to-br dark:from-[#4F46E5] dark:to-[#2563EB] text-white flex items-center justify-center shadow-md shadow-blue-100 dark:shadow-[#2563EB]/30 shrink-0">
                <Cpu className="w-3.5 h-3.5 sm:w-5 sm:h-5" />
              </div>
              <span className="text-[9px] sm:text-xs font-bold px-1.5 sm:px-2.5 py-0.5 sm:py-1 rounded-full bg-blue-100/80 dark:bg-[#2563EB]/20 text-blue-800 dark:text-[#22D3EE] border border-blue-200 dark:border-[#22D3EE]/40">
                {cseCount} <span className="hidden sm:inline">{cseCount === 1 ? 'Resource' : 'Resources'}</span>
              </span>
            </div>
            <div className="mt-2 sm:mt-4 space-y-0.5 sm:space-y-1">
              <h3 className="text-xs sm:text-base font-bold text-slate-900 dark:text-[#F8FAFC] group-hover:text-blue-700 dark:group-hover:text-[#22D3EE] transition leading-tight">
                <span className="sm:hidden">CSE</span>
                <span className="hidden sm:inline">Computer Science &amp; Engg. (CSE)</span>
              </h3>
              <p className="hidden sm:block text-xs text-slate-500 dark:text-[#CBD5E1] leading-relaxed">
                Algorithms, Data Structures, Operating Systems, Computer Networks & Theory of Computation.
              </p>
            </div>
            <div className="mt-2 sm:mt-4 pt-1.5 sm:pt-3 border-t border-blue-100/80 dark:border-[#334155] flex items-center justify-between text-[10px] sm:text-xs font-semibold text-blue-700 dark:text-[#22D3EE]">
              <span className="sm:hidden">Browse</span>
              <span className="hidden sm:inline">Browse CSE PYQs &amp; Notes</span>
              <ArrowRight className="w-3 h-3 sm:w-3.5 sm:h-3.5 group-hover:translate-x-1 transition" />
            </div>
          </div>

          {/* DSAI Card */}
          <div
            id="branch-card-dsai"
            onClick={() => onNavigate('browse', { branch: 'DSAI' })}
            className="group relative cursor-pointer overflow-hidden rounded-xl sm:rounded-2xl border border-purple-100 dark:border-[#334155] bg-gradient-to-br from-purple-50/70 via-white to-purple-50/30 dark:bg-none dark:bg-[#090D16] p-2.5 sm:p-5 hover:border-purple-300 dark:hover:border-[#D946EF]/60 hover:shadow-md transition duration-200 flex flex-col justify-between"
          >
            <div className="flex items-start justify-between gap-1">
              <div className="w-7 h-7 sm:w-10 sm:h-10 rounded-lg sm:rounded-xl bg-purple-600 dark:bg-gradient-to-br dark:from-[#6D28D9] dark:to-[#7C3AED] text-white flex items-center justify-center shadow-md shadow-purple-100 dark:shadow-[#7C3AED]/30 shrink-0">
                <BrainCircuit className="w-3.5 h-3.5 sm:w-5 sm:h-5" />
              </div>
              <span className="text-[9px] sm:text-xs font-bold px-1.5 sm:px-2.5 py-0.5 sm:py-1 rounded-full bg-purple-100/80 dark:bg-[#7C3AED]/20 text-purple-800 dark:text-[#D946EF] border border-purple-200 dark:border-[#D946EF]/40">
                {dsaiCount} <span className="hidden sm:inline">{dsaiCount === 1 ? 'Resource' : 'Resources'}</span>
              </span>
            </div>
            <div className="mt-2 sm:mt-4 space-y-0.5 sm:space-y-1">
              <h3 className="text-xs sm:text-base font-bold text-slate-900 dark:text-[#F8FAFC] group-hover:text-purple-700 dark:group-hover:text-[#D946EF] transition leading-tight">
                <span className="sm:hidden">DSAI</span>
                <span className="hidden sm:inline">Data Science &amp; AI (DSAI)</span>
              </h3>
              <p className="hidden sm:block text-xs text-slate-500 dark:text-[#CBD5E1] leading-relaxed">
                Machine Learning, Deep Learning, Big Data Analytics, Statistical Inference & NLP.
              </p>
            </div>
            <div className="mt-2 sm:mt-4 pt-1.5 sm:pt-3 border-t border-purple-100/80 dark:border-[#334155] flex items-center justify-between text-[10px] sm:text-xs font-semibold text-purple-700 dark:text-[#D946EF]">
              <span className="sm:hidden">Browse</span>
              <span className="hidden sm:inline">Browse DSAI PYQs &amp; Notes</span>
              <ArrowRight className="w-3 h-3 sm:w-3.5 sm:h-3.5 group-hover:translate-x-1 transition" />
            </div>
          </div>

          {/* ECE Card */}
          <div
            id="branch-card-ece"
            onClick={() => onNavigate('browse', { branch: 'ECE' })}
            className="group relative cursor-pointer overflow-hidden rounded-xl sm:rounded-2xl border border-emerald-100 dark:border-[#334155] bg-gradient-to-br from-emerald-50/70 via-white to-emerald-50/30 dark:bg-none dark:bg-[#090D16] p-2.5 sm:p-5 hover:border-emerald-300 dark:hover:border-[#10B981]/60 hover:shadow-md transition duration-200 flex flex-col justify-between"
          >
            <div className="flex items-start justify-between gap-1">
              <div className="w-7 h-7 sm:w-10 sm:h-10 rounded-lg sm:rounded-xl bg-emerald-600 dark:bg-[#10B981] text-white dark:text-[#0F172A] flex items-center justify-center shadow-md shadow-emerald-100 dark:shadow-[#10B981]/30 shrink-0">
                <Radio className="w-3.5 h-3.5 sm:w-5 sm:h-5" />
              </div>
              <span className="text-[9px] sm:text-xs font-bold px-1.5 sm:px-2.5 py-0.5 sm:py-1 rounded-full bg-emerald-100/80 dark:bg-[#10B981]/15 text-emerald-800 dark:text-[#10B981] border border-emerald-200 dark:border-[#10B981]/40">
                {eceCount} <span className="hidden sm:inline">{eceCount === 1 ? 'Resource' : 'Resources'}</span>
              </span>
            </div>
            <div className="mt-2 sm:mt-4 space-y-0.5 sm:space-y-1">
              <h3 className="text-xs sm:text-base font-bold text-slate-900 dark:text-[#F8FAFC] group-hover:text-emerald-700 dark:group-hover:text-[#10B981] transition leading-tight">
                <span className="sm:hidden">ECE</span>
                <span className="hidden sm:inline">Electronics &amp; Comm. (ECE)</span>
              </h3>
              <p className="hidden sm:block text-xs text-slate-500 dark:text-[#CBD5E1] leading-relaxed">
                Digital Signal Processing, VLSI Design, Analog Circuits, Microprocessors & Embedded Systems.
              </p>
            </div>
            <div className="mt-2 sm:mt-4 pt-1.5 sm:pt-3 border-t border-emerald-100/80 dark:border-[#334155] flex items-center justify-between text-[10px] sm:text-xs font-semibold text-emerald-700 dark:text-[#10B981]">
              <span className="sm:hidden">Browse</span>
              <span className="hidden sm:inline">Browse ECE PYQs &amp; Notes</span>
              <ArrowRight className="w-3 h-3 sm:w-3.5 sm:h-3.5 group-hover:translate-x-1 transition" />
            </div>
          </div>
        </div>
      </div>

      {/* 3. Semester Quick Selectors (Sem 1 to Sem 8) */}
      <div className="bg-white/95 dark:bg-slate-950/80 backdrop-blur-md rounded-xl sm:rounded-2xl p-4 sm:p-6 border border-sky-100 dark:border-white/10 shadow-sm dark:shadow-lg space-y-3 sm:space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <GraduationCap className="w-4 h-4 sm:w-5 sm:h-5 text-indigo-600 dark:text-[#22D3EE]" />
            <h2 className="text-sm sm:text-lg font-bold text-slate-900 dark:text-[#F8FAFC]">
              Jump Directly to Your Semester
            </h2>
          </div>
          <span className="text-xs text-slate-500 dark:text-[#94A3B8] hidden sm:inline font-medium">
            Curriculum B.Tech / Engineering (Sem 1 - 8)
          </span>
        </div>

        <div className="grid grid-cols-4 lg:grid-cols-8 gap-1.5 sm:gap-2.5">
          {[1, 2, 3, 4, 5, 6, 7, 8].map((sem) => {
            const count = resources.filter((r) => r.semester === sem).length;
            return (
              <button
                key={sem}
                id={`sem-quick-btn-${sem}`}
                onClick={() => onNavigate('browse', { semester: String(sem) })}
                className="flex flex-col items-center justify-center p-2 sm:p-3.5 rounded-xl border border-slate-200 dark:border-[#334155] dark:bg-[#090D16] hover:border-indigo-400 dark:hover:border-[#22D3EE] hover:bg-indigo-50/50 dark:hover:bg-[#131C2E] transition group text-center cursor-pointer"
              >
                <span className="text-[11px] sm:text-xs font-bold text-slate-800 dark:text-[#F8FAFC] group-hover:text-indigo-700 dark:group-hover:text-[#22D3EE]">
                  <span className="sm:hidden">Sem {sem}</span>
                  <span className="hidden sm:inline">Semester {sem}</span>
                </span>
                <span className="text-[10px] sm:text-[11px] text-slate-400 dark:text-[#94A3B8] group-hover:text-indigo-600 dark:group-hover:text-[#22D3EE] font-medium mt-0.5">
                  {count} {count === 1 ? 'file' : 'files'}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 4. AI Exam Assistant Quick Action Promo */}
      <div className="cyber-beam bg-gradient-to-r from-indigo-50/90 via-white/95 to-fuchsia-50/90 dark:bg-none dark:bg-slate-950/80 dark:backdrop-blur-md rounded-2xl p-6 border border-sky-100 dark:border-white/10 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-sm">
        <div className="flex items-start space-x-3.5">
          <div className="w-10 h-10 rounded-xl bg-indigo-600 dark:bg-gradient-to-r dark:from-[#6D28D9] dark:to-[#7C3AED] text-white flex items-center justify-center shrink-0 shadow-md">
            <Zap className="w-5 h-5 dark:text-[#84CC16]" />
          </div>
          <div>
            <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-[#F8FAFC]">
              Have an exam or tricky PYQ question coming up?
            </h3>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-[#CBD5E1] max-w-xl mt-0.5">
              Ask our Gemini 3.8 Flash Assistant to explain core proofs, solve numerical questions, or generate a 5-minute revision sheet.
            </p>
          </div>
        </div>
        <button
          onClick={() => onNavigate('ai-helper')}
          className="inline-flex items-center space-x-2 px-4 py-2 bg-indigo-600 dark:bg-gradient-to-r dark:from-[#6D28D9] dark:to-[#7C3AED] hover:bg-indigo-700 text-white text-xs font-semibold rounded-xl shadow-xs transition shrink-0 self-start md:self-auto cursor-pointer"
        >
          <span>Try AI Study Assistant</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* 4b. AI Quiz Performance & Weak-Topic Breakdown */}
      <div className="bg-white/95 dark:bg-slate-950/80 dark:backdrop-blur-md rounded-2xl p-5 sm:p-6 border border-slate-200/80 dark:border-white/10 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-indigo-50 dark:bg-cyan-500/15 text-indigo-600 dark:text-cyan-400 flex items-center justify-center shrink-0">
              <Target className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-sm sm:text-base font-bold text-slate-900 dark:text-[#F8FAFC]">
                AI Quiz Performance &amp; Weak-Topic Breakdown
              </h2>
              <p className="text-xs text-slate-500 dark:text-[#CBD5E1]">
                {quizSummary
                  ? `${quizSummary.attemptCount} quiz attempt${quizSummary.attemptCount > 1 ? 's' : ''} • ${quizSummary.overallAccuracy}% overall accuracy`
                  : 'Complete a 5-Min AI Quiz on any paper to track weak topics and drill them with Gemini.'}
              </p>
            </div>
          </div>
          {quizSummary?.weakest && onDrillWeakTopic && (
            <button
              type="button"
              onClick={() => {
                const targetRes =
                  resources.find((r) => r._id === quizSummary.weakest?.resourceId) || resources[0];
                if (targetRes && quizSummary.weakest) {
                  onDrillWeakTopic(targetRes, quizSummary.weakest.topic);
                }
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 dark:from-cyan-500 dark:to-lime-400 text-white dark:text-slate-950 text-xs font-bold shadow-xs hover:opacity-95 transition self-start sm:self-auto cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Drill Weak Topic with Gemini</span>
            </button>
          )}
        </div>

        {quizSummary && quizSummary.topics.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
            {quizSummary.topics.map((item) => {
              const isWeak = item.accuracy < 70;
              return (
                <div
                  key={item.topic}
                  className="p-3 rounded-xl bg-slate-50/90 dark:bg-slate-900/70 border border-slate-200/70 dark:border-white/10 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-slate-800 dark:text-slate-100 truncate">
                      {item.topic}
                    </span>
                    <span
                      className={`font-bold shrink-0 ${
                        isWeak
                          ? 'text-rose-600 dark:text-rose-400'
                          : 'text-emerald-600 dark:text-lime-400'
                      }`}
                    >
                      {item.correct}/{item.total} ({item.accuracy}%)
                    </span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${
                        isWeak
                          ? 'bg-gradient-to-r from-rose-500 to-amber-500'
                          : 'bg-gradient-to-r from-emerald-500 to-lime-400'
                      }`}
                      style={{ width: `${Math.max(item.accuracy, 6)}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="flex items-center justify-between gap-3 rounded-xl border border-dashed border-slate-200 dark:border-white/15 p-4 text-xs text-slate-500 dark:text-slate-400">
            <span>No AI quiz attempts recorded yet.</span>
            <button
              type="button"
              onClick={() => onNavigate('browse', { category: 'PYQ' })}
              className="font-semibold text-indigo-600 dark:text-cyan-400 hover:underline cursor-pointer shrink-0"
            >
              Browse PYQs →
            </button>
          </div>
        )}
      </div>

      {/* 5. Trending & Most Upvoted PYQs */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <TrendingUp className="w-5 h-5 text-indigo-600 dark:text-[#22D3EE]" />
            <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-[#F8FAFC]">
              Trending & Most Helpful PYQs
            </h2>
          </div>
          <button
            onClick={() => onNavigate('browse', { category: 'PYQ' })}
            className="text-xs font-semibold text-indigo-600 dark:text-[#22D3EE] hover:text-indigo-800 inline-flex items-center space-x-1 cursor-pointer"
          >
            <span>View all PYQs</span>
            <ArrowRight className="w-3 h-3" />
          </button>
        </div>

        {trendingResources.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-5">
            {trendingResources.map((res) => (
              <ResourceCard
                key={res._id}
                resource={res}
                onUpvote={onUpvote}
                onAskAi={onAskAi}
                onStartQuiz={onStartQuiz}
                onShareQr={onShareQr}
                onOpenDoubts={onOpenDoubts}
                accessStatus={accessStatus}
                onUnlockMilestone={onUnlockMilestone}
                onOpenProModal={onOpenProModal}
              />
            ))}
          </div>
        ) : (
          <div className="bg-white dark:obsidian-card rounded-2xl p-8 text-center border border-slate-200/80 dark:border-[#334155] shadow-xs flex flex-col items-center justify-center space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-indigo-50 dark:bg-[#2563EB]/20 text-indigo-600 dark:text-[#22D3EE] flex items-center justify-center">
              <TrendingUp className="w-6 h-6" />
            </div>
            <div>
              <h3 className="font-bold text-slate-800 dark:text-[#F8FAFC] text-sm">No Trending PYQs Yet</h3>
              <p className="text-xs text-slate-500 dark:text-[#CBD5E1] mt-1 max-w-sm">
                As students upload and upvote previous year exam papers, the most helpful resources will appear here.
              </p>
            </div>
            <button
              onClick={() => onNavigate('upload')}
              className="mt-1 px-4 py-2 bg-indigo-600 dark:bg-[#84CC16] hover:bg-indigo-700 text-white dark:text-[#0F172A] text-xs font-semibold rounded-xl shadow-xs transition cursor-pointer"
            >
              Upload First PYQ
            </button>
          </div>
        )}
      </div>

      {/* 6. Recent Uploads */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <Clock className="w-5 h-5 text-indigo-600 dark:text-[#22D3EE]" />
            <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-[#F8FAFC]">
              Recently Uploaded Academic Files
            </h2>
          </div>
          {recentResources.length > 0 && (
            <button
              onClick={() => onNavigate('browse')}
              className="text-xs font-semibold text-indigo-600 dark:text-[#22D3EE] hover:text-indigo-800 inline-flex items-center space-x-1 cursor-pointer"
            >
              <span>Browse all materials</span>
              <ArrowRight className="w-3 h-3" />
            </button>
          )}
        </div>

        {recentResources.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-5">
            {recentResources.map((res) => (
              <ResourceCard
                key={res._id}
                resource={res}
                onUpvote={onUpvote}
                onAskAi={onAskAi}
                onStartQuiz={onStartQuiz}
                onShareQr={onShareQr}
                onOpenDoubts={onOpenDoubts}
                accessStatus={accessStatus}
                onUnlockMilestone={onUnlockMilestone}
                onOpenProModal={onOpenProModal}
              />
            ))}
          </div>
        ) : (
          <div className="bg-white dark:obsidian-card rounded-2xl p-8 text-center border border-slate-200/80 dark:border-[#334155] shadow-xs flex flex-col items-center justify-center space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-slate-100 dark:bg-[#111827] text-slate-500 dark:text-[#CBD5E1] flex items-center justify-center">
              <Clock className="w-6 h-6" />
            </div>
            <div>
              <h3 className="font-bold text-slate-800 dark:text-[#F8FAFC] text-sm">No Recent Uploads</h3>
              <p className="text-xs text-slate-500 dark:text-[#CBD5E1] mt-1 max-w-sm">
                Your repository is currently fresh and empty. Upload lecture notes, syllabi, or lab manuals to get started.
              </p>
            </div>
            <button
              onClick={() => onNavigate('upload')}
              className="mt-1 px-4 py-2 bg-slate-900 dark:bg-[#84CC16] hover:bg-slate-800 text-white dark:text-[#0F172A] text-xs font-semibold rounded-xl shadow-xs transition cursor-pointer"
            >
              Contribute First Resource
            </button>
          </div>
        )}
      </div>

      {/* 7. In-App Banner Ads & Spotlight: Pro Subscription, Play Brain Games & Leaderboard */}
      <EducationalSponsorsStrip
        isProSubscriber={Boolean(accessStatus?.isProSubscriber)}
        onOpenProModal={onOpenProModal}
        onBrowsePyqs={() => onNavigate('browse')}
        onOpenCircles={onOpenCircles}
        onOpenScanner={() => onNavigate('upload')}
        onPlayGames={() => {
          const lockedMilestone = resources.find((r) => r.accessTier === 'milestone');
          if (lockedMilestone && onUnlockMilestone) {
            onUnlockMilestone(lockedMilestone);
          } else {
            onNavigate('browse');
          }
        }}
        onOpenLeaderboard={onOpenLeaderboard}
      />
    </div>
  );
};
