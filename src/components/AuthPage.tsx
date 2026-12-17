import React, { useRef, useState } from 'react';
import {
  motion,
  AnimatePresence,
  useMotionValue,
  useSpring,
  useTransform,
  useReducedMotion,
} from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Sparkles,
  Award,
  Mail,
  Lock,
  Eye,
  EyeOff,
  User,
  Zap,
  ShieldCheck,
  AlertCircle,
  Loader2,
} from 'lucide-react';
import { authGoogle, authLogin, authRegister, authResetPassword, authSendOtp } from '../services/api.js';
import { isCapacitorApk } from '../services/nativeBridge.js';

export type AuthBranch = 'CSE' | 'DSAI' | 'ECE';

export interface AuthSuccessPayload {
  name: string;
  email: string;
  branch: AuthBranch;
  semester: number;
  rememberMe?: boolean;
}

interface AuthPageProps {
  onBack: () => void;
  onAuthSuccess: (payload: AuthSuccessPayload) => void;
}

declare global {
  interface Window {
    google?: {
      accounts?: {
        oauth2?: {
          initTokenClient: (config: {
            client_id: string;
            scope: string;
            hd?: string;
            prompt?: string;
            callback: (response: { access_token?: string; error?: string; error_description?: string }) => void;
          }) => {
            requestAccessToken: (overrideConfig?: { prompt?: string }) => void;
          };
        };
      };
    };
  }
}

const BRANCH_META: Record<
  AuthBranch,
  {
    count: string;
    accentHex: string;
    badgeBg: string;
    badgeText: string;
    pillBg: string;
    pillBorder: string;
    pillText: string;
    glowRgba: string;
  }
> = {
  CSE: {
    count: '420+ Verified CSE PYQs Ready',
    accentHex: '#84CC16',
    badgeBg: 'bg-[#84CC16]',
    badgeText: 'text-[#18181B]',
    pillBg: 'bg-[#ECFCCB]',
    pillBorder: 'border-[#84CC16]/50',
    pillText: 'text-[#365314]',
    glowRgba: 'rgba(132, 204, 22, 0.28)',
  },
  DSAI: {
    count: '310+ Verified DSAI PYQs Ready',
    accentHex: '#D946EF',
    badgeBg: 'bg-[#D946EF]',
    badgeText: 'text-white',
    pillBg: 'bg-[#FDF4FF]',
    pillBorder: 'border-[#D946EF]/45',
    pillText: 'text-[#86198F]',
    glowRgba: 'rgba(217, 70, 239, 0.26)',
  },
  ECE: {
    count: '380+ Verified ECE PYQs Ready',
    accentHex: '#10B981',
    badgeBg: 'bg-[#10B981]',
    badgeText: 'text-[#18181B]',
    pillBg: 'bg-[#ECFDF5]',
    pillBorder: 'border-[#10B981]/50',
    pillText: 'text-[#065F46]',
    glowRgba: 'rgba(16, 185, 129, 0.28)',
  },
};

const SEMESTERS = [1, 2, 3, 4, 5, 6, 7, 8];

