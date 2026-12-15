import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Code2,
  Cpu,
  ArrowRight,
  ArrowLeft,
  Sparkles,
  CheckCircle2,
  Loader2,
  AlertCircle,
  Trophy,
  ShieldCheck,
  RotateCcw,
} from 'lucide-react';
import {
  BranchQuizQuestion,
  fetchBranchQuizRun,
  gradeQuizRun,
  GradeRunResponse,
} from '../../services/api.js';
import { ArenaDockOption, FullScreenArenaShell } from './FullScreenArenaShell.js';

interface BranchChallengeGameProps {
  branch: 'CSE' | 'DSAI' | 'ECE';
  semester?: number;
  onExit: () => void;
  onCompleted?: (result: GradeRunResponse) => void;
}

export const BranchChallengeGame: React.FC<BranchChallengeGameProps> = ({
  branch,
  semester,
  onExit,
  onCompleted,
}) => {
  const [runId, setRunId] = useState<string>('');
  const [questions, setQuestions] = useState<BranchQuizQuestion[]>([]);
  const [timeLimit, setTimeLimit] = useState<number>(180);
  const [source, setSource] = useState<'ai' | 'pool' | 'bank'>('ai');
  const [isPracticeMode, setIsPracticeMode] = useState<boolean>(false);
  const [dailyRunsUsed, setDailyRunsUsed] = useState<number>(0);
  const [dailyRunsCap, setDailyRunsCap] = useState<number>(2);

  const [loading, setLoading] = useState<boolean>(true);
  const [grading, setGrading] = useState<boolean>(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [currentIndex, setCurrentIndex] = useState<number>(0);
  const [answers, setAnswers] = useState<number[]>([]);
  const [timeLeft, setTimeLeft] = useState<number>(180);
  const [gradedResult, setGradedResult] = useState<GradeRunResponse | null>(null);

  const isFetchingRef = useRef(false);
  const timerRef = useRef<number | null>(null);
  const answersRef = useRef<number[]>(answers);
  answersRef.current = answers;
  const runIdRef = useRef<string>(runId);
  runIdRef.current = runId;

  const submitForGrading = useCallback(
    async (finalAnswers: number[]) => {
      if (timerRef.current) window.clearInterval(timerRef.current);
      if (grading || gradedResult || !runIdRef.current) return;
      setGrading(true);
      try {
        const res = await gradeQuizRun(runIdRef.current, finalAnswers);
        setGradedResult(res);
        onCompleted?.(res);
      } catch (err: any) {
        setLoadError(err?.message || 'Failed to grade Branch Challenge Quiz.');
      } finally {
        setGrading(false);
      }
    },
    [grading, gradedResult, onCompleted]
  );

  const loadRun = useCallback(async () => {
    if (isFetchingRef.current) return;
    isFetchingRef.current = true;
    setLoading(true);
    setLoadError(null);
    setGradedResult(null);
    setCurrentIndex(0);

    try {
      const res = await fetchBranchQuizRun(branch, semester);
      setRunId(res.runId);
      setQuestions(res.questions);
      setTimeLimit(res.timeLimitSec || 180);
      setTimeLeft(res.timeLimitSec || 180);
      setAnswers(Array(res.questions.length).fill(-1));
      setSource(res.source);
      setIsPracticeMode(res.isPracticeMode);
      setDailyRunsUsed(res.dailyRunsUsed);
      setDailyRunsCap(res.dailyRunsCap);
    } catch (err: any) {
      setLoadError(err?.message || 'Unable to load Branch Challenge Quiz.');
    } finally {
      setLoading(false);
      isFetchingRef.current = false;
    }
  }, [branch, semester]);

  useEffect(() => {
    void loadRun();
  }, [loadRun]);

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

  const total = questions.length;
  const currentQuestion = questions[currentIndex];
  const answeredCount = answers.filter((a) => a >= 0).length;

  const handleSelectOption = (optIndex: number) => {
    if (grading || gradedResult) return;
    setAnswers((prev) => {
      const next = [...prev];
      next[currentIndex] = optIndex;
      return next;
    });
  };

  const handleNextOrSubmit = () => {
    if (grading || gradedResult) return;
    if (currentIndex < total - 1) {
      setCurrentIndex((prev) => prev + 1);
    } else {
      void submitForGrading(answers);
    }
  };

  const dockOptions: ArenaDockOption[] | undefined =
    !loading && !loadError && currentQuestion && !gradedResult
      ? currentQuestion.options.map((opt, optIdx) => ({
          label: opt,
          selected: answers[currentIndex] === optIdx,
          disabled: grading,
          onClick: () => handleSelectOption(optIdx),
        }))
      : undefined;

  return (
    <FullScreenArenaShell
      title={`${branch}${semester ? ` • Sem ${semester}` : ''} Branch Challenge`}
      subtitle={
        isPracticeMode
          ? 'Daily Scored Cap Reached / Guest — Practice Mode (0 PTS)'
          : `Run ${Math.min(dailyRunsCap, dailyRunsUsed + 1)}/${dailyRunsCap} Today • +2 PTS/correct (Max +20 PTS) • ${
              source === 'ai' ? 'Gemini AI' : source === 'pool' ? 'Campus AI Pool' : 'Verified Bank'
            }`
      }
      stepIndex={gradedResult ? total : currentIndex}
      totalSteps={Math.max(1, total)}
      stepLabel={gradedResult ? `${gradedResult.score}/${gradedResult.total}` : `Q${currentIndex + 1} / Q${total}`}
      timeLeft={timeLeft}
      totalTime={timeLimit}
      confirmOnExit={!gradedResult && !loading}
      exitLabel="Exit Arena"
      onExit={onExit}
      options={dockOptions}
      bottomDockExtra={
        gradedResult ? (
          <div className="flex items-center justify-between gap-2 pt-1">
            <button
              type="button"
              onClick={() => void loadRun()}
              className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-slate-300 dark:border-white/15 text-xs font-extrabold cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Play Another Run</span>
            </button>
            <button
              type="button"
              onClick={onExit}
              className="min-h-[44px] px-5 py-2 rounded-xl bg-[#4F46E5] dark:bg-[#22D3EE] text-white dark:text-slate-950 text-xs font-extrabold cursor-pointer"
            >
              Done
            </button>
          </div>
        ) : !loading && !loadError && currentQuestion ? (
          <div className="flex items-center justify-between gap-2 pt-1">
            <button
              type="button"
              onClick={() => setCurrentIndex((prev) => Math.max(0, prev - 1))}
              disabled={currentIndex === 0 || grading}
              className="min-h-[44px] inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 text-xs font-bold text-slate-700 transition hover:bg-slate-50 disabled:opacity-40 dark:border-white/15 dark:bg-slate-900 dark:text-slate-200 cursor-pointer"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Previous</span>
            </button>

            <button
              type="button"
              onClick={handleNextOrSubmit}
              disabled={grading}
              className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl bg-[#4F46E5] px-4 text-xs sm:text-sm font-extrabold text-white shadow-sm transition hover:bg-indigo-700 disabled:opacity-40 dark:bg-[#84CC16] dark:text-slate-950 dark:hover:bg-[#a3e635] cursor-pointer"
            >
              {grading ? (
                <span>Grading…</span>
              ) : currentIndex < total - 1 ? (
                <>
                  <span>{answers[currentIndex] < 0 ? 'Skip / Next' : 'Next Question'}</span>
                  <ArrowRight className="h-4 w-4" />
                </>
              ) : (
                <span>Submit Answers ({answeredCount}/{total})</span>
              )}
            </button>
          </div>
        ) : undefined
      }
    >
      {loading || grading ? (
        <div className="py-20 flex flex-col items-center justify-center gap-3 text-center">
          <Loader2 className="w-8 h-8 animate-spin text-[#4F46E5] dark:text-[#22D3EE]" />
          <p className="text-sm font-extrabold">
            {grading ? 'Server grading your 10-question run…' : `Generating 10 ${branch} Questions…`}
          </p>
        </div>
      ) : loadError ? (
        <div className="rounded-2xl border border-rose-300 dark:border-rose-500/40 bg-rose-50/90 dark:bg-rose-950/40 p-6 text-center space-y-3">
          <AlertCircle className="w-8 h-8 text-rose-500 mx-auto" />
          <p className="text-sm font-bold text-rose-700 dark:text-rose-300">{loadError}</p>
          <button
            type="button"
            onClick={() => void loadRun()}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-[#4F46E5] text-white text-xs font-extrabold cursor-pointer"
          >
            Try Again
          </button>
        </div>
      ) : gradedResult ? (
        <div className="space-y-4">
          <div className="rounded-3xl border border-[#84CC16]/40 bg-white/90 dark:bg-slate-900/80 backdrop-blur-xl p-6 text-center space-y-3 shadow-xl">
            <div className="w-14 h-14 rounded-2xl mx-auto bg-gradient-to-br from-[#4F46E5] to-[#22D3EE] text-white flex items-center justify-center shadow-lg">
              <Trophy className="w-7 h-7" />
            </div>
            <h3 className="text-xl font-extrabold text-slate-900 dark:text-white">
              Scored {gradedResult.score} / {gradedResult.total}
            </h3>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300">
              {gradedResult.isPracticeMode
                ? 'Daily Scored Cap Reached / Guest Session — Practice Mode (0 PTS).'
                : `+${gradedResult.awardedPoints} Leaderboard Points synced to MongoDB!`}
            </p>
          </div>

          <div className="space-y-2.5">
            {gradedResult.results.map((r) => {
              const q = questions[r.index];
              return (
                <div
                  key={r.index}
                  className={`rounded-2xl border p-4 space-y-1.5 bg-white/85 dark:bg-slate-900/75 ${
                    r.isCorrect
                      ? 'border-[#84CC16]/50'
                      : 'border-rose-300 dark:border-rose-500/40'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-xs font-extrabold">
                    <span>
                      Q{r.index + 1} • {q?.topic} ({q?.difficulty})
                    </span>
                    <span className={r.isCorrect ? 'text-emerald-700 dark:text-[#84CC16]' : 'text-rose-600 dark:text-rose-400'}>
                      {r.isCorrect ? 'Correct (+2 PTS)' : 'Incorrect'}
                    </span>
                  </div>
                  <p className="text-xs font-semibold text-slate-800 dark:text-slate-100">{q?.prompt}</p>
                  {q && (
                    <p className="text-xs font-bold text-emerald-700 dark:text-[#84CC16]">
                      Answer: {q.options[r.correctIndex]}
                    </p>
                  )}
                  <p className="text-xs text-slate-600 dark:text-slate-300">{r.explanation}</p>
                </div>
              );
            })}
          </div>
        </div>
      ) : currentQuestion ? (
        <div className="space-y-4">
          {isPracticeMode && (
            <div className="rounded-xl border border-amber-300/70 dark:border-[#F59E0B]/40 bg-amber-50/90 dark:bg-[#F59E0B]/15 px-3.5 py-2 text-xs font-bold text-amber-900 dark:text-[#F59E0B] flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 shrink-0" />
              <span>Daily Scored Cap Reached — Practice Mode (0 PTS)</span>
            </div>
          )}

          {/* Question Navigator Pills */}
          <div className="grid grid-cols-5 sm:grid-cols-10 gap-1.5" role="tablist" aria-label="Question navigator">
            {questions.map((q, idx) => {
              const isCurrent = idx === currentIndex;
              const isAnswered = answers[idx] >= 0;
              return (
                <button
                  key={q.id}
                  type="button"
                  onClick={() => setCurrentIndex(idx)}
                  className={`min-h-[38px] rounded-xl border text-xs font-extrabold transition-all cursor-pointer ${
                    isCurrent
                      ? 'border-[#4F46E5] bg-[#4F46E5] text-white shadow-sm dark:border-[#22D3EE] dark:bg-[#22D3EE]/20 dark:text-[#22D3EE]'
                      : isAnswered
                      ? 'border-[#84CC16]/60 bg-[#84CC16]/15 text-emerald-800 dark:text-[#84CC16]'
                      : 'border-slate-200 bg-white/75 text-slate-600 hover:border-indigo-300 dark:border-white/10 dark:bg-slate-900/70 dark:text-slate-300'
                  }`}
                >
                  Q{idx + 1}
                </button>
              );
            })}
          </div>

          {/* Question Card */}
          <div className="rounded-2xl border border-slate-200/80 bg-white/90 p-5 shadow-sm backdrop-blur-xl dark:border-white/10 dark:bg-slate-900/80 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1 rounded-lg bg-indigo-100 px-2.5 py-1 text-[11px] font-extrabold uppercase tracking-wider text-indigo-700 dark:bg-[#4F46E5]/25 dark:text-[#22D3EE]">
                  <Cpu className="h-3.5 w-3.5" />
                  {currentQuestion.topic}
                </span>
                <span
                  className={`rounded-lg px-2 py-0.5 text-[10px] font-black uppercase ${
                    currentQuestion.difficulty === 'hard'
                      ? 'bg-rose-500/15 text-rose-700 dark:text-rose-300'
                      : currentQuestion.difficulty === 'medium'
                      ? 'bg-amber-500/15 text-amber-800 dark:text-[#F59E0B]'
                      : 'bg-emerald-500/15 text-emerald-800 dark:text-[#84CC16]'
                  }`}
                >
                  {currentQuestion.difficulty}
                </span>
                {source === 'ai' && (
                  <span className="inline-flex items-center gap-1 rounded-lg bg-cyan-500/15 px-2 py-0.5 text-[10px] font-bold text-cyan-800 dark:text-[#22D3EE]">
                    <Sparkles className="h-3 w-3" />
                    AI
                  </span>
                )}
              </div>
              <span className="text-xs font-bold text-slate-500 dark:text-slate-400">
                {answeredCount}/{total} answered
              </span>
            </div>

            <p className="text-sm sm:text-base font-semibold leading-relaxed text-slate-900 dark:text-slate-100">
              {currentQuestion.prompt}
            </p>

            {currentQuestion.codeSnippet && (
              <div className="overflow-x-auto rounded-xl border border-slate-800 bg-[#050814] p-4 text-xs sm:text-sm text-cyan-300 shadow-inner">
                <div className="mb-2 flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  <Code2 className="h-3.5 w-3.5 text-[#22D3EE]" />
                  <span>Code / Technical Snippet</span>
                </div>
                <pre className="font-mono leading-relaxed whitespace-pre-wrap break-words">
                  {currentQuestion.codeSnippet}
                </pre>
              </div>
            )}

            {answers[currentIndex] >= 0 && (
              <div className="rounded-xl border border-[#84CC16]/50 bg-[#84CC16]/15 px-3.5 py-2 text-xs font-bold text-emerald-900 dark:text-[#84CC16] flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span>Option {String.fromCharCode(65 + answers[currentIndex])} selected.</span>
              </div>
            )}
          </div>
        </div>
      ) : null}
    </FullScreenArenaShell>
  );
};
