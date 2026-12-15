import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X,
  Sparkles,
  CheckCircle2,
  XCircle,
  ArrowLeft,
  ArrowRight,
  Trophy,
  BookOpen,
  FileText,
  Clock,
  AlertCircle,
} from 'lucide-react';
import { DailyMixedQuizData } from '../types.js';
import { getDailyMixedQuiz, submitDailyQuizScore } from '../services/api.js';

interface DailyQuizModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmitted: () => void;
  defaultName?: string;
  defaultBranch?: string;
  defaultSemester?: number;
}

export const DailyQuizModal: React.FC<DailyQuizModalProps> = ({
  isOpen,
  onClose,
  onSubmitted,
  defaultName = 'IIIT-NR Student',
  defaultBranch = 'CSE',
  defaultSemester = 3,
}) => {
  const [selectedBranch, setSelectedBranch] = useState<'CSE' | 'DSAI' | 'ECE'>(
    defaultBranch === 'DSAI' || defaultBranch === 'ECE' ? defaultBranch : 'CSE'
  );
  const [selectedSemester, setSelectedSemester] = useState<number>(
    defaultSemester >= 1 && defaultSemester <= 8 ? defaultSemester : 3
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [quiz, setQuiz] = useState<DailyMixedQuizData | null>(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answersMap, setAnswersMap] = useState<Record<number, number>>({});
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [isFinished, setIsFinished] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (defaultBranch === 'CSE' || defaultBranch === 'DSAI' || defaultBranch === 'ECE') {
      setSelectedBranch(defaultBranch);
    }
  }, [defaultBranch, isOpen]);

  useEffect(() => {
    if (defaultSemester >= 1 && defaultSemester <= 8) {
      setSelectedSemester(defaultSemester);
    }
  }, [defaultSemester, isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    let cancelled = false;
    setLoading(true);
    setError(null);
    setQuiz(null);
    setCurrentIndex(0);
    setAnswersMap({});
    setElapsedSeconds(0);
    setIsFinished(false);

    getDailyMixedQuiz(selectedBranch, selectedSemester)
      .then((data) => {
        if (!cancelled) setQuiz(data);
      })
      .catch((err: any) => {
        if (!cancelled) setError(err?.message || 'Unable to generate Daily Quiz.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [isOpen, selectedBranch, selectedSemester]);

  useEffect(() => {
    if (!isOpen || loading || !quiz || isFinished) return;
    const timer = window.setInterval(() => {
      setElapsedSeconds((s) => s + 1);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [isOpen, loading, quiz, isFinished]);

  if (!isOpen) return null;

  const questions = quiz?.questions || [];
  const currentQ = questions[currentIndex];
  const selectedOption = answersMap[currentIndex] ?? null;
  const hasAnswered = selectedOption !== null;
  const score = questions.reduce(
    (acc, q, idx) => (answersMap[idx] === q.correctIndex ? acc + 1 : acc),
    0
  );

  const handleSelectOption = (idx: number) => {
    if (!currentQ) return;
    setAnswersMap((prev) => ({ ...prev, [currentIndex]: idx }));
  };

  const handlePrevious = () => {
    if (currentIndex > 0) {
      setCurrentIndex((prev) => prev - 1);
    }
  };

  const handleNext = async () => {
    if (!quiz) return;
    if (currentIndex + 1 < questions.length) {
      setCurrentIndex((prev) => prev + 1);
      return;
    }

    setIsFinished(true);
    setSubmitting(true);
    try {
      await submitDailyQuizScore({
        studentName: defaultName,
        branch: selectedBranch,
        semester: selectedSemester,
        score,
        totalQuestions: questions.length,
        timeTakenSeconds: Math.max(1, elapsedSeconds),
      });
      onSubmitted();
    } finally {
      setSubmitting(false);
    }
  };

  return createPortal(
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 flex items-end md:items-center justify-center p-0 md:p-4 bg-slate-950/75 backdrop-blur-md"
        onClick={onClose}
      >
        <motion.div
          initial={{ opacity: 0, y: 48 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 40 }}
          transition={{ type: 'spring', stiffness: 320, damping: 28 }}
          onClick={(e) => e.stopPropagation()}
          className="w-full md:max-w-2xl rounded-t-3xl md:rounded-3xl bg-white/95 dark:bg-slate-950/95 backdrop-blur-xl border border-sky-100 dark:border-white/15 shadow-2xl max-h-[88vh] overflow-y-auto text-slate-900 dark:text-[#F8FAFC] pb-[env(safe-area-inset-bottom)]"
        >
          {/* Sticky Header */}
          <div className="sticky top-0 z-10 bg-gradient-to-r from-indigo-600 via-cyan-600 to-emerald-600 px-6 py-4 text-white flex items-start justify-between gap-4">
            <div className="space-y-1 min-w-0">
              <div className="flex items-center flex-wrap gap-2 text-[11px] font-bold uppercase tracking-wider text-cyan-100">
                <Sparkles className="w-3.5 h-3.5 text-lime-300" />
                <span>Gemini AI Daily Quiz • {selectedBranch} Sem {selectedSemester}</span>
                {quiz && (
                  <span className="px-2 py-0.5 rounded bg-white/15 text-white font-mono">
                    {quiz.dateKey}
                  </span>
                )}
              </div>
              <h2 className="text-sm sm:text-base font-extrabold leading-snug">
                AI-Generated {selectedBranch} • Sem {selectedSemester} Curriculum Quiz (Resets 12:00 AM)
              </h2>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close Daily Quiz Modal"
              className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl bg-white/15 hover:bg-white/25 text-white transition shrink-0 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="p-6 space-y-4">
            {/* Branch & Semester Selector */}
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-200/80 dark:border-white/10 bg-slate-50/80 dark:bg-slate-900/60 px-3 py-2.5">
              <div className="flex items-center gap-1.5">
                {(['CSE', 'DSAI', 'ECE'] as const).map((b) => (
                  <button
                    key={b}
                    type="button"
                    disabled={loading}
                    onClick={() => setSelectedBranch(b)}
                    className={`min-h-[36px] px-3 rounded-lg text-xs font-bold transition cursor-pointer ${
                      selectedBranch === b
                        ? 'bg-indigo-600 text-white dark:bg-[#22D3EE] dark:text-slate-950'
                        : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-white/10'
                    }`}
                  >
                    {b}
                  </button>
                ))}
              </div>
              <select
                aria-label="Semester"
                disabled={loading}
                value={selectedSemester}
                onChange={(e) => setSelectedSemester(Number(e.target.value))}
                className="min-h-[36px] px-3 rounded-lg text-xs font-bold bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 border border-slate-200 dark:border-white/10"
              >
                {[1, 2, 3, 4, 5, 6, 7, 8].map((sem) => (
                  <option key={sem} value={sem}>
                    Semester {sem}
                  </option>
                ))}
              </select>
            </div>
            {loading && (
              <div className="py-6 space-y-4 animate-pulse">
                <div className="flex items-center gap-2 text-xs font-semibold text-indigo-600 dark:text-cyan-400">
                  <Sparkles className="w-4 h-4 animate-spin" />
                  <span>Gemini is analyzing uploaded PDFs &amp; generating today&apos;s mixed quiz...</span>
                </div>
                <div className="h-2 bg-slate-100 dark:bg-slate-800 rounded-full" />
                <div className="h-24 bg-slate-100 dark:bg-slate-900 rounded-2xl" />
              </div>
            )}

            {!loading && error && (
              <div className="py-8 text-center space-y-3">
                <AlertCircle className="w-8 h-8 text-rose-500 mx-auto" />
                <p className="text-sm font-bold">{error}</p>
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 rounded-xl bg-slate-900 dark:bg-white/10 text-white text-xs font-bold cursor-pointer"
                >
                  Close
                </button>
              </div>
            )}

            {!loading && !error && quiz && quiz.alreadyAttempted && (
              <div className="py-6 text-center space-y-4">
                <div className="w-16 h-16 rounded-2xl mx-auto bg-emerald-100 dark:bg-lime-400/20 text-emerald-700 dark:text-lime-300 flex items-center justify-center">
                  <CheckCircle2 className="w-8 h-8" />
                </div>
                <div className="space-y-1">
                  <h3 className="text-lg font-extrabold text-slate-900 dark:text-white">
                    Already Completed Today!
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 max-w-sm mx-auto">
                    Daily Mixed-PDF Quiz allows 1 attempt per user per day.
                    {quiz.existingAttempt
                      ? ` Your score today: ${quiz.existingAttempt.score}/${quiz.existingAttempt.totalQuestions} (${quiz.existingAttempt.timeTakenSeconds}s).`
                      : ''}
                  </p>
                  <p className="text-[11px] text-amber-600 dark:text-amber-300 font-semibold pt-1">
                    Come back after 12:00 Midnight for tomorrow&apos;s fresh Gemini quiz!
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  className="px-5 py-2.5 rounded-xl bg-indigo-600 dark:bg-cyan-500 text-white dark:text-slate-950 text-xs font-bold cursor-pointer"
                >
                  View Daily Leaderboard
                </button>
              </div>
            )}

            {!loading && !error && quiz && !quiz.alreadyAttempted && !isFinished && currentQ && (
              <div className="space-y-5">
                {/* Progress & Timer */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs font-semibold text-slate-500 dark:text-slate-300">
                    <span>
                      Question {currentIndex + 1} of {questions.length}
                    </span>
                    <div className="flex items-center gap-3">
                      <span className="inline-flex items-center gap-1 font-mono text-slate-600 dark:text-slate-300">
                        <Clock className="w-3.5 h-3.5" />
                        <span>{elapsedSeconds}s</span>
                      </span>
                      <span className="text-indigo-600 dark:text-cyan-400 font-bold">
                        Answered: {Object.keys(answersMap).length}/{questions.length}
                      </span>
                    </div>
                  </div>
                  <div className="h-2 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-indigo-600 to-emerald-500 dark:from-cyan-400 dark:to-lime-400 rounded-full transition-all duration-300"
                      style={{ width: `${((currentIndex + 1) / questions.length) * 100}%` }}
                    />
                  </div>
                </div>

                {/* Source PDF Badge */}
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-50 dark:bg-cyan-500/15 border border-indigo-200 dark:border-cyan-400/30 text-[11px] font-bold text-indigo-700 dark:text-cyan-300">
                  <FileText className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate max-w-[260px] sm:max-w-md">
                    Analyzed from: {currentQ.sourceResourceTitle}
                  </span>
                </div>

                <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white leading-snug">
                  {currentQ.question}
                </h3>

                <div className="space-y-2.5">
                  {currentQ.options.map((opt, idx) => {
                    const isSelected = selectedOption === idx;
                    const style = isSelected
                      ? 'bg-indigo-50 dark:bg-cyan-500/15 border-indigo-600 dark:border-cyan-400 text-indigo-950 dark:text-white font-semibold ring-2 ring-indigo-500/25 dark:ring-cyan-400/30'
                      : 'bg-white/95 dark:bg-[#090D16] border-slate-200 dark:border-white/10 hover:border-indigo-400 dark:hover:border-cyan-400/60 text-slate-800 dark:text-[#F8FAFC]';

                    return (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => handleSelectOption(idx)}
                        className={`w-full text-left px-4 py-3 rounded-xl border text-sm transition flex items-center justify-between gap-3 cursor-pointer ${style}`}
                      >
                        <div className="flex items-center space-x-3">
                          <span
                            className={`w-6 h-6 rounded-lg text-xs font-bold flex items-center justify-center shrink-0 ${
                              isSelected
                                ? 'bg-indigo-600 text-white dark:bg-cyan-400 dark:text-slate-950'
                                : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200'
                            }`}
                          >
                            {String.fromCharCode(65 + idx)}
                          </span>
                          <span>{opt}</span>
                        </div>
                        {isSelected && (
                          <CheckCircle2 className="w-5 h-5 text-indigo-600 dark:text-cyan-400 shrink-0" />
                        )}
                      </button>
                    );
                  })}
                </div>

                <div className="flex items-center justify-between gap-2 pt-2">
                  <button
                    type="button"
                    onClick={handlePrevious}
                    disabled={currentIndex === 0}
                    className="min-h-[44px] inline-flex items-center space-x-1.5 px-4 py-2 rounded-xl border border-slate-200 dark:border-white/15 text-xs sm:text-sm font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-white/10 disabled:opacity-40 transition cursor-pointer"
                  >
                    <ArrowLeft className="w-4 h-4" />
                    <span>Previous</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleNext}
                    className="min-h-[44px] inline-flex items-center space-x-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-emerald-600 text-white text-xs sm:text-sm font-bold shadow-md transition cursor-pointer"
                  >
                    <span>
                      {currentIndex + 1 < questions.length
                        ? hasAnswered
                          ? 'Next Question'
                          : 'Skip / Next'
                        : 'Finish & Post to Daily Board'}
                    </span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}

            {!loading && !error && quiz && isFinished && (
              <div className="py-4 space-y-5">
                <div className="text-center space-y-3">
                  <div className="w-16 h-16 rounded-2xl mx-auto bg-gradient-to-br from-amber-400 to-orange-500 text-slate-950 flex items-center justify-center shadow-lg">
                    <Trophy className="w-8 h-8" />
                  </div>
                  <div className="space-y-1">
                    <div className="text-3xl font-extrabold">
                      {score} / {questions.length}
                    </div>
                    <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300">
                      {submitting
                        ? 'Posting your score to today’s Daily Leaderboard...'
                        : `Completed in ${elapsedSeconds}s! Your rank is live on today's midnight-reset leaderboard.`}
                    </p>
                  </div>
                </div>

                {/* Full Answer & Solution Review */}
                <div className="space-y-2.5 text-left">
                  <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Answer Key &amp; Solutions
                  </h4>
                  {questions.map((q, idx) => {
                    const chosen = answersMap[idx];
                    const isCorrect = chosen === q.correctIndex;
                    return (
                      <div
                        key={idx}
                        className={`rounded-2xl border p-3.5 space-y-1.5 ${
                          isCorrect
                            ? 'border-emerald-300 dark:border-emerald-500/40 bg-emerald-50/70 dark:bg-emerald-950/30'
                            : 'border-rose-300 dark:border-rose-500/40 bg-rose-50/70 dark:bg-rose-950/30'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 text-xs font-extrabold">
                          <span>Question {idx + 1}</span>
                          <span className={isCorrect ? 'text-emerald-700 dark:text-emerald-300' : 'text-rose-700 dark:text-rose-300'}>
                            {isCorrect ? '✓ Correct' : chosen === undefined ? '✕ Skipped' : '✕ Wrong'}
                          </span>
                        </div>
                        <p className="text-xs font-semibold text-slate-900 dark:text-white">{q.question}</p>
                        {!isCorrect && chosen !== undefined && (
                          <p className="text-[11px] text-rose-700 dark:text-rose-300 font-semibold">
                            Your Answer: {q.options[chosen]}
                          </p>
                        )}
                        <p className="text-[11px] text-emerald-700 dark:text-emerald-300 font-bold">
                          Correct Answer: {q.options[q.correctIndex]}
                        </p>
                        <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed">
                          {q.explanation}
                        </p>
                      </div>
                    );
                  })}
                </div>

                <div className="flex justify-center">
                  <button
                    type="button"
                    onClick={onClose}
                    className="px-5 py-2.5 rounded-xl bg-indigo-600 dark:bg-cyan-500 text-white dark:text-slate-950 text-xs font-bold cursor-pointer"
                  >
                    View Daily Leaderboard
                  </button>
                </div>
              </div>
            )}
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>,
    document.body
  );
};
