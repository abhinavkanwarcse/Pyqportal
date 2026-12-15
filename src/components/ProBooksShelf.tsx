import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  BookOpen,
  Crown,
  Lock,
  Unlock,
  Sparkles,
  X,
  BookMarked,
  Clock,
} from 'lucide-react';

export interface ProBookItem {
  id: string;
  title: string;
  author: string;
  type: 'Reference E-Book' | 'Novel / Story';
  tag: string;
  readTime: string;
  coverGradient: string;
  summary: string;
  highlights: string[];
}

const PRO_BOOKS: ProBookItem[] = [
  {
    id: 'book-clrs',
    title: 'Algorithms Revision Companion (CLRS)',
    author: 'Cormen • Leiserson • Rivest',
    type: 'Reference E-Book',
    tag: 'CS201 • DSA',
    readTime: '45 min summary',
    coverGradient: 'from-indigo-600 to-blue-600',
    summary:
      'High-yield exam companion covering asymptotic recurrences, greedy proofs, dynamic programming optimal substructure, and shortest-path invariants.',
    highlights: [
      'Master Theorem 3 cases with exact boundary examples',
      'Dijkstra vs Bellman-Ford negative-edge comparison table',
      '0/1 Knapsack & Matrix Chain Multiplication DP recurrences',
    ],
  },
  {
    id: 'book-digital',
    title: 'Digital Logic & Architecture Handbook',
    author: 'Harris & Harris',
    type: 'Reference E-Book',
    tag: 'EC101 • ECE/CSE',
    readTime: '35 min summary',
    coverGradient: 'from-cyan-600 to-emerald-600',
    summary:
      'Complete solved handbook for K-Map minimization, combinational/sequential circuits, FSM state reduction, and pipelined datapath hazards.',
    highlights: [
      '4-variable K-Map with don’t-care (X) minimization rules',
      'JK, D, and T flip-flop excitation tables for counters',
      'RISC pipeline hazard forwarding & stall formulas',
    ],
  },
  {
    id: 'book-ml',
    title: 'Pattern Recognition & ML Formula Guide',
    author: 'Christopher Bishop',
    type: 'Reference E-Book',
    tag: 'DS302 • DSAI',
    readTime: '40 min summary',
    coverGradient: 'from-violet-600 to-fuchsia-600',
    summary:
      'Essential derivations for Bayesian decision theory, gradient descent, SVM dual Lagrangian, and bias-variance decomposition.',
    highlights: [
      'Bias-Variance tradeoff proof for MSE estimators',
      'Logistic Regression log-loss gradient derivation',
      'PCA eigenvalue covariance projection steps',
    ],
  },
  {
    id: 'novel-martian',
    title: 'The Martian',
    author: 'Andy Weir',
    type: 'Novel / Story',
    tag: 'Sci-Fi • Engineering',
    readTime: 'Novel Digest',
    coverGradient: 'from-amber-500 to-orange-600',
    summary:
      'Stranded on Mars after a dust storm, botanist and mechanical engineer Mark Watney uses applied physics, chemistry, and relentless problem-solving to survive.',
    highlights: [
      'Chapter 1–6: Hab survival, water synthesis from hydrazine, and potato farming',
      'Chapter 7–15: Pathfinder communication hack using ASCII hexadecimal signs',
      'Key Lesson: Break massive impossible problems into one solvable calculation at a time',
    ],
  },
  {
    id: 'novel-atomic',
    title: 'Atomic Habits',
    author: 'James Clear',
    type: 'Novel / Story',
    tag: 'Focus & Habits',
    readTime: 'Book Digest',
    coverGradient: 'from-emerald-500 to-lime-600',
    summary:
      'A practical framework for engineering students to build consistent daily study systems using 1% compounding improvements.',
    highlights: [
      'The 4 Laws: Make it Obvious, Attractive, Easy, and Satisfying',
      '2-Minute Rule to beat exam procrastination instantly',
      'Habit stacking: pair Pomodoro sprints right after morning coffee',
    ],
  },
  {
    id: 'novel-hailmary',
    title: 'Project Hail Mary',
    author: 'Andy Weir',
    type: 'Novel / Story',
    tag: 'Sci-Fi • Story',
    readTime: 'Novel Digest',
    coverGradient: 'from-sky-500 to-indigo-600',
    summary:
      'A lone science teacher wakes up light-years from Earth with amnesia and must solve an extinction-level astrophysics mystery through first-principles experiments.',
    highlights: [
      'Experimental method under extreme uncertainty',
      'Cross-species communication via musical frequency tables',
      'Celebrates curiosity, teamwork, and scientific grit',
    ],
  },
];

interface ProBooksShelfProps {
  isProSubscriber: boolean;
  onOpenProModal?: () => void;
}

