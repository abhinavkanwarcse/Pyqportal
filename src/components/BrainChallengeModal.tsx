import React, { useCallback, useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X,
  Gamepad2,
  GraduationCap,
  Trophy,
  ExternalLink,
  Timer,
  AlertCircle,
  Sparkles,
  CheckCircle2,
  Loader2,
  Brain,
} from 'lucide-react';
import { ResourceDoc, UserAccessStatus } from '../types.js';
import {
  ArenaAttemptStartResponse,
  ArenaGameType,
  ArenaStatusResponse,
  getArenaStatus,
  getResourceFileUrl,
  startArenaAttempt,
  submitArenaAttempt,
} from '../services/api.js';
import { BranchChallengeGame } from './arena/BranchChallengeGame.js';
import { ScenarioGauntletGame } from './arena/ScenarioGauntletGame.js';

interface BrainChallengeModalProps {
  resource: ResourceDoc | null;
  onClose: () => void;
  onUnlocked: (nextStatus: UserAccessStatus) => void;
}

type ArenaTab = 'scenario_gauntlet' | 'branch_challenge';

export const BrainChallengeModal: React.FC<BrainChallengeModalProps> = ({
  resource,
  onClose,
  onUnlocked,
}) => {
  const [activeTab, setActiveTab] = useState<ArenaTab>('scenario_gauntlet');
  const [gauntletActive, setGauntletActive] = useState<boolean>(false);
  const [branchQuizActive, setBranchQuizActive] = useState<boolean>(false);
  const [arenaStatus, setArenaStatus] = useState<ArenaStatusResponse | null>(null);
  const [cooldown, setCooldown] = useState<number>(0);
  const [attempt, setAttempt] = useState<ArenaAttemptStartResponse | null>(null);
  const [loadingAttempt, setLoadingAttempt] = useState<boolean>(false);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Untimed fallback quiz state (after 3 failed attempts)
  const [showFallbackQuiz, setShowFallbackQuiz] = useState<boolean>(false);
  const [fallbackAnswers, setFallbackAnswers] = useState<Record<number, number>>({});

  // Won state
  const [wonState, setWonState] = useState<{
    awardedPoints: number;
    isGuest: boolean;
    message: string;
  } | null>(null);

  const loadStatus = useCallback(async () => {
    if (!resource) return;
    try {
      const status = await getArenaStatus(resource._id);
      setArenaStatus(status);
      setCooldown(status.cooldownSecondsRemaining || 0);
    } catch {
      // ignore
    }
  }, [resource]);

  useEffect(() => {
    if (!resource) return;
    setWonState(null);
    setAttempt(null);
    setErrorMsg(null);
    setShowFallbackQuiz(false);
    setFallbackAnswers({});
    setGauntletActive(false);
    setBranchQuizActive(false);
    void loadStatus();
  }, [resource, loadStatus]);

  // 1-second cooldown countdown
  useEffect(() => {
    if (cooldown <= 0) return;
    const id = window.setInterval(() => {
      setCooldown((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(id);
  }, [cooldown]);

  if (!resource) return null;

  const handleStartGame = async (gameType: ArenaGameType) => {
    if (loadingAttempt || cooldown > 0) return;
    setLoadingAttempt(true);
    setErrorMsg(null);
    setFallbackAnswers({});
    try {
      const started = await startArenaAttempt(resource._id, gameType);
      setAttempt(started);
      if (gameType === 'fallback_quiz') {
        setShowFallbackQuiz(true);
      }
    } catch (err: any) {
      setErrorMsg(err?.message || 'Unable to start attempt.');
      if (err?.cooldownSecondsRemaining > 0) {
        setCooldown(err.cooldownSecondsRemaining);
      }
    } finally {
      setLoadingAttempt(false);
    }
  };

  const handleCompleteSubmit = async (submission: any) => {
    if (!attempt || submitting) return;
    setSubmitting(true);
    setErrorMsg(null);
    try {
      const result = await submitArenaAttempt(attempt.attemptId, resource._id, submission);
      if (result.passed) {
        setWonState({
          awardedPoints: result.awardedPoints || 0,
          isGuest: Boolean(result.isGuest),
          message: result.message,
        });
        if (result.status) {
          onUnlocked(result.status);
        }
        const url = getResourceFileUrl(resource, 'view');
        window.open(url, '_blank', 'noopener,noreferrer');
      } else {
        setAttempt(null);
        setShowFallbackQuiz(false);
        setErrorMsg(result.message || 'Attempt failed. Try again after cooldown.');
        setCooldown(result.cooldownSecondsRemaining || 5);
        setArenaStatus((prev) => ({
          failedAttempts: result.failedAttempts ?? (prev?.failedAttempts || 0) + 1,
          cooldownSecondsRemaining: result.cooldownSecondsRemaining || 5,
          fallbackUnlocked: Boolean(result.fallbackUnlocked),
          pointsAwarded: Boolean(prev?.pointsAwarded),
          unlocked: false,
        }));
      }
    } catch (err: any) {
      setErrorMsg(err?.message || 'Submission failed.');
      setAttempt(null);
    } finally {
      setSubmitting(false);
    }
  };

  const handleTabSwitch = (tab: ArenaTab) => {
    setActiveTab(tab);
    setAttempt(null);
    setShowFallbackQuiz(false);
    setErrorMsg(null);
    setGauntletActive(false);
    setBranchQuizActive(false);
  };

  if (gauntletActive) {
    return (
      <ScenarioGauntletGame
        resource={resource}
        onExit={() => setGauntletActive(false)}
        onUnlocked={(nextStatus) => {
          onUnlocked(nextStatus);
        }}
      />
    );
  }

  if (branchQuizActive) {
    const rawBranch = String(resource.branch || 'CSE').toUpperCase();
    const targetBranch: 'CSE' | 'DSAI' | 'ECE' =
      rawBranch === 'DSAI' ? 'DSAI' : rawBranch === 'ECE' ? 'ECE' : 'CSE';
    return (
      <BranchChallengeGame
        branch={targetBranch}
        semester={resource.semester}
        onExit={() => setBranchQuizActive(false)}
      />
    );
  }

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 flex items-end md:items-center justify-center p-0 md:p-4 bg-slate-950/70 backdrop-blur-md"
        onClick={onClose}
      >
        <motion.div
          initial={{ opacity: 0, y: 48 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 40 }}
          transition={{ type: 'spring', stiffness: 320, damping: 28 }}
          onClick={(e) => e.stopPropagation()}
          className="w-full md:max-w-xl rounded-t-3xl md:rounded-3xl bg-white/95 dark:bg-[#090D16]/95 backdrop-blur-xl border border-indigo-200 dark:border-[#22D3EE]/30 shadow-2xl max-h-[88vh] overflow-y-auto text-slate-900 dark:text-[#F8FAFC] pb-[env(safe-area-inset-bottom)]"
        >
          {/* Mobile Drag Handle */}
          <div className="md:hidden flex justify-center pt-2.5 pb-0.5">
            <span className="w-10 h-1 rounded-full bg-slate-300 dark:bg-white/20" />
          </div>

          {/* Sticky Header */}
          <div className="sticky top-0 z-10 bg-white/95 dark:bg-[#090D16]/95 backdrop-blur-md px-4 sm:px-5 py-3.5 border-b border-slate-100 dark:border-white/10 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-600 to-[#22D3EE] text-white flex items-center justify-center shrink-0 shadow-sm">
                <Gamepad2 className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <h2 className="text-sm sm:text-base font-extrabold truncate">
                  Brain Arena — Play to Unlock
                </h2>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                  Win any 1 challenge to unlock PDF • +25 Leaderboard Pts
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close Brain Arena Modal"
              className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-full text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/10 transition cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="p-4 sm:p-5 space-y-4 select-none">
            {/* Target Resource Pill */}
            <div className="px-3.5 py-2.5 rounded-xl bg-indigo-50/80 dark:bg-[#22D3EE]/10 border border-indigo-200/70 dark:border-[#22D3EE]/30 flex items-center justify-between gap-2">
              <span className="text-xs font-bold truncate">{resource.title}</span>
              <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full bg-indigo-600 dark:bg-[#22D3EE] text-white dark:text-slate-950 shrink-0">
                {resource.branch || 'General'} • Sem {resource.semester}
              </span>
            </div>

            {wonState ? (
              <div className="py-6 text-center space-y-4">
                <motion.div
                  initial={{ scale: 0.7, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  className="w-16 h-16 rounded-2xl mx-auto bg-gradient-to-br from-[#84CC16] to-emerald-500 text-[#0F172A] flex items-center justify-center shadow-lg"
                >
                  <Trophy className="w-8 h-8" />
                </motion.div>
                <div className="space-y-1">
                  <h3 className="text-lg font-extrabold text-emerald-700 dark:text-[#84CC16]">
                    Resource Unlocked!
                  </h3>
                  <p className="text-xs text-slate-600 dark:text-slate-300">
                    {wonState.message}
                    {wonState.awardedPoints > 0
                      ? ` (+${wonState.awardedPoints} Leaderboard Points awarded!)`
                      : wonState.isGuest
                      ? ' (Saved locally for your Guest session.)'
                      : ''}
                  </p>
                </div>
                <div className="flex items-center justify-center gap-2.5 flex-wrap">
                  <a
                    href={getResourceFileUrl(resource, 'view')}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[44px] inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-indigo-600 dark:bg-[#22D3EE] text-white dark:text-slate-950 text-xs font-extrabold"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>Open Unlocked PDF</span>
                  </a>
                  <button
                    type="button"
                    onClick={onClose}
                    className="min-h-[44px] px-4 py-2.5 rounded-xl border border-slate-200 dark:border-white/15 text-xs font-bold cursor-pointer"
                  >
                    Done
                  </button>
                </div>
              </div>
            ) : (
              <>
                {/* 2-Card Arena Selector */}
                <div
                  role="tablist"
                  aria-label="Brain Arena Games"
                  className="grid grid-cols-1 sm:grid-cols-2 gap-2"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={!showFallbackQuiz && activeTab === 'scenario_gauntlet'}
                    onClick={() => handleTabSwitch('scenario_gauntlet')}
                    className={`p-3 rounded-xl border text-left transition cursor-pointer ${
                      !showFallbackQuiz && activeTab === 'scenario_gauntlet'
                        ? 'border-[#4F46E5] bg-indigo-50/90 dark:border-[#22D3EE] dark:bg-[#22D3EE]/15 shadow-xs'
                        : 'border-slate-200 dark:border-white/10 bg-slate-50/70 dark:bg-slate-900/60 hover:border-indigo-300'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1.5">
                      <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-slate-900 dark:text-white">
                        <Brain className="w-3.5 h-3.5 text-[#4F46E5] dark:text-[#22D3EE]" />
                        3-in-1 Scenario &amp; IQ Gauntlet
                      </span>
                      <span className="text-[9px] font-black uppercase px-1.5 py-0.5 rounded-full bg-amber-500/20 text-amber-800 dark:text-[#F59E0B] shrink-0">
                        GEMINI AI · HARD
                      </span>
                    </div>
                    <p className="mt-1 text-[11px] text-slate-600 dark:text-slate-300">
                      Detective Alibi + Hard Number Series + Paheli Paradox (2/3 in 60s)
                    </p>
                  </button>

                  <button
                    type="button"
                    role="tab"
                    aria-selected={!showFallbackQuiz && activeTab === 'branch_challenge'}
                    onClick={() => handleTabSwitch('branch_challenge')}
                    className={`p-3 rounded-xl border text-left transition cursor-pointer ${
                      !showFallbackQuiz && activeTab === 'branch_challenge'
                        ? 'border-[#4F46E5] bg-indigo-50/90 dark:border-[#22D3EE] dark:bg-[#22D3EE]/15 shadow-xs'
                        : 'border-slate-200 dark:border-white/10 bg-slate-50/70 dark:bg-slate-900/60 hover:border-indigo-300'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1.5">
                      <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-slate-900 dark:text-white">
                        <GraduationCap className="w-3.5 h-3.5 text-[#4F46E5] dark:text-[#22D3EE]" />
                        Branch Challenge Quiz
                      </span>
                      <span className="text-[9px] font-black uppercase px-1.5 py-0.5 rounded-full bg-indigo-500/15 text-indigo-700 dark:text-[#22D3EE] shrink-0">
                        100dvh ARENA
                      </span>
                    </div>
                    <p className="mt-1 text-[11px] text-slate-600 dark:text-slate-300">
                      {resource.branch || 'CSE/DSAI/ECE'} 10-question AI run (+2 PTS/Q, 2 runs/day)
                    </p>
                  </button>
                </div>

                {/* Error & Cooldown Banner */}
                {(errorMsg || cooldown > 0) && (
                  <div className="p-3 rounded-xl bg-amber-50 dark:bg-[#F59E0B]/15 border border-amber-200 dark:border-[#F59E0B]/40 text-xs font-bold text-amber-800 dark:text-amber-200 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <AlertCircle className="w-4 h-4 shrink-0" />
                      <span>{errorMsg || 'Cooldown active after failed attempt.'}</span>
                    </div>
                    {cooldown > 0 && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-200/80 dark:bg-[#F59E0B]/30 font-mono shrink-0">
                        <Timer className="w-3 h-3" />
                        {cooldown}s
                      </span>
                    )}
                  </div>
                )}

                {/* Fallback Untimed Quiz Banner (After 3 Failed Attempts) */}
                {arenaStatus?.fallbackUnlocked && !showFallbackQuiz && (
                  <div className="p-3.5 rounded-2xl bg-emerald-50/90 dark:bg-[#84CC16]/15 border border-emerald-200 dark:border-[#84CC16]/40 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                    <div className="text-xs space-y-0.5">
                      <div className="font-extrabold text-emerald-800 dark:text-[#84CC16] flex items-center gap-1.5">
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>Untimed Fallback Quiz Unlocked (3+ Failed Attempts)</span>
                      </div>
                      <p className="text-[11px] text-emerald-700 dark:text-slate-300">
                        Score 3/5 with no time limit to unlock the PDF (0 points).
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={cooldown > 0 || loadingAttempt}
                      onClick={() => void handleStartGame('fallback_quiz')}
                      className="min-h-[44px] px-3.5 py-2 rounded-xl bg-[#84CC16] text-slate-950 text-xs font-extrabold cursor-pointer disabled:opacity-50 shrink-0"
                    >
                      Start Untimed Quiz
                    </button>
                  </div>
                )}

                {/* Untimed 5-Question Fallback Quiz View */}
                {showFallbackQuiz && attempt?.gameType === 'fallback_quiz' ? (
                  <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-slate-50/80 dark:bg-slate-900/70 p-4 space-y-4">
                    <div className="flex items-center justify-between text-xs font-bold">
                      <span className="text-emerald-700 dark:text-[#84CC16]">
                        Untimed Fallback Quiz • Pass Mark: 3/5
                      </span>
                      <span className="text-slate-500">
                        {Object.keys(fallbackAnswers).length}/5 answered
                      </span>
                    </div>

                    <div className="space-y-3">
                      {(attempt.puzzle?.questions || []).map((q: any, qIdx: number) => (
                        <div
                          key={q.id || qIdx}
                          className="p-3 rounded-xl bg-white dark:bg-slate-950 border border-slate-200 dark:border-white/10 space-y-2"
                        >
                          <p className="text-xs sm:text-sm font-bold">
                            {qIdx + 1}. {q.prompt}
                          </p>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            {q.options.map((opt: string, oIdx: number) => {
                              const selected = fallbackAnswers[qIdx] === oIdx;
                              return (
                                <button
                                  key={oIdx}
                                  type="button"
                                  onClick={() =>
                                    setFallbackAnswers((prev) => ({ ...prev, [qIdx]: oIdx }))
                                  }
                                  className={`min-h-[44px] px-3 py-2 rounded-lg text-left text-xs font-semibold border transition cursor-pointer ${
                                    selected
                                      ? 'bg-indigo-600 dark:bg-[#22D3EE] text-white dark:text-slate-950 border-transparent'
                                      : 'bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-white/15'
                                  }`}
                                >
                                  {opt}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      ))}
                    </div>

                    <button
                      type="button"
                      disabled={Object.keys(fallbackAnswers).length < 5 || submitting}
                      onClick={() =>
                        void handleCompleteSubmit({
                          answers: [0, 1, 2, 3, 4].map((i) => fallbackAnswers[i]),
                        })
                      }
                      className="w-full min-h-[44px] py-2.5 rounded-xl bg-[#84CC16] text-slate-950 text-xs sm:text-sm font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      <span>{submitting ? 'Verifying...' : 'Submit Untimed Quiz'}</span>
                    </button>
                  </div>
                ) : (
                  /* Active Arena Tab Content (Step 1 Shell — Games wired in Steps 2-4) */
                  <div className="rounded-2xl border border-slate-200/80 dark:border-white/10 bg-slate-50/70 dark:bg-slate-900/60 p-5 text-center space-y-3">
                    {activeTab === 'scenario_gauntlet' ? (
                      <>
                        <h3 className="text-sm sm:text-base font-extrabold">
                          3-in-1 Scenario &amp; IQ Gauntlet
                        </h3>
                        <p className="text-xs text-slate-600 dark:text-slate-300 max-w-md mx-auto">
                          Play Detective Alibi, Hard Number Series &amp; Paheli Paradox in 60s. Pass 2/3 (+15 pts) or sweep 3/3 (+30 pts Perfect Sweep)!
                        </p>
                        <button
                          type="button"
                          onClick={() => setGauntletActive(true)}
                          className="min-h-[44px] inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#4F46E5] dark:bg-[#22D3EE] text-white dark:text-slate-950 text-xs sm:text-sm font-extrabold cursor-pointer"
                        >
                          <Brain className="w-4 h-4" />
                          <span>Launch Full-Screen Gauntlet</span>
                        </button>
                      </>
                    ) : (
                      <>
                        <h3 className="text-sm sm:text-base font-extrabold">
                          {`${resource.branch || 'Mixed'}${resource.semester ? ` • Sem ${resource.semester}` : ''} Branch Challenge`}
                        </h3>
                        <p className="text-xs text-slate-600 dark:text-slate-300 max-w-md mx-auto">
                          10 AI-generated engineering MCQs in 180 seconds (+2 PTS per correct answer, up to 2 scored runs per IST day).
                        </p>
                        <button
                          type="button"
                          onClick={() => setBranchQuizActive(true)}
                          className="min-h-[44px] inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 dark:bg-[#22D3EE] text-white dark:text-slate-950 text-xs sm:text-sm font-extrabold cursor-pointer"
                        >
                          <GraduationCap className="w-4 h-4" />
                          <span>Launch Full-Screen Branch Quiz</span>
                        </button>
                      </>
                    )}
                  </div>
                )}
              </>
            )}
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
};
