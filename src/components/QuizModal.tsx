import React, { useState, useEffect } from 'react';
import {
  X,
  Zap,
  CheckCircle2,
  XCircle,
  ArrowRight,
  Trophy,
  Sparkles,
  RotateCcw,
  AlertCircle,
  BookOpen,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { ResourceDoc, GeneratedQuizData, QuizScoreResult } from '../types.js';
import { generateResourceQuiz, submitQuizScore } from '../services/api.js';

interface QuizModalProps {
  resource: ResourceDoc | null;
  onClose: () => void;
  onOpenLeaderboard?: () => void;
}

export const QuizModal: React.FC<QuizModalProps> = ({
  resource,
  onClose,
  onOpenLeaderboard,
}) => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [quiz, setQuiz] = useState<GeneratedQuizData | null>(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [isFinished, setIsFinished] = useState(false);
  const [scoreResult, setScoreResult] = useState<QuizScoreResult | null>(null);
  const [scoreMessage, setScoreMessage] = useState<string>('');

  useEffect(() => {
    if (!resource) return;

    let cancelled = false;
    setLoading(true);
    setError(null);
    setQuiz(null);
    setCurrentIndex(0);
    setSelectedOption(null);
    setScore(0);
    setIsFinished(false);
    setScoreResult(null);
    setScoreMessage('');

    generateResourceQuiz(resource._id)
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
  }, [resource]);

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
  const hasAnswered = selectedOption !== null;

  const handleSelectOption = (idx: number) => {
    if (hasAnswered || !currentQ) return;
    setSelectedOption(idx);
    if (idx === currentQ.correctIndex) {
      setScore((prev) => prev + 1);
    }
  };

  const handleNext = async () => {
    if (!quiz) return;
    if (currentIndex + 1 < questions.length) {
      setCurrentIndex((prev) => prev + 1);
      setSelectedOption(null);
      return;
    }

    setIsFinished(true);
    try {
      const res = await submitQuizScore({
        resourceId: resource._id,
        score,
        totalQuestions: questions.length,
      });
      setScoreResult(res.data);
      setScoreMessage(res.message);
    } catch {
      setScoreMessage('Quiz completed!');
    }
  };

  const handleRetry = () => {
    setCurrentIndex(0);
    setSelectedOption(null);
    setScore(0);
    setIsFinished(false);
    setScoreResult(null);
    setScoreMessage('');
  };

  const percentage = questions.length > 0 ? Math.round((score / questions.length) * 100) : 0;

  return (
    <div
      id="quiz-modal-backdrop"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm overflow-y-auto"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96 }}
        className="cyber-beam relative bg-white/95 dark:bg-slate-950/90 backdrop-blur-xl rounded-3xl shadow-2xl border border-sky-100 dark:border-white/15 max-w-2xl w-full overflow-hidden my-6"
      >
        {/* Header */}
        <div className="bg-gradient-to-r from-indigo-600 via-violet-600 to-purple-600 px-6 py-5 text-white flex items-start justify-between gap-4">
          <div className="space-y-1 min-w-0">
            <div className="flex items-center space-x-2 text-xs font-bold uppercase tracking-wider text-indigo-100">
              <Zap className="w-4 h-4 text-amber-300 fill-amber-300" />
              <span>5-Min AI Exam Quiz</span>
              {resource.subjectCode && (
                <span className="px-2 py-0.5 rounded bg-white/15 text-white font-mono">
                  {resource.subjectCode}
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
            className="p-2 rounded-xl bg-white/15 hover:bg-white/25 text-white transition shrink-0"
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
                <h3 className="text-base font-bold text-slate-900">Quiz Generation Failed</h3>
                <p className="text-xs text-slate-500 max-w-md mx-auto">{error}</p>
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
                <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
                  <span>
                    Question {currentIndex + 1} of {questions.length}
                  </span>
                  <span className="text-indigo-600">Score: {score}</span>
                </div>
                <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-indigo-600 to-violet-600 rounded-full transition-all duration-300"
                    style={{ width: `${((currentIndex + 1) / questions.length) * 100}%` }}
                  />
                </div>
              </div>

              {/* Question */}
              <h3 className="text-base sm:text-lg font-bold text-slate-900 leading-snug">
                {currentQ.question}
              </h3>

              {/* Options */}
              <div className="space-y-2.5">
                {currentQ.options.map((opt, idx) => {
                  const isSelected = selectedOption === idx;
                  const isCorrect = idx === currentQ.correctIndex;

                  let style =
                    'bg-white/95 dark:bg-[#090D16] border-slate-200 dark:border-white/10 hover:border-indigo-400 dark:hover:border-cyan-400/60 hover:ring-2 hover:ring-indigo-500/15 dark:hover:ring-cyan-400/20 hover:bg-indigo-50/40 dark:hover:bg-[#131C2E] text-slate-800 dark:text-[#F8FAFC]';
                  if (hasAnswered) {
                    if (isCorrect) {
                      style =
                        'bg-emerald-50 dark:bg-emerald-500/20 border-emerald-400 text-emerald-900 dark:text-emerald-200 font-semibold ring-2 ring-emerald-400/25';
                    } else if (isSelected) {
                      style =
                        'bg-rose-50 dark:bg-rose-500/20 border-rose-400 text-rose-900 dark:text-rose-200';
                    } else {
                      style =
                        'bg-slate-50 dark:bg-[#090D16]/60 border-slate-200 dark:border-white/5 text-slate-400 dark:text-slate-500 opacity-75';
                    }
                  }

                  return (
                    <button
                      key={idx}
                      onClick={() => handleSelectOption(idx)}
                      disabled={hasAnswered}
                      className={`w-full text-left px-4 py-3 rounded-xl border text-sm transition flex items-center justify-between gap-3 ${style}`}
                    >
                      <div className="flex items-center space-x-3">
                        <span className="w-6 h-6 rounded-lg bg-slate-100 text-slate-700 text-xs font-bold flex items-center justify-center shrink-0">
                          {String.fromCharCode(65 + idx)}
                        </span>
                        <span>{opt}</span>
                      </div>
                      {hasAnswered && isCorrect && (
                        <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                      )}
                      {hasAnswered && isSelected && !isCorrect && (
                        <XCircle className="w-5 h-5 text-rose-600 shrink-0" />
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Instant Explanation */}
              <AnimatePresence>
                {hasAnswered && (
                  <motion.div
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="p-4 rounded-2xl bg-indigo-50/80 border border-indigo-200/80 space-y-1.5"
                  >
                    <div className="flex items-center space-x-1.5 text-xs font-bold text-indigo-800">
                      <BookOpen className="w-3.5 h-3.5" />
                      <span>Exam Explanation</span>
                    </div>
                    <p className="text-xs text-slate-700 leading-relaxed">{currentQ.explanation}</p>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Next Button */}
              {hasAnswered && (
                <div className="flex justify-end pt-1">
                  <button
                    onClick={handleNext}
                    className="inline-flex items-center space-x-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-violet-600 to-fuchsia-600 dark:from-[#6D28D9] dark:to-[#7C3AED] hover:opacity-95 text-white text-xs sm:text-sm font-bold shadow-md transition cursor-pointer"
                  >
                    <span>
                      {currentIndex + 1 < questions.length ? 'Next Question' : 'Finish & Claim Points'}
                    </span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              )}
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
                <div className="text-3xl font-extrabold text-slate-900">
                  {score} / {questions.length}{' '}
                  <span className="text-lg font-bold text-indigo-600">({percentage}%)</span>
                </div>
                <p className="text-xs sm:text-sm text-slate-600 max-w-md mx-auto">
                  {scoreMessage || 'Great practice session!'}
                </p>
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
