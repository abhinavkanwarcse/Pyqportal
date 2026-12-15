import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Crown,
  Gamepad2,
  Trophy,
  ArrowRight,
  Sparkles,
  X,
  ChevronLeft,
  ChevronRight,
  BookOpen,
  Users,
  Camera,
} from 'lucide-react';

interface BannerSlide {
  id: string;
  badge: string;
  headline: string;
  subtext: string;
  ctaLabel: string;
  gradientClass: string;
  badgeClass: string;
  ctaClass: string;
  icon: React.FC<{ className?: string }>;
  action: 'browse' | 'games' | 'pro' | 'circles' | 'scanner';
}

const BANNER_SLIDES: BannerSlide[] = [
  {
    id: 'banner-exam-survival',
    badge: 'IIIT-NR • CSE • DSAI • ECE',
    headline: 'Stop Hunting 10 Groups for PYQs.',
    subtext:
      'Verified Past Papers, Gemini AI Quizzes, Exam Timetable & Offline Vault — all in one place.',
    ctaLabel: 'Explore Free PYQs',
    gradientClass:
      'from-[#090D16] via-indigo-950 to-cyan-950 border-cyan-400/35',
    badgeClass: 'bg-cyan-500/20 text-cyan-300 border-cyan-400/30',
    ctaClass: 'bg-[#84CC16] hover:bg-lime-400 text-slate-950',
    icon: BookOpen,
    action: 'browse',
  },
  {
    id: 'banner-brain-arena',
    badge: 'BRAIN ARENA • +15 PTS',
    headline: 'Win a 30-Sec Brain Game. Unlock Papers & +15 Pts.',
    subtext:
      'Beat Logic Gate Sprint or Math Rush to unlock locked PYQs and climb the Top 15 Leaderboard.',
    ctaLabel: 'Play & Unlock Now',
    gradientClass:
      'from-indigo-950 via-[#090D16] to-violet-950 border-indigo-400/35',
    badgeClass: 'bg-indigo-500/25 text-indigo-200 border-indigo-400/35',
    ctaClass: 'bg-[#22D3EE] hover:bg-cyan-300 text-slate-950',
    icon: Gamepad2,
    action: 'games',
  },
  {
    id: 'banner-pro-pass',
    badge: 'STUDENT PRO PASS',
    headline: 'Solved PYQ Books & Unlimited AI Drills — Just ₹49/mo.',
    subtext:
      'Unlock CLRS, Digital Logic & Novel Digests, solved End-Sem guides, and an Ad-Free portal (or ₹149/sem).',
    ctaLabel: 'Upgrade to Pro',
    gradientClass:
      'from-[#090D16] via-amber-950/80 to-slate-950 border-amber-400/40',
    badgeClass: 'bg-amber-400/20 text-amber-300 border-amber-400/35',
    ctaClass: 'bg-[#F59E0B] hover:bg-amber-400 text-slate-950',
    icon: Crown,
    action: 'pro',
  },
  {
    id: 'banner-study-circle',
    badge: 'STUDY CIRCLE & MENTORS',
    headline: 'Never Prep Alone Before Mid-Sems.',
    subtext:
      'Join your Branch & Sem Circle, drop PYQ & Quiz cards in 1-on-1 DMs, and book 1-on-1 senior mentors.',
    ctaLabel: 'Join Your Circle',
    gradientClass:
      'from-emerald-950 via-[#090D16] to-indigo-950 border-emerald-400/35',
    badgeClass: 'bg-emerald-500/20 text-emerald-300 border-emerald-400/30',
    ctaClass: 'bg-[#84CC16] hover:bg-lime-400 text-slate-950',
    icon: Users,
    action: 'circles',
  },
  {
    id: 'banner-scanner-planner',
    badge: 'SCANNER • PLANNER • OFFLINE',
    headline: 'Scan Notes. Track Habits. Study Offline.',
    subtext:
      'Turn notebook photos into crisp PDFs, track your syllabus & exam timetable, and read saved PYQs without Wi-Fi.',
    ctaLabel: 'Open Note Scanner',
    gradientClass:
      'from-slate-950 via-cyan-950/90 to-[#090D16] border-cyan-400/35',
    badgeClass: 'bg-cyan-500/20 text-cyan-200 border-cyan-400/30',
    ctaClass: 'bg-[#22D3EE] hover:bg-cyan-300 text-slate-950',
    icon: Camera,
    action: 'scanner',
  },
];