export const AuthPage: React.FC<AuthPageProps> = ({ onBack, onAuthSuccess }) => {
  const [isSignUp, setIsSignUp] = useState(false);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [branch, setBranch] = useState<AuthBranch>('CSE');
  const [semester, setSemester] = useState<number>(3);
  const [accessGranted, setAccessGranted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authSuccessMsg, setAuthSuccessMsg] = useState<string | null>(null);
  const [rememberMe, setRememberMe] = useState(true);
  const [isResetMode, setIsResetMode] = useState(false);
  const [otpSent, setOtpSent] = useState(false);
  const [otpCode, setOtpCode] = useState('');
  const [sendingOtp, setSendingOtp] = useState(false);
  const shouldReduceMotion = useReducedMotion();

  // Page-wide cursor parallax for background floating chips
  const pageMouseX = useMotionValue(0);
  const pageMouseY = useMotionValue(0);
  const smoothPageX = useSpring(pageMouseX, { stiffness: 90, damping: 20 });
  const smoothPageY = useSpring(pageMouseY, { stiffness: 90, damping: 20 });

  const chip1X = useTransform(smoothPageX, [-1, 1], [-12, 12]);
  const chip1Y = useTransform(smoothPageY, [-1, 1], [-8, 8]);
  const chip2X = useTransform(smoothPageX, [-1, 1], [14, -14]);
  const chip2Y = useTransform(smoothPageY, [-1, 1], [10, -10]);
  const chip3X = useTransform(smoothPageX, [-1, 1], [-10, 10]);
  const chip3Y = useTransform(smoothPageY, [-1, 1], [12, -12]);

  const handlePageMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const nx = (e.clientX / window.innerWidth) * 2 - 1;
    const ny = (e.clientY / window.innerHeight) * 2 - 1;
    pageMouseX.set(nx);
    pageMouseY.set(ny);
  };

  // 3D Cursor-Tilt Digital Campus ID Pass
  const cardRef = useRef<HTMLDivElement>(null);
  const cardMouseX = useMotionValue(0);
  const cardMouseY = useMotionValue(0);
  const smoothCardX = useSpring(cardMouseX, { stiffness: 200, damping: 20 });
  const smoothCardY = useSpring(cardMouseY, { stiffness: 200, damping: 20 });

  const rotateX = useTransform(smoothCardY, [-1, 1], [9, -9]);
  const rotateY = useTransform(smoothCardX, [-1, 1], [-10, 10]);
  const [sheenPos, setSheenPos] = useState({ x: 50, y: 50, active: false });

  const handleCardPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = cardRef.current?.getBoundingClientRect();
    if (!rect) return;
    const px = ((e.clientX - rect.left) / rect.width) * 100;
    const py = ((e.clientY - rect.top) / rect.height) * 100;
    setSheenPos({ x: px, y: py, active: true });

    const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;
    cardMouseX.set(Math.max(-1, Math.min(1, nx)));
    cardMouseY.set(Math.max(-1, Math.min(1, ny)));
  };

  const handleCardPointerLeave = () => {
    cardMouseX.set(0);
    cardMouseY.set(0);
    setSheenPos((prev) => ({ ...prev, active: false }));
  };

  // Strict @iiitnr.edu.in domain validation
  const isValidCollegeEmail = /^[a-zA-Z0-9._%+-]+@iiitnr\.edu\.in$/i.test(email.trim());

  // 3-bar password strength meter (Weak / Medium / Strong)
  const passwordStrength = (() => {
    if (!password) return 0;
    let score = 0;
    if (password.length >= 6) score += 1;
    if (password.length >= 8 && (/[0-9]/.test(password) || /[A-Z]/.test(password))) score += 1;
    if (password.length >= 8 && /[A-Z]/.test(password) && /[^A-Za-z0-9]/.test(password)) score += 1;
    return Math.min(3, Math.max(1, score));
  })();

  const strengthMeta =
    passwordStrength === 3
      ? {
          label: 'Strong',
          hint: 'Great! Ready to activate pass.',
          badgeCls: 'bg-[#ECFDF5] text-[#065F46] border-[#10B981]/50',
        }
      : passwordStrength === 2
      ? {
          label: 'Medium',
          hint: 'Add uppercase & symbol for Strong',
          badgeCls: 'bg-[#ECFCCB] text-[#365314] border-[#84CC16]/50',
        }
      : {
          label: 'Weak',
          hint: 'Use 8+ chars, number & symbol',
          badgeCls: 'bg-[#FDF4FF] text-[#86198F] border-[#D946EF]/45',
        };

  const completeAuthenticatedEntry = (user: {
    name: string;
    email: string;
    branch: AuthBranch;
    semester: number;
  }, token: string) => {
    sessionStorage.setItem('academia_auth_token', token);
    sessionStorage.setItem('academia_token', token);
    if (rememberMe) {
      localStorage.setItem('academia_auth_token', token);
      localStorage.setItem('academia_token', token);
    } else {
      localStorage.removeItem('academia_auth_token');
      localStorage.removeItem('academia_token');
    }
    setFullName(user.name);
    setEmail(user.email);
    setAccessGranted(true);
    setTimeout(() => {
      onAuthSuccess({
        name: user.name,
        email: user.email,
        branch: user.branch,
        semester: user.semester,
        rememberMe,
      });
    }, 800);
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (accessGranted || submitting) return;

    setAuthError(null);
    setAuthSuccessMsg(null);
    const cleanEmail = email.trim().toLowerCase();

    if (!isResetMode && isSignUp && fullName.trim().length < 2) {
      setAuthError('Please enter your full name (at least 2 characters).');
      return;
    }

    if (!isValidCollegeEmail) {
      setAuthError('Only official @iiitnr.edu.in college email addresses are allowed.');
      return;
    }

    if (password.length < 6) {
      setAuthError('Password must be at least 6 characters long.');
      return;
    }

    setSubmitting(true);
    try {
      if (isResetMode) {
        const resetRes = await authResetPassword({
          email: cleanEmail,
          newPassword: password,
        });
        setAuthSuccessMsg(resetRes.message);
        setIsResetMode(false);
        setPassword('');
        return;
      }

      if (isSignUp && !otpSent) {
        const otpRes = await authSendOtp({
          email: cleanEmail,
          name: fullName.trim(),
        });
        setOtpSent(true);
        setAuthSuccessMsg(otpRes.message);
        return;
      }

      if (isSignUp && !/^\d{6}$/.test(otpCode.trim())) {
        setAuthError('Please enter the 6-digit OTP sent to your @iiitnr.edu.in inbox.');
        return;
      }

      const res = isSignUp
        ? await authRegister({
            name: fullName.trim(),
            email: cleanEmail,
            password,
            otp: otpCode.trim(),
            branch,
            semester,
          })
        : await authLogin({
            email: cleanEmail,
            password,
            branch,
            semester,
          });

      completeAuthenticatedEntry(
        {
          name: res.user.name,
          email: res.user.email,
          branch: res.user.branch,
          semester: res.user.semester,
        },
        res.token
      );
    } catch (err: any) {
      setAuthError(err.message || 'Authentication failed. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleSignIn = () => {
    if (accessGranted || submitting) return;
    setAuthError(null);

    if (isCapacitorApk()) {
      setIsResetMode(false);
      setAuthError(
        'Google Sign-In is disabled for college accounts. Please sign in or create an account below with your @iiitnr.edu.in email and password.'
      );
      return;
    }

    const googleClientId = (import.meta as any).env?.VITE_GOOGLE_CLIENT_ID as string | undefined;
    if (!googleClientId) {
      setAuthError(
        'Google OAuth is not configured yet. Add VITE_GOOGLE_CLIENT_ID to .env and restart the server to show your device Google accounts.'
      );
      return;
    }

    const oauth2 = window.google?.accounts?.oauth2;
    if (!oauth2) {
      setAuthError('Google Sign-In script is still loading. Please try again in a moment.');
      return;
    }

    const tokenClient = oauth2.initTokenClient({
      client_id: googleClientId,
      scope: 'openid email profile',
      hd: 'iiitnr.edu.in',
      prompt: 'select_account',
      callback: async (tokenResponse) => {
        if (tokenResponse.error || !tokenResponse.access_token) {
          setAuthError(
            tokenResponse.error_description || 'Google account selection was cancelled or failed.'
          );
          return;
        }

        setSubmitting(true);
        try {
          const res = await authGoogle({
            accessToken: tokenResponse.access_token,
            branch,
            semester,
          });
          completeAuthenticatedEntry(
            {
              name: res.user.name,
              email: res.user.email,
              branch: res.user.branch,
              semester: res.user.semester,
            },
            res.token
          );
        } catch (err: any) {
          setAuthError(
            err.message || 'Only @iiitnr.edu.in Google accounts are allowed.'
          );
        } finally {
          setSubmitting(false);
        }
      },
    });

    tokenClient.requestAccessToken({ prompt: 'select_account' });
  };

  const meta = BRANCH_META[branch];

  return (
    <div
      onMouseMove={shouldReduceMotion ? undefined : handlePageMouseMove}
      className="relative min-h-screen w-full overflow-x-hidden max-w-full flex flex-col pt-safe pb-safe bg-gradient-to-br from-[#07261B] via-[#0E3B2B] to-[#134E3A] text-[#18181B] antialiased selection:bg-[#ECFCCB] selection:text-[#18181B]"
      style={{ fontFamily: '"Instrument Sans", sans-serif' }}
    >
      {/* Clipped Backdrop Container (prevents double scrollbars) */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
      {/* Layer 0: Lush Sunlit Emerald Nature Canopy Backdrop (Static) */}
      <img
        src="/images/nature-canopy-bg.jpg"
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 w-full h-full object-cover object-center select-none"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#07261B]/45 via-[#07261B]/25 to-[#07261B]/60"
      />

      {/* Layer 1: Subtle Architectural Grid Lines (opacity-10) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-10"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(236, 253, 245, 0.55) 1px, transparent 1px), linear-gradient(to bottom, rgba(236, 253, 245, 0.55) 1px, transparent 1px)',
          backgroundSize: '42px 42px',
        }}
      />

      {/* Layer 2: Soft Drifting Sunbeams in Electric Lime (#84CC16) & Neon Mint (#10B981) */}
      <motion.div
        aria-hidden="true"
        animate={
          shouldReduceMotion
            ? undefined
            : { opacity: [0.16, 0.28, 0.16], x: [0, 24, 0], rotate: [-18, -14, -18] }
        }
        transition={{ duration: 9, repeat: Infinity, ease: 'easeInOut' }}
        style={{ willChange: 'transform, opacity' }}
        className="pointer-events-none absolute -top-32 left-1/4 w-[280px] h-[680px] bg-gradient-to-b from-[#84CC16]/35 via-[#10B981]/15 to-transparent blur-3xl -rotate-12"
      />
      <motion.div
        aria-hidden="true"
        animate={
          shouldReduceMotion
            ? undefined
            : { opacity: [0.14, 0.25, 0.14], x: [0, -20, 0], rotate: [16, 20, 16] }
        }
        transition={{ duration: 11, repeat: Infinity, ease: 'easeInOut' }}
        style={{ willChange: 'transform, opacity' }}
        className="pointer-events-none absolute -top-24 right-1/4 w-[260px] h-[640px] bg-gradient-to-b from-[#10B981]/35 via-[#84CC16]/12 to-transparent blur-3xl rotate-12"
      />

      {/* Layer 3: Subtle Canopy Wind-Sway Vignette (Zero Heavy Vector Clutter) */}
      {/* Layer 4: Drifting Canopy Leaves */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        {/* 4 Gentle Drifting Bamboo-Leaf Silhouettes */}
        {!shouldReduceMotion &&
          [
            { left: '14%', delay: 0, duration: 13 },
            { left: '38%', delay: 4, duration: 15 },
            { left: '72%', delay: 2, duration: 14 },
            { left: '88%', delay: 6, duration: 16 },
          ].map((leaf, i) => (
            <motion.svg
              key={`leaf-${i}`}
              viewBox="0 0 24 12"
              style={{ left: leaf.left, top: '-24px', willChange: 'transform, opacity' }}
              animate={{
                y: ['0vh', '105vh'],
                x: [0, i % 2 === 0 ? 45 : -45, i % 2 === 0 ? -20 : 20],
                rotate: [0, 140, 260],
                opacity: [0, 0.55, 0.55, 0],
              }}
              transition={{
                duration: leaf.duration,
                repeat: Infinity,
                delay: leaf.delay,
                ease: 'linear',
              }}
              className="absolute w-5 h-2.5 text-[#84CC16]"
            >
              <path
                d="M1 6 C7 1, 17 1, 23 6 C17 11, 7 11, 1 6 Z"
                fill="currentColor"
                fillOpacity="0.65"
              />
            </motion.svg>
          ))}
      </div>

      {/* Layer 5: 3 Floating Ambient Glass Tokens with Async Floating + Cursor Parallax */}
      <motion.div
        aria-hidden="true"
        style={{ x: shouldReduceMotion ? 0 : chip1X, y: shouldReduceMotion ? 0 : chip1Y, fontFamily: '"JetBrains Mono", monospace' }}
        animate={shouldReduceMotion ? undefined : { y: [-6, 6, -6] }}
        transition={{ duration: 6.2, repeat: Infinity, ease: 'easeInOut' }}
        className="pointer-events-none hidden xl:flex absolute top-[44%] left-8 z-10 items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#0B2A1E]/90 border border-white/25 shadow-lg text-[12px] font-medium text-white"
      >
        <CheckCircle2 className="w-3.5 h-3.5 text-[#10B981]" />
        <span>CS201 • Solved ✓</span>
      </motion.div>

      <motion.div
        aria-hidden="true"
        style={{ x: shouldReduceMotion ? 0 : chip2X, y: shouldReduceMotion ? 0 : chip2Y, fontFamily: '"JetBrains Mono", monospace' }}
        animate={shouldReduceMotion ? undefined : { y: [6, -6, 6] }}
        transition={{ duration: 6.8, repeat: Infinity, ease: 'easeInOut' }}
        className="pointer-events-none hidden xl:flex absolute bottom-16 left-16 z-10 items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#0B2A1E]/90 border border-white/25 shadow-lg text-[12px] font-medium text-white"
      >
        <Sparkles className="w-3.5 h-3.5 text-[#D946EF]" />
        <span>AI Quiz • 5/5</span>
      </motion.div>

      <motion.div
        aria-hidden="true"
        style={{ x: shouldReduceMotion ? 0 : chip3X, y: shouldReduceMotion ? 0 : chip3Y, fontFamily: '"JetBrains Mono", monospace' }}
        animate={shouldReduceMotion ? undefined : { y: [-5, 7, -5] }}
        transition={{ duration: 6.5, repeat: Infinity, ease: 'easeInOut' }}
        className="pointer-events-none hidden xl:flex absolute top-[56%] right-8 z-10 items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#0B2A1E]/90 border border-white/25 shadow-lg text-[12px] font-medium text-white"
      >
        <Award className="w-3.5 h-3.5 text-[#84CC16]" />
        <span>#1 Campus Rank</span>
      </motion.div>
      </div>

      {/* Top-Left Back to Home */}
      <header className="relative z-30 lg:absolute lg:top-4 lg:left-5 w-full lg:w-auto px-3 sm:px-6 lg:px-0 pt-3 lg:pt-0 flex items-center justify-start">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 sm:px-4 sm:py-2 rounded-full bg-white/85 backdrop-blur-md border border-white/40 text-[#18181B] text-[12px] font-medium shadow-md hover:bg-white transition cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
          <span>Back to Home</span>
        </button>
      </header>

      {/* Unified Split-Glass Centerpiece */}
      <main className="relative z-20 flex-1 w-full max-w-md lg:max-w-[1040px] mx-auto px-3 sm:px-6 lg:px-8 py-2.5 sm:py-4 flex items-center">
        <div className="w-full rounded-2xl sm:rounded-3xl overflow-hidden shadow-2xl border border-white/25 grid grid-cols-1 lg:grid-cols-12">
          {/* Left Side: Crisp Smoked Emerald Glass + 3D 'AcademiaPYQ Digital Campus ID Pass' (Desktop Only) */}
          <section
            aria-label="Digital Campus ID Pass"
            className="hidden lg:flex lg:flex-col lg:order-1 lg:col-span-6 p-4 sm:p-6 bg-[#0B2A1E]/78 backdrop-blur-xs border-t lg:border-t-0 lg:border-r border-white/15 justify-between gap-4"
          >
            <div className="space-y-3">
              <div className="flex items-start justify-between gap-3">
                <h2
                  className="text-[20px] sm:text-[22px] leading-[26px] font-bold text-white tracking-tight"
                  style={{ fontFamily: '"Red Hat Text", sans-serif' }}
                >
                  AcademiaPYQ
                  <br />
                  Digital Campus ID Pass
                </h2>

                <span
                  className="shrink-0 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#10B981]/20 border border-[#34d399]/40 text-[#34d399] text-[11px] font-semibold"
                  style={{ fontFamily: '"JetBrains Mono", monospace' }}
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-[#34d399] animate-pulse" />
                  LIVE PREVIEW
                </span>
              </div>

              <p className="text-[13px] leading-[19px] text-white/75">
                Your verified <span className="text-[#a3e635] font-medium">@iiitnr.edu.in</span> pass updates live as you select your branch and semester.
              </p>

              <div className="grid grid-cols-3 gap-2 pt-1">
                <div className="px-2.5 py-2 rounded-xl bg-[#0F3828]/90 border border-white/15">
                  <div className="text-[13px] font-bold text-[#a3e635]" style={{ fontFamily: '"JetBrains Mono", monospace' }}>
                    1,100+
                  </div>
                  <div className="text-[10px] text-white/75">Solved PYQs</div>
                </div>
                <div className="px-2.5 py-2 rounded-xl bg-[#0F3828]/90 border border-white/15">
                  <div className="text-[13px] font-bold text-[#e879f9]" style={{ fontFamily: '"JetBrains Mono", monospace' }}>
                    5-Min
                  </div>
                  <div className="text-[10px] text-white/75">AI Quizzes</div>
                </div>
                <div className="px-2.5 py-2 rounded-xl bg-[#0F3828]/90 border border-white/15">
                  <div className="text-[13px] font-bold text-[#34d399]" style={{ fontFamily: '"JetBrains Mono", monospace' }}>
                    Top 15
                  </div>
                  <div className="text-[10px] text-white/75">Leaderboard</div>
                </div>
              </div>
            </div>
            <motion.div
              ref={cardRef}
              onPointerMove={handleCardPointerMove}
              onPointerLeave={handleCardPointerLeave}
              initial={false}
              animate={{ rotate: sheenPos.active ? 0 : -1.5 }}
              whileHover={{ y: -4, rotate: 0 }}
              transition={{ type: 'spring', stiffness: 220, damping: 20 }}
              style={{
                rotateX,
                rotateY,
                transformPerspective: 1000,
                background: `linear-gradient(135deg, ${meta.accentHex}CC 0%, rgba(16, 185, 129, 0.7) 50%, rgba(217, 70, 239, 0.8) 100%)`,
                boxShadow: `0 24px 60px -12px rgba(0, 0, 0, 0.35), -10px -10px 36px -8px ${meta.glowRgba}, 10px 10px 36px -8px rgba(217, 70, 239, 0.25)`,
              }}
              className="relative w-full rounded-3xl p-[1.5px]"
            >
              <div className="relative w-full rounded-[22.5px] bg-white overflow-hidden">
              {/* Moving Holographic Light Sheen */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 transition-opacity duration-300 z-10"
                style={{
                  opacity: sheenPos.active ? 1 : 0,
                  background: `radial-gradient(320px circle at ${sheenPos.x}% ${sheenPos.y}%, rgba(255, 255, 255, 0.55), transparent 65%)`,
                }}
              />

              {/* Access Granted Stamp Overlay */}
              <AnimatePresence>
                {accessGranted && (
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="absolute inset-0 z-30 bg-white/75 backdrop-blur-xs flex items-center justify-center p-6"
                  >
                    <motion.div
                      initial={{ scale: 0.5, rotate: -12, opacity: 0 }}
                      animate={{ scale: 1, rotate: -4, opacity: 1 }}
                      transition={{ type: 'spring', stiffness: 360, damping: 18 }}
                      className="px-6 py-3 rounded-2xl bg-[#ECFDF5] border-2 border-[#10B981] text-[#065F46] shadow-xl shadow-[#10B981]/30 flex items-center gap-2.5"
                      style={{ fontFamily: '"JetBrains Mono", monospace' }}
                    >
                      <ShieldCheck className="w-6 h-6 text-[#10B981]" />
                      <span className="text-base sm:text-lg font-bold tracking-wider">
                        ✓ ACCESS GRANTED
                      </span>
                    </motion.div>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Top Holographic Bar */}
              <div
                className="h-2 w-full transition-all duration-300"
                style={{
                  background: `linear-gradient(90deg, ${meta.accentHex} 0%, #10B981 50%, #D946EF 100%)`,
                }}
              />

              <div className="relative z-20 p-6 flex flex-col gap-6">
                {/* Top Row */}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span
                    className="text-[12px] font-medium text-[#52525B] tracking-wide"
                    style={{ fontFamily: '"JetBrains Mono", monospace' }}
                  >
                    ACADEMIA PYQ • CAMPUS PASS
                  </span>
                  <span
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#ECFDF5] border border-[#10B981]/50 text-[11px] font-medium text-[#065F46]"
                    style={{ fontFamily: '"JetBrains Mono", monospace' }}
                  >
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#10B981]" />
                    @IIITNR.EDU.IN ONLY
                  </span>
                </div>

                {/* Middle Section */}
                <div className="flex flex-col sm:flex-row items-center gap-4">
                  <div className="relative w-24 h-24 rounded-2xl overflow-hidden border border-[#E4E4E7] bg-[#ECFDF5] shrink-0 shadow-sm">
                    <img
                      src="/images/campus-pass-avatar.png"
                      alt="Student Digital ID Avatar"
                      className="w-full h-full object-cover"
                    />
                    {fullName.trim().length > 0 && (
                      <span
                        className="absolute bottom-1 right-1 px-1.5 py-0.5 rounded-md bg-[#18181B]/90 text-[#a3e635] text-[10px] font-bold"
                        style={{ fontFamily: '"JetBrains Mono", monospace' }}
                      >
                        {fullName
                          .trim()
                          .split(/\s+/)
                          .map((w) => w[0])
                          .join('')
                          .slice(0, 2)
                          .toUpperCase()}
                      </span>
                    )}
                  </div>

                  <div className="flex-1 w-full flex flex-col gap-2 text-left">
                    <div className="flex items-center justify-between gap-2 border-b border-[#E4E4E7]/70 pb-1.5">
                      <span
                        className="text-[11px] text-[#52525B]"
                        style={{ fontFamily: '"JetBrains Mono", monospace' }}
                      >
                        STUDENT
                      </span>
                      <span
                        className="text-[12px] font-medium text-[#18181B] truncate max-w-[190px]"
                        style={{ fontFamily: '"JetBrains Mono", monospace' }}
                      >
                        {fullName.trim() || 'Future Engineer'}
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-2 border-b border-[#E4E4E7]/70 pb-1.5">
                      <span
                        className="text-[11px] text-[#52525B]"
                        style={{ fontFamily: '"JetBrains Mono", monospace' }}
                      >
                        EMAIL
                      </span>
                      <span
                        className="text-[12px] font-medium text-[#18181B] truncate max-w-[190px]"
                        style={{ fontFamily: '"JetBrains Mono", monospace' }}
                      >
                        {email.trim() || 'student@iiitnr.edu.in'}
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-0.5">
                      <div className="flex items-center gap-1.5">
                        <span
                          className="text-[11px] text-[#52525B]"
                          style={{ fontFamily: '"JetBrains Mono", monospace' }}
                        >
                          BRANCH
                        </span>
                        <motion.span
                          key={branch}
                          initial={{ scale: 0.85, opacity: 0.6 }}
                          animate={{ scale: 1, opacity: 1 }}
                          className={`text-[12px] font-semibold px-2.5 py-0.5 rounded-full ${meta.badgeBg} ${meta.badgeText}`}
                          style={{ fontFamily: '"JetBrains Mono", monospace' }}
                        >
                          {branch}
                        </motion.span>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <span
                          className="text-[11px] text-[#52525B]"
                          style={{ fontFamily: '"JetBrains Mono", monospace' }}
                        >
                          SEM
                        </span>
                        <motion.span
                          key={semester}
                          initial={{ scale: 0.85, opacity: 0.6 }}
                          animate={{ scale: 1, opacity: 1 }}
                          className="text-[12px] font-medium px-2.5 py-0.5 rounded-full bg-[#ECFDF5] text-[#065F46] border border-[#10B981]/40"
                          style={{ fontFamily: '"JetBrains Mono", monospace' }}
                        >
                          Sem {semester}
                        </motion.span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Bottom Strip: Barcode + Dynamic PYQ Count Pill */}
                <div className="pt-4 border-t border-[#E4E4E7]/80 flex flex-col sm:flex-row items-center justify-between gap-3">
                  <svg
                    className="h-7 w-28 text-[#18181B] shrink-0"
                    viewBox="0 0 112 28"
                    fill="currentColor"
                    aria-label="Campus Pass Barcode"
                  >
                    <rect x="0" y="2" width="3" height="24" />
                    <rect x="5" y="2" width="1" height="24" />
                    <rect x="9" y="2" width="4" height="24" />
                    <rect x="16" y="2" width="2" height="24" />
                    <rect x="21" y="2" width="1" height="24" />
                    <rect x="25" y="2" width="3" height="24" />
                    <rect x="31" y="2" width="2" height="24" />
                    <rect x="36" y="2" width="1" height="24" />
                    <rect x="40" y="2" width="4" height="24" />
                    <rect x="47" y="2" width="2" height="24" />
                    <rect x="52" y="2" width="3" height="24" />
                    <rect x="58" y="2" width="1" height="24" />
                    <rect x="62" y="2" width="2" height="24" />
                    <rect x="67" y="2" width="4" height="24" />
                    <rect x="74" y="2" width="1" height="24" />
                    <rect x="78" y="2" width="3" height="24" />
                    <rect x="84" y="2" width="2" height="24" />
                    <rect x="89" y="2" width="1" height="24" />
                    <rect x="93" y="2" width="4" height="24" />
                    <rect x="100" y="2" width="2" height="24" />
                    <rect x="105" y="2" width="3" height="24" />
                  </svg>

                  <span
                    className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full border text-[12px] font-medium transition-colors duration-200 ${meta.pillBg} ${meta.pillBorder} ${meta.pillText}`}
                    style={{ fontFamily: '"JetBrains Mono", monospace' }}
                  >
                    <Zap className="w-3.5 h-3.5" />
                    <span>{meta.count}</span>
                  </span>
                </div>
              </div>
              </div>
            </motion.div>

            {/* Interactive Branch Color-Shift Chips */}
            <div className="flex flex-wrap items-center justify-center gap-2.5">
              {(['CSE', 'DSAI', 'ECE'] as AuthBranch[]).map((b) => {
                const active = branch === b;
                const activeStyle =
                  b === 'CSE'
                    ? 'bg-[#84CC16] border-[#84CC16] text-[#18181B] shadow-[0_0_20px_rgba(132,204,22,0.55)]'
                    : b === 'DSAI'
                    ? 'bg-[#D946EF] border-[#D946EF] text-white shadow-[0_0_20px_rgba(217,70,239,0.5)]'
                    : 'bg-[#10B981] border-[#10B981] text-[#18181B] shadow-[0_0_20px_rgba(16,185,129,0.5)]';

                return (
                  <button
                    key={b}
                    type="button"
                    onClick={() => setBranch(b)}
                    className={`px-4 py-1.5 rounded-full border text-[12px] font-semibold transition cursor-pointer ${
                      active
                        ? activeStyle
                        : 'bg-white/15 backdrop-blur-md border-white/25 text-white/90 hover:bg-white/25'
                    }`}
                    style={{ fontFamily: '"JetBrains Mono", monospace' }}
                  >
                    {b}
                  </button>
                );
              })}
            </div>
          </section>

          {/* Right Side: Crisp White Auth Card */}
          <section
            aria-label="Student Authentication"
            className="order-1 lg:order-2 lg:col-span-6 p-4 sm:p-6 bg-white/96 flex flex-col justify-between gap-2.5"
          >
            {/* Mode Switcher Pill with layoutId Morph */}
            <div
              role="tablist"
              aria-label="Authentication mode"
              className="p-1 rounded-full bg-[#F3F6F4] border border-[#E4E4E7] grid grid-cols-2 gap-1"
            >
              <button
                type="button"
                role="tab"
                aria-selected={!isSignUp}
                onClick={() => {
                  setIsSignUp(false);
                  setAuthError(null);
                }}
                className={`relative py-2 px-4 rounded-full text-[12px] font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                  !isSignUp ? 'text-white' : 'text-[#52525B] hover:text-[#18181B]'
                }`}
              >
                {!isSignUp && (
                  <motion.span
                    layoutId="authModePill"
                    transition={{ type: 'spring', stiffness: 350, damping: 28 }}
                    className="absolute inset-0 rounded-full bg-[#18181B]"
                  />
                )}
                <span className="relative z-10 flex items-center gap-2">
                  {!isSignUp && <span className="w-2 h-2 rounded-full bg-[#84CC16]" />}
                  <span>Student Sign In</span>
                </span>
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={isSignUp}
                onClick={() => {
                  setIsSignUp(true);
                  setAuthError(null);
                }}
                className={`relative py-2 px-4 rounded-full text-[12px] font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                  isSignUp ? 'text-white' : 'text-[#52525B] hover:text-[#18181B]'
                }`}
              >
                {isSignUp && (
                  <motion.span
                    layoutId="authModePill"
                    transition={{ type: 'spring', stiffness: 350, damping: 28 }}
                    className="absolute inset-0 rounded-full bg-[#18181B]"
                  />
                )}
                <span className="relative z-10 flex items-center gap-2">
                  {isSignUp && <span className="w-2 h-2 rounded-full bg-[#84CC16]" />}
                  <span>Create Account</span>
                </span>
              </button>
            </div>

            {/* Headline & Subtitle */}
            <div className="flex flex-col gap-0.5">
              <h1
                className="text-[22px] leading-[28px] font-semibold tracking-[-0.4px] text-[#18181B]"
                style={{ fontFamily: '"Red Hat Text", sans-serif' }}
              >
                {isSignUp ? 'Create Your Campus Pass.' : 'Unlock Your Semester Vault.'}
              </h1>
              <p className="text-[13px] leading-[18px] text-[#52525B]">
                Restricted to verified <span className="font-semibold text-[#18181B]">@iiitnr.edu.in</span> student accounts.
              </p>
            </div>

            {/* Error & Success Banners */}
            <AnimatePresence>
              {authError && (
                <motion.div
                  initial={{ opacity: 0, y: -6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  className="p-3 rounded-2xl bg-[#FDF4FF] border border-[#D946EF]/50 text-[#86198F] text-[12px] font-medium flex items-start gap-2"
                >
                  <AlertCircle className="w-4 h-4 text-[#D946EF] shrink-0 mt-0.5" />
                  <span>{authError}</span>
                </motion.div>
              )}
              {authSuccessMsg && (
                <motion.div
                  initial={{ opacity: 0, y: -6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  className="p-3 rounded-2xl bg-[#ECFDF5] border border-[#10B981]/50 text-[#065F46] text-[12px] font-medium flex items-start gap-2"
                >
                  <CheckCircle2 className="w-4 h-4 text-[#10B981] shrink-0 mt-0.5" />
                  <span>{authSuccessMsg}</span>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Google Auth only shown when explicitly enabled via VITE_ENABLE_GOOGLE_OAUTH=true */}
            {((import.meta as any).env?.VITE_ENABLE_GOOGLE_OAUTH === 'true') && !isCapacitorApk() && (
              <>
                <button
                  type="button"
                  onClick={handleGoogleSignIn}
                  disabled={submitting || accessGranted}
                  className="w-full py-2 px-4 rounded-full bg-white border border-[#E4E4E7] text-[#18181B] text-[13px] font-semibold shadow-sm hover:bg-[#FAFAFA] transition flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                >
                  <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                    <path
                      fill="#EA4335"
                      d="M12 5c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 1.09 14.97 0 12 0 7.31 0 3.25 2.69 1.28 6.61l3.66 2.84C5.8 6.86 8.65 5 12 5z"
                    />
                    <path
                      fill="#4285F4"
                      d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3.01h3.88c2.27-2.09 3.54-5.17 3.54-8.83z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M4.94 14.55c-.22-.66-.35-1.36-.35-2.05s.13-1.39.35-2.05V7.44H1.06C.38 8.81 0 10.36 0 12s.38 3.19 1.06 4.56l3.88-2.01z"
                    />
                    <path
                      fill="#34A853"
                      d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.01c-1.08.72-2.45 1.16-4.05 1.16-3.35 0-6.2-1.86-7.06-4.45H1.06v3.09C3.03 21.31 7.09 24 12 24z"
                    />
                  </svg>
                  <span>Continue with Google (@iiitnr.edu.in)</span>
                </button>

                <div className="flex items-center gap-2">
                  <div className="h-px flex-1 bg-[#E4E4E7]" />
                  <span className="text-[12px] font-medium text-[#52525B]">
                    or continue with college email
                  </span>
                  <div className="h-px flex-1 bg-[#E4E4E7]" />
                </div>
              </>
            )}

            {/* Clean Form Fields */}
            <form onSubmit={handleFormSubmit} className="flex flex-col gap-2.5">
              {/* Sign-Up Full Name Field */}
              <AnimatePresence initial={false}>
                {isSignUp && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    transition={{ duration: 0.2 }}
                    className="overflow-hidden"
                  >
                    <div className="flex flex-col gap-1 pb-0.5">
                      <label
                        htmlFor="student-name"
                        className="text-[12px] font-medium text-[#18181B]"
                      >
                        Full Name
                      </label>
                      <div className="relative flex items-center">
                        <User className="w-4 h-4 text-[#52525B] absolute left-3.5 pointer-events-none" />
                        <input
                          id="student-name"
                          type="text"
                          value={fullName}
                          onChange={(e) => {
                            setFullName(e.target.value);
                            if (authError) setAuthError(null);
                          }}
                          placeholder="Enter your full name"
                          className="w-full pl-10 pr-4 py-2 rounded-xl bg-[#FAFAFA] border border-[#E4E4E7] text-[#18181B] text-[13px] placeholder:text-[#52525B]/60 focus:outline-none focus:border-[#84CC16] focus:ring-2 focus:ring-[#84CC16]/30 transition"
                        />
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Email Input (@iiitnr.edu.in only) */}
              <div className="flex flex-col gap-1">
                <div className="flex items-center justify-between">
                  <label
                    htmlFor="student-email"
                    className="text-[12px] font-medium text-[#18181B]"
                  >
                    College Email ID
                  </label>
                  <span
                    className="text-[11px] font-medium text-[#065F46]"
                    style={{ fontFamily: '"JetBrains Mono", monospace' }}
                  >
                    @iiitnr.edu.in
                  </span>
                </div>
                <div className="relative flex items-center">
                  <Mail className="w-4 h-4 text-[#52525B] absolute left-3.5 pointer-events-none" />
                  <input
                    id="student-email"
                    type="email"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (otpSent) {
                        setOtpSent(false);
                        setOtpCode('');
                      }
                      if (authError) setAuthError(null);
                    }}
                    placeholder="student@iiitnr.edu.in"
                    className="w-full pl-10 pr-10 py-2 rounded-xl bg-[#FAFAFA] border border-[#E4E4E7] text-[#18181B] text-[13px] placeholder:text-[#52525B]/60 focus:outline-none focus:border-[#84CC16] focus:ring-2 focus:ring-[#84CC16]/30 transition"
                  />
                  <AnimatePresence>
                    {isValidCollegeEmail && (
                      <motion.span
                        initial={{ scale: 0.5, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        exit={{ scale: 0.5, opacity: 0 }}
                        className="absolute right-3.5 pointer-events-none text-[#10B981]"
                      >
                        <CheckCircle2 className="w-4 h-4" />
                      </motion.span>
                    )}
                  </AnimatePresence>
                </div>
              </div>

              {/* Password Input + Forgot Password + Sign-Up 3-Bar Strength Meter */}
              <div className="flex flex-col gap-1">
                <div className="flex items-center justify-between">
                  <label
                    htmlFor="student-password"
                    className="text-[12px] font-medium text-[#18181B]"
                  >
                    {isResetMode ? 'New Password' : 'Password'}
                  </label>
                  {!isSignUp && (
                    <button
                      type="button"
                      onClick={() => {
                        setIsResetMode((prev) => !prev);
                        setAuthError(null);
                        setAuthSuccessMsg(null);
                      }}
                      className="text-[11px] font-semibold text-[#86198F] hover:underline cursor-pointer"
                    >
                      {isResetMode ? '← Back to Sign In' : 'Forgot password?'}
                    </button>
                  )}
                </div>
                <div className="relative flex items-center">
                  <Lock className="w-4 h-4 text-[#52525B] absolute left-3.5 pointer-events-none" />
                  <input
                    id="student-password"
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      if (authError) setAuthError(null);
                    }}
                    placeholder="Minimum 6 characters"
                    className="w-full pl-10 pr-11 py-2 rounded-xl bg-[#FAFAFA] border border-[#E4E4E7] text-[#18181B] text-[13px] placeholder:text-[#52525B]/60 focus:outline-none focus:border-[#84CC16] focus:ring-2 focus:ring-[#84CC16]/30 transition"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-3 text-[#52525B] hover:text-[#18181B] transition cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>

                {/* 3-Bar Neon Password Strength Meter + Weak / Medium / Strong Label */}
                <AnimatePresence initial={false}>
                  {(isSignUp || isResetMode) && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      className="flex flex-col gap-1.5 pt-1 overflow-hidden"
                    >
                      <div className="grid grid-cols-3 gap-1.5">
                        {[1, 2, 3].map((bar) => {
                          const active = passwordStrength >= bar;
                          const color =
                            passwordStrength === 1
                              ? 'bg-[#D946EF]'
                              : passwordStrength === 2
                              ? 'bg-[#84CC16]'
                              : 'bg-[#10B981]';
                          return (
                            <div
                              key={bar}
                              className={`h-1.5 rounded-full transition-colors duration-200 ${
                                active ? color : 'bg-[#E4E4E7]'
                              }`}
                            />
                          );
                        })}
                      </div>

                      {password.length > 0 && (
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[11px] text-[#52525B]">{strengthMeta.hint}</span>
                          <span
                            className={`text-[11px] font-semibold px-2 py-0.5 rounded-full border ${strengthMeta.badgeCls}`}
                            style={{ fontFamily: '"JetBrains Mono", monospace' }}
                          >
                            {strengthMeta.label}
                          </span>
                        </div>
                      )}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* Interactive Branch & Semester Chips */}
              <div className="flex flex-col gap-2">
                <div className="flex flex-col gap-1">
                  <span className="text-[12px] font-medium text-[#18181B]">Branch</span>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(['CSE', 'DSAI', 'ECE'] as AuthBranch[]).map((b) => {
                      const active = branch === b;
                      return (
                        <button
                          key={b}
                          type="button"
                          onClick={() => setBranch(b)}
                          className={`relative py-1.5 rounded-full text-[12px] font-medium transition cursor-pointer ${
                            active
                              ? 'text-[#18181B] font-semibold'
                              : 'bg-[#F3F6F4] border border-[#E4E4E7] text-[#18181B] hover:bg-white'
                          }`}
                        >
                          {active && (
                            <motion.span
                              layoutId="formBranchPill"
                              transition={{ type: 'spring', stiffness: 320, damping: 26 }}
                              className="absolute inset-0 rounded-full shadow-sm"
                              style={{ backgroundColor: BRANCH_META[b].accentHex }}
                            />
                          )}
                          <span className="relative z-10">{b}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="flex flex-col gap-1">
                  <div className="flex items-center justify-between">
                    <span className="text-[12px] font-medium text-[#18181B]">Semester</span>
                    <span
                      className="text-[11px] font-medium text-[#065F46]"
                      style={{ fontFamily: '"JetBrains Mono", monospace' }}
                    >
                      Sem {semester}
                    </span>
                  </div>
                  <div className="grid grid-cols-8 gap-1">
                    {SEMESTERS.map((sem) => {
                      const active = semester === sem;
                      return (
                        <button
                          key={sem}
                          type="button"
                          onClick={() => setSemester(sem)}
                          className={`relative py-1 rounded-lg text-[12px] font-medium transition cursor-pointer ${
                            active
                              ? 'text-[#065F46] font-semibold'
                              : 'bg-[#F3F6F4] border border-[#E4E4E7] text-[#18181B] hover:bg-white'
                          }`}
                        >
                          {active && (
                            <motion.span
                              layoutId="formSemPill"
                              transition={{ type: 'spring', stiffness: 320, damping: 26 }}
                              className="absolute inset-0 rounded-lg bg-[#ECFDF5] border border-[#10B981]"
                            />
                          )}
                          <span className="relative z-10">{sem}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* 6-Digit Email OTP Verification Step */}
              {isSignUp && !isResetMode && otpSent && (
                <div className="flex flex-col gap-1.5 p-3 rounded-2xl bg-[#ECFDF5] border border-[#10B981]/40">
                  <div className="flex items-center justify-between gap-2">
                    <label
                      htmlFor="auth-otp-input"
                      className="text-[12px] font-semibold text-[#065F46]"
                    >
                      6-Digit Email OTP
                    </label>
                    <button
                      type="button"
                      disabled={sendingOtp}
                      onClick={async () => {
                        setSendingOtp(true);
                        setAuthError(null);
                        try {
                          const res = await authSendOtp({
                            email: email.trim().toLowerCase(),
                            name: fullName.trim(),
                          });
                          setAuthSuccessMsg(res.message);
                        } catch (err: any) {
                          setAuthError(err.message || 'Failed to resend OTP.');
                        } finally {
                          setSendingOtp(false);
                        }
                      }}
                      className="text-[11px] font-semibold text-[#4F46E5] hover:underline cursor-pointer disabled:opacity-60"
                    >
                      {sendingOtp ? 'Sending...' : 'Resend OTP'}
                    </button>
                  </div>
                  <input
                    id="auth-otp-input"
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    placeholder="Enter 6-digit OTP"
                    value={otpCode}
                    onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    className="w-full px-3.5 py-2 rounded-xl bg-white border border-[#10B981]/50 text-[#18181B] text-[15px] font-bold tracking-[0.35em] text-center focus:outline-none focus:ring-2 focus:ring-[#10B981]"
                  />
                </div>
              )}

              {/* Keep Me Signed In Toggle */}
              {!isResetMode && (
                <label className="flex items-center justify-between gap-2 text-[12px] text-[#52525B] cursor-pointer select-none pt-0.5">
                  <span className="inline-flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={rememberMe}
                      onChange={(e) => setRememberMe(e.target.checked)}
                      className="w-4 h-4 rounded border-[#E4E4E7] text-[#84CC16] focus:ring-[#84CC16]"
                    />
                    <span>Keep me signed in on this device</span>
                  </span>
                  <span className="text-[11px] text-[#065F46] font-medium">JWT • 7d</span>
                </label>
              )}

              {/* Inline Error/Success Feedback right above Submit for mobile viewport visibility */}
              {authError && (
                <div className="p-2.5 rounded-xl bg-[#FDF4FF] border border-[#D946EF]/50 text-[#86198F] text-[12px] font-medium flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 text-[#D946EF] shrink-0 mt-0.5" />
                  <span>{authError}</span>
                </div>
              )}
              {authSuccessMsg && (
                <div className="p-2.5 rounded-xl bg-[#ECFDF5] border border-[#10B981]/50 text-[#065F46] text-[12px] font-medium flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#10B981] shrink-0 mt-0.5" />
                  <span>{authSuccessMsg}</span>
                </div>
              )}

              {/* Primary CTA Button */}
              <motion.button
                type="submit"
                disabled={accessGranted || submitting}
                whileHover={{ scale: 1.01 }}
                whileTap={{ scale: 0.98 }}
                className="w-full mt-0.5 py-2.5 px-6 rounded-full bg-[#84CC16] text-[#18181B] text-[14px] font-semibold shadow-[0_10px_28px_-4px_rgba(132,204,22,0.55)] hover:brightness-105 transition flex items-center justify-center gap-2 cursor-pointer disabled:opacity-80"
              >
                {submitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>{isResetMode ? 'Updating password...' : 'Verifying @iiitnr.edu.in...'}</span>
                  </>
                ) : (
                  <>
                    <span>
                      {accessGranted
                        ? 'Entering Portal...'
                        : isResetMode
                        ? 'Update Password'
                        : isSignUp
                        ? otpSent
                          ? 'Verify OTP & Create Account'
                          : 'Send Verification OTP'
                        : 'Enter AcademiaPYQ Portal'}
                    </span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </motion.button>
            </form>

            {/* Bottom Trust Row */}
            <div className="pt-1.5 border-t border-[#E4E4E7]/70 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-[11px] font-medium text-[#52525B]">
              <span className="inline-flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5 text-[#10B981]" />
                Verified PYQs
              </span>
              <span className="inline-flex items-center gap-1">
                <Zap className="w-3.5 h-3.5 text-[#D946EF]" />
                Gemini AI Quiz
              </span>
              <span className="inline-flex items-center gap-1">
                <Award className="w-3.5 h-3.5 text-[#84CC16]" />
                Campus Rank
              </span>
            </div>
          </section>
        </div>
      </main>
    </div>
  );
};
