import React, { useState, useEffect } from 'react';
import {
  X,
  Zap,
  CheckCircle2,
  XCircle,
  ArrowLeft,
  ArrowRight,
  Trophy,
  Sparkles,
  RotateCcw,
  AlertCircle,
  BookOpen,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { ResourceDoc, GeneratedQuizData, QuizScoreResult, TopicBreakdownItem } from '../types.js';
import { generateResourceQuiz, submitQuizScore, saveQuizAttempt } from '../services/api.js';

interface QuizModalProps {
  resource: ResourceDoc | null;
  focusTopic?: string | null;
  onClose: () => void;
  onOpenLeaderboard?: () => void;
  onDrillWeakTopic?: (resource: ResourceDoc, topic: string) => void;
}

export const QuizModal: React.FC<QuizModalProps> = ({
  resource,
  focusTopic,
  onClose,
  onOpenLeaderboard,
  onDrillWeakTopic,
}) => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [quiz, setQuiz] = useState<GeneratedQuizData | null>(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [answersMap, setAnswersMap] = useState<Record<number, number>>({});
  const [score, setScore] = useState(0);
  const [isFinished, setIsFinished] = useState(false);
  const [scoreResult, setScoreResult] = useState<QuizScoreResult | null>(null);
  const [scoreMessage, setScoreMessage] = useState<string>('');
  const [topicBreakdown, setTopicBreakdown] = useState<TopicBreakdownItem[]>([]);
  const [weakTopics, setWeakTopics] = useState<string[]>([]);
  const [activeFocusTopic, setActiveFocusTopic] = useState<string | null>(focusTopic || null);

  useEffect(() => {
    setActiveFocusTopic(focusTopic || null);
  }, [focusTopic, resource]);

  useEffect(() => {
    if (!resource) return;

    let cancelled = false;
    setLoading(true);
    setError(null);
    setQuiz(null);
    setCurrentIndex(0);
    setSelectedOption(null);
    setAnswersMap({});
    setScore(0);
    setIsFinished(false);
    setScoreResult(null);
    setScoreMessage('');
    setTopicBreakdown([]);
    setWeakTopics([]);

    generateResourceQuiz(resource._id, activeFocusTopic || undefined)
      .then(({ data }) => {
        if (!cancelled) {
          setQuiz(data);
        }
      })
      .catch((err: any) => {
        if (!cancelled) {
          setError(err.message || 'Unable to generate quiz right now.');
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [resource, activeFocusTopic]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    if (resource) {
      window.addEventListener('keydown', onKeyDown);
    }
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [resource, onClose]);

  if (!resource) return null;

  const questions = quiz?.questions || [];
  const currentQ = questions[currentIndex];
  const activeSelected = answersMap[currentIndex] ?? null;
  const hasAnswered = activeSelected !== null;

  const handleSelectOption = (idx: number) => {
    if (!currentQ) return;
    setSelectedOption(idx);
    setAnswersMap((prev) => {
      const next = { ...prev, [currentIndex]: idx };
      const nextScore = questions.reduce(
        (acc, q, qIdx) => (next[qIdx] === q.correctIndex ? acc + 1 : acc),
        0
      );
      setScore(nextScore);
      return next;
    });
  };

  const handlePrevious = () => {
    if (currentIndex > 0) {
      const prevIdx = currentIndex - 1;
      setCurrentIndex(prevIdx);
      setSelectedOption(answersMap[prevIdx] ?? null);
    }
  };

  const handleNext = async () => {
    if (!quiz) return;
    if (currentIndex + 1 < questions.length) {
      const nextIdx = currentIndex + 1;
      setCurrentIndex(nextIdx);
      setSelectedOption(answersMap[nextIdx] ?? null);
      return;
    }

    // Build topic-wise accuracy breakdown
    const topicMap = new Map<string, { correct: number; total: number }>();
    questions.forEach((q, idx) => {
      const topicName =
        (q.topic && q.topic.trim()) ||
        activeFocusTopic ||
        resource.subjectCode ||
        resource.branch ||
        'Core Concepts';
      const entry = topicMap.get(topicName) || { correct: 0, total: 0 };
      entry.total += 1;
      const chosen = idx === currentIndex ? selectedOption : answersMap[idx];
      if (chosen === q.correctIndex) {
        entry.correct += 1;
      }
      topicMap.set(topicName, entry);
    });

    const breakdown: TopicBreakdownItem[] = Array.from(topicMap.entries()).map(([topic, stats]) => ({
      topic,
      correct: stats.correct,
      total: stats.total,
      accuracy: stats.total > 0 ? Math.round((stats.correct / stats.total) * 100) : 0,
    }));
    const weak = breakdown.filter((b) => (b.accuracy ?? 0) < 70).map((b) => b.topic);
    setTopicBreakdown(breakdown);
    setWeakTopics(weak);

    setIsFinished(true);
    try {
      const [res] = await Promise.all([
        submitQuizScore({
          resourceId: resource._id,
          score,
          totalQuestions: questions.length,
        }),
        saveQuizAttempt({
          resourceId: resource._id,
          resourceTitle: resource.title,
          subject: resource.subjectCode || resource.branch,
          score,
          totalQuestions: questions.length,
          weakTopics: weak,
          topicBreakdown: breakdown,
        }).catch(() => null),
      ]);
      setScoreResult(res.data);
      setScoreMessage(res.message);
      window.dispatchEvent(new Event('academia-streak-updated'));
    } catch {
      setScoreMessage('Quiz completed!');
    }
  };

  const handleRetry = () => {
    setCurrentIndex(0);
    setSelectedOption(null);
    setAnswersMap({});
    setScore(0);
    setIsFinished(false);
    setScoreResult(null);
    setScoreMessage('');
    setTopicBreakdown([]);
    setWeakTopics([]);
  };

  const handleDrillTopic = (topic: string) => {
    if (onDrillWeakTopic) {
      onDrillWeakTopic(resource, topic);
      return;
    }
    setActiveFocusTopic(topic);
  };

  const percentage = questions.length > 0 ? Math.round((score / questions.length) * 100) : 0;

  return (
    <div
      id="quiz-modal-backdrop"
      className="fixed inset-0 z-50 flex items-end md:items-center justify-center p-0 md:p-4 bg-slate-950/70 backdrop-blur-sm overflow-y-auto"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.98, y: 44 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.98, y: 36 }}
        className="cyber-beam relative bg-white/95 dark:bg-slate-950/90 backdrop-blur-xl rounded-t-3xl md:rounded-3xl shadow-2xl border border-sky-100 dark:border-white/15 max-w-2xl w-full overflow-hidden my-0 md:my-6 max-h-[88vh] overflow-y-auto pb-[env(safe-area-inset-bottom)]"
      >
        {/* Header */}
        <div className="sticky top-0 z-10 bg-gradient-to-r from-indigo-600 via-violet-600 to-purple-600 px-6 py-4 text-white flex items-start justify-between gap-4">
          <div className="space-y-1 min-w-0">
            <div className="flex items-center flex-wrap gap-2 text-xs font-bold uppercase tracking-wider text-indigo-100">
              <Zap className="w-4 h-4 text-amber-300 fill-amber-300" />
              <span>5-Min AI Exam Quiz</span>
              {resource.subjectCode && (
                <span className="px-2 py-0.5 rounded bg-white/15 text-white font-mono">
                  {resource.subjectCode}
                </span>
              )}
              {activeFocusTopic && (
                <span className="px-2 py-0.5 rounded bg-lime-400/25 text-lime-200 border border-lime-300/30 normal-case font-semibold">
                  Focus: {activeFocusTopic}
                </span>
              )}
            </div>
            <h2 className="text-base sm:text-lg font-bold leading-snug line-clamp-2">
              {resource.title}
            </h2>
          </div>

          <button
            id="quiz-modal-close-btn"
            onClick={onClose}
            className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl bg-white/15 hover:bg-white/25 text-white transition shrink-0 cursor-pointer"
            aria-label="Close quiz modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6">
          {/* Loading Skeleton */}
          {loading && (
            <div className="space-y-5 py-2 animate-pulse">
              <div className="flex items-center space-x-2 text-xs font-semibold text-indigo-600">
                <Sparkles className="w-4 h-4 animate-spin" />
                <span>Gemini is extracting concepts & crafting 5 exam MCQs...</span>
              </div>
              <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden" />
              <div className="space-y-2">
                <div className="h-5 bg-slate-200 rounded-lg w-5/6" />
                <div className="h-5 bg-slate-200 rounded-lg w-2/3" />
              </div>
              <div className="space-y-3 pt-2">
                {[1, 2, 3, 4].map((n) => (
                  <div key={n} className="h-12 bg-slate-100 rounded-xl border border-slate-200/70" />
                ))}
              </div>
            </div>
          )}

          {/* Error State */}
          {!loading && error && (
            <div className="py-8 text-center space-y-4">
              <div className="w-12 h-12 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center mx-auto">
                <AlertCircle className="w-6 h-6" />
              </div>
              <div className="space-y-1">
                <h3 className="text-base font-bold text-slate-900 dark:text-white">Quiz Generation Failed</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">{error}</p>
              </div>
              <button
                onClick={onClose}
                className="px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 transition"
              >
                Close
              </button>
            </div>
          )}

          {/* Active Question Flow */}
          {!loading && !error && quiz && !isFinished && currentQ && (
            <div className="space-y-5">
              {/* Progress Bar */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs font-semibold text-slate-500 dark:text-slate-300">
                  <span>
                    Question {currentIndex + 1} of {questions.length}
                  </span>
                  <span className="text-indigo-600 dark:text-cyan-400">
                    Answered: {Object.keys(answersMap).length}/{questions.length}
                  </span>
                </div>
                <div className="h-2 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-indigo-600 to-violet-600 dark:from-cyan-400 dark:to-lime-400 rounded-full transition-all duration-300"
                    style={{ width: `${((currentIndex + 1) / questions.length) * 100}%` }}
                  />
                </div>
              </div>

              {/* Question */}
              <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white leading-snug">
                {currentQ.question}
              </h3>

              {/* Options */}
              <div className="space-y-2.5">
                {currentQ.options.map((opt, idx) => {
                  const isSelected = activeSelected === idx;
                  const style = isSelected
                    ? 'bg-indigo-50 dark:bg-cyan-500/15 border-indigo-600 dark:border-cyan-400 text-indigo-950 dark:text-white font-semibold ring-2 ring-indigo-500/25 dark:ring-cyan-400/30'
                    : 'bg-white/95 dark:bg-[#090D16] border-slate-200 dark:border-white/10 hover:border-indigo-400 dark:hover:border-cyan-400/60 hover:bg-indigo-50/40 dark:hover:bg-[#131C2E] text-slate-800 dark:text-[#F8FAFC]';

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

              {/* Previous / Skip & Next Navigation */}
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
                  className="min-h-[44px] inline-flex items-center space-x-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-violet-600 to-fuchsia-600 dark:from-[#6D28D9] dark:to-[#7C3AED] hover:opacity-95 text-white text-xs sm:text-sm font-bold shadow-md transition cursor-pointer"
                >
                  <span>
                    {currentIndex + 1 < questions.length
                      ? hasAnswered
                        ? 'Next Question'
                        : 'Skip / Next'
                      : 'Finish & Claim Points'}
                  </span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {/* Final Score Summary */}
          {!loading && !error && quiz && isFinished && (
            <div className="py-4 text-center space-y-6">
              <motion.div
                initial={{ scale: 0.6, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ type: 'spring', stiffness: 260, damping: 18 }}
                className={`w-20 h-20 rounded-3xl mx-auto flex items-center justify-center shadow-lg ${
                  percentage >= 80
                    ? 'bg-gradient-to-br from-amber-400 to-orange-500 text-white'
                    : 'bg-indigo-50 text-indigo-600 border border-indigo-200'
                }`}
              >
                <Trophy className="w-10 h-10" />
              </motion.div>

              <div className="space-y-1.5">
                <div className="text-3xl font-extrabold text-slate-900 dark:text-white">
                  {score} / {questions.length}{' '}
                  <span className="text-lg font-bold text-indigo-600 dark:text-cyan-400">({percentage}%)</span>
                </div>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 max-w-md mx-auto">
                  {scoreMessage || 'Great practice session!'}
                </p>
              </div>

              {/* Performance & Weak-Topic Breakdown Card */}
              {topicBreakdown.length > 0 && (
                <div className="text-left rounded-2xl border border-slate-200/80 dark:border-white/10 bg-slate-50/90 dark:bg-slate-900/70 p-4 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-extrabold uppercase tracking-wider text-slate-700 dark:text-slate-200">
                      Topic-Wise Accuracy Breakdown
                    </span>
                    <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                      {weakTopics.length > 0
                        ? `${weakTopics.length} weak topic${weakTopics.length > 1 ? 's' : ''} detected`
                        : 'All topics strong'}
                    </span>
                  </div>
                  <div className="space-y-2.5">
                    {topicBreakdown.map((item) => {
                      const accuracy =
                        item.accuracy ??
                        (item.total > 0 ? Math.round((item.correct / item.total) * 100) : 0);
                      const isWeak = accuracy < 70;
                      return (
                        <div key={item.topic} className="space-y-1">
                          <div className="flex items-center justify-between text-xs gap-2">
                            <span className="font-semibold text-slate-800 dark:text-slate-100 truncate">
                              {item.topic}
                            </span>
                            <div className="flex items-center gap-2 shrink-0">
                              <span
                                className={`font-bold ${
                                  isWeak
                                    ? 'text-rose-600 dark:text-rose-400'
                                    : 'text-emerald-600 dark:text-lime-400'
                                }`}
                              >
                                {item.correct}/{item.total} ({accuracy}%)
                              </span>
                              {isWeak && (
                                <button
                                  type="button"
                                  onClick={() => handleDrillTopic(item.topic)}
                                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-700 dark:bg-cyan-500 dark:hover:bg-cyan-400 text-white dark:text-slate-950 text-[11px] font-bold transition cursor-pointer"
                                >
                                  <Sparkles className="w-3 h-3" />
                                  <span>Drill Weak Topic with Gemini</span>
                                </button>
                              )}
                            </div>
                          </div>
                          <div className="h-2 w-full rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                            <div
                              className={`h-full rounded-full transition-all duration-500 ${
                                isWeak
                                  ? 'bg-gradient-to-r from-rose-500 to-amber-500'
                                  : 'bg-gradient-to-r from-emerald-500 to-lime-400'
                              }`}
                              style={{ width: `${Math.max(accuracy, 6)}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Full Answer Key & Explanations at End */}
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

              {/* Points Earned Animation */}
              {scoreResult && scoreResult.pointsAwarded > 0 && (
                <motion.div
                  initial={{ opacity: 0, y: 12, scale: 0.9 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  transition={{ delay: 0.15, type: 'spring' }}
                  className="inline-flex items-center space-x-2 px-4 py-2 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm font-extrabold shadow-xs"
                >
                  <Sparkles className="w-4 h-4 text-emerald-600" />
                  <span>+{scoreResult.pointsAwarded} Points Earned!</span>
                  <span className="text-xs font-semibold text-emerald-600">
                    (Total: {scoreResult.totalPoints} pts)
                  </span>
                </motion.div>
              )}

              <div className="flex items-center justify-center gap-3 pt-2 flex-wrap">
                <button
                  onClick={handleRetry}
                  className="inline-flex items-center space-x-1.5 px-4 py-2.5 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-100 text-xs font-bold transition"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Retry Quiz</span>
                </button>

                {onOpenLeaderboard && (
                  <button
                    onClick={() => {
                      onClose();
                      onOpenLeaderboard();
                    }}
                    className="inline-flex items-center space-x-1.5 px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold shadow-xs transition"
                  >
                    <Trophy className="w-3.5 h-3.5" />
                    <span>View Leaderboard</span>
                  </button>
                )}

                <button
                  onClick={onClose}
                  className="px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold transition"
                >
                  Done
                </button>
              </div>
            </div>
          )}
        </div>
      </motion.div>
    </div>
  );
};
