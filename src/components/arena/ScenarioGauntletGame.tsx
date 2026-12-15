import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Search,
  Hash,
  Sparkles,
  Lightbulb,
  Eye,
  RotateCcw,
  Loader2,
  AlertCircle,
  Trophy,
  ExternalLink,
  Award,
  ArrowLeft,
  ArrowRight,
  ShieldCheck,
} from 'lucide-react';
import { ResourceDoc, UserAccessStatus } from '../../types.js';
import {
  fetchScenarioGauntlet,
  getResourceFileUrl,
  getUserAccessStatus,
  gradeQuizRun,
  GradeRunResponse,
  ScenarioGauntletQuestion,
} from '../../services/api.js';
import {
  OFFLINE_GAUNTLET_ANSWERS,
  OFFLINE_GAUNTLET_EXPLANATIONS,
  OFFLINE_GAUNTLET_PRACTICE,
} from '../../data/offlinePracticeBank.js';
import { ArenaDockOption, FullScreenArenaShell } from './FullScreenArenaShell.js';

const SEEN_STORAGE_KEY = 'academia_seen_teasers';
const GAUNTLET_TIME_SECONDS = 60;

function loadSeenTeasers(): string[] {
  try {
    const raw = localStorage.getItem(SEEN_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.slice(-30).map(String) : [];
  } catch {
    return [];
  }
}

function saveSeenTeasers(ids: string[]): void {
  try {
    const prev = loadSeenTeasers();
    const merged = Array.from(new Set([...prev, ...ids])).slice(-30);
    localStorage.setItem(SEEN_STORAGE_KEY, JSON.stringify(merged));
  } catch {
    // ignore storage errors
  }
}

interface ScenarioGauntletGameProps {
  resource: ResourceDoc;
  onExit: () => void;
  onUnlocked: (nextStatus: UserAccessStatus) => void;
}

export const ScenarioGauntletGame: React.FC<ScenarioGauntletGameProps> = ({
  resource,
  onExit,
  onUnlocked,
}) => {
  const [runId, setRunId] = useState<string>('');
  const [questions, setQuestions] = useState<ScenarioGauntletQuestion[]>([]);
  const [source, setSource] = useState<'ai' | 'pool' | 'bank'>('ai');
  const [isOfflinePractice, setIsOfflinePractice] = useState<boolean>(false);
  const [alreadyUnlocked, setAlreadyUnlocked] = useState<boolean>(false);

  const [loading, setLoading] = useState<boolean>(true);
  const [grading, setGrading] = useState<boolean>(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [stepIndex, setStepIndex] = useState<number>(0);
  const [answers, setAnswers] = useState<number[]>([-1, -1, -1]);
  const [timeLeft, setTimeLeft] = useState<number>(GAUNTLET_TIME_SECONDS);
  const [language, setLanguage] = useState<'en' | 'hi'>('en');

  const [flippedClues, setFlippedClues] = useState<Record<number, boolean>>({});
  const [hintRevealed, setHintRevealed] = useState<boolean>(false);
  const [gradedResult, setGradedResult] = useState<GradeRunResponse | null>(null);
  const [cooldown, setCooldown] = useState<number>(0);

  const isFetchingRef = useRef<boolean>(false);
  const timerRef = useRef<number | null>(null);
  const answersRef = useRef<number[]>(answers);
  answersRef.current = answers;
  const runIdRef = useRef<string>(runId);
  runIdRef.current = runId;
  const offlineRef = useRef<boolean>(isOfflinePractice);
  offlineRef.current = isOfflinePractice;
  const questionsRef = useRef<ScenarioGauntletQuestion[]>(questions);
  questionsRef.current = questions;

  const submitForGrading = useCallback(
    async (finalAnswers: number[]) => {
      if (timerRef.current) window.clearInterval(timerRef.current);
      if (grading || gradedResult) return;

      if (offlineRef.current || !runIdRef.current) {
        const results = questionsRef.current.map((q, idx) => {
          const picked = finalAnswers[idx] ?? -1;
          const correctIndex = OFFLINE_GAUNTLET_ANSWERS[idx] ?? 0;
          return {
            index: idx,
            correctIndex,
            selectedIndex: picked,
            isCorrect: picked === correctIndex,
            explanation: OFFLINE_GAUNTLET_EXPLANATIONS[idx] || '',
            explanationHinglish: OFFLINE_GAUNTLET_EXPLANATIONS[idx] || '',
          };
        });
        const score = results.filter((r) => r.isCorrect).length;
        setGradedResult({
          runId: 'offline-practice',
          mode: 'scenario_gauntlet',
          score,
          total: 3,
          passed: score >= 2,
          awardedPoints: 0,
          unlocked: false,
          perfectSweep: false,
          isPracticeMode: true,
          cooldownSeconds: score < 2 ? 5 : 0,
          badges: [],
          unlockedResourceIds: [],
          totalPoints: 0,
          results,
        });
        if (score < 2) setCooldown(5);
        return;
      }

      setGrading(true);
      try {
        const res = await gradeQuizRun(runIdRef.current, finalAnswers, resource._id);
        setGradedResult(res);
        if (!res.passed && res.cooldownSeconds > 0) {
          setCooldown(res.cooldownSeconds);
        }
        if (res.unlocked) {
          const nextAccess = await getUserAccessStatus();
          onUnlocked(nextAccess);
          try {
            if (document.fullscreenElement && document.exitFullscreen) {
              await document.exitFullscreen();
            }
          } catch {
            // ignore
          }
          window.open(getResourceFileUrl(resource, 'view'), '_blank', 'noopener,noreferrer');
        }
      } catch (err: any) {
        setLoadError(err?.message || 'Failed to grade run. Please try again.');
      } finally {
        setGrading(false);
      }
    },
    [grading, gradedResult, onUnlocked, resource]
  );

  const loadNewGauntlet = useCallback(async () => {
    if (isFetchingRef.current) return;
    isFetchingRef.current = true;
    setLoading(true);
    setLoadError(null);
    setGradedResult(null);
    setStepIndex(0);
    setAnswers([-1, -1, -1]);
    setTimeLeft(GAUNTLET_TIME_SECONDS);
    setFlippedClues({});
    setHintRevealed(false);

    try {
      const seen = loadSeenTeasers();
      const res = await fetchScenarioGauntlet(seen, resource._id);
      setRunId(res.runId);
      setQuestions(res.questions);
      setSource(res.source);
      setAlreadyUnlocked(Boolean(res.alreadyUnlocked));
      setIsOfflinePractice(false);
      saveSeenTeasers(res.questions.map((q) => q.id));
    } catch {
      // Offline / unreachable server fallback: Practice Mode Only (0 unlocks, 0 points)
      setRunId('');
      setQuestions(OFFLINE_GAUNTLET_PRACTICE);
      setSource('bank');
      setIsOfflinePractice(true);
    } finally {
      setLoading(false);
      isFetchingRef.current = false;
    }
  }, [resource._id]);

  useEffect(() => {
    void loadNewGauntlet();
  }, [loadNewGauntlet]);

  // 60s shared countdown timer
  useEffect(() => {
    if (loading || grading || gradedResult || loadError || questions.length === 0) return;
    timerRef.current = window.setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          if (timerRef.current) window.clearInterval(timerRef.current);
          void submitForGrading(answersRef.current);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current);
    };
  }, [loading, grading, gradedResult, loadError, questions.length, submitForGrading]);

  // 5-second cooldown countdown
  useEffect(() => {
    if (cooldown <= 0) return;
    const id = window.setInterval(() => {
      setCooldown((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(id);
  }, [cooldown]);

  const currentQuestion = questions[stepIndex];

  const handleUseHint = () => {
    if (!currentQuestion || hintRevealed || timeLeft <= 6 || gradedResult || grading) return;
    setHintRevealed(true);
    setTimeLeft((prev) => Math.max(1, prev - 5));
  };

  const handleSelectOption = (optIdx: number) => {
    if (!currentQuestion || gradedResult || grading) return;
    setAnswers((prev) => {
      const next = [...prev];
      next[stepIndex] = optIdx;
      return next;
    });
  };

  const activeOptions =
    currentQuestion && language === 'hi' && currentQuestion.optionsHinglish?.length === 4
      ? currentQuestion.optionsHinglish
      : currentQuestion?.options;

  const dockOptions: ArenaDockOption[] | undefined =
    !loading && !loadError && currentQuestion && !gradedResult && activeOptions
      ? activeOptions.map((opt, idx) => ({
          label: opt,
          selected: answers[stepIndex] === idx,
          disabled: grading,
          onClick: () => handleSelectOption(idx),
        }))
      : undefined;

  const categoryMeta =
    currentQuestion?.type === 'detective'
      ? {
          label: 'Round 1 • Detective & Alibi Mystery',
          icon: Search,
          badgeClass:
            'bg-indigo-600/15 text-indigo-700 border-indigo-400/40 dark:bg-[#4F46E5]/25 dark:text-[#22D3EE] dark:border-[#22D3EE]/35',
        }
      : currentQuestion?.type === 'number_series'
      ? {
          label: 'Round 2 • Hard Number Series',
          icon: Hash,
          badgeClass:
            'bg-amber-500/15 text-amber-800 border-amber-400/40 dark:bg-[#F59E0B]/20 dark:text-[#F59E0B] dark:border-[#F59E0B]/35',
        }
      : {
          label: 'Round 3 • Paheli & Logic Paradox',
          icon: Sparkles,
          badgeClass:
            'bg-emerald-500/15 text-emerald-800 border-emerald-400/40 dark:bg-[#84CC16]/20 dark:text-[#84CC16] dark:border-[#84CC16]/35',
        };

  const CategoryIcon = categoryMeta.icon;

  return (
    <FullScreenArenaShell
      title="3-in-1 Scenario & IQ Gauntlet"
      subtitle={`${resource.title} • ${
        isOfflinePractice
          ? 'Offline Practice Mode (0 PTS)'
          : alreadyUnlocked
          ? 'Practice Mode (Already Unlocked • 0 PTS)'
          : source === 'ai'
          ? 'Gemini AI'
          : source === 'pool'
          ? 'Campus AI Pool'
          : 'Verified Bank'
      }`}
      stepIndex={gradedResult ? 3 : stepIndex}
      totalSteps={3}
      stepLabel={gradedResult ? `${gradedResult.score}/3` : `${stepIndex + 1} / 3`}
      timeLeft={timeLeft}
      totalTime={GAUNTLET_TIME_SECONDS}
      confirmOnExit={!gradedResult && !loading}
      exitLabel="Back to Games"
      onExit={onExit}
      language={language}
      onToggleLanguage={() => setLanguage((prev) => (prev === 'en' ? 'hi' : 'en'))}
      options={dockOptions}
      bottomDockExtra={
        gradedResult && !gradedResult.passed ? (
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <span className="text-xs font-bold text-rose-600 dark:text-rose-300">
              {cooldown > 0
                ? `Cooldown: ${cooldown}s before loading a fresh 3-question batch`
                : 'Ready for a fresh 3-question gauntlet!'}
            </span>
            <button
              type="button"
              disabled={cooldown > 0}
              onClick={() => void loadNewGauntlet()}
              className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#4F46E5] dark:bg-[#22D3EE] text-white dark:text-slate-950 text-xs font-extrabold cursor-pointer disabled:opacity-50"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{cooldown > 0 ? `Wait ${cooldown}s` : 'Retry Fresh Gauntlet'}</span>
            </button>
          </div>
        ) : !gradedResult && currentQuestion ? (
          <div className="flex items-center justify-between gap-2 pt-1">
            <button
              type="button"
              disabled={stepIndex === 0 || grading}
              onClick={() => {
                setStepIndex((p) => Math.max(0, p - 1));
                setHintRevealed(false);
              }}
              className="min-h-[44px] inline-flex items-center gap-1.5 px-3.5 rounded-xl border border-slate-200 dark:border-white/15 bg-white dark:bg-slate-900 text-xs font-bold text-slate-700 dark:text-slate-200 disabled:opacity-40 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Previous</span>
            </button>

            <div className="flex items-center gap-1.5">
              {[0, 1, 2].map((idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => {
                    setStepIndex(idx);
                    setHintRevealed(false);
                  }}
                  className={`min-h-[36px] min-w-[36px] px-2 rounded-lg text-xs font-extrabold border transition cursor-pointer ${
                    stepIndex === idx
                      ? 'bg-[#4F46E5] text-white border-transparent dark:bg-[#22D3EE] dark:text-slate-950'
                      : answers[idx] >= 0
                      ? 'bg-[#84CC16]/20 text-emerald-800 border-[#84CC16]/50 dark:text-[#84CC16]'
                      : 'bg-white/80 dark:bg-slate-900 border-slate-200 dark:border-white/15 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {idx + 1}
                </button>
              ))}
            </div>

            {stepIndex < questions.length - 1 ? (
              <button
                type="button"
                disabled={grading}
                onClick={() => {
                  setStepIndex((p) => Math.min(questions.length - 1, p + 1));
                  setHintRevealed(false);
                }}
                className="min-h-[44px] inline-flex items-center gap-1.5 px-4 rounded-xl bg-[#4F46E5] dark:bg-[#22D3EE] text-white dark:text-slate-950 text-xs font-extrabold cursor-pointer"
              >
                <span>{answers[stepIndex] < 0 ? 'Skip / Next' : 'Next'}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            ) : (
              <button
                type="button"
                disabled={grading}
                onClick={() => void submitForGrading(answers)}
                className="min-h-[44px] inline-flex items-center gap-1.5 px-4 rounded-xl bg-[#84CC16] text-slate-950 text-xs font-extrabold cursor-pointer"
              >
                <span>Submit ({answers.filter((a) => a >= 0).length}/3)</span>
              </button>
            )}
          </div>
        ) : undefined
      }
    >
      {loading || grading ? (
        <div className="py-20 flex flex-col items-center justify-center gap-3 text-center">
          <Loader2 className="w-8 h-8 animate-spin text-[#4F46E5] dark:text-[#22D3EE]" />
          <p className="text-sm font-extrabold">
            {grading ? 'Server grading your run…' : 'Generating 3-in-1 Scenario & IQ Gauntlet…'}
          </p>
        </div>
      ) : loadError ? (
        <div className="rounded-2xl border border-rose-300 dark:border-rose-500/40 bg-rose-50/90 dark:bg-rose-950/40 p-6 text-center space-y-3">
          <AlertCircle className="w-8 h-8 text-rose-500 mx-auto" />
          <p className="text-sm font-bold text-rose-700 dark:text-rose-300">{loadError}</p>
          <button
            type="button"
            onClick={() => void loadNewGauntlet()}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-[#4F46E5] text-white text-xs font-extrabold cursor-pointer"
          >
            Try Again
          </button>
        </div>
      ) : gradedResult ? (
        gradedResult.passed ? (
          <div className="py-8 text-center space-y-5 rounded-3xl border border-[#84CC16]/40 bg-white/90 dark:bg-slate-900/80 backdrop-blur-xl p-6 shadow-xl">
            <div className="w-16 h-16 rounded-2xl mx-auto bg-gradient-to-br from-[#84CC16] to-emerald-500 text-slate-950 flex items-center justify-center shadow-lg">
              <Trophy className="w-8 h-8" />
            </div>
            {gradedResult.perfectSweep && !gradedResult.isPracticeMode && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/20 border border-amber-400/50 text-amber-800 dark:text-[#F59E0B] text-xs font-black uppercase tracking-wider">
                <Award className="w-3.5 h-3.5" />
                Perfect Sweep • 3/3
              </span>
            )}
            <div className="space-y-1.5">
              <h3 className="text-xl font-extrabold text-emerald-700 dark:text-[#84CC16]">
                {gradedResult.score}/3 Cleared!
                {gradedResult.isPracticeMode ? ' (Practice Mode)' : ' Resource Unlocked'}
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300">
                {gradedResult.isPracticeMode
                  ? isOfflinePractice
                    ? 'Offline Practice Mode: 0 unlocks & 0 points awarded.'
                    : 'Already unlocked — replay awarded 0 duplicate points.'
                  : `+${gradedResult.awardedPoints} Leaderboard Points awarded & PDF opened.`}
              </p>
            </div>
            <div className="flex items-center justify-center gap-3 flex-wrap">
              {gradedResult.unlocked && (
                <a
                  href={getResourceFileUrl(resource, 'view')}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[44px] inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#4F46E5] dark:bg-[#22D3EE] text-white dark:text-slate-950 text-xs font-extrabold"
                >
                  <ExternalLink className="w-4 h-4" />
                  <span>Open Unlocked PDF</span>
                </a>
              )}
              <button
                type="button"
                onClick={onExit}
                className="min-h-[44px] px-5 py-2.5 rounded-xl border border-slate-300 dark:border-white/15 text-xs font-bold cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-4 rounded-3xl border border-rose-300 dark:border-rose-500/40 bg-white/90 dark:bg-slate-900/80 backdrop-blur-xl p-6 shadow-xl">
            <div className="text-center space-y-1.5">
              <AlertCircle className="w-10 h-10 text-rose-500 mx-auto" />
              <h3 className="text-lg font-extrabold text-rose-700 dark:text-rose-300">
                Scored {gradedResult.score}/3 — Need at least 2/3 to Unlock
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-300">
                Resource remains locked. Review the explanations below before retrying.
              </p>
            </div>
            <div className="space-y-2.5">
              {gradedResult.results
                .filter((r) => !r.isCorrect)
                .map((r) => {
                  const q = questions[r.index];
                  return (
                    <div
                      key={r.index}
                      className="rounded-xl border border-rose-200 dark:border-rose-500/30 bg-rose-50/70 dark:bg-rose-950/30 p-3.5 space-y-1"
                    >
                      <div className="text-xs font-extrabold text-slate-900 dark:text-white">
                        Round {r.index + 1}: {q?.title}
                      </div>
                      {q && (
                        <p className="text-xs text-emerald-700 dark:text-[#84CC16] font-bold">
                          Correct: {q.options[r.correctIndex]}
                        </p>
                      )}
                      <p className="text-xs text-slate-700 dark:text-slate-200">
                        <strong className="text-[#4F46E5] dark:text-[#22D3EE]">Logic: </strong>
                        {language === 'hi' && r.explanationHinglish
                          ? r.explanationHinglish
                          : r.explanation}
                      </p>
                    </div>
                  );
                })}
            </div>
          </div>
        )
      ) : currentQuestion ? (
        <div className="space-y-4">
          {(isOfflinePractice || alreadyUnlocked) && (
            <div className="rounded-xl border border-amber-300/70 dark:border-[#F59E0B]/40 bg-amber-50/90 dark:bg-[#F59E0B]/15 px-3.5 py-2 text-xs font-bold text-amber-900 dark:text-[#F59E0B] flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 shrink-0" />
              <span>
                {isOfflinePractice
                  ? 'Offline Practice Mode — 0 unlocks & 0 leaderboard points.'
                  : 'Practice Mode — Already unlocked (0 duplicate points).'}
              </span>
            </div>
          )}

          {/* Round Badge + Hint (-5s) */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full border text-xs font-extrabold ${categoryMeta.badgeClass}`}
            >
              <CategoryIcon className="w-3.5 h-3.5" />
              <span>{categoryMeta.label}</span>
            </span>

            <button
              type="button"
              disabled={hintRevealed || timeLeft <= 6}
              onClick={handleUseHint}
              className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1 rounded-full border border-amber-400/60 bg-amber-50 dark:bg-[#F59E0B]/15 text-amber-800 dark:text-[#F59E0B] text-xs font-extrabold cursor-pointer disabled:opacity-45"
            >
              <Lightbulb className="w-3.5 h-3.5" />
              <span>{hintRevealed ? 'Hint Shown' : timeLeft <= 6 ? 'Hint Locked (≤6s)' : 'Hint (-5s)'}</span>
            </button>
          </div>

          {/* Scenario Card */}
          <div className="rounded-2xl border border-slate-200/80 dark:border-white/10 bg-white/90 dark:bg-slate-900/80 backdrop-blur-xl p-5 shadow-sm space-y-4">
            <div>
              <h3 className="text-sm sm:text-base font-extrabold text-[#4F46E5] dark:text-[#22D3EE]">
                {currentQuestion.title}
              </h3>
              <p className="mt-1.5 text-sm sm:text-base font-semibold leading-relaxed text-slate-800 dark:text-slate-100">
                {language === 'hi' ? currentQuestion.storyHinglish : currentQuestion.promptEn}
              </p>
            </div>

            {currentQuestion.type === 'detective' && currentQuestion.clues && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-1">
                {currentQuestion.clues.map((clue, idx) => {
                  const flipped = Boolean(flippedClues[idx]);
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() =>
                        setFlippedClues((prev) => ({ ...prev, [idx]: !prev[idx] }))
                      }
                      className={`min-h-[92px] rounded-xl border p-3 text-left transition cursor-pointer flex flex-col justify-between ${
                        flipped
                          ? 'border-[#22D3EE]/60 bg-cyan-50/80 dark:bg-[#22D3EE]/10 text-slate-800 dark:text-slate-100'
                          : 'border-dashed border-indigo-300 dark:border-indigo-500/40 bg-indigo-50/60 dark:bg-indigo-950/40 text-indigo-700 dark:text-cyan-300 hover:bg-indigo-100/70'
                      }`}
                    >
                      <div className="flex items-center justify-between text-[11px] font-black uppercase tracking-wider">
                        <span>Clue #{idx + 1}</span>
                        <Eye className="w-3.5 h-3.5" />
                      </div>
                      {flipped ? (
                        <p className="text-xs font-medium leading-snug mt-1.5">{clue}</p>
                      ) : (
                        <p className="text-xs font-extrabold mt-2">Tap to Flip Clue #{idx + 1}</p>
                      )}
                    </button>
                  );
                })}
              </div>
            )}

            {currentQuestion.type === 'number_series' && currentQuestion.sequence && (
              <div className="flex flex-wrap items-center justify-center gap-2 py-3">
                {currentQuestion.sequence.map((token, idx) => {
                  const isMissing = token.trim() === '?';
                  return (
                    <div
                      key={idx}
                      className={`min-w-[48px] h-12 px-3 rounded-xl font-mono text-sm sm:text-base font-extrabold flex items-center justify-center border ${
                        isMissing
                          ? 'border-[#22D3EE] bg-[#22D3EE]/20 text-cyan-900 dark:text-[#22D3EE] ring-2 ring-[#22D3EE]/50 animate-pulse'
                          : 'border-slate-200 dark:border-white/15 bg-slate-100 dark:bg-slate-800/90 text-slate-900 dark:text-white'
                      }`}
                    >
                      {token}
                    </div>
                  );
                })}
              </div>
            )}

            {hintRevealed && (
              <div className="rounded-xl border border-amber-300/70 dark:border-[#F59E0B]/40 bg-amber-50/90 dark:bg-[#F59E0B]/10 px-3.5 py-2.5 text-xs font-semibold text-amber-900 dark:text-amber-200 flex items-start gap-2">
                <Lightbulb className="w-4 h-4 shrink-0 mt-0.5 text-[#F59E0B]" />
                <span>
                  {language === 'hi' && currentQuestion.hintHinglish
                    ? currentQuestion.hintHinglish
                    : currentQuestion.hint}
                </span>
              </div>
            )}
          </div>
        </div>
      ) : null}
    </FullScreenArenaShell>
  );
};