export const ProBooksShelf: React.FC<ProBooksShelfProps> = ({
  isProSubscriber,
  onOpenProModal,
}) => {
  const [filter, setFilter] = useState<'All' | 'Reference E-Book' | 'Novel / Story'>('All');
  const [readingBook, setReadingBook] = useState<ProBookItem | null>(null);

  const visibleBooks =
    filter === 'All' ? PRO_BOOKS : PRO_BOOKS.filter((b) => b.type === filter);

  const handleOpenBook = (book: ProBookItem) => {
    if (!isProSubscriber) {
      onOpenProModal?.();
      return;
    }
    setReadingBook(book);
  };

  return (
    <div className="bg-white/95 dark:bg-slate-950/80 backdrop-blur-md rounded-2xl p-4 sm:p-6 border border-amber-200/80 dark:border-amber-400/25 shadow-sm space-y-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-amber-400 to-orange-500 text-slate-950 flex items-center justify-center shrink-0 shadow-xs">
            <BookMarked className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-[#F8FAFC]">
                Pro Library: Reference E-Books &amp; Story Novels
              </h2>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-amber-100 dark:bg-amber-400/20 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-400/40">
                <Crown className="w-2.5 h-2.5" />
                <span>{isProSubscriber ? 'PRO UNLOCKED' : 'PRO VAULT'}</span>
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-[#CBD5E1]">
              Curated university reference handbooks and inspiring sci-fi / productivity novels.
            </p>
          </div>
        </div>

        {/* Category Filter */}
        <div className="flex items-center overflow-x-auto no-scrollbar gap-1.5 pb-1">
          {(['All', 'Reference E-Book', 'Novel / Story'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setFilter(tab)}
              className={`shrink-0 px-3 py-1.5 rounded-full text-[11px] font-bold border transition cursor-pointer ${
                filter === tab
                  ? 'bg-slate-900 dark:bg-amber-400 text-white dark:text-slate-950 border-transparent'
                  : 'bg-slate-50 dark:bg-[#090D16] text-slate-600 dark:text-[#CBD5E1] border-slate-200 dark:border-[#334155]'
              }`}
            >
              {tab === 'All' ? 'All Books (6)' : tab === 'Reference E-Book' ? 'E-Books' : 'Novels & Stories'}
            </button>
          ))}
        </div>
      </div>

      {/* Books Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
        {visibleBooks.map((book) => (
          <div
            key={book.id}
            className="rounded-xl border border-slate-200/80 dark:border-white/10 bg-slate-50/70 dark:bg-[#090D16] p-3.5 flex flex-col justify-between gap-3 hover:border-amber-300 dark:hover:border-amber-400/40 transition"
          >
            <div className="flex items-start gap-3">
              <div
                className={`w-12 h-16 rounded-lg bg-gradient-to-br ${book.coverGradient} text-white flex flex-col items-center justify-center shrink-0 shadow-sm p-1 text-center`}
              >
                <BookOpen className="w-4 h-4 mb-0.5" />
                <span className="text-[8px] font-extrabold uppercase leading-tight">
                  {book.type === 'Novel / Story' ? 'NOVEL' : 'E-BOOK'}
                </span>
              </div>

              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex items-center justify-between gap-1">
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-indigo-50 dark:bg-cyan-500/15 text-indigo-700 dark:text-cyan-300 truncate">
                    {book.tag}
                  </span>
                  {isProSubscriber ? (
                    <Unlock className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                  ) : (
                    <Lock className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                  )}
                </div>
                <h3 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white line-clamp-2 leading-snug">
                  {book.title}
                </h3>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                  {book.author}
                </p>
              </div>
            </div>

            <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-200/70 dark:border-white/10">
              <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                <Clock className="w-3 h-3" />
                <span>{book.readTime}</span>
              </span>

              <button
                type="button"
                onClick={() => handleOpenBook(book)}
                className={`px-3 py-1.5 rounded-lg text-[11px] font-bold transition cursor-pointer ${
                  isProSubscriber
                    ? 'bg-indigo-600 dark:bg-cyan-500 text-white dark:text-slate-950 hover:opacity-95'
                    : 'bg-gradient-to-r from-amber-400 to-orange-400 text-slate-950 hover:brightness-105'
                }`}
              >
                {isProSubscriber ? 'Read Book' : 'Unlock Pro'}
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Built-in Pro Book Reader Modal */}
      <AnimatePresence>
        {readingBook && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-end md:items-center justify-center p-0 md:p-4 bg-slate-950/75 backdrop-blur-md"
            onClick={() => setReadingBook(null)}
          >
            <motion.div
              initial={{ opacity: 0, y: 44 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 36 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full md:max-w-lg rounded-t-3xl md:rounded-3xl bg-white/95 dark:bg-[#090D16]/95 backdrop-blur-xl border border-amber-200 dark:border-amber-400/35 shadow-2xl max-h-[88vh] overflow-y-auto text-slate-900 dark:text-[#F8FAFC] pb-[env(safe-area-inset-bottom)]"
            >
              <div className="sticky top-0 z-10 bg-white/95 dark:bg-[#090D16]/95 backdrop-blur-md px-5 py-4 border-b border-slate-100 dark:border-white/10 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <span className="text-[10px] font-extrabold uppercase tracking-wider text-amber-600 dark:text-amber-300">
                    {readingBook.type} • {readingBook.tag}
                  </span>
                  <h3 className="text-sm sm:text-base font-extrabold truncate">
                    {readingBook.title}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setReadingBook(null)}
                  aria-label="Close Reader"
                  className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-full text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/10 cursor-pointer shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-5 space-y-4">
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  {readingBook.summary}
                </p>

                <div className="rounded-2xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200/80 dark:border-white/10 p-4 space-y-2.5">
                  <div className="flex items-center gap-1.5 text-xs font-extrabold text-indigo-700 dark:text-cyan-300">
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Key Chapters &amp; Takeaways</span>
                  </div>
                  <ul className="space-y-2 text-xs text-slate-700 dark:text-slate-200">
                    {readingBook.highlights.map((h, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <span className="w-5 h-5 rounded-md bg-indigo-100 dark:bg-cyan-500/20 text-indigo-700 dark:text-cyan-300 font-bold text-[10px] flex items-center justify-center shrink-0 mt-0.5">
                          {i + 1}
                        </span>
                        <span>{h}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