interface EducationalSponsorsStripProps {
  isProSubscriber?: boolean;
  bannerOnly?: boolean;
  permanent?: boolean;
  onOpenProModal?: () => void;
  onPlayGames?: () => void;
  onOpenLeaderboard?: () => void;
  onBrowsePyqs?: () => void;
  onOpenCircles?: () => void;
  onOpenScanner?: () => void;
}

export const EducationalSponsorsStrip: React.FC<EducationalSponsorsStripProps> = ({
  isProSubscriber = false,
  bannerOnly = false,
  permanent = false,
  onOpenProModal,
  onPlayGames,
  onOpenLeaderboard,
  onBrowsePyqs,
  onOpenCircles,
  onOpenScanner,
}) => {
  const [dismissed, setDismissed] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused || (!permanent && dismissed)) return;
    const id = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % BANNER_SLIDES.length);
    }, 4500);
    return () => window.clearInterval(id);
  }, [paused, dismissed, permanent]);

  if (!permanent && dismissed) return null;

  const slide = BANNER_SLIDES[activeIndex];
  const SlideIcon = slide.icon;

  const triggerSlideAction = (action: BannerSlide['action']) => {
    if (action === 'browse') onBrowsePyqs?.();
    else if (action === 'games') onPlayGames?.();
    else if (action === 'pro') onOpenProModal?.();
    else if (action === 'circles') onOpenCircles?.();
    else if (action === 'scanner') onOpenScanner?.();
  };

  return (
    <div className="space-y-4">
      {/* Rotating 5-Slide Feature Banner */}
      <div
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
        className={`relative overflow-hidden rounded-2xl sm:rounded-3xl p-5 sm:p-6 bg-gradient-to-r ${slide.gradientClass} border text-white shadow-xl transition-colors duration-300`}
      >
        <AnimatePresence mode="wait">
          <motion.div
            key={slide.id}
            initial={{ opacity: 0, x: -44 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 44 }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
            className="flex flex-col md:flex-row md:items-center justify-between gap-4"
          >
            <div className="flex items-start gap-3.5 min-w-0">
              <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-2xl bg-white/10 border border-white/15 flex items-center justify-center shrink-0">
                <SlideIcon className="w-5 h-5 sm:w-6 sm:h-6 text-[#84CC16]" />
              </div>
              <div className="space-y-1 min-w-0">
                <span
                  className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider border ${slide.badgeClass}`}
                >
                  {slide.badge}
                </span>
                <h3 className="text-base sm:text-xl font-extrabold tracking-tight leading-snug">
                  {slide.headline}
                </h3>
                <p className="text-xs sm:text-sm text-slate-300 max-w-2xl">
                  {slide.subtext}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => triggerSlideAction(slide.action)}
                className={`inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-extrabold shadow-lg transition cursor-pointer ${slide.ctaClass}`}
              >
                <span>{slide.ctaLabel}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              {!permanent && (
                <button
                  type="button"
                  onClick={() => setDismissed(true)}
                  aria-label="Dismiss banner"
                  className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-slate-300 hover:text-white transition cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          </motion.div>
        </AnimatePresence>

        {/* Carousel Controls & Dots */}
        <div className="mt-4 pt-3 border-t border-white/10 flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            {BANNER_SLIDES.map((s, idx) => (
              <button
                key={s.id}
                type="button"
                onClick={() => setActiveIndex(idx)}
                aria-label={`Show banner ${idx + 1}`}
                className={`h-1.5 rounded-full transition-all cursor-pointer ${
                  idx === activeIndex ? 'w-6 bg-[#84CC16]' : 'w-2 bg-white/25 hover:bg-white/45'
                }`}
              />
            ))}
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() =>
                setActiveIndex((prev) => (prev - 1 + BANNER_SLIDES.length) % BANNER_SLIDES.length)
              }
              aria-label="Previous banner"
              className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white cursor-pointer"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setActiveIndex((prev) => (prev + 1) % BANNER_SLIDES.length)}
              aria-label="Next banner"
              className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white cursor-pointer"
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* 3 Quick-Action Spotlight Cards: Subscription, Brain Games, Leaderboard */}
      {!bannerOnly && (
      <div className="rounded-2xl sm:rounded-3xl p-4 sm:p-5 bg-white/95 dark:bg-slate-950/85 border border-slate-200/80 dark:border-white/10 shadow-sm space-y-3.5">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl bg-indigo-50 dark:bg-cyan-500/15 text-indigo-600 dark:text-cyan-300 flex items-center justify-center shrink-0">
            <Sparkles className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-xs sm:text-sm font-extrabold text-slate-900 dark:text-white">
              Level Up Your Exam Prep
            </h3>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Unlock Pro Vault books, play Brain Games for points, and climb the IIIT-NR Leaderboard
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {/* 1. Pro Subscription */}
          <div className="rounded-2xl p-4 bg-gradient-to-br from-amber-500/15 via-orange-500/10 to-transparent border border-amber-300/60 dark:border-amber-400/30 flex flex-col justify-between gap-3">
            <div className="space-y-1.5">
              <span className="inline-flex items-center gap-1 text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 dark:bg-amber-400/20 dark:text-amber-300">
                <Crown className="w-3 h-3" />
                <span>{isProSubscriber ? 'PRO ACTIVE' : 'PRO SUBSCRIPTION'}</span>
              </span>
              <h4 className="text-xs sm:text-sm font-extrabold text-slate-900 dark:text-white">
                AcademiaPYQ Pro Pass (₹49/mo)
              </h4>
              <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed">
                Unlock all solved PYQ solution books, curated reference guides, novels &amp; unlimited AI mock drills.
              </p>
            </div>

            <button
              type="button"
              onClick={onOpenProModal}
              className="w-full inline-flex items-center justify-between px-3 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-[11px] font-extrabold transition cursor-pointer"
            >
              <span>{isProSubscriber ? 'Manage Pro Pass' : 'Upgrade to Pro'}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* 2. Play Brain Games */}
          <div className="rounded-2xl p-4 bg-gradient-to-br from-indigo-500/15 via-cyan-500/10 to-transparent border border-indigo-200/80 dark:border-cyan-400/30 flex flex-col justify-between gap-3">
            <div className="space-y-1.5">
              <span className="inline-flex items-center gap-1 text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-700 dark:bg-cyan-500/20 dark:text-cyan-300">
                <Gamepad2 className="w-3 h-3" />
                <span>BRAIN ARENA</span>
              </span>
              <h4 className="text-xs sm:text-sm font-extrabold text-slate-900 dark:text-white">
                Play Brain Games &amp; Unlock PYQs
              </h4>
              <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed">
                Win Logic Gate Sprint or Math Rush to unlock locked papers and earn +15 points.
              </p>
            </div>

            <button
              type="button"
              onClick={onPlayGames}
              className="w-full inline-flex items-center justify-between px-3 py-2 rounded-xl bg-indigo-600 dark:bg-cyan-500 hover:opacity-95 text-white dark:text-slate-950 text-[11px] font-extrabold transition cursor-pointer"
            >
              <span>Play to Unlock</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* 3. Leaderboard */}
          <div className="rounded-2xl p-4 bg-gradient-to-br from-emerald-500/15 via-lime-500/10 to-transparent border border-emerald-200/80 dark:border-lime-400/30 flex flex-col justify-between gap-3">
            <div className="space-y-1.5">
              <span className="inline-flex items-center gap-1 text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 dark:bg-lime-400/20 dark:text-lime-300">
                <Trophy className="w-3 h-3" />
                <span>CAMPUS RANKS</span>
              </span>
              <h4 className="text-xs sm:text-sm font-extrabold text-slate-900 dark:text-white">
                IIIT-NR Top 15 Leaderboard
              </h4>
              <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed">
                Compete across CSE, DSAI &amp; ECE by uploading notes, winning Brain Games, and acing AI quizzes.
              </p>
            </div>

            <button
              type="button"
              onClick={onOpenLeaderboard}
              className="w-full inline-flex items-center justify-between px-3 py-2 rounded-xl bg-[#84CC16] hover:bg-lime-400 text-slate-950 text-[11px] font-extrabold transition cursor-pointer"
            >
              <span>View Leaderboard</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
      )}
    </div>
  );
};

export default EducationalSponsorsStrip;
