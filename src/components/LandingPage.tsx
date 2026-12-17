import React, { useRef, useState, useEffect } from 'react';
import { flushSync } from 'react-dom';
import {
  motion,
  AnimatePresence,
  useMotionValue,
  useSpring,
  useTransform,
  useScroll,
  useVelocity,
  useInView,
  useReducedMotion,
} from 'framer-motion';
import {
  BookOpen,
  ArrowRight,
  Sparkles,
  FolderOpen,
  Zap,
  CheckCircle2,
  FileText,
  Trophy,
  Award,
  ShieldCheck,
  XCircle,
  Search,
  Timer,
  Moon,
  Sun,
  ChevronDown,
  HelpCircle,
  Image as ImageIcon,
  Smartphone,
} from 'lucide-react';
import {
  WallpaperGalleryModal,
  WALLPAPER_PRESETS,
  WallpaperTarget,
  BoyCustomizerState,
  StylePreset,
} from './WallpaperGalleryModal.js';
import { EducationalSponsorsStrip } from './EducationalSponsorsStrip.js';

interface LandingPageProps {
  onGetStarted: () => void;
}

type BranchKey = 'CSE' | 'DSAI' | 'ECE';
type ThemeMode = 'day' | 'exam';

const BRANCH_FILES: Record<BranchKey, { file: string; tag: string; query: string }> = {
  CSE: { file: 'CS201 End-Sem Solved.pdf', tag: 'Algorithms • Sem 3', query: 'CS201 End Sem' },
  DSAI: { file: 'DS302 Machine Learning.pdf', tag: 'Neural Nets • Sem 5', query: 'DS302 ML Notes' },
  ECE: { file: 'EC204 VLSI Design.pdf', tag: 'CMOS Logic • Sem 4', query: 'EC204 VLSI PYQ' },
};

const SUBJECTS_ROW_1 = [
  'Data Structures & Algorithms',
  'VLSI Design',
  'Linear Algebra',
  'Operating Systems',
];

const SUBJECTS_ROW_2 = [
  'Machine Learning',
  'Digital Logic',
  'Computer Networks',
  'Database Systems',
];

const HERO_HEADLINE_WORDS = [
  'Ace',
  'Every',
  'Semester',
  'Exam',
  'Without',
  'Hunting',
  'Across',
  'Drives.',
];

const FAQ_ITEMS = [
  {
    question: 'Is AcademiaPYQ free for students?',
    answer:
      'Yes! AcademiaPYQ is 100% free for all engineering students. You can browse, download solved PYQs, take 5-Min AI Quizzes, and climb the campus leaderboard without any paywall.',
    tag: 'Free Access',
  },
  {
    question: 'How are uploaded PYQs verified?',
    answer:
      'Uploaded papers and notes are tagged by branch, semester, and subject code, community-upvoted by peers, and moderated by student/faculty admins in the Admin Control Panel.',
    tag: 'Peer + Admin',
  },
  {
    question: 'Does the 5-Min AI Quiz work on my own uploaded PDFs?',
    answer:
      'Yes. Once you upload a PDF PYQ or lecture note, clicking "5-Min AI Quiz" extracts its text and uses Gemini 2.5 Flash to generate 5 exam-style MCQs with instant explanations.',
    tag: 'Gemini 2.5 Flash',
  },
  {
    question: 'How do I earn points on the Campus Leaderboard?',
    answer:
      'You earn +50 pts for each resource you upload, +2 pts every time a classmate upvotes your paper, and +10 pts when you score 80% or higher (4/5+) on an AI Quiz.',
    tag: '+50 / +10 / +2 Pts',
  },
];

const FLOATING_TOKENS = [
  { label: '∑', top: '14%', left: '2%', size: 'text-2xl', delay: 0, examOnly: false },
  { label: 'O(n log n)', top: '22%', left: '89%', size: 'text-xs', delay: 0.8, examOnly: false },
  { label: '⊕', top: '62%', left: '2.5%', size: 'text-xl', delay: 1.4, examOnly: false },
  { label: '{ }', top: '76%', left: '92%', size: 'text-base', delay: 0.4, examOnly: false },
  { label: '∫', top: '34%', left: '4%', size: 'text-xl', delay: 1.0, examOnly: true },
  { label: 'λ', top: '48%', left: '93%', size: 'text-lg', delay: 1.8, examOnly: true },
  { label: '∧ / ∨', top: '84%', left: '5%', size: 'text-xs', delay: 0.6, examOnly: true },
  { label: 'O(1)', top: '12%', left: '92%', size: 'text-xs', delay: 2.1, examOnly: true },
];

// 30 deterministic hero stars (first 16 shown on mobile, all 30 on >= sm)
const HERO_STARS = Array.from({ length: 30 }, (_, i) => {
  const colors = ['#ffffff', '#a3e635', '#e879f9'];
  return {
    id: i,
    left: `${(i * 37 + 7) % 96}%`,
    top: `${(i * 23 + 5) % 88}%`,
    size: i % 5 === 0 ? 3 : 2,
    color: colors[i % colors.length],
    duration: `${2.2 + ((i * 13) % 38) / 10}s`,
    delay: `${((i * 7) % 35) / 10}s`,
    mobileHidden: i >= 15,
  };
});

// 18 deterministic Day Mode dust/bokeh particles (first 9 shown on mobile, all 18 on >= sm)
const HERO_DUST_PARTICLES = Array.from({ length: 18 }, (_, i) => ({
  id: i,
  left: `${(i * 29 + 18) % 88}%`,
  top: `${(i * 19 + 12) % 82}%`,
  size: i % 3 === 0 ? 5 : i % 2 === 0 ? 4 : 3,
  duration: `${7 + (i % 5) * 1.4}s`,
  delay: `${((i * 9) % 40) / 10}s`,
  mobileHidden: i >= 9,
}));

// Hand-drawn Day Mode notebook doodles scattered in empty hero side areas
const DAY_NOTEBOOK_DOODLES = [
  { id: 'sigma', kind: 'text', label: '∑', top: '13%', left: '2.5%', rotate: -8, color: 'graphite', delay: '0s', mobileShow: false },
  { id: 'integral', kind: 'text', label: '∫', top: '36%', left: '3.5%', rotate: 6, color: 'lime', delay: '0.7s', mobileShow: true },
  { id: 'lambda', kind: 'text', label: 'λ', top: '52%', left: '93.5%', rotate: -6, color: 'graphite', delay: '1.3s', mobileShow: false },
  { id: 'bigo', kind: 'text', label: 'O(n log n)', top: '16%', left: '89%', rotate: 5, color: 'magenta', delay: '0.4s', mobileShow: false },
  { id: 'matrix', kind: 'matrix', top: '72%', left: '2%', rotate: -5, color: 'graphite', delay: '1.1s', mobileShow: false },
  { id: 'gate', kind: 'gate', top: '66%', left: '92.5%', rotate: 7, color: 'graphite', delay: '1.6s', mobileShow: false },
  { id: 'circuit', kind: 'circuit', top: '86%', left: '5%', rotate: -4, color: 'graphite', delay: '0.9s', mobileShow: false },
  { id: 'tree', kind: 'tree', top: '34%', left: '92.5%', rotate: -6, color: 'graphite', delay: '1.9s', mobileShow: true },
  { id: 'star', kind: 'star', top: '84%', left: '91%', rotate: 10, color: 'lime', delay: '0.3s', mobileShow: true },
] as const;

/**
 * Reusable 3D Tilt & Spotlight Border Glow Wrapper
 */
interface NeonSpotlightCardProps {
  children: React.ReactNode;
  className?: string;
  id?: string;
  isExamMode?: boolean;
}

const NeonSpotlightCard: React.FC<NeonSpotlightCardProps> = ({
  children,
  className = '',
  id,
  isExamMode = false,
}) => {
  const cardRef = useRef<HTMLDivElement>(null);
  const [mousePos, setMousePos] = useState({ x: 0, y: 0, active: false });

  const tiltX = useMotionValue(0);
  const tiltY = useMotionValue(0);
  const smoothTiltX = useSpring(tiltX, { stiffness: 220, damping: 22 });
  const smoothTiltY = useSpring(tiltY, { stiffness: 220, damping: 22 });

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = cardRef.current?.getBoundingClientRect();
    if (!rect) return;
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    setMousePos({ x, y, active: true });

    const nx = (x / rect.width) * 2 - 1;
    const ny = (y / rect.height) * 2 - 1;
    tiltX.set(-ny * 3.5);
    tiltY.set(nx * 3.5);
  };

  const handleMouseLeave = () => {
    setMousePos((prev) => ({ ...prev, active: false }));
    tiltX.set(0);
    tiltY.set(0);
  };

  return (
    <motion.div
      id={id}
      ref={cardRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      whileHover={{ y: -6 }}
      transition={{ type: 'spring', stiffness: 260, damping: 20 }}
      style={{
        rotateX: smoothTiltX,
        rotateY: smoothTiltY,
        transformPerspective: 900,
        boxShadow: !isExamMode ? 'var(--card-shadow)' : undefined,
      }}
      className={`relative rounded-2xl p-[1.5px] transition-shadow duration-300 ${
        isExamMode ? 'bg-white/[0.06]' : 'bg-[rgba(20,30,10,0.06)]'
      } ${className}`}
    >
      {/* Cursor-Tracking Radial Neon Lime & Neon Fuchsia Border Glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 rounded-2xl transition-opacity duration-300"
        style={{
          opacity: mousePos.active ? 1 : 0,
          background: isExamMode
            ? `radial-gradient(280px circle at ${mousePos.x}px ${mousePos.y}px, rgba(163, 230, 53, 0.85), rgba(232, 121, 249, 0.55) 45%, transparent 75%)`
            : `radial-gradient(280px circle at ${mousePos.x}px ${mousePos.y}px, rgba(101, 163, 13, 0.45), rgba(192, 38, 211, 0.3) 45%, transparent 75%)`,
        }}
      />

      {/* Inner Card Surface */}
      <div
        className={`relative h-full w-full rounded-[15px] p-3.5 sm:p-7 flex flex-col justify-between gap-3 sm:gap-6 ${
          isExamMode
            ? 'bg-[#141828]/80 backdrop-blur-xl text-[#e8eaf6]'
            : 'bg-white text-[#14171f]'
        }`}
      >
        {children}
      </div>
    </motion.div>
  );
};

/**
 * Rolling Number Counter for Stage 3 XP & Rank
 */
const RollingNumber: React.FC<{
  from: number;
  to: number;
  prefix?: string;
  suffix?: string;
  formatComma?: boolean;
}> = ({ from, to, prefix = '', suffix = '', formatComma = false }) => {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, amount: 0.4 });
  const [display, setDisplay] = useState(from);

  useEffect(() => {
    if (!inView) return;
    const duration = 1100;
    const start = performance.now();
    let frameId = 0;

    const tick = (now: number) => {
      const elapsed = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - elapsed, 3);
      const current = Math.round(from + (to - from) * eased);
      setDisplay(current);
      if (elapsed < 1) {
        frameId = requestAnimationFrame(tick);
      }
    };

    frameId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frameId);
  }, [inView, from, to]);

  const formatted = formatComma ? display.toLocaleString() : String(display);
  return (
    <span ref={ref}>
      {prefix}
      {formatted}
      {suffix}
    </span>
  );
};

export const LandingPage: React.FC<LandingPageProps> = ({ onGetStarted }) => {
  const [activeBranch, setActiveBranch] = useState<BranchKey>('CSE');
  const [selectedQuizOption, setSelectedQuizOption] = useState<'wrong' | 'right' | null>(null);
  const [themeMode, setThemeMode] = useState<ThemeMode>(() => {
    try {
      const saved = localStorage.getItem('academia_theme_mode');
      return saved === 'exam' ? 'exam' : 'day';
    } catch {
      return 'day';
    }
  });
  const [showLateTooltip, setShowLateTooltip] = useState(false);
  const [deskHovered, setDeskHovered] = useState(false);
  const [hoveredNav, setHoveredNav] = useState<string | null>(null);
  const [typedQuery, setTypedQuery] = useState('');
  const [quizSeconds, setQuizSeconds] = useState(300);
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);
  const [mobileJourneyTab, setMobileJourneyTab] = useState<'branches' | 'ai-quiz' | 'leaderboard'>('branches');
  const [showAllFaqs, setShowAllFaqs] = useState<boolean>(false);
  const [isHeroInView, setIsHeroInView] = useState(true);
  const [isWallpaperGalleryOpen, setIsWallpaperGalleryOpen] = useState(false);
  const [wallpaperGalleryTarget, setWallpaperGalleryTarget] = useState<WallpaperTarget>('boy');
  const [pageWallpaper, setPageWallpaper] = useState<string>(() => {
    try {
      return localStorage.getItem('academia_landing_page_wallpaper') || 'cozy-room';
    } catch {
      return 'cozy-room';
    }
  });
  const [boyWallpaper, setBoyWallpaper] = useState<string>(() => {
    try {
      return localStorage.getItem('academia_landing_boy_wallpaper') || 'cozy-room';
    } catch {
      return 'cozy-room';
    }
  });
  const [customWallpaperUrl, setCustomWallpaperUrl] = useState<string | null>(() => {
    try {
      return localStorage.getItem('academia_landing_custom_wallpaper');
    } catch {
      return null;
    }
  });
  const [wallpaperBlur, setWallpaperBlur] = useState<number>(() => {
    try {
      const val = Number(localStorage.getItem('academia_landing_wallpaper_blur'));
      return Number.isFinite(val) ? Math.min(10, Math.max(0, val)) : 0;
    } catch {
      return 0;
    }
  });
  const [wallpaperBrightness, setWallpaperBrightness] = useState<number>(() => {
    try {
      const val = Number(localStorage.getItem('academia_landing_wallpaper_brightness'));
      return Number.isFinite(val) && val >= 40 ? Math.min(110, val) : 100;
    } catch {
      return 100;
    }
  });
  const [boyStyle, setBoyStyle] = useState<BoyCustomizerState>(() => {
    try {
      const raw = localStorage.getItem('academia_boy_customizer');
      if (raw) return JSON.parse(raw);
    } catch {
      // ignore
    }
    return { hoodieColor: '#18181B', headphoneColor: '#D946EF', drinkType: 'tea' };
  });
  const [stylePreset, setStylePreset] = useState<StylePreset>(() => {
    try {
      const saved = localStorage.getItem('academia_landing_style_preset');
      return saved === 'cyber' || saved === 'lofi' ? saved : 'minimal';
    } catch {
      return 'minimal';
    }
  });

  const handleSelectPageWallpaper = (id: string) => {
    setPageWallpaper(id);
    try {
      localStorage.setItem('academia_landing_page_wallpaper', id);
    } catch {
      // ignore storage errors
    }
  };

  const handleSelectBoyWallpaper = (id: string) => {
    setBoyWallpaper(id);
    try {
      localStorage.setItem('academia_landing_boy_wallpaper', id);
    } catch {
      // ignore storage errors
    }
  };

  const handleUploadCustomWallpaper = (dataUrl: string, target: 'page' | 'boy') => {
    setCustomWallpaperUrl(dataUrl);
    try {
      localStorage.setItem('academia_landing_custom_wallpaper', dataUrl);
    } catch {
      // ignore quota errors
    }
    if (target === 'page') {
      handleSelectPageWallpaper('custom');
    } else {
      handleSelectBoyWallpaper('custom');
    }
  };

  const handleChangeBlur = (val: number) => {
    setWallpaperBlur(val);
    try {
      localStorage.setItem('academia_landing_wallpaper_blur', String(val));
    } catch {
      // ignore
    }
  };

  const handleChangeBrightness = (val: number) => {
    setWallpaperBrightness(val);
    try {
      localStorage.setItem('academia_landing_wallpaper_brightness', String(val));
    } catch {
      // ignore
    }
  };

  const handleChangeBoyStyle = (next: BoyCustomizerState) => {
    setBoyStyle(next);
    try {
      localStorage.setItem('academia_boy_customizer', JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  const handleChangeStylePreset = (preset: StylePreset) => {
    setStylePreset(preset);
    try {
      localStorage.setItem('academia_landing_style_preset', preset);
    } catch {
      // ignore
    }
  };

  const availableWallpapers = customWallpaperUrl
    ? [
        ...WALLPAPER_PRESETS,
        {
          id: 'custom',
          name: 'My Uploaded Photo',
          tag: 'Custom Upload',
          imageUrl: customWallpaperUrl,
          isDarkScene: true,
        },
      ]
    : WALLPAPER_PRESETS;

  const activePageWallpaper =
    availableWallpapers.find((w) => w.id === pageWallpaper) || availableWallpapers[0];
  const activeBoyWallpaper =
    availableWallpapers.find((w) => w.id === boyWallpaper) || availableWallpapers[0];

  const shouldReduceMotion = useReducedMotion();
  const isExamMode = themeMode === 'exam';
  const isDeskReady = isExamMode || deskHovered;

  const heroCardPresetClass =
    stylePreset === 'cyber'
      ? isExamMode
        ? 'bg-[#090d1a]/88 border-cyan-400/45 shadow-[0_0_28px_rgba(34,211,238,0.22)]'
        : 'bg-white/85 border-cyan-500/45 shadow-[0_12px_32px_-8px_rgba(6,182,212,0.25)]'
      : stylePreset === 'lofi'
      ? isExamMode
        ? 'bg-[#1c1614]/88 border-amber-400/35 shadow-[0_0_28px_rgba(251,191,36,0.16)]'
        : 'bg-[#fffbeb]/92 border-amber-200/80 shadow-[0_12px_32px_-8px_rgba(245,158,11,0.2)]'
      : isExamMode
      ? 'bg-[#0d0f1a]/78 border-white/15'
      : 'bg-white/88 border-white/70';

  const deskCardPresetClass =
    stylePreset === 'cyber'
      ? isExamMode
        ? 'bg-[#090d1a]/88 backdrop-blur-xl border-cyan-400/45 shadow-[0_0_28px_rgba(34,211,238,0.22)]'
        : 'bg-white/92 backdrop-blur-xl border-cyan-500/40 shadow-[0_12px_32px_-8px_rgba(6,182,212,0.22)]'
      : stylePreset === 'lofi'
      ? isExamMode
        ? 'bg-[#1c1614]/88 backdrop-blur-xl border-amber-400/35 shadow-[0_0_28px_rgba(251,191,36,0.16)]'
        : 'bg-[#fffbeb]/95 border-amber-200/80 shadow-[0_12px_32px_-8px_rgba(245,158,11,0.18)]'
      : isExamMode
      ? 'bg-[#141828]/80 backdrop-blur-xl border-white/[0.06] shadow-2xl shadow-black/50'
      : 'bg-white border-[rgba(20,30,10,0.06)]';

  // Sync data-theme on <html>
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', isExamMode ? 'exam' : 'day');
  }, [isExamMode]);

  // First-visit late-night tooltip (10 PM - 5 AM)
  useEffect(() => {
    try {
      const saved = localStorage.getItem('academia_theme_mode');
      const dismissed = sessionStorage.getItem('academia_late_tooltip_dismissed');
      const hour = new Date().getHours();
      if (!saved && !dismissed && (hour >= 22 || hour < 5)) {
        setShowLateTooltip(true);
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  // IntersectionObserver to pause star & glow animations when hero is off-screen
  const heroSectionRef = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = heroSectionRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        setIsHeroInView(entry.isIntersecting);
      },
      { threshold: 0.05 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Theme Toggle Handler with Circular View Transitions API Reveal
  const handleToggleTheme = (e: React.MouseEvent<HTMLButtonElement>) => {
    const nextMode: ThemeMode = isExamMode ? 'day' : 'exam';
    setShowLateTooltip(false);
    try {
      localStorage.setItem('academia_theme_mode', nextMode);
      sessionStorage.setItem('academia_late_tooltip_dismissed', '1');
    } catch {
      // ignore storage errors
    }

    const applyMode = () => {
      document.documentElement.setAttribute('data-theme', nextMode);
      setThemeMode(nextMode);
    };

    const rect = e.currentTarget.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const maxRadius = Math.hypot(
      Math.max(cx, window.innerWidth - cx),
      Math.max(cy, window.innerHeight - cy)
    );

    const startVT = (document as any).startViewTransition?.bind(document);

    if (shouldReduceMotion || !startVT) {
      applyMode();
      return;
    }

    document.documentElement.style.setProperty('--vt-x', `${cx}px`);
    document.documentElement.style.setProperty('--vt-y', `${cy}px`);
    document.documentElement.style.setProperty('--vt-r', `${maxRadius}px`);
    document.documentElement.setAttribute(
      'data-transitioning',
      nextMode === 'exam' ? 'to-exam' : 'to-day'
    );

    const transition = startVT(() => {
      flushSync(() => {
        applyMode();
      });
    });

    transition.finished.finally(() => {
      document.documentElement.removeAttribute('data-transitioning');
    });
  };

  // Global Page Scroll Progress Hairline & Scroll Velocity
  const { scrollY, scrollYProgress: pageScrollProgress } = useScroll();
  const topProgressScaleX = useSpring(pageScrollProgress, { stiffness: 160, damping: 24 });
  const scrollVelocity = useVelocity(scrollY);
  const velocityOffset = useTransform(scrollVelocity, [-1200, 0, 1200], [-18, 0, 18]);
  const smoothVelocityOffset = useSpring(velocityOffset, { stiffness: 120, damping: 20 });

  // Chalk Symbols Mouse Parallax (max 10px)
  const chalkMouseX = useMotionValue(0);
  const chalkMouseY = useMotionValue(0);
  const smoothChalkX = useSpring(chalkMouseX, { stiffness: 90, damping: 20 });
  const smoothChalkY = useSpring(chalkMouseY, { stiffness: 90, damping: 20 });
  const chalkOffsetX = useTransform(smoothChalkX, [-1, 1], [-10, 10]);
  const chalkOffsetY = useTransform(smoothChalkY, [-1, 1], [-10, 10]);
  const doodleOffsetX = useTransform(smoothChalkX, [-1, 1], [-8, 8]);
  const doodleOffsetY = useTransform(smoothChalkY, [-1, 1], [-8, 8]);

  const handlePageMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (shouldReduceMotion) return;
    const nx = (e.clientX / window.innerWidth) * 2 - 1;
    const ny = (e.clientY / window.innerHeight) * 2 - 1;
    chalkMouseX.set(Math.max(-1, Math.min(1, nx)));
    chalkMouseY.set(Math.max(-1, Math.min(1, ny)));
  };

  // Magnetic Enter Portal Button
  const magneticRef = useRef<HTMLButtonElement>(null);
  const magX = useMotionValue(0);
  const magY = useMotionValue(0);
  const smoothMagX = useSpring(magX, { stiffness: 250, damping: 18 });
  const smoothMagY = useSpring(magY, { stiffness: 250, damping: 18 });

  const handleMagneticMove = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (shouldReduceMotion) return;
    const rect = magneticRef.current?.getBoundingClientRect();
    if (!rect) return;
    const dx = e.clientX - (rect.left + rect.width / 2);
    const dy = e.clientY - (rect.top + rect.height / 2);
    magX.set(dx * 0.22);
    magY.set(dy * 0.22);
  };

  const handleMagneticLeave = () => {
    magX.set(0);
    magY.set(0);
  };

  // 3D Cursor Parallax for Student at Desk
  const deskRef = useRef<HTMLDivElement>(null);
  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);
  const springConfig = { stiffness: 140, damping: 18, mass: 0.6 };
  const smoothX = useSpring(mouseX, springConfig);
  const smoothY = useSpring(mouseY, springConfig);

  const headX = useTransform(smoothX, [-1, 1], [-10, 10]);
  const headY = useTransform(smoothY, [-1, 1], [-7, 7]);
  const headRotate = useTransform(smoothX, [-1, 1], [-3, 3]);

  const card1X = useTransform(smoothX, [-1, 1], [-16, 16]);
  const card1Y = useTransform(smoothY, [-1, 1], [-10, 10]);
  const card2X = useTransform(smoothX, [-1, 1], [14, -14]);
  const card2Y = useTransform(smoothY, [-1, 1], [-14, 14]);
  const card3X = useTransform(smoothX, [-1, 1], [-10, 10]);
  const card3Y = useTransform(smoothY, [-1, 1], [12, -12]);

  const handleDeskPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (shouldReduceMotion) return;
    const rect = deskRef.current?.getBoundingClientRect();
    if (!rect) return;
    const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;
    mouseX.set(Math.max(-1, Math.min(1, nx)));
    mouseY.set(Math.max(-1, Math.min(1, ny)));
  };

  const handleDeskPointerLeave = () => {
    mouseX.set(0);
    mouseY.set(0);
    setDeskHovered(false);
  };

  // Scroll-Linked 'Night-Before-Exam' Progress Track
  const journeyRef = useRef<HTMLElement>(null);
  const { scrollYProgress: journeyScroll } = useScroll({
    target: journeyRef,
    offset: ['start 80%', 'end 55%'],
  });
  const trackScaleX = useSpring(journeyScroll, { stiffness: 120, damping: 24 });

  // Stage 1 Live Search Bar Typing Simulation
  useEffect(() => {
    const target = BRANCH_FILES[activeBranch].query;
    let idx = 0;
    setTypedQuery('');
    const interval = setInterval(() => {
      idx += 1;
      setTypedQuery(target.slice(0, idx));
      if (idx >= target.length) {
        clearInterval(interval);
      }
    }, 55);
    return () => clearInterval(interval);
  }, [activeBranch]);

  // Stage 2 Live 5:00 Countdown Timer Pill
  useEffect(() => {
    const timer = setInterval(() => {
      setQuizSeconds((prev) => (prev <= 1 ? 300 : prev - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const formattedTimer = `${Math.floor(quizSeconds / 60)}:${String(quizSeconds % 60).padStart(2, '0')}`;

  return (
    <div
      onMouseMove={handlePageMouseMove}
      className={`relative min-h-screen w-full overflow-x-hidden flex flex-col antialiased theme-crossfade ${
        isExamMode
          ? 'text-[#e8eaf6] selection:bg-[#a3e635]/25 selection:text-[#e8eaf6]'
          : 'text-[#14171f] selection:bg-[#ecfccb] selection:text-[#14171f]'
      }`}
      style={{
        fontFamily: '"Instrument Sans", sans-serif',
        background: 'var(--bg-page)',
      }}
    >
      {/* Full-Page Fixed Room/Scene Wallpaper (Top to Bottom) */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
        style={activePageWallpaper.gradient ? { background: activePageWallpaper.gradient } : undefined}
      >
        {activePageWallpaper.imageUrl && (
          <img
            src={activePageWallpaper.imageUrl}
            alt=""
            loading="eager"
            decoding="async"
            className="w-full h-full object-cover object-center transition-all duration-500 scale-105"
            style={{
              filter: `blur(${wallpaperBlur}px) brightness(${
                isExamMode ? Math.round(wallpaperBrightness * 0.92) : wallpaperBrightness
              }%)`,
            }}
          />
        )}
        <div
          className="absolute inset-0 transition-colors duration-500"
          style={{
            background: isExamMode
              ? 'linear-gradient(180deg, rgba(13,15,26,0.22) 0%, rgba(13,15,26,0.32) 100%)'
              : 'linear-gradient(180deg, rgba(15,23,42,0.04) 0%, rgba(15,23,42,0.08) 100%)',
          }}
        />
      </div>
      {/* Marquee & Shimmer Keyframes */}
      <style>{`
        @keyframes marqueeLeft {
          0% { transform: translate3d(0, 0, 0); }
          100% { transform: translate3d(-50%, 0, 0); }
        }
        @keyframes marqueeRight {
          0% { transform: translate3d(-50%, 0, 0); }
          100% { transform: translate3d(0, 0, 0); }
        }
        @keyframes shimmerSweep {
          0% { transform: translateX(-140%) skewX(-20deg); }
          35%, 100% { transform: translateX(220%) skewX(-20deg); }
        }
        .marquee-track-left {
          display: flex;
          width: max-content;
          animation: marqueeLeft 28s linear infinite;
        }
        .marquee-track-right {
          display: flex;
          width: max-content;
          animation: marqueeRight 30s linear infinite;
        }
        .marquee-group:hover .marquee-track-left,
        .marquee-group:hover .marquee-track-right {
          animation-play-state: paused;
        }
        .shimmer-bar {
          animation: shimmerSweep 4.2s ease-in-out infinite;
        }
      `}</style>

      {/* Top 3px Fixed Scroll-Progress Hairline */}
      <motion.div
        aria-hidden="true"
        style={{
          scaleX: topProgressScaleX,
          transformOrigin: 'left',
          background: isExamMode
            ? 'linear-gradient(90deg, #a3e635 0%, #34d399 50%, #e879f9 100%)'
            : 'linear-gradient(90deg, #84CC16 0%, #10B981 50%, #D946EF 100%)',
        }}
        className="fixed top-0 left-0 right-0 h-[3px] z-50"
      />

      {/* Ambient Glows (only when no photo Page Wallpaper is active) */}
      {!activePageWallpaper.imageUrl && (!isExamMode ? (
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-x-0 top-0 h-[820px] overflow-hidden z-0 ${
            !isHeroInView ? 'day-paused' : ''
          }`}
        >
          {/* Warm Morning Sunlight from Top-Right */}
          <div
            className="absolute -top-24 -right-24 w-[640px] h-[640px] rounded-full"
            style={{
              background:
                'radial-gradient(circle, rgba(254, 243, 199, 0.92) 0%, rgba(254, 243, 199, 0.35) 38%, transparent 72%)',
            }}
          />

          {/* Faint Swaying Diagonal Light Rays (4-6% opacity) */}
          <div
            className="day-anim hidden sm:block absolute -top-28 right-8 w-52 h-[580px] blur-2xl"
            style={{
              background:
                'linear-gradient(180deg, rgba(254, 243, 199, 0.45) 0%, rgba(254, 243, 199, 0.06) 65%, transparent 100%)',
              opacity: 0.06,
              animation: shouldReduceMotion ? 'none' : 'sunbeamSway 14s ease-in-out infinite',
            }}
          />
          <div
            className="day-anim hidden sm:block absolute -top-20 right-44 w-36 h-[520px] blur-2xl"
            style={{
              background:
                'linear-gradient(180deg, rgba(253, 230, 138, 0.4) 0%, rgba(254, 243, 199, 0.04) 65%, transparent 100%)',
              opacity: 0.05,
              animation: shouldReduceMotion ? 'none' : 'sunbeamSway 18s ease-in-out 2.5s infinite',
            }}
          />

          {/* Pastel Aurora Blobs (richer behind illustration on right, calmer behind headline on left) */}
          <div
            className="day-anim absolute top-14 right-[6%] w-[420px] h-[360px] rounded-full blur-3xl opacity-45"
            style={{
              backgroundColor: '#d9f99d',
              animation: shouldReduceMotion ? 'none' : 'auroraDriftA 30s ease-in-out infinite',
            }}
          />
          <div
            className="day-anim absolute top-44 right-[20%] w-[360px] h-[320px] rounded-full blur-3xl opacity-40"
            style={{
              backgroundColor: '#a7f3d0',
              animation: shouldReduceMotion ? 'none' : 'auroraDriftB 34s ease-in-out 3s infinite',
            }}
          />
          <div
            className="day-anim hidden sm:block absolute top-8 right-[28%] w-[320px] h-[300px] rounded-full blur-3xl opacity-38"
            style={{
              backgroundColor: '#f5d0fe',
              animation: shouldReduceMotion ? 'none' : 'auroraDriftA 38s ease-in-out 6s infinite',
            }}
          />
          <div
            className="day-anim hidden sm:block absolute top-56 left-[4%] w-[300px] h-[260px] rounded-full blur-3xl opacity-35"
            style={{
              backgroundColor: '#fed7aa',
              animation: shouldReduceMotion ? 'none' : 'auroraDriftB 28s ease-in-out 2s infinite',
            }}
          />
        </div>
      ) : (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-[760px]"
          style={{
            background:
              'radial-gradient(ellipse 75% 60% at 50% 15%, rgba(21, 26, 51, 0.95) 0%, rgba(13, 15, 26, 0) 100%)',
          }}
        />
      ))}

      {/* Floating Study Tokens: Day Mode Hand-Drawn Notebook Doodles vs Exam Mode Chalk Symbols */}
      {isExamMode ? (
        <div aria-hidden="true" className="hidden xl:block pointer-events-none absolute inset-0 overflow-hidden z-0">
          {FLOATING_TOKENS.map((tok, i) => (
            <motion.div
              key={tok.label}
              style={{
                top: tok.top,
                left: tok.left,
                x: !shouldReduceMotion ? chalkOffsetX : 0,
                y: !shouldReduceMotion ? chalkOffsetY : smoothVelocityOffset,
                fontFamily: '"Spline Sans Mono", monospace',
              }}
              animate={
                shouldReduceMotion
                  ? undefined
                  : {
                      y: [0, i % 2 === 0 ? -10 : 10, 0],
                      rotate: [0, i % 2 === 0 ? 4 : -4, 0],
                    }
              }
              transition={{
                duration: 5.5 + i,
                repeat: Infinity,
                delay: tok.delay,
                ease: 'easeInOut',
              }}
              className={`absolute ${tok.size} font-semibold select-none px-3 py-1 rounded-full transition-colors text-[#e8eaf6]/25 border border-white/10 bg-white/[0.03] drop-shadow-[0_0_8px_rgba(163,230,53,0.22)]`}
            >
              {tok.label}
            </motion.div>
          ))}
        </div>
      ) : (
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-x-0 top-0 h-[820px] overflow-hidden z-0 ${
            !isHeroInView ? 'day-paused' : ''
          }`}
        >
          {DAY_NOTEBOOK_DOODLES.map((doodle, i) => {
            const colorClass =
              doodle.color === 'lime'
                ? 'text-[#65a30d]/25'
                : doodle.color === 'magenta'
                ? 'text-[#c026d3]/22'
                : 'text-[#5b6170]/12';
            const strokeColor =
              doodle.color === 'lime'
                ? 'rgba(101, 163, 13, 0.28)'
                : doodle.color === 'magenta'
                ? 'rgba(192, 38, 211, 0.24)'
                : 'rgba(91, 97, 112, 0.14)';

            return (
              <motion.div
                key={doodle.id}
                style={{
                  top: doodle.top,
                  left: doodle.left,
                  x: !shouldReduceMotion ? doodleOffsetX : 0,
                  y: !shouldReduceMotion ? doodleOffsetY : 0,
                  rotate: doodle.rotate,
                  fontFamily: '"Spline Sans Mono", monospace',
                }}
                className={`${doodle.mobileShow ? 'block opacity-75 sm:opacity-100' : 'hidden lg:block'} absolute select-none`}
              >
                <div
                  className={`day-anim ${colorClass}`}
                  style={{
                    animation: shouldReduceMotion
                      ? 'none'
                      : `doodleFloat ${5.2 + (i % 4)}s ease-in-out ${doodle.delay} infinite`,
                  }}
                >
                  {doodle.kind === 'text' && (
                    <span className="text-[15px] sm:text-[18px] font-semibold tracking-tight">
                      {doodle.label}
                    </span>
                  )}
                  {doodle.kind === 'matrix' && (
                    <svg width="46" height="36" viewBox="0 0 46 36" fill="none">
                      <path
                        d="M9 4 C5 4, 5 32, 9 32 M37 4 C41 4, 41 32, 37 32"
                        stroke={strokeColor}
                        strokeWidth="1.8"
                        strokeLinecap="round"
                      />
                      <text x="13" y="15" fontSize="10" fill={strokeColor} fontFamily="monospace">a b</text>
                      <text x="13" y="27" fontSize="10" fill={strokeColor} fontFamily="monospace">c d</text>
                    </svg>
                  )}
                  {doodle.kind === 'gate' && (
                    <svg width="46" height="28" viewBox="0 0 46 28" fill="none">
                      <path
                        d="M2 8 H12 M2 20 H12 M12 4 V24 H22 C31 24, 35 19, 35 14 C35 9, 31 4, 22 4 Z M35 14 H44"
                        stroke={strokeColor}
                        strokeWidth="1.7"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  )}
                  {doodle.kind === 'circuit' && (
                    <svg width="54" height="24" viewBox="0 0 54 24" fill="none">
                      <path
                        d="M2 12 H12 L15 5 L21 19 L27 5 L33 19 L36 12 H52"
                        stroke={strokeColor}
                        strokeWidth="1.6"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                      <circle cx="8" cy="12" r="2" fill={strokeColor} />
                      <circle cx="46" cy="12" r="2" fill={strokeColor} />
                    </svg>
                  )}
                  {doodle.kind === 'tree' && (
                    <svg width="44" height="38" viewBox="0 0 44 38" fill="none">
                      <circle cx="22" cy="7" r="4" stroke={strokeColor} strokeWidth="1.6" />
                      <circle cx="10" cy="28" r="4" stroke={strokeColor} strokeWidth="1.6" />
                      <circle cx="34" cy="28" r="4" stroke={strokeColor} strokeWidth="1.6" />
                      <path d="M19 10 L12 24 M25 10 L32 24" stroke={strokeColor} strokeWidth="1.5" strokeLinecap="round" />
                    </svg>
                  )}
                  {doodle.kind === 'star' && (
                    <svg width="26" height="26" viewBox="0 0 26 26" fill="none">
                      <path
                        d="M13 2 L15.5 9.5 L23 10.5 L17 15.5 L19 23 L13 18.8 L7 23 L9 15.5 L3 10.5 L10.5 9.5 Z"
                        stroke={strokeColor}
                        strokeWidth="1.6"
                        strokeLinejoin="round"
                      />
                    </svg>
                  )}
                </div>
              </motion.div>
            );
          })}
        </div>
      )}

      {/* 1. Floating Frosted Pill Navbar */}
      <header className="sticky top-2.5 sm:top-4 z-40 w-full px-2.5 sm:px-4 lg:px-8">
        <div
          className={`relative max-w-6xl mx-auto px-3 sm:px-6 h-12 sm:h-14 rounded-full backdrop-blur-xl flex items-center justify-between gap-1.5 sm:gap-2 overflow-hidden transition-colors duration-300 ${
            isExamMode
              ? 'bg-[#141828]/80 border border-white/[0.08] text-[#e8eaf6] shadow-sm'
              : 'bg-white/80 border border-[rgba(20,30,10,0.06)] text-[#14171f]'
          }`}
          style={!isExamMode ? { boxShadow: 'var(--card-shadow)' } : undefined}
        >
          {/* Moving Lime-to-Magenta Gradient Bottom Border */}
          <div aria-hidden="true" className="pointer-events-none absolute bottom-0 inset-x-0 h-[1.5px] overflow-hidden">
            {isExamMode ? (
              <div
                className={`w-[200%] h-full ${shouldReduceMotion ? '' : 'animate-[navBorderSlide_6s_linear_infinite]'}`}
                style={{
                  background:
                    'linear-gradient(90deg, #a3e635 0%, #34d399 25%, #e879f9 50%, #a3e635 75%, #34d399 100%)',
                }}
              />
            ) : (
              <div
                className="w-full h-full opacity-75"
                style={{
                  background: 'linear-gradient(90deg, #65a30d 0%, #059669 50%, #c026d3 100%)',
                }}
              />
            )}
          </div>

          <a href="#" className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <span
              className="inline-flex items-center justify-center w-7 h-7 sm:w-8 sm:h-8 rounded-full text-white shadow-sm"
              style={{ background: 'linear-gradient(135deg, #84CC16 0%, #D946EF 100%)' }}
            >
              <BookOpen className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            </span>
            <span
              className={`text-[14px] sm:text-[16px] font-semibold tracking-[-0.1px] ${
                isExamMode ? 'text-[#e8eaf6]' : 'text-[#18181B]'
              }`}
              style={{ fontFamily: '"Red Hat Text", sans-serif' }}
            >
              AcademiaPYQ
            </span>
          </a>

          <nav
            aria-label="Primary Navigation"
            onMouseLeave={() => setHoveredNav(null)}
            className="hidden md:flex items-center gap-5"
          >
            {[
              { id: 'exam-journey', label: 'Exam Journey' },
              { id: 'branches', label: 'Branches' },
              { id: 'ai-quiz', label: 'AI Quiz' },
              { id: 'leaderboard', label: 'Leaderboard' },
            ].map((item) => (
              <a
                key={item.id}
                href={`#${item.id}`}
                onMouseEnter={() => setHoveredNav(item.id)}
                className={`relative py-1.5 text-[14px] font-semibold transition-colors ${
                  isExamMode
                    ? 'text-[#8b90a8] hover:text-[#e8eaf6]'
                    : 'text-[#52525B] hover:text-[#18181B]'
                }`}
              >
                <span>{item.label}</span>
                {hoveredNav === item.id && (
                  <motion.span
                    layoutId="navHoverPill"
                    transition={{ type: 'spring', stiffness: 380, damping: 28 }}
                    className={`absolute left-0 right-0 -bottom-0.5 h-[3px] rounded-full ${
                      isExamMode ? 'bg-[#a3e635]' : 'bg-[#84CC16]'
                    }`}
                  />
                )}
              </a>
            ))}
          </nav>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {/* Compact Wallpaper Gallery Button (Page Wallpaper) */}
            <button
              type="button"
              onClick={() => {
                setWallpaperGalleryTarget('page');
                setIsWallpaperGalleryOpen(true);
              }}
              aria-label="Open Page Wallpaper Gallery"
              title="Change Page Wallpaper"
              className={`hidden sm:inline-flex p-2 rounded-full border transition cursor-pointer ${
                isExamMode
                  ? 'bg-white/[0.06] border-white/10 text-[#34d399] hover:bg-white/[0.12]'
                  : 'bg-[#F4F7F5] border-[#E4E4E7] text-[#3f6212] hover:text-[#18181B] hover:bg-white'
              }`}
            >
              <ImageIcon className="w-4 h-4" />
            </button>

            {/* Compact Navbar Icon-Only Theme Toggle */}
            <button
              type="button"
              onClick={handleToggleTheme}
              aria-label={isExamMode ? 'Switch to Day Mode' : 'Switch to Exam Mode'}
              title={isExamMode ? 'Switch to Day Mode' : 'Switch to Exam Mode'}
              className={`p-2 rounded-full border transition cursor-pointer ${
                isExamMode
                  ? 'bg-white/[0.06] border-white/10 text-[#a3e635] hover:bg-white/[0.12]'
                  : 'bg-[#F4F7F5] border-[#E4E4E7] text-[#52525B] hover:text-[#18181B] hover:bg-white'
              }`}
            >
              <AnimatePresence mode="wait" initial={false}>
                {isExamMode ? (
                  <motion.span
                    key="nav-moon"
                    initial={shouldReduceMotion ? false : { rotate: -90, opacity: 0 }}
                    animate={{ rotate: 0, opacity: 1 }}
                    exit={shouldReduceMotion ? undefined : { rotate: 90, opacity: 0 }}
                    transition={{ duration: 0.3 }}
                    className="block"
                  >
                    <Moon className="w-4 h-4" />
                  </motion.span>
                ) : (
                  <motion.span
                    key="nav-sun"
                    initial={shouldReduceMotion ? false : { rotate: 90, opacity: 0 }}
                    animate={{ rotate: 0, opacity: 1 }}
                    exit={shouldReduceMotion ? undefined : { rotate: -90, opacity: 0 }}
                    transition={{ duration: 0.3 }}
                    className="block"
                  >
                    <Sun className="w-4 h-4" />
                  </motion.span>
                )}
              </AnimatePresence>
            </button>

            {!(typeof window !== 'undefined' && Boolean((window as any).Capacitor)) && (
              <a
                href={
                  ((import.meta as any).env?.VITE_ANDROID_APK_URL as string) ||
                  'https://github.com/abhinavkanwarcse/Pyqportal/releases/latest/download/AcademiaPYQ.apk'
                }
                target="_blank"
                rel="noopener noreferrer"
                title="Download Android App (.apk)"
                className={`hidden sm:inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-[12px] font-semibold border transition ${
                  isExamMode
                    ? 'bg-[#22D3EE]/15 border-[#22D3EE]/40 text-[#22D3EE] hover:bg-[#22D3EE]/25'
                    : 'bg-indigo-50 border-indigo-200 text-indigo-700 hover:bg-indigo-100'
                }`}
              >
                <Smartphone className="w-3.5 h-3.5" />
                <span>Download APK</span>
              </a>
            )}

            <button
              type="button"
              onClick={onGetStarted}
              className={`hidden sm:inline-block shrink-0 px-3 sm:px-4 py-1.5 rounded-full text-[13px] sm:text-[14px] font-semibold transition-colors cursor-pointer ${
                isExamMode
                  ? 'text-[#8b90a8] hover:text-[#e8eaf6]'
                  : 'text-[#52525B] hover:text-[#18181B]'
              }`}
            >
              Sign In
            </button>

            <motion.button
              ref={magneticRef}
              type="button"
              onClick={onGetStarted}
              onMouseMove={handleMagneticMove}
              onMouseLeave={handleMagneticLeave}
              style={{ x: smoothMagX, y: smoothMagY }}
              whileTap={shouldReduceMotion ? undefined : { scale: 0.96 }}
              className={`relative overflow-hidden shrink-0 inline-flex items-center gap-1 px-3.5 sm:px-4 py-1.5 sm:py-2 rounded-full text-[#18181B] text-[12px] sm:text-[14px] font-semibold transition cursor-pointer ${
                isExamMode
                  ? 'bg-[#a3e635] shadow-[0_0_24px_rgba(163,230,53,0.45)] hover:brightness-105'
                  : 'bg-[#84CC16] shadow-md shadow-[#84CC16]/25 hover:brightness-105'
              }`}
            >
              <span
                aria-hidden="true"
                className="shimmer-bar pointer-events-none absolute inset-y-0 w-10 bg-white/45 blur-[2px]"
              />
              <span className="relative z-10">Enter Portal</span>
              <ArrowRight className="relative z-10 w-4 h-4" />
            </motion.button>
          </div>
        </div>
      </header>

      <main className="relative z-10 flex-1 flex flex-col">
        {/* 2. Split-Screen Hero Section (Interactive Student Study Desk over Full Room Wallpaper) */}
        <div className="relative w-full overflow-hidden">

          <section
            ref={heroSectionRef}
            className={`relative max-w-6xl mx-auto w-full px-4 py-8 sm:px-6 lg:px-8 sm:pt-12 sm:pb-8 flex flex-col lg:grid lg:grid-cols-12 gap-6 sm:gap-8 items-center ${
              !isHeroInView ? (isExamMode ? 'exam-paused' : 'day-paused') : ''
            }`}
          >
          {/* Hero Particles & Fairy Lights: Exam Mode Starfield + Fairy Lights vs Day Mode Morning Sunbeam Dust */}
          {isExamMode ? (
            <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
              {/* Twinkling Window Fairy Lights Strip */}
              <svg
                viewBox="0 0 1200 72"
                preserveAspectRatio="none"
                className="absolute top-0 inset-x-0 w-full h-14 sm:h-16 opacity-85"
              >
                <path
                  d="M0,14 Q200,52 400,18 T800,20 T1200,14"
                  fill="none"
                  stroke="rgba(253, 230, 138, 0.22)"
                  strokeWidth="1.5"
                />
                {[
                  { x: 65, y: 27, d: '0s', t: '2.8s' },
                  { x: 145, y: 36, d: '0.6s', t: '3.2s' },
                  { x: 230, y: 35, d: '1.1s', t: '2.6s' },
                  { x: 315, y: 27, d: '0.3s', t: '3.4s' },
                  { x: 405, y: 18, d: '1.4s', t: '2.9s' },
                  { x: 495, y: 12, d: '0.8s', t: '3.1s' },
                  { x: 585, y: 11, d: '0.2s', t: '2.7s' },
                  { x: 675, y: 14, d: '1.3s', t: '3.3s' },
                  { x: 765, y: 19, d: '0.5s', t: '2.8s' },
                  { x: 855, y: 27, d: '1.0s', t: '3.0s' },
                  { x: 945, y: 31, d: '0.4s', t: '2.5s' },
                  { x: 1035, y: 28, d: '1.5s', t: '3.2s' },
                  { x: 1125, y: 20, d: '0.7s', t: '2.9s' },
                ].map((bulb, i) => (
                  <g key={i}>
                    <circle
                      cx={bulb.x}
                      cy={bulb.y}
                      r="7"
                      fill="rgba(245, 158, 11, 0.28)"
                      className="exam-anim"
                      style={{
                        animation: shouldReduceMotion
                          ? 'none'
                          : `twinkleStar ${bulb.t} ease-in-out ${bulb.d} infinite`,
                      }}
                    />
                    <circle cx={bulb.x} cy={bulb.y} r="2.6" fill="#FDE68A" />
                  </g>
                ))}
              </svg>

              {/* Layer 4: Warm Desk Lamp Ambient Spill */}
              <div
                className="absolute right-[8%] top-[18%] w-72 h-72 rounded-full blur-3xl"
                style={{ background: 'radial-gradient(circle, rgba(245, 158, 11, 0.14) 0%, transparent 72%)' }}
              />

              {HERO_STARS.map((star) => (
                <span
                  key={star.id}
                  className={`exam-anim absolute rounded-full ${star.mobileHidden ? 'hidden sm:block' : ''}`}
                  style={{
                    left: star.left,
                    top: star.top,
                    width: star.size,
                    height: star.size,
                    backgroundColor: star.color,
                    animation: shouldReduceMotion
                      ? 'none'
                      : `twinkleStar ${star.duration} ease-in-out ${star.delay} infinite`,
                    willChange: 'transform, opacity',
                  }}
                />
              ))}

              {/* Shooting Star every ~10s */}
              {!shouldReduceMotion && (
                <span
                  className="exam-anim absolute top-6 left-[18%] w-24 h-[2px] rounded-full"
                  style={{
                    background: 'linear-gradient(90deg, rgba(255,255,255,0) 0%, #a3e635 60%, #ffffff 100%)',
                    animation: 'shootingStar 10s ease-in-out 2s infinite',
                    willChange: 'transform, opacity',
                  }}
                />
              )}
            </div>
          ) : (
            <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
              {HERO_DUST_PARTICLES.map((dust) => (
                <span
                  key={dust.id}
                  className={`day-anim absolute rounded-full bg-white/85 shadow-[0_0_8px_rgba(254,243,199,0.9)] ${
                    dust.mobileHidden ? 'hidden sm:block' : ''
                  }`}
                  style={{
                    left: dust.left,
                    top: dust.top,
                    width: dust.size,
                    height: dust.size,
                    animation: shouldReduceMotion
                      ? 'none'
                      : `dustFloat ${dust.duration} ease-in-out ${dust.delay} infinite`,
                    willChange: 'transform, opacity',
                  }}
                />
              ))}
            </div>
          )}

          {/* Left Side: Frosted Glass Hero Card over Room Wallpaper */}
          <div
            className={`relative z-10 lg:col-span-6 flex flex-col items-start text-left gap-5 sm:gap-6 rounded-2xl sm:rounded-3xl p-5 sm:p-7 backdrop-blur-md border shadow-2xl transition-colors duration-300 ${heroCardPresetClass}`}
          >
            <motion.h1
              initial="hidden"
              animate="visible"
              variants={{
                hidden: {},
                visible: { transition: { staggerChildren: shouldReduceMotion ? 0 : 0.05 } },
              }}
              className={`text-3xl sm:text-4xl lg:text-5xl leading-tight font-semibold tracking-[-0.5px] lg:tracking-[-0.75px] flex flex-wrap gap-x-2 gap-y-1 ${
                isExamMode ? 'text-[#e8eaf6]' : 'text-[#14171f]'
              }`}
              style={{ fontFamily: '"Red Hat Text", sans-serif' }}
            >
              {HERO_HEADLINE_WORDS.map((word, idx) => {
                const isExamWord = word === 'Exam';
                const isUnderlineWord = word === 'Across' || word === 'Drives.';
                return (
                  <span key={idx} className="overflow-hidden inline-block">
                    <motion.span
                      className="relative inline-block"
                      style={
                        isExamMode && isExamWord
                          ? {
                              color: '#a3e635',
                              textShadow: '0 0 22px rgba(163, 230, 53, 0.55)',
                            }
                          : undefined
                      }
                      variants={{
                        hidden: { y: shouldReduceMotion ? '0%' : '110%', opacity: shouldReduceMotion ? 1 : 0 },
                        visible: {
                          y: '0%',
                          opacity: 1,
                          transition: { duration: 0.45, ease: [0.22, 1, 0.36, 1] },
                        },
                      }}
                    >
                      {/* Hand-drawn lime highlighter stroke behind 'Exam' in Day Mode */}
                      {!isExamMode && isExamWord && (
                        <motion.span
                          aria-hidden="true"
                          initial={shouldReduceMotion ? { scaleX: 1 } : { scaleX: 0 }}
                          animate={{ scaleX: 1 }}
                          transition={{ duration: 0.6, delay: 0.35, ease: [0.22, 1, 0.36, 1] }}
                          style={{ transformOrigin: 'left' }}
                          className="absolute -inset-x-1 bottom-1 top-1.5 -z-10 rounded-md bg-[#d9f99d]/85 -rotate-1"
                        />
                      )}
                      <span className="relative z-10">{word}</span>
                      {/* Hand-drawn magenta pencil underline under 'Across Drives.' in Day Mode */}
                      {!isExamMode && isUnderlineWord && (
                        <svg
                          aria-hidden="true"
                          viewBox="0 0 100 10"
                          preserveAspectRatio="none"
                          className="absolute left-0 -bottom-1 w-full h-2 pointer-events-none"
                        >
                          <motion.path
                            d="M2 6 Q 28 2, 52 6 T 98 5"
                            fill="none"
                            stroke="#c026d3"
                            strokeWidth="2.4"
                            strokeLinecap="round"
                            initial={shouldReduceMotion ? { pathLength: 1 } : { pathLength: 0 }}
                            animate={{ pathLength: 1 }}
                            transition={{ duration: 0.55, delay: word === 'Across' ? 0.5 : 0.7, ease: 'easeOut' }}
                          />
                        </svg>
                      )}
                    </motion.span>
                  </span>
                );
              })}
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.32 }}
              className={`text-[14px] leading-[21px] max-w-xl text-pretty ${
                isExamMode ? 'text-[#8b90a8]' : 'text-[#5b6170]'
              }`}
            >
              Instant access to verified CSE, DSAI, and ECE question papers, handwritten notes,
              5-minute AI practice quizzes, and campus rankings.
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.42 }}
              className="w-full flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2.5 sm:gap-4 pt-1"
            >
              <motion.button
                type="button"
                onClick={onGetStarted}
                onHoverStart={() => setDeskHovered(true)}
                onHoverEnd={() => setDeskHovered(false)}
                whileHover={shouldReduceMotion ? undefined : { scale: 1.02 }}
                whileTap={shouldReduceMotion ? undefined : { scale: 0.98 }}
                className={`group relative overflow-hidden w-full sm:w-auto min-h-[48px] inline-flex items-center justify-center gap-2 px-5 py-3 sm:px-8 sm:py-3.5 rounded-full text-sm font-semibold transition cursor-pointer ${
                  isExamMode
                    ? 'bg-[#a3e635] text-[#18181B] shadow-[0_0_24px_rgba(163,230,53,0.45)] hover:shadow-[0_0_32px_rgba(163,230,53,0.65)]'
                    : 'text-white shadow-[0_10px_28px_-6px_rgba(101,163,13,0.45)] hover:brightness-105'
                }`}
                style={
                  !isExamMode
                    ? { background: 'linear-gradient(135deg, #84cc16 0%, #65a30d 100%)' }
                    : undefined
                }
              >
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-y-0 -left-16 w-12 bg-white/45 blur-[2px] -skew-x-20 transition-transform duration-700 group-hover:translate-x-[340px]"
                />
                <span className="relative z-10">Explore PYQ Archive</span>
                <FolderOpen className="relative z-10 w-4 h-4" />
              </motion.button>

              <a
                href="#ai-quiz"
                className={`group w-full sm:w-auto min-h-[48px] inline-flex items-center justify-center gap-2 px-4 py-3 sm:px-6 sm:py-3.5 rounded-full text-sm font-semibold transition ${
                  isExamMode
                    ? 'bg-transparent border border-[#e879f9] text-[#e8eaf6] shadow-[0_0_16px_rgba(232,121,249,0.22)] hover:shadow-[0_0_26px_rgba(232,121,249,0.5)] hover:bg-[#e879f9]/10'
                    : 'bg-white border border-[#c026d3] text-[#14171f] shadow-sm hover:bg-[#fae8ff]'
                }`}
              >
                <Zap
                  className={`w-4 h-4 ${
                    isExamMode
                      ? 'text-[#e879f9]'
                      : 'text-[#c026d3] group-hover:animate-[pencilWiggle_0.45s_ease-in-out]'
                  }`}
                />
                <span>Try 5-Min AI Quiz</span>
              </a>

              {!(typeof window !== 'undefined' && Boolean((window as any).Capacitor)) && (
                <a
                  href={
                    ((import.meta as any).env?.VITE_ANDROID_APK_URL as string) ||
                    'https://github.com/abhinavkanwarcse/Pyqportal/releases/latest/download/AcademiaPYQ.apk'
                  }
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`w-full sm:w-auto min-h-[48px] inline-flex items-center justify-center gap-2 px-4 py-3 sm:px-6 sm:py-3.5 rounded-full text-sm font-semibold transition ${
                    isExamMode
                      ? 'bg-[#22D3EE]/15 border border-[#22D3EE]/50 text-[#22D3EE] hover:bg-[#22D3EE]/25'
                      : 'bg-indigo-50 border border-indigo-200 text-indigo-700 hover:bg-indigo-100'
                  }`}
                >
                  <Smartphone className="w-4 h-4" />
                  <span>Download Android APK</span>
                </a>
              )}
            </motion.div>
          </div>

          {/* Right Side: Interactive Student at Study Desk */}
          <div className="relative z-10 lg:col-span-6">
            <div
              ref={deskRef}
              onPointerMove={handleDeskPointerMove}
              onPointerEnter={() => setDeskHovered(true)}
              onPointerLeave={handleDeskPointerLeave}
              className={`relative p-4 sm:p-5 rounded-3xl border flex flex-col gap-4 select-none transition-colors duration-300 ${deskCardPresetClass}`}
              style={!isExamMode && stylePreset === 'minimal' ? { boxShadow: 'var(--card-shadow)' } : undefined}
            >
              {/* Animated Student Study Desk Stage */}
              <div
                className={`relative h-[310px] sm:h-[340px] rounded-2xl overflow-hidden border flex items-end justify-center transition-colors duration-300 ${
                  isExamMode
                    ? 'bg-[#0b0e1c] border-white/[0.08]'
                    : 'border-[rgba(20,30,10,0.06)]'
                }`}
                style={
                  activeBoyWallpaper.gradient
                    ? { background: activeBoyWallpaper.gradient }
                    : !isExamMode
                    ? { background: 'linear-gradient(135deg, #f0fdf4 0%, #ecfeff 100%)' }
                    : undefined
                }
              >
                {/* Live Selected Wallpaper Inside Study Boy's Room Stage (100% Crisp) */}
                {activeBoyWallpaper.imageUrl && (
                  <img
                    src={activeBoyWallpaper.imageUrl}
                    alt=""
                    aria-hidden="true"
                    className={`pointer-events-none absolute inset-0 w-full h-full object-cover object-center transition-all duration-500 ${
                      isExamMode ? 'opacity-100 brightness-95 contrast-105' : 'opacity-100 brightness-100'
                    }`}
                  />
                )}

                {/* Quick Wallpaper Gallery Trigger on Study Boy Stage */}
                <button
                  type="button"
                  onClick={() => {
                    setWallpaperGalleryTarget('boy');
                    setIsWallpaperGalleryOpen(true);
                  }}
                  className={`absolute bottom-2.5 right-2.5 z-30 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] sm:text-[11px] font-semibold border backdrop-blur-md transition cursor-pointer shadow-xs ${
                    isExamMode
                      ? 'bg-[#141828]/85 text-[#34d399] border-[#34d399]/40 hover:border-[#a3e635]'
                      : 'bg-white/90 text-[#18181B] border-[#E4E4E7] hover:border-[#84CC16]'
                  }`}
                  title="Change Wallpaper Behind Study Boy"
                >
                  <ImageIcon className="w-3 h-3" />
                  <span>Wallpapers</span>
                </button>
                {/* Subtle Ambient Glow (only when no photo wallpaper is active) + Sticky Note */}
                {!activeBoyWallpaper.imageUrl && isExamMode && (
                  <div
                    aria-hidden="true"
                    className="exam-anim pointer-events-none absolute -top-12 -left-12 w-80 h-80 rounded-full blur-2xl"
                    style={{
                      background:
                        'radial-gradient(circle, rgba(251, 191, 36, 0.14) 0%, rgba(251, 191, 36, 0.05) 45%, transparent 75%)',
                      animation: shouldReduceMotion ? 'none' : 'deskLampBreathe 6s ease-in-out infinite',
                    }}
                  />
                )}
                {!isExamMode && (
                  <>
                    {!activeBoyWallpaper.imageUrl && (
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute -top-12 -right-12 w-72 h-72 rounded-full blur-2xl"
                        style={{
                          background:
                            'radial-gradient(circle, rgba(254, 243, 199, 0.9) 0%, rgba(254, 243, 199, 0.25) 55%, transparent 80%)',
                        }}
                      />
                    )}
                    {/* Tiny Floating Sticky Note in Day Mode */}
                    <motion.div
                      aria-hidden="true"
                      animate={shouldReduceMotion ? undefined : { y: [0, -4, 0], rotate: [-5, -3, -5] }}
                      transition={{ duration: 4.2, repeat: Infinity, ease: 'easeInOut' }}
                      className="hidden sm:block pointer-events-none absolute top-16 left-5 z-20 px-2.5 py-1.5 rounded-md bg-[#fef9c3] border border-[#fde047] shadow-sm text-[10px] font-semibold text-[#713f12]"
                      style={{ fontFamily: '"Spline Sans Mono", monospace' }}
                    >
                      Unit 3 imp!
                    </motion.div>
                  </>
                )}

                {/* Clickable Theme Switch Pill on Desk + Late-Night Tooltip */}
                <div className="absolute top-2.5 left-2.5 sm:top-3.5 sm:left-3.5 z-30 flex flex-col items-start gap-2">
                  <button
                    type="button"
                    onClick={handleToggleTheme}
                    className={`inline-flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3.5 py-1 sm:py-1.5 rounded-full text-[10px] sm:text-[11px] font-semibold border transition cursor-pointer shadow-xs ${
                      isExamMode
                        ? 'bg-[#141828]/90 text-[#a3e635] border-[#a3e635]/50 shadow-[0_0_16px_rgba(163,230,53,0.3)]'
                        : 'bg-white/95 text-[#18181B] border-[#E4E4E7] hover:border-[#84CC16]'
                    }`}
                  >
                    <AnimatePresence mode="wait" initial={false}>
                      {isExamMode ? (
                        <motion.span
                          key="desk-moon"
                          initial={shouldReduceMotion ? false : { rotate: -90, opacity: 0 }}
                          animate={{ rotate: 0, opacity: 1 }}
                          exit={shouldReduceMotion ? undefined : { rotate: 90, opacity: 0 }}
                          transition={{ duration: 0.4 }}
                          className="inline-flex"
                        >
                          <Moon className="w-3.5 h-3.5 text-[#a3e635]" />
                        </motion.span>
                      ) : (
                        <motion.span
                          key="desk-sun"
                          initial={shouldReduceMotion ? false : { rotate: 90, opacity: 0 }}
                          animate={{ rotate: 0, opacity: 1 }}
                          exit={shouldReduceMotion ? undefined : { rotate: -90, opacity: 0 }}
                          transition={{ duration: 0.4 }}
                          className="inline-flex"
                        >
                          <Sun className="w-3.5 h-3.5 text-[#86198F]" />
                        </motion.span>
                      )}
                    </AnimatePresence>

                    <span className="sm:hidden">{isExamMode ? 'Exam ON' : 'Exam Mode'}</span>
                    <span className="hidden sm:inline">{isExamMode ? 'Exam Mode: ON' : 'Toggle Exam Mode'}</span>

                    {isExamMode && (
                      <span className="relative flex h-2 w-2">
                        {!shouldReduceMotion && (
                          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#a3e635] opacity-75" />
                        )}
                        <span className="relative inline-flex rounded-full h-2 w-2 bg-[#a3e635]" />
                      </span>
                    )}
                  </button>

                  {/* First-Visit Late-Night Tooltip (10 PM - 5 AM) */}
                  <AnimatePresence>
                    {showLateTooltip && !isExamMode && (
                      <motion.div
                        initial={{ opacity: 0, y: -4 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -4 }}
                        className="px-3 py-1.5 rounded-xl bg-[#18181B] text-white text-[11px] font-medium shadow-lg border border-[#84CC16]/40"
                      >
                        Studying late? Try Exam Mode 🌙
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                {/* Ambient Laptop Screen Glow (Cool Lime/Cyan spill in Exam Mode, Mint in Day Mode) */}
                <motion.div
                  aria-hidden="true"
                  animate={
                    shouldReduceMotion
                      ? undefined
                      : {
                          opacity: isDeskReady ? [0.45, 0.78, 0.45] : [0.22, 0.38, 0.22],
                          scale: isDeskReady ? [1, 1.08, 1] : [1, 1.03, 1],
                        }
                  }
                  transition={{ duration: 3.4, repeat: Infinity, ease: 'easeInOut' }}
                  className="pointer-events-none absolute bottom-6 w-72 h-40 rounded-full blur-2xl"
                  style={{
                    background: isExamMode
                      ? 'radial-gradient(circle, rgba(163, 230, 53, 0.28) 0%, rgba(34, 211, 238, 0.16) 55%, transparent 80%)'
                      : 'rgba(16, 185, 129, 0.30)',
                  }}
                />

                {/* Top-Right Badge: Animated 98% Progress Ring in Both Modes */}
                {isExamMode ? (
                  <motion.div
                    initial={{ scale: 0.9, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ type: 'spring', stiffness: 260, damping: 18 }}
                    className="absolute top-2.5 right-2.5 sm:top-3.5 sm:right-3.5 z-20 inline-flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-full bg-[#141828]/90 backdrop-blur-md border border-[#34d399]/50 text-[#34d399] shadow-[0_0_20px_rgba(52,211,153,0.3)]"
                  >
                    <svg className="w-4 h-4 sm:w-5 sm:h-5 -rotate-90" viewBox="0 0 24 24">
                      <circle
                        cx="12"
                        cy="12"
                        r="9"
                        fill="none"
                        stroke="rgba(52,211,153,0.2)"
                        strokeWidth="2.5"
                      />
                      <motion.circle
                        cx="12"
                        cy="12"
                        r="9"
                        fill="none"
                        stroke="#34d399"
                        strokeWidth="2.5"
                        strokeLinecap="round"
                        strokeDasharray={56.55}
                        initial={{ strokeDashoffset: 56.55 }}
                        animate={{ strokeDashoffset: 56.55 * (1 - 0.98) }}
                        transition={{ duration: shouldReduceMotion ? 0 : 1.1, ease: 'easeOut' }}
                      />
                    </svg>
                    <span className="text-[10px] sm:text-[11px] font-semibold">
                      <span className="sm:hidden">98% Ready</span>
                      <span className="hidden sm:inline">Exam Ready • 98%</span>
                    </span>
                  </motion.div>
                ) : (
                  <motion.div
                    initial={false}
                    animate={
                      isDeskReady
                        ? { scale: 1.04, boxShadow: '0 8px 20px rgba(5, 150, 105, 0.22)' }
                        : { scale: 1, boxShadow: '0 4px 14px rgba(5, 150, 105, 0.12)' }
                    }
                    transition={{ type: 'spring', stiffness: 260, damping: 18 }}
                    className="absolute top-2.5 right-2.5 sm:top-3.5 sm:right-3.5 z-20 inline-flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-full bg-white/95 backdrop-blur-md border border-[#059669]/40 text-[#065f46]"
                  >
                    <svg className="w-4 h-4 -rotate-90 shrink-0" viewBox="0 0 24 24">
                      <circle
                        cx="12"
                        cy="12"
                        r="9"
                        fill="none"
                        stroke="#d1fae5"
                        strokeWidth="3"
                      />
                      <motion.circle
                        cx="12"
                        cy="12"
                        r="9"
                        fill="none"
                        stroke="#059669"
                        strokeWidth="3"
                        strokeLinecap="round"
                        strokeDasharray={56.55}
                        initial={{ strokeDashoffset: 56.55 }}
                        animate={{ strokeDashoffset: 56.55 * (1 - 0.98) }}
                        transition={{ duration: shouldReduceMotion ? 0 : 1.1, ease: 'easeOut' }}
                      />
                    </svg>
                    <span className="text-[10px] sm:text-[11px] font-semibold">
                      <span className="sm:hidden">98% Ready</span>
                      <span className="hidden sm:inline">Exam Ready • 98% Prepared</span>
                    </span>
                  </motion.div>
                )}

                {/* Student Character & Study Desk SVG (Looking Forward Toward Screen) */}
                <motion.svg
                  viewBox="0 0 420 290"
                  className="w-full max-w-[300px] sm:max-w-[390px] h-auto relative z-10"
                  aria-label="Student sitting at study table looking forward toward laptop screen"
                >
                  <defs>
                    <linearGradient id="lampBeamGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" stopColor={isExamMode ? '#FBBF24' : '#FDE68A'} stopOpacity={isExamMode ? '0.32' : '0.24'} />
                      <stop offset="100%" stopColor={isExamMode ? '#FBBF24' : '#FDE68A'} stopOpacity="0" />
                    </linearGradient>
                    <linearGradient id="screenSpillGrad" x1="0%" y1="50%" x2="100%" y2="50%">
                      <stop offset="0%" stopColor={isExamMode ? '#34d399' : '#10B981'} stopOpacity={isExamMode ? '0.32' : '0.22'} />
                      <stop offset="100%" stopColor={isExamMode ? '#22d3ee' : '#84CC16'} stopOpacity="0" />
                    </linearGradient>
                  </defs>

                  {/* Soft Floor Shadow */}
                  <ellipse
                    cx="210"
                    cy="276"
                    rx="170"
                    ry="7"
                    fill={isExamMode ? 'rgba(0,0,0,0.45)' : 'rgba(24,24,27,0.08)'}
                  />

                  {/* Study Table Legs & Apron */}
                  <rect x="44" y="232" width="12" height="44" rx="4" fill={isExamMode ? '#1a2033' : '#27272A'} />
                  <rect x="356" y="232" width="12" height="44" rx="4" fill={isExamMode ? '#1a2033' : '#27272A'} />
                  <rect x="52" y="230" width="308" height="7" rx="3" fill={isExamMode ? '#252d47' : '#D4D4D8'} />

                  {/* Study Table Top */}
                  <rect x="26" y="218" width="360" height="14" rx="7" fill={isExamMode ? '#1e2438' : '#18181B'} />

                  {/* Warm Desk Lamp Light Cone */}
                  <motion.polygon
                    points="96,134 196,218 68,218"
                    fill="url(#lampBeamGrad)"
                    animate={shouldReduceMotion ? undefined : { opacity: isDeskReady ? [0.7, 1, 0.7] : [0.45, 0.75, 0.45] }}
                    transition={{ duration: 3.2, repeat: Infinity, ease: 'easeInOut' }}
                  />

                  {/* Laptop Screen Light Spill onto Student */}
                  <motion.polygon
                    points="182,162 276,132 276,216 196,214"
                    fill="url(#screenSpillGrad)"
                    animate={shouldReduceMotion ? undefined : { opacity: isDeskReady ? [0.65, 1, 0.65] : [0.4, 0.7, 0.4] }}
                    transition={{ duration: 2.6, repeat: Infinity, ease: 'easeInOut' }}
                  />

                  {/* Articulated Desk Lamp (Left) */}
                  <g>
                    <rect x="52" y="211" width="34" height="7" rx="3.5" fill={isExamMode ? '#334155' : '#3F3F46'} />
                    <path
                      d="M66 211 L56 168 L88 128"
                      fill="none"
                      stroke={isExamMode ? '#64748B' : '#52525B'}
                      strokeWidth="4.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    <circle cx="56" cy="168" r="4" fill={isExamMode ? '#94A3B8' : '#71717A'} />
                    <path
                      d="M80 120 L106 130 L96 142 L74 132 Z"
                      fill={isExamMode ? '#1e2438' : '#18181B'}
                      stroke={isExamMode ? '#94A3B8' : '#52525B'}
                      strokeWidth="2"
                      strokeLinejoin="round"
                    />
                    <circle cx="94" cy="135" r="4.5" fill={isExamMode ? '#FBBF24' : '#FDE047'} />
                  </g>

                  {/* Stacked Textbooks on Left Edge */}
                  <rect
                    x="36"
                    y="198"
                    width="42"
                    height="12"
                    rx="3"
                    fill={isExamMode ? '#1e2c24' : '#ECFCCB'}
                    stroke="#84CC16"
                    strokeWidth="2"
                  />
                  <rect
                    x="40"
                    y="186"
                    width="36"
                    height="12"
                    rx="3"
                    fill={isExamMode ? '#2b1d36' : '#FDF4FF'}
                    stroke="#D946EF"
                    strokeWidth="2"
                  />

                  {/* Open Study Notebook on Desk */}
                  <path
                    d="M96 214 L126 210 L132 218 L92 218 Z"
                    fill={isExamMode ? '#1e293b' : '#FFFFFF'}
                    stroke={isExamMode ? '#475569' : '#CBD5E1'}
                    strokeWidth="1.5"
                  />

                  {/* Steaming Coffee Mug */}
                  {[0, 1, 2].map((wisp) => (
                    <motion.path
                      key={wisp}
                      d={`M${142 + wisp * 5} 188 Q${139 + wisp * 5} 178 ${144 + wisp * 5} 168`}
                      fill="none"
                      stroke={isExamMode ? '#34d399' : '#10B981'}
                      strokeWidth="1.8"
                      strokeLinecap="round"
                      animate={
                        shouldReduceMotion
                          ? { opacity: 0.4 }
                          : { y: [0, -14], opacity: [0, isExamMode ? 0.9 : 0.75, 0] }
                      }
                      transition={{
                        duration: isExamMode ? 2.0 : 2.4,
                        repeat: Infinity,
                        delay: wisp * 0.6,
                        ease: 'easeOut',
                      }}
                    />
                  ))}
                  <rect
                    x="138"
                    y="194"
                    width="20"
                    height="24"
                    rx="4"
                    fill={isExamMode ? '#1c2237' : '#FFFFFF'}
                    stroke={isExamMode ? '#e8eaf6' : '#18181B'}
                    strokeWidth="2.2"
                  />
                  <path
                    d="M158 200 C165 200, 165 212, 158 212"
                    fill="none"
                    stroke={isExamMode ? '#e8eaf6' : '#18181B'}
                    strokeWidth="2.2"
                    strokeLinecap="round"
                  />
                  <rect
                    x="141"
                    y="201"
                    width="14"
                    height="5"
                    rx="2"
                    fill={
                      boyStyle.drinkType === 'coffee'
                        ? '#92400E'
                        : boyStyle.drinkType === 'matcha'
                        ? '#10B981'
                        : '#84CC16'
                    }
                  />

                  {/* Open Laptop Facing Right Toward Student */}
                  <g>
                    {/* Laptop Keyboard Base */}
                    <rect x="192" y="212" width="66" height="6" rx="3" fill={isExamMode ? '#334155' : '#3F3F46'} />
                    {/* Keyboard Glow Strip */}
                    <rect x="206" y="210" width="38" height="2.5" rx="1" fill={isExamMode ? '#34d399' : '#84CC16'} />

                    {/* Angled Laptop Lid & Glowing Screen Facing Student */}
                    <path
                      d="M196 213 L176 156 L184 154 L204 213 Z"
                      fill={isExamMode ? '#090c16' : '#18181B'}
                      stroke={isExamMode ? '#334155' : '#27272A'}
                      strokeWidth="1.5"
                      strokeLinejoin="round"
                    />
                    {/* Inner Glowing Display Edge */}
                    <motion.line
                      x1="184"
                      y1="158"
                      x2="202"
                      y2="210"
                      stroke={isExamMode ? '#34d399' : '#10B981'}
                      strokeWidth="3"
                      strokeLinecap="round"
                      animate={shouldReduceMotion ? undefined : { opacity: isDeskReady ? [0.7, 1, 0.7] : [0.45, 0.85, 0.45] }}
                      transition={{ duration: 2.2, repeat: Infinity }}
                    />
                    {/* Mini Floating Code/PYQ Lines Preview in Screen Reflection */}
                    <motion.g
                      animate={shouldReduceMotion ? undefined : { opacity: [0.6, 1, 0.6] }}
                      transition={{ duration: 2.4, repeat: Infinity }}
                    >
                      <rect x="192" y="166" width="22" height="3.5" rx="1.5" fill={isExamMode ? '#34d399' : '#10B981'} opacity="0.8" />
                      <rect x="196" y="174" width="28" height="3.5" rx="1.5" fill={isExamMode ? '#a3e635' : '#84CC16'} opacity="0.85" />
                      <rect x="198" y="182" width="18" height="3.5" rx="1.5" fill={isExamMode ? '#e879f9' : '#D946EF'} opacity="0.8" />
                    </motion.g>
                  </g>

                  {/* Ergonomic Study Chair (Right Side) */}
                  <g>
                    {/* Chair Base & Stem */}
                    <line x1="316" y1="226" x2="316" y2="268" stroke={isExamMode ? '#475569' : '#3F3F46'} strokeWidth="6" strokeLinecap="round" />
                    <path d="M292 272 L316 264 L340 272" fill="none" stroke={isExamMode ? '#475569' : '#3F3F46'} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
                    <circle cx="292" cy="274" r="3.5" fill={isExamMode ? '#94A3B8' : '#18181B'} />
                    <circle cx="340" cy="274" r="3.5" fill={isExamMode ? '#94A3B8' : '#18181B'} />
                    {/* Chair Seat */}
                    <rect x="280" y="214" width="68" height="13" rx="6" fill={isExamMode ? '#1e2438' : '#27272A'} />
                    {/* Chair Backrest */}
                    <path
                      d="M342 220 C350 184, 348 152, 340 142"
                      fill="none"
                      stroke={isExamMode ? '#334155' : '#3F3F46'}
                      strokeWidth="12"
                      strokeLinecap="round"
                    />
                  </g>

                  {/* Student Character Sitting & Looking Forward Toward Screen */}
                  {/* Legs under Desk */}
                  <path
                    d="M296 218 L254 218 L246 266"
                    fill="none"
                    stroke={isExamMode ? '#1e293b' : '#27272A'}
                    strokeWidth="17"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <ellipse cx="242" cy="270" rx="12" ry="5" fill={isExamMode ? '#334155' : '#18181B'} />

                  {/* Torso & Typing Arm with Gentle Breathing */}
                  <motion.g
                    animate={shouldReduceMotion ? undefined : { y: [0, -2, 0] }}
                    transition={{ duration: 3.4, repeat: Infinity, ease: 'easeInOut' }}
                  >
                    {/* Hoodie Torso (3/4 Profile Facing Left) */}
                    <path
                      d="M274 218 C274 176, 290 152, 314 152 C332 152, 340 174, 336 218 Z"
                      fill={boyStyle.hoodieColor}
                    />
                    {/* Hoodie Collar Accent */}
                    <path
                      d="M294 156 Q312 166 324 156"
                      fill="none"
                      stroke={isExamMode ? '#a3e635' : '#84CC16'}
                      strokeWidth="3.5"
                      strokeLinecap="round"
                    />
                    {/* Animated Typing Forearm Reaching to Keyboard */}
                    <motion.path
                      d="M292 174 L268 206 L232 210"
                      fill="none"
                      stroke={isExamMode ? '#27314f' : '#27272A'}
                      strokeWidth="13"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      animate={shouldReduceMotion ? undefined : { y: [0, -1.5, 0.5, 0] }}
                      transition={{ duration: 0.9, repeat: Infinity, ease: 'easeInOut' }}
                    />
                    <motion.circle
                      cx="230"
                      cy="210"
                      r="5.5"
                      fill="#FDE6D8"
                      stroke="#18181B"
                      strokeWidth="1.8"
                      animate={shouldReduceMotion ? undefined : { y: [0, -1.5, 0.5, 0] }}
                      transition={{ duration: 0.9, repeat: Infinity, ease: 'easeInOut' }}
                    />
                  </motion.g>

                  {/* Head, Glasses & Headphones Looking Forward Toward Laptop Screen */}
                  <motion.g style={{ x: headX, y: headY, rotate: headRotate, originX: '302px', originY: '124px' }}>
                    <motion.g
                      animate={shouldReduceMotion ? undefined : { y: [0, -1.8, 0] }}
                      transition={{ duration: 2.6, repeat: Infinity, ease: 'easeInOut' }}
                    >
                      {/* Head / Face Profile Facing Left */}
                      <circle cx="302" cy="124" r="28" fill="#FDE6D8" stroke="#18181B" strokeWidth="2.4" />

                      {/* Hair (Top & Back) */}
                      <path
                        d="M276 116 C276 92, 306 86, 326 102 C334 114, 332 134, 322 140 C318 124, 314 112, 294 110 C286 110, 280 113, 276 116 Z"
                        fill="#18181B"
                      />

                      {/* Focused Eye Looking Toward Screen + Blink */}
                      <motion.g
                        animate={shouldReduceMotion ? undefined : { scaleY: [1, 1, 0.1, 1, 1] }}
                        transition={{
                          duration: 4.4,
                          repeat: Infinity,
                          times: [0, 0.46, 0.49, 0.52, 1],
                          ease: 'easeInOut',
                        }}
                        style={{ originY: '124px' }}
                      >
                        <circle cx="284" cy="124" r="3" fill="#18181B" />
                      </motion.g>

                      {/* Glasses Frame with Screen Reflection */}
                      <rect
                        x="273"
                        y="116"
                        width="19"
                        height="15"
                        rx="5"
                        fill={isExamMode ? 'rgba(52,211,153,0.22)' : 'rgba(16,185,129,0.16)'}
                        stroke="#18181B"
                        strokeWidth="2.2"
                      />
                      <line x1="292" y1="122" x2="306" y2="122" stroke="#18181B" strokeWidth="2.2" />

                      {/* Subtle Focused Smile */}
                      <path d="M276 138 Q282 141 287 137" fill="none" stroke="#18181B" strokeWidth="2" strokeLinecap="round" />

                      {/* Headphones Band & Earcup */}
                      <path
                        d="M294 96 C306 88, 322 96, 318 118"
                        fill="none"
                        stroke={isExamMode ? '#2b334f' : '#18181B'}
                        strokeWidth="5.5"
                        strokeLinecap="round"
                      />
                      <rect
                        x="306"
                        y="113"
                        width="15"
                        height="24"
                        rx="7.5"
                        fill={boyStyle.headphoneColor}
                        stroke="#18181B"
                        strokeWidth="2.2"
                      />
                    </motion.g>
                  </motion.g>
                </motion.svg>
              </div>

              {/* 3 Floating PYQ Cards (CS201, DS302, EC204) */}
              <div className="grid grid-cols-3 gap-2 sm:gap-3 pt-1">
                {[
                  {
                    code: 'CS201 PYQ',
                    sub: 'End-Sem PDF',
                    icon: ShieldCheck,
                    x: card1X,
                    y: card1Y,
                    tilt: -2,
                    dayColor: 'text-[#3f6212]',
                    examColor: 'text-[#a3e635]',
                    tapeBg: 'bg-[#d9f99d]/90',
                  },
                  {
                    code: 'DS302 Notes',
                    sub: 'Handwritten',
                    icon: FileText,
                    x: card2X,
                    y: card2Y,
                    tilt: 1,
                    dayColor: 'text-[#86198f]',
                    examColor: 'text-[#e879f9]',
                    tapeBg: 'bg-[#f5d0fe]/90',
                  },
                  {
                    code: 'EC204 Solved',
                    sub: 'VLSI Solutions',
                    icon: ShieldCheck,
                    x: card3X,
                    y: card3Y,
                    tilt: -1,
                    dayColor: 'text-[#065f46]',
                    examColor: 'text-[#34d399]',
                    tapeBg: 'bg-[#a7f3d0]/90',
                  },
                ].map((c) => {
                  const Icon = c.icon;
                  return (
                    <motion.div
                      key={c.code}
                      style={{
                        x: shouldReduceMotion ? 0 : c.x,
                        y: shouldReduceMotion ? 0 : c.y,
                        boxShadow: !isExamMode ? 'var(--card-shadow)' : undefined,
                      }}
                      animate={
                        shouldReduceMotion
                          ? undefined
                          : {
                              rotate: isDeskReady ? 0 : c.tilt,
                              y: isDeskReady ? -4 : 1,
                            }
                      }
                      whileHover={
                        !shouldReduceMotion
                          ? isExamMode
                            ? { y: -6, rotateX: 4, rotateY: -4 }
                            : { rotate: 0, y: -5, scale: 1.02 }
                          : undefined
                      }
                      transition={{ type: 'spring', stiffness: 220, damping: 18 }}
                      className={`relative p-3 rounded-xl border flex items-center justify-between gap-2 transition-colors ${
                        isExamMode
                          ? 'bg-[#141828]/80 backdrop-blur-md border-white/[0.08] shadow-sm hover:border-[#a3e635]/60 hover:shadow-[0_0_20px_rgba(163,230,53,0.2)]'
                          : `bg-white ${isDeskReady ? 'border-[#059669]/45' : 'border-[rgba(20,30,10,0.06)]'}`
                      }`}
                    >
                      {/* Colored Tape Strip on Top in Day Mode */}
                      {!isExamMode && (
                        <span
                          aria-hidden="true"
                          className={`pointer-events-none absolute -top-1.5 left-1/2 -translate-x-1/2 w-10 h-2.5 rounded-xs ${c.tapeBg} border border-black/5 shadow-2xs`}
                        />
                      )}
                      <div className="flex flex-col">
                        <span
                          className={`text-[12px] font-medium ${isExamMode ? c.examColor : c.dayColor}`}
                          style={{ fontFamily: '"Spline Sans Mono", monospace' }}
                        >
                          {c.code}
                        </span>
                        <span className={`text-[13px] ${isExamMode ? 'text-[#8b90a8]' : 'text-[#5b6170]'}`}>
                          {c.sub}
                        </span>
                      </div>
                      <Icon className={`w-4 h-4 shrink-0 ${isExamMode ? 'text-[#34d399]' : 'text-[#059669]'}`} />
                    </motion.div>
                  );
                })}
              </div>
            </div>
          </div>
          </section>
        </div>

        {/* Infinite Dual-Direction Engineering Subject Ticker (Desktop/Tablet) */}
        <section
          aria-label="Engineering Subjects Covered"
          className={`hidden md:block relative w-full py-4 sm:py-7 overflow-hidden marquee-group space-y-2 sm:space-y-3 backdrop-blur-md transition-colors duration-300 ${
            isExamMode
              ? 'border-y border-white/10 bg-[#0d0f1a]/55'
              : 'border-y border-white/40 bg-white/40'
          }`}
        >

          {/* Fade Masks on Left & Right Edges */}
          <div
            className="space-y-3"
            style={
              !isExamMode
                ? {
                    maskImage: 'linear-gradient(to right, transparent, black 8%, black 92%, transparent)',
                    WebkitMaskImage:
                      'linear-gradient(to right, transparent, black 8%, black 92%, transparent)',
                  }
                : undefined
            }
          >
            {/* Row 1: Scrolling Left */}
            <div className="marquee-track-left flex items-center gap-3">
              {[...SUBJECTS_ROW_1, ...SUBJECTS_ROW_1, ...SUBJECTS_ROW_1].map((subject, i) => (
                <div
                  key={`r1-${i}`}
                  className={`shrink-0 inline-flex items-center gap-2.5 px-4 py-2 rounded-full border ${
                    isExamMode
                      ? 'bg-[#141828]/90 border-white/[0.08] text-[#e8eaf6] shadow-2xs'
                      : 'bg-white border-[rgba(20,30,10,0.06)] text-[#14171f]'
                  }`}
                  style={!isExamMode ? { boxShadow: '0 2px 10px -2px rgba(60, 80, 20, 0.08)' } : undefined}
                >
                  <span
                    className={`w-2 h-2 rounded-full ${
                      isExamMode
                        ? 'bg-[#34d399] shadow-[0_0_8px_#34d399]'
                        : 'bg-[#059669] shadow-[0_0_6px_rgba(5,150,105,0.5)]'
                    }`}
                  />
                  <span className="text-[13px] font-semibold">{subject}</span>
                  <span
                    className={`text-[11px] font-medium px-2 py-0.5 rounded-full ${
                      isExamMode
                        ? 'text-[#a3e635] bg-[#a3e635]/15'
                        : '-rotate-2 text-[#3f6212] bg-[#ecfccb] border border-[#65a30d]/35'
                    }`}
                    style={{ fontFamily: '"Spline Sans Mono", monospace' }}
                  >
                    Solved
                  </span>
                </div>
              ))}
            </div>

            {/* Row 2: Scrolling Right */}
            <div className="marquee-track-right flex items-center gap-3">
              {[...SUBJECTS_ROW_2, ...SUBJECTS_ROW_2, ...SUBJECTS_ROW_2].map((subject, i) => (
                <div
                  key={`r2-${i}`}
                  className={`shrink-0 inline-flex items-center gap-2.5 px-4 py-2 rounded-full border ${
                    isExamMode
                      ? 'bg-[#141828]/90 border-white/[0.08] text-[#e8eaf6] shadow-2xs'
                      : 'bg-white border-[rgba(20,30,10,0.06)] text-[#14171f]'
                  }`}
                  style={!isExamMode ? { boxShadow: '0 2px 10px -2px rgba(60, 80, 20, 0.08)' } : undefined}
                >
                  <span
                    className={`w-2 h-2 rounded-full ${
                      isExamMode
                        ? 'bg-[#34d399] shadow-[0_0_8px_#34d399]'
                        : 'bg-[#059669] shadow-[0_0_6px_rgba(5,150,105,0.5)]'
                    }`}
                  />
                  <span className="text-[13px] font-semibold">{subject}</span>
                  <span
                    className={`text-[11px] font-medium px-2 py-0.5 rounded-full ${
                      isExamMode
                        ? 'text-[#a3e635] bg-[#a3e635]/15'
                        : '-rotate-2 text-[#3f6212] bg-[#ecfccb] border border-[#65a30d]/35'
                    }`}
                    style={{ fontFamily: '"Spline Sans Mono", monospace' }}
                  >
                    Solved
                  </span>
                </div>
              ))}
            </div>
          </div>

        </section>

        {/* 3. 'Night-Before-Exam' Student Journey Section */}
        <section
          ref={journeyRef}
          id="exam-journey"
          className="relative w-full py-6 sm:py-12 overflow-hidden"
        >
          <div className="relative z-10 max-w-6xl mx-auto w-full px-4 sm:px-6 lg:px-8 flex flex-col gap-4 sm:gap-8">
            <EducationalSponsorsStrip
              bannerOnly
              permanent
              onBrowsePyqs={onGetStarted}
              onPlayGames={onGetStarted}
              onOpenProModal={onGetStarted}
              onOpenCircles={onGetStarted}
              onOpenScanner={onGetStarted}
              onOpenLeaderboard={onGetStarted}
            />
            <div
              className={`flex flex-col md:flex-row md:items-end justify-between gap-4 rounded-2xl p-4 sm:p-5 backdrop-blur-md border shadow-sm ${
                isExamMode
                  ? 'bg-[#0d0f1a]/75 border-white/10'
                  : 'bg-white/80 border-white/60'
              }`}
            >
              <div className="flex flex-col gap-1">
                <span
                  className={`text-[12px] font-medium ${isExamMode ? 'text-[#e879f9]' : 'text-[#86198f]'}`}
                  style={{ fontFamily: '"Spline Sans Mono", monospace' }}
                >
                  NIGHT-BEFORE-EXAM JOURNEY
                </span>
                <h2
                  className={`text-[24px] leading-[30px] font-semibold tracking-[-0.4px] ${
                    isExamMode ? 'text-[#e8eaf6]' : 'text-[#14171f]'
                  }`}
                  style={{ fontFamily: '"Red Hat Text", sans-serif' }}
                >
                  From Panic Search to Exam Morning Confidence
                </h2>
              </div>

              <div className="flex items-center gap-4">
                <p className={`text-[13px] leading-[19px] max-w-md ${isExamMode ? 'text-[#8b90a8]' : 'text-[#5b6170]'}`}>
                  Three focused steps engineered for late-night revision sessions across CSE, DSAI, and ECE.
                </p>
                {isExamMode ? (
                  <span
                    className="hidden sm:inline-flex items-center px-3 py-1 rounded-full bg-white/[0.04] border border-white/[0.08] text-[#8b90a8] text-[12px] font-medium shrink-0"
                    style={{ fontFamily: '"Spline Sans Mono", monospace' }}
                  >
                    02:47 AM
                  </span>
                ) : (
                  <span
                    className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white border border-[rgba(20,30,10,0.06)] text-[#3f6212] text-[12px] font-medium shrink-0 shadow-2xs"
                    style={{ fontFamily: '"Spline Sans Mono", monospace' }}
                  >
                    <Sun className="w-3.5 h-3.5 text-[#65a30d]" />
                    <span>Morning revision</span>
                  </span>
                )}
              </div>
            </div>

            {/* Scroll-Linked Dotted Progress Track + 3-Stage Cards */}
            <div className="relative">
              <div
                aria-hidden="true"
                className={`hidden lg:block absolute top-8 left-16 right-16 h-1.5 rounded-full overflow-hidden ${
                  isExamMode
                    ? 'bg-white/[0.08] border border-dashed border-[#a3e635]/30'
                    : 'bg-[#ecfccb]/60 border border-dashed border-[#65a30d]/40'
                }`}
              >
                <motion.div
                  style={{
                    scaleX: trackScaleX,
                    transformOrigin: 'left',
                    background: isExamMode
                      ? 'linear-gradient(90deg, #a3e635 0%, #34d399 50%, #e879f9 100%)'
                      : 'linear-gradient(90deg, #84cc16 0%, #65a30d 65%, #059669 100%)',
                  }}
                  className="w-full h-full rounded-full"
                />
              </div>

              {/* Mobile 3-Tab Journey Switcher (< lg) */}
              <div className="lg:hidden grid grid-cols-3 gap-1.5 mb-3 p-1 rounded-xl bg-slate-900/5 dark:bg-white/5 border border-slate-200/70 dark:border-white/10">
                {[
                  { id: 'branches' as const, label: '1. PYQs' },
                  { id: 'ai-quiz' as const, label: '2. AI Quiz' },
                  { id: 'leaderboard' as const, label: '3. Ranks' },
                ].map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setMobileJourneyTab(t.id)}
                    className={`min-h-[40px] rounded-lg text-xs font-bold transition cursor-pointer ${
                      mobileJourneyTab === t.id
                        ? isExamMode
                          ? 'bg-[#a3e635] text-[#0F172A] shadow-xs'
                          : 'bg-[#14171f] text-white shadow-xs'
                        : isExamMode
                        ? 'text-slate-300'
                        : 'text-slate-600'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              <div className="relative z-10 grid grid-cols-1 lg:grid-cols-3 gap-3 sm:gap-6 items-stretch">
                {/* Stage 1: 11:00 PM • Find It Fast */}
                <NeonSpotlightCard
                  id="branches"
                  isExamMode={isExamMode}
                  className={`${mobileJourneyTab === 'branches' ? 'block' : 'hidden lg:block'} ${
                    isExamMode ? 'shadow-2xl shadow-black/40' : 'shadow-xl shadow-[#84CC16]/10'
                  }`}
                >
                  <div className="flex flex-col gap-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`text-[12px] font-medium px-3 py-1 rounded-full border ${
                          isExamMode
                            ? 'bg-[#a3e635]/15 text-[#a3e635] border-[#a3e635]/40'
                            : 'bg-[#ECFCCB] text-[#365314] border-[#84CC16]/40'
                        }`}
                        style={{ fontFamily: '"Spline Sans Mono", monospace' }}
                      >
                        11:00 PM • Find It Fast
                      </span>
                      <FolderOpen className={`w-4 h-4 ${isExamMode ? 'text-[#a3e635]' : 'text-[#365314]'}`} />
                    </div>
                    <h3
                      className={`text-[16px] leading-[22px] font-semibold tracking-[-0.1px] ${
                        isExamMode ? 'text-[#e8eaf6]' : 'text-[#18181B]'
                      }`}
                      style={{ fontFamily: '"Red Hat Text", sans-serif' }}
                    >
                      Filter Verified Branch Papers
                    </h3>
                    <p className={`text-[13px] leading-[19px] text-balance ${isExamMode ? 'text-[#8b90a8]' : 'text-[#52525B]'}`}>
                      Filter verified CSE, DSAI, and ECE papers in seconds instead of scrolling through group chats.
                    </p>
                  </div>

                  <div className="flex flex-col gap-2.5">
                    <div
                      className={`px-3 py-2 rounded-xl border flex items-center gap-2 ${
                        isExamMode ? 'bg-[#0d0f1a]/80 border-white/[0.08]' : 'bg-[#FAFAFA] border-[#E4E4E7]'
                      }`}
                    >
                      <Search className={`w-3.5 h-3.5 shrink-0 ${isExamMode ? 'text-[#8b90a8]' : 'text-[#52525B]'}`} />
                      <span
                        className={`text-[12px] truncate ${isExamMode ? 'text-[#e8eaf6]' : 'text-[#18181B]'}`}
                        style={{ fontFamily: '"Spline Sans Mono", monospace' }}
                      >
                        {typedQuery}
                      </span>
                      <motion.span
                        animate={shouldReduceMotion ? undefined : { opacity: [1, 0, 1] }}
                        transition={{ duration: 0.75, repeat: Infinity }}
                        className="w-[2px] h-3.5 bg-[#a3e635] inline-block shrink-0"
                      />
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      {(['CSE', 'DSAI', 'ECE'] as BranchKey[]).map((b) => {
                        const isActive = activeBranch === b;
                        return (
                          <button
                            key={b}
                            type="button"
                            onClick={() => setActiveBranch(b)}
                            className={`relative px-3.5 py-1.5 rounded-full text-[12px] font-semibold cursor-pointer transition-colors ${
                              isActive
                                ? 'text-[#18181B]'
                                : isExamMode
                                ? 'text-[#8b90a8]'
                                : 'text-[#18181B]'
                            }`}
                          >
                            {isActive && (
                              <motion.span
                                layoutId="activeBranchPill"
                                transition={{ type: 'spring', stiffness: 320, damping: 26 }}
                                className={`absolute inset-0 rounded-full shadow-xs ${
                                  isExamMode ? 'bg-[#a3e635]' : 'bg-[#84CC16]'
                                }`}
                              />
                            )}
                            {!isActive && (
                              <span
                                className={`absolute inset-0 rounded-full border ${
                                  isExamMode
                                    ? 'bg-white/[0.05] border-white/10'
                                    : 'bg-[#F4F7F5] border-[#E4E4E7]'
                                }`}
                              />
                            )}
                            <span className="relative z-10">{b}</span>
                          </button>
                        );
                      })}
                    </div>

                    <AnimatePresence mode="wait">
                      <motion.div
                        key={activeBranch}
                        initial={{ opacity: 0, x: 18, scale: 0.96 }}
                        animate={{ opacity: 1, x: 0, scale: 1 }}
                        exit={{ opacity: 0, x: -14, scale: 0.96 }}
                        transition={{ type: 'spring', stiffness: 320, damping: 22 }}
                        className={`p-3 rounded-xl border flex items-center justify-between gap-2 ${
                          isExamMode
                            ? 'bg-[#34d399]/10 border-[#34d399]/35'
                            : 'bg-[#ECFDF5]/60 border-[#10B981]/35'
                        }`}
                      >
                        <div className="min-w-0">
                          <div
                            className={`text-[12px] font-medium truncate ${
                              isExamMode ? 'text-[#e8eaf6]' : 'text-[#18181B]'
                            }`}
                            style={{ fontFamily: '"Spline Sans Mono", monospace' }}
                          >
                            {BRANCH_FILES[activeBranch].file}
                          </div>
                          <div className={`text-[11px] ${isExamMode ? 'text-[#34d399]' : 'text-[#065F46]'}`}>
                            {BRANCH_FILES[activeBranch].tag}
                          </div>
                        </div>
                        <ShieldCheck className={`w-4 h-4 shrink-0 ${isExamMode ? 'text-[#34d399]' : 'text-[#065F46]'}`} />
                      </motion.div>
                    </AnimatePresence>
                  </div>
                </NeonSpotlightCard>

                {/* Stage 2: 11:15 PM • Self-Test with AI */}
                <NeonSpotlightCard
                  id="ai-quiz"
                  isExamMode={isExamMode}
                  className={`${mobileJourneyTab === 'ai-quiz' ? 'block' : 'hidden lg:block'} ${
                    isExamMode ? 'shadow-2xl shadow-black/40' : 'shadow-xl shadow-[#D946EF]/10'
                  }`}
                >
                  <div className="flex flex-col gap-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`text-[12px] font-medium px-3 py-1 rounded-full border ${
                          isExamMode
                            ? 'bg-[#e879f9]/15 text-[#e879f9] border-[#e879f9]/40'
                            : 'bg-[#FDF4FF] text-[#86198F] border-[#D946EF]/35'
                        }`}
                        style={{ fontFamily: '"Spline Sans Mono", monospace' }}
                      >
                        11:15 PM • Self-Test with AI
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-1 rounded-full border ${
                          isExamMode
                            ? 'bg-[#e879f9]/15 text-[#e879f9] border-[#e879f9]/40'
                            : 'bg-[#FDF4FF] text-[#86198F] border-[#D946EF]/40'
                        }`}
                        style={{ fontFamily: '"Spline Sans Mono", monospace' }}
                      >
                        <Timer className={`w-3 h-3 ${isExamMode ? 'text-[#e879f9]' : 'text-[#D946EF]'}`} />
                        {formattedTimer}
                      </span>
                    </div>
                    <h3
                      className={`text-[16px] leading-[22px] font-semibold tracking-[-0.1px] ${
                        isExamMode ? 'text-[#e8eaf6]' : 'text-[#18181B]'
                      }`}
                      style={{ fontFamily: '"Red Hat Text", sans-serif' }}
                    >
                      5-Min Gemini AI Practice Quiz
                    </h3>
                    <p className={`text-[13px] leading-[19px] text-balance ${isExamMode ? 'text-[#8b90a8]' : 'text-[#52525B]'}`}>
                      Neon-mint answer checks and vibrant fuchsia AI explanations straight from your course PYQ.
                    </p>
                  </div>

                  <div
                    className={`relative p-4 rounded-xl border flex flex-col gap-2.5 overflow-hidden ${
                      isExamMode ? 'bg-[#0d0f1a]/80 border-white/[0.08]' : 'bg-[#FAFAFA] border-[#E4E4E7]'
                    }`}
                  >
                    <AnimatePresence>
                      {selectedQuizOption === 'right' && !shouldReduceMotion && (
                        <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
                          {[
                            { x: -45, y: -38, color: '#a3e635' },
                            { x: 48, y: -34, color: '#e879f9' },
                            { x: -24, y: -52, color: '#34d399' },
                            { x: 22, y: -48, color: '#a3e635' },
                            { x: 0, y: -56, color: '#e879f9' },
                            { x: 64, y: -20, color: '#34d399' },
                          ].map((p, idx) => (
                            <motion.span
                              key={idx}
                              initial={{ x: 0, y: 0, scale: 0, opacity: 1 }}
                              animate={{ x: p.x, y: p.y, scale: [0, 1.2, 0.8], opacity: [1, 1, 0] }}
                              transition={{ duration: 0.75, ease: 'easeOut' }}
                              style={{ backgroundColor: p.color }}
                              className="absolute left-1/2 top-1/2 w-2 h-2 rounded-full"
                            />
                          ))}
                        </div>
                      )}
                    </AnimatePresence>

                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`text-[12px] font-medium ${isExamMode ? 'text-[#e879f9]' : 'text-[#86198F]'}`}
                        style={{ fontFamily: '"Spline Sans Mono", monospace' }}
                      >
                        Gemini AI • CS201
                      </span>

                      <AnimatePresence mode="wait">
                        {selectedQuizOption === 'right' ? (
                          <motion.span
                            key="pts-won"
                            initial={{ scale: 0.7, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full border ${
                              isExamMode
                                ? 'bg-[#e879f9]/15 text-[#e879f9] border-[#e879f9]/40'
                                : 'bg-[#FDF4FF] text-[#86198F] border-[#D946EF]/40'
                            }`}
                          >
                            +10 Leaderboard Pts
                          </motion.span>
                        ) : selectedQuizOption === 'wrong' ? (
                          <motion.span
                            key="try-again"
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            className={`text-[11px] font-semibold ${isExamMode ? 'text-[#e879f9]' : 'text-[#86198F]'}`}
                          >
                            Try O(n²)
                          </motion.span>
                        ) : (
                          <span key="prompt" className={`text-[11px] font-medium ${isExamMode ? 'text-[#34d399]' : 'text-[#065F46]'}`}>
                            Tap to answer
                          </span>
                        )}
                      </AnimatePresence>
                    </div>

                    <p className={`text-[13px] font-semibold ${isExamMode ? 'text-[#e8eaf6]' : 'text-[#18181B]'}`}>
                      What is the worst-case time complexity of QuickSort?
                    </p>

                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setSelectedQuizOption('wrong')}
                        className={`px-3 py-2 rounded-lg border text-[12px] flex items-center justify-between transition cursor-pointer ${
                          selectedQuizOption === 'wrong'
                            ? isExamMode
                              ? 'bg-[#e879f9]/15 border-[#e879f9] text-[#e879f9]'
                              : 'bg-[#FDF4FF] border-[#D946EF] text-[#86198F]'
                            : isExamMode
                            ? 'bg-white/[0.04] border-white/10 text-[#8b90a8] hover:border-[#e879f9]/50'
                            : 'bg-white border-[#E4E4E7] text-[#52525B] hover:border-[#D946EF]/50'
                        }`}
                        style={{ fontFamily: '"Spline Sans Mono", monospace' }}
                      >
                        <span>O(n log n)</span>
                        {selectedQuizOption === 'wrong' && <XCircle className="w-3.5 h-3.5 text-[#e879f9]" />}
                      </button>

                      <button
                        type="button"
                        onClick={() => setSelectedQuizOption('right')}
                        className={`px-3 py-2 rounded-lg border text-[12px] flex items-center justify-between transition cursor-pointer ${
                          selectedQuizOption === 'right'
                            ? isExamMode
                              ? 'bg-[#34d399]/15 border-[#34d399] text-[#34d399] font-semibold'
                              : 'bg-[#ECFDF5] border-[#10B981] text-[#065F46] font-semibold shadow-xs'
                            : isExamMode
                            ? 'bg-white/[0.04] border-white/10 text-[#e8eaf6] hover:border-[#34d399]'
                            : 'bg-white border-[#E4E4E7] text-[#18181B] hover:border-[#10B981]'
                        }`}
                        style={{ fontFamily: '"Spline Sans Mono", monospace' }}
                      >
                        <span>O(n²)</span>
                        {selectedQuizOption === 'right' && <CheckCircle2 className="w-3.5 h-3.5 text-[#34d399]" />}
                      </button>
                    </div>

                    <AnimatePresence>
                      {selectedQuizOption === 'right' && (
                        <motion.p
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: 'auto' }}
                          exit={{ opacity: 0, height: 0 }}
                          className={`text-[11px] leading-[16px] border rounded-lg px-2.5 py-2 ${
                            isExamMode
                              ? 'text-[#34d399] bg-[#34d399]/10 border-[#34d399]/30'
                              : 'text-[#065F46] bg-[#ECFDF5] border-[#10B981]/30'
                          }`}
                        >
                          ✓ Unbalanced pivots (already sorted input) degrade QuickSort to n + (n−1) + … = O(n²).
                        </motion.p>
                      )}
                    </AnimatePresence>
                  </div>
                </NeonSpotlightCard>

                {/* Stage 3: 8:30 AM • Exam Morning Confidence */}
                <NeonSpotlightCard
                  id="leaderboard"
                  isExamMode={isExamMode}
                  className={`${mobileJourneyTab === 'leaderboard' ? 'block' : 'hidden lg:block'} ${
                    isExamMode ? 'shadow-2xl shadow-black/40' : 'shadow-xl shadow-[#10B981]/10'
                  }`}
                >
                  <div className="flex flex-col gap-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`text-[12px] font-medium px-3 py-1 rounded-full border ${
                          isExamMode
                            ? 'bg-[#34d399]/15 text-[#34d399] border-[#34d399]/40'
                            : 'bg-[#ECFDF5] text-[#065F46] border-[#10B981]/40'
                        }`}
                        style={{ fontFamily: '"Spline Sans Mono", monospace' }}
                      >
                        8:30 AM • Exam Morning
                      </span>
                      <Trophy className={`w-4 h-4 ${isExamMode ? 'text-[#34d399]' : 'text-[#065F46]'}`} />
                    </div>
                    <h3
                      className={`text-[16px] leading-[22px] font-semibold tracking-[-0.1px] ${
                        isExamMode ? 'text-[#e8eaf6]' : 'text-[#18181B]'
                      }`}
                      style={{ fontFamily: '"Red Hat Text", sans-serif' }}
                    >
                      Exam Morning Confidence
                    </h3>
                    <p className={`text-[13px] leading-[19px] text-balance ${isExamMode ? 'text-[#8b90a8]' : 'text-[#52525B]'}`}>
                      Climb the Campus Contributor Leaderboard and walk into the exam hall fully prepared.
                    </p>
                  </div>

                  <div className="flex flex-col gap-3">
                    <div
                      className={`p-3 rounded-xl border flex items-end justify-between gap-3 ${
                        isExamMode ? 'bg-[#0d0f1a]/80 border-white/[0.08]' : 'bg-[#FAFAFA] border-[#E4E4E7]'
                      }`}
                    >
                      <div className="space-y-0.5">
                        <div
                          className={`text-[11px] ${isExamMode ? 'text-[#8b90a8]' : 'text-[#52525B]'}`}
                          style={{ fontFamily: '"Spline Sans Mono", monospace' }}
                        >
                          RANK CLIMB
                        </div>
                        <div className={`text-[15px] font-bold ${isExamMode ? 'text-[#e8eaf6]' : 'text-[#18181B]'}`}>
                          <RollingNumber from={12} to={1} prefix="#" suffix=" Rank" />
                        </div>
                        <div className={`text-[12px] font-semibold ${isExamMode ? 'text-[#34d399]' : 'text-[#065F46]'}`}>
                          <RollingNumber from={0} to={1450} suffix=" XP" formatComma />
                        </div>
                      </div>

                      <div className="flex items-end gap-1.5 h-12">
                        <motion.div
                          initial={{ scaleY: 0 }}
                          whileInView={{ scaleY: 1 }}
                          viewport={{ once: true, amount: 0.4 }}
                          transition={{ duration: 0.55, delay: 0.15 }}
                          style={{ transformOrigin: 'bottom' }}
                          className={`w-4 h-7 rounded-t-md border ${
                            isExamMode
                              ? 'bg-[#e879f9]/25 border-[#e879f9]/60'
                              : 'bg-[#FDF4FF] border-[#D946EF]/50'
                          }`}
                        />
                        <motion.div
                          initial={{ scaleY: 0 }}
                          whileInView={{ scaleY: 1 }}
                          viewport={{ once: true, amount: 0.4 }}
                          transition={{ duration: 0.65 }}
                          style={{ transformOrigin: 'bottom' }}
                          className={`w-4 h-11 rounded-t-md border ${
                            isExamMode
                              ? 'bg-[#a3e635] border-[#a3e635]/60'
                              : 'bg-[#84CC16] border-[#365314]/30'
                          }`}
                        />
                        <motion.div
                          initial={{ scaleY: 0 }}
                          whileInView={{ scaleY: 1 }}
                          viewport={{ once: true, amount: 0.4 }}
                          transition={{ duration: 0.5, delay: 0.25 }}
                          style={{ transformOrigin: 'bottom' }}
                          className={`w-4 h-5 rounded-t-md border ${
                            isExamMode
                              ? 'bg-[#34d399]/25 border-[#34d399]/60'
                              : 'bg-[#ECFDF5] border-[#10B981]/50'
                          }`}
                        />
                      </div>
                    </div>

                    <motion.div
                      initial={{ opacity: 0, y: 20, scale: 0.96 }}
                      whileInView={{ opacity: 1, y: 0, scale: 1 }}
                      viewport={{ once: true, amount: 0.4 }}
                      transition={{ type: 'spring', stiffness: 200, damping: 20 }}
                      className={`p-3 rounded-xl border flex items-center justify-between gap-2 shadow-xs ${
                        isExamMode
                          ? 'bg-[#34d399]/10 border-[#34d399]/35'
                          : 'bg-[#ECFDF5]/60 border-[#10B981]/40'
                      }`}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <Trophy className={`w-4 h-4 shrink-0 ${isExamMode ? 'text-[#34d399]' : 'text-[#065F46]'}`} />
                        <span
                          className={`text-[12px] font-medium shrink-0 ${
                            isExamMode ? 'text-[#a3e635]' : 'text-[#365314]'
                          }`}
                          style={{ fontFamily: '"Spline Sans Mono", monospace' }}
                        >
                          #1 Rank
                        </span>
                        <span className={`text-[14px] font-semibold truncate ${isExamMode ? 'text-[#e8eaf6]' : 'text-[#18181B]'}`}>
                          Aarav Mehta
                        </span>
                      </div>
                      <span
                        className={`shrink-0 inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-0.5 rounded-full border ${
                          isExamMode
                            ? 'bg-[#a3e635]/15 text-[#a3e635] border-[#a3e635]/40'
                            : 'bg-[#ECFCCB] text-[#365314] border-[#84CC16]/40'
                        }`}
                      >
                        <Award className="w-3 h-3" />
                        PYQ Pioneer
                      </span>
                    </motion.div>
                  </div>
                </NeonSpotlightCard>
              </div>
            </div>
          </div>
        </section>

        {/* 3.5 Exam-Night FAQ Accordion */}
        <section
          id="faq"
          className="relative w-full py-6 sm:py-14 overflow-hidden"
        >
          <div className="relative z-10 max-w-4xl mx-auto w-full px-4 sm:px-6 lg:px-8 flex flex-col gap-6">
            <div
              className={`flex flex-col items-center text-center gap-1.5 rounded-2xl px-5 py-4 backdrop-blur-md border shadow-sm mx-auto ${
                isExamMode
                  ? 'bg-[#0d0f1a]/75 border-white/10'
                  : 'bg-white/80 border-white/60'
              }`}
            >
              <span
                className={`inline-flex items-center gap-1.5 text-[12px] font-medium px-3 py-1 rounded-full border ${
                  isExamMode
                    ? 'bg-[#e879f9]/15 text-[#e879f9] border-[#e879f9]/40'
                    : 'bg-[#fae8ff] text-[#86198f] border-[#c026d3]/30'
                }`}
                style={{ fontFamily: '"Spline Sans Mono", monospace' }}
              >
                <HelpCircle className={`w-3.5 h-3.5 ${isExamMode ? 'text-[#e879f9]' : 'text-[#c026d3]'}`} />
                EXAM-NIGHT FAQ
              </span>
              <h2
                className={`text-[24px] leading-[30px] font-semibold tracking-[-0.4px] ${
                  isExamMode ? 'text-[#e8eaf6]' : 'text-[#14171f]'
                }`}
                style={{ fontFamily: '"Red Hat Text", sans-serif' }}
              >
                Quick Answers Before You Start
              </h2>
            </div>

            <div className="flex flex-col gap-3">
              {FAQ_ITEMS.map((item, idx) => {
                const isOpen = openFaqIndex === idx;
                const hideOnMobile = idx >= 3 && !showAllFaqs;
                return (
                  <div
                    key={item.question}
                    className={`${hideOnMobile ? 'hidden md:block' : ''} rounded-2xl border transition-colors duration-200 overflow-hidden ${
                      isExamMode
                        ? isOpen
                          ? 'bg-[#141828]/90 backdrop-blur-xl border-[#a3e635]/60 shadow-[0_0_20px_rgba(163,230,53,0.12)]'
                          : 'bg-[#141828]/80 backdrop-blur-xl border-white/[0.06] hover:border-[#e879f9]/40'
                        : isOpen
                        ? 'bg-white border-[#65a30d]/50'
                        : 'bg-white border-[rgba(20,30,10,0.06)] hover:border-[#c026d3]/40'
                    }`}
                    style={!isExamMode ? { boxShadow: 'var(--card-shadow)' } : undefined}
                  >
                    <button
                      type="button"
                      onClick={() => setOpenFaqIndex(isOpen ? null : idx)}
                      aria-expanded={isOpen}
                      className="w-full px-5 py-4 flex items-center justify-between gap-4 text-left cursor-pointer"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span
                          className={`shrink-0 text-[11px] font-medium px-2.5 py-0.5 rounded-full border ${
                            isExamMode
                              ? isOpen
                                ? 'bg-[#a3e635]/15 text-[#a3e635] border-[#a3e635]/40'
                                : 'bg-white/[0.06] text-[#8b90a8] border-white/10'
                              : isOpen
                              ? 'bg-[#ECFCCB] text-[#365314] border-[#84CC16]/50'
                              : 'bg-[#F4F7F5] text-[#52525B] border-[#E4E4E7]'
                          }`}
                          style={{ fontFamily: '"Spline Sans Mono", monospace' }}
                        >
                          {item.tag}
                        </span>
                        <span
                          className={`text-[15px] font-semibold leading-snug ${
                            isExamMode ? 'text-[#e8eaf6]' : 'text-[#18181B]'
                          }`}
                          style={{ fontFamily: '"Red Hat Text", sans-serif' }}
                        >
                          {item.question}
                        </span>
                      </div>

                      <motion.span
                        animate={{ rotate: isOpen ? 180 : 0 }}
                        transition={{ duration: 0.2 }}
                        className={`shrink-0 p-1 rounded-full ${
                          isExamMode
                            ? isOpen
                              ? 'bg-[#a3e635]/15 text-[#a3e635]'
                              : 'text-[#8b90a8]'
                            : isOpen
                            ? 'bg-[#ECFCCB] text-[#365314]'
                            : 'text-[#52525B]'
                        }`}
                      >
                        <ChevronDown className="w-4 h-4" />
                      </motion.span>
                    </button>

                    <AnimatePresence initial={false}>
                      {isOpen && (
                        <motion.div
                          key="content"
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: 'auto', opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                          className="overflow-hidden"
                        >
                          <div
                            className={`px-5 pb-4 text-[13px] leading-[20px] border-t mt-1 pt-3 ${
                              isExamMode
                                ? 'text-[#8b90a8] border-white/[0.06]'
                                : 'text-[#52525B] border-[#E4E4E7]/60'
                            }`}
                          >
                            {item.answer}
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                );
              })}
              {FAQ_ITEMS.length > 3 && (
                <button
                  type="button"
                  onClick={() => setShowAllFaqs((prev) => !prev)}
                  className={`md:hidden self-center min-h-[40px] px-4 py-2 rounded-full text-xs font-bold border transition cursor-pointer ${
                    isExamMode
                      ? 'bg-white/5 border-white/15 text-slate-200'
                      : 'bg-white border-slate-200 text-slate-700'
                  }`}
                >
                  {showAllFaqs ? 'Show fewer FAQs' : `Show all ${FAQ_ITEMS.length} FAQs`}
                </button>
              )}
            </div>
          </div>
        </section>

        {/* 4. Neon-Accented CTA Banner */}
        <section className="relative w-full py-6 sm:py-10 overflow-hidden">
          <div className="max-w-6xl mx-auto w-full px-4 sm:px-6 lg:px-8">
            <div
              className={`relative overflow-hidden p-5 sm:p-8 lg:p-12 rounded-2xl text-white shadow-xl flex flex-col md:flex-row items-start md:items-center justify-between gap-4 sm:gap-6 ${
                isExamMode ? 'bg-[#141828] border border-white/[0.08]' : 'bg-[#18181B]'
              }`}
            >
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -top-20 -left-16 w-72 h-72 rounded-full bg-[#84CC16]/25 blur-3xl"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -bottom-20 -right-16 w-80 h-80 rounded-full bg-[#D946EF]/30 blur-3xl"
              />

              <div className="relative z-10 flex flex-col gap-1.5">
                <h2
                  className="text-[22px] leading-[28px] sm:text-[28px] sm:leading-[34px] lg:text-[36px] lg:leading-[42px] font-semibold tracking-[-0.5px] lg:tracking-[-0.75px] text-white text-balance"
                  style={{ fontFamily: '"Red Hat Text", sans-serif' }}
                >
                  Your Best Semester Starts Here.
                </h2>
                <p className="text-[14px] leading-[21px] text-[#E4E4E7]">
                  Join CSE, DSAI, and ECE students revising smarter with AcademiaPYQ.
                </p>
              </div>

              <motion.button
                type="button"
                onClick={onGetStarted}
                whileHover={shouldReduceMotion ? undefined : { scale: 1.03 }}
                whileTap={shouldReduceMotion ? undefined : { scale: 0.98 }}
                className={`relative z-10 shrink-0 inline-flex items-center gap-2 px-8 py-3.5 rounded-full text-[#18181B] text-[14px] font-semibold transition cursor-pointer ${
                  isExamMode
                    ? 'bg-[#a3e635] shadow-[0_0_24px_rgba(163,230,53,0.45)]'
                    : 'bg-[#84CC16] shadow-lg shadow-[#84CC16]/30 hover:brightness-105'
                }`}
              >
                <span>Create Free Student Account</span>
                <ArrowRight className="w-4 h-4" />
              </motion.button>
            </div>
          </div>
        </section>
      </main>

      {/* Minimal Frosted Footer */}
      <footer
        className={`relative z-10 max-w-6xl mx-auto w-full px-6 lg:px-8 py-4 mb-4 rounded-2xl border backdrop-blur-md flex flex-col sm:flex-row items-center justify-between gap-4 ${
          isExamMode
            ? 'bg-[#0d0f1a]/75 border-white/10'
            : 'bg-white/80 border-white/60 shadow-sm'
        }`}
      >
        <span className={`text-[13px] ${isExamMode ? 'text-[#8b90a8]' : 'text-[#52525B]'}`}>
          AcademiaPYQ • Built for CSE, DSAI &amp; ECE
        </span>
        <div className="flex items-center gap-6">
          {['exam-journey', 'branches', 'ai-quiz', 'leaderboard'].map((id) => (
            <a
              key={id}
              href={`#${id}`}
              className={`text-[12px] font-medium capitalize ${
                isExamMode ? 'text-[#8b90a8] hover:text-[#e8eaf6]' : 'text-[#52525B] hover:text-[#18181B]'
              }`}
            >
              {id === 'exam-journey' ? 'Exam Journey' : id === 'ai-quiz' ? 'AI Quiz' : id}
            </a>
          ))}
        </div>
      </footer>

      {/* Wallpaper Gallery Modal for Animated Study Boy & Page Wallpaper */}
      <WallpaperGalleryModal
        isOpen={isWallpaperGalleryOpen}
        onClose={() => setIsWallpaperGalleryOpen(false)}
        initialTarget={wallpaperGalleryTarget}
        pageWallpaperId={pageWallpaper}
        boyWallpaperId={boyWallpaper}
        customWallpaperUrl={customWallpaperUrl}
        wallpaperBlur={wallpaperBlur}
        wallpaperBrightness={wallpaperBrightness}
        boyStyle={boyStyle}
        stylePreset={stylePreset}
        onSelectPageWallpaper={handleSelectPageWallpaper}
        onSelectBoyWallpaper={handleSelectBoyWallpaper}
        onUploadCustomWallpaper={handleUploadCustomWallpaper}
        onChangeBlur={handleChangeBlur}
        onChangeBrightness={handleChangeBrightness}
        onChangeBoyStyle={handleChangeBoyStyle}
        onChangeStylePreset={handleChangeStylePreset}
        isExamMode={isExamMode}
      />
    </div>
  );
};
