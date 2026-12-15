import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Clock,
  Maximize2,
  Minimize2,
  Languages,
  AlertTriangle,
} from 'lucide-react';
import { useVisualViewportOffset } from '../../hooks/useVisualViewportOffset.js';

export interface ArenaDockOption {
  label: string;
  selected?: boolean;
  state?: 'idle' | 'correct' | 'wrong' | 'dimmed';
  disabled?: boolean;
  onClick: () => void;
}

interface FullScreenArenaShellProps {
  title: string;
  subtitle?: string;
  stepIndex: number; // 0-based
  totalSteps: number;
  stepLabel?: string; // e.g., "1 / 3" or "Q1 / Q5"
  timeLeft: number;
  totalTime: number;
  confirmOnExit?: boolean;
  exitLabel?: string;
  onExit: () => void;
  language?: 'en' | 'hi';
  onToggleLanguage?: () => void;
  options?: ArenaDockOption[];
  bottomDockExtra?: React.ReactNode;
  children: React.ReactNode;
}

const OPTION_LETTERS = ['A', 'B', 'C', 'D'] as const;

export const FullScreenArenaShell: React.FC<FullScreenArenaShellProps> = ({
  title,
  subtitle,
  stepIndex,
  totalSteps,
  stepLabel,
  timeLeft,
  totalTime,
  confirmOnExit = false,
  exitLabel = 'Exit Arena',
  onExit,
  language,
  onToggleLanguage,
  options,
  bottomDockExtra,
  children,
}) => {
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [showExitConfirm, setShowExitConfirm] = useState<boolean>(false);
  const keyboardOffset = useVisualViewportOffset();

  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  // Intercept browser/hardware Back button during active runs
  useEffect(() => {
    if (!confirmOnExit) return;
    window.history.pushState({ arenaGuard: true }, '');
    const handlePopState = () => {
      window.history.pushState({ arenaGuard: true }, '');
      setShowExitConfirm(true);
    };
    window.addEventListener('popstate', handlePopState);
    return () => {
      window.removeEventListener('popstate', handlePopState);
    };
  }, [confirmOnExit]);

  const handleToggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        if (document.documentElement.requestFullscreen) {
          await document.documentElement.requestFullscreen();
        }
      } else if (document.exitFullscreen) {
        await document.exitFullscreen();
      }
    } catch {
      // Safe fallback on iOS Safari / restricted webviews
    }
  };

  const handleExitClick = () => {
    if (confirmOnExit) {
      setShowExitConfirm(true);
    } else {
      onExit();
    }
  };

  const safeTotal = Math.max(1, totalTime);
  const pct = Math.max(0, Math.min(100, (timeLeft / safeTotal) * 100));
  const isFinalTen = timeLeft <= 10;
  const isMidWarning = timeLeft > 10 && pct <= 45;
  const formatTime = (secs: number) => {
    const s = Math.max(0, Math.floor(secs));
    const m = Math.floor(s / 60);
    const rem = s % 60;
    return `${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
  };

  const barColorClass = isFinalTen
    ? 'bg-gradient-to-r from-rose-500 to-rose-600'
    : isMidWarning
    ? 'bg-gradient-to-r from-[#F59E0B] to-amber-400'
    : 'bg-gradient-to-r from-[#4F46E5] via-[#22D3EE] to-[#84CC16]';

  const timerPillClass = isFinalTen
    ? 'bg-rose-500/20 text-rose-700 border-rose-400/50 dark:text-rose-300 dark:border-rose-500/40 animate-pulse'
    : isMidWarning
    ? 'bg-amber-500/20 text-amber-800 border-amber-400/50 dark:text-[#F59E0B] dark:border-[#F59E0B]/40'
    : 'bg-cyan-500/15 text-cyan-800 border-cyan-400/40 dark:text-[#22D3EE] dark:border-[#22D3EE]/35';

  return (
    <div className="fixed inset-0 z-50 h-dvh w-screen overflow-hidden flex flex-col select-none bg-gradient-to-br from-indigo-100 via-purple-50 to-cyan-100 dark:from-[#04070F] dark:via-[#111936] dark:to-[#07182B] text-slate-900 dark:text-[#F8FAFC]">
      {/* Vibrant Opaque Ambient Glows */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -top-24 -left-24 h-80 w-80 rounded-full bg-[#4F46E5]/20 dark:bg-[#4F46E5]/25 blur-3xl" />
        <div className="absolute top-1/3 -right-24 h-80 w-80 rounded-full bg-[#22D3EE]/25 dark:bg-[#22D3EE]/20 blur-3xl" />
        <div className="absolute -bottom-24 left-1/3 h-72 w-72 rounded-full bg-[#F59E0B]/20 dark:bg-[#84CC16]/15 blur-3xl" />
      </div>

      {/* Top Arena HUD */}
      <header className="relative z-10 shrink-0 pt-safe bg-white/85 dark:bg-[#090D16]/85 backdrop-blur-xl border-b border-indigo-200/70 dark:border-white/10 px-3 sm:px-5 py-2.5 flex items-center justify-between gap-2">
        {/* Left: Back / Exit */}
        <button
          type="button"
          onClick={handleExitClick}
          className="min-h-[40px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-white/15 bg-white/80 dark:bg-slate-900/70 text-xs font-extrabold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/10 transition cursor-pointer shrink-0"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">{exitLabel}</span>
          <span className="sm:hidden">Exit</span>
        </button>

        {/* Center: Title + Visual Step Progress Pills */}
        <div className="flex flex-col items-center min-w-0 px-1">
          <div className="flex items-center gap-2 max-w-full">
            <h2 className="text-xs sm:text-sm font-extrabold truncate text-slate-900 dark:text-white">
              {title}
            </h2>
            {stepLabel && (
              <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-700 dark:bg-[#22D3EE]/15 dark:text-[#22D3EE] shrink-0">
                {stepLabel}
              </span>
            )}
          </div>
          {subtitle && (
            <p className="hidden md:block text-[10px] text-slate-500 dark:text-slate-400 truncate max-w-md">
              {subtitle}
            </p>
          )}
          <div className="flex items-center gap-1 mt-1">
            {Array.from({ length: Math.max(1, totalSteps) }).map((_, i) => (
              <span
                key={i}
                className={`h-1.5 rounded-full transition-all ${
                  i < stepIndex
                    ? 'w-4 bg-[#84CC16]'
                    : i === stepIndex
                    ? 'w-6 bg-[#4F46E5] dark:bg-[#22D3EE]'
                    : 'w-2.5 bg-slate-300 dark:bg-slate-700'
                }`}
              />
            ))}
          </div>
        </div>

        {/* Right: EN/Hinglish + Fullscreen + Timer */}
        <div className="flex items-center gap-1.5 shrink-0">
          {language && onToggleLanguage && (
            <button
              type="button"
              onClick={onToggleLanguage}
              title="Toggle English / Hinglish"
              className="min-h-[38px] inline-flex items-center gap-1 px-2.5 py-1 rounded-xl border border-indigo-200 dark:border-[#22D3EE]/30 bg-indigo-50/80 dark:bg-[#22D3EE]/10 text-[11px] font-extrabold text-indigo-700 dark:text-[#22D3EE] hover:bg-indigo-100 dark:hover:bg-[#22D3EE]/20 transition cursor-pointer"
            >
              <Languages className="w-3.5 h-3.5" />
              <span>{language === 'en' ? 'EN' : 'Hinglish'}</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => void handleToggleFullscreen()}
            title={isFullscreen ? 'Exit Fullscreen' : 'Enter Fullscreen'}
            aria-label="Toggle Fullscreen"
            className="hidden sm:inline-flex min-h-[38px] min-w-[38px] items-center justify-center rounded-xl border border-slate-200 dark:border-white/15 bg-white/80 dark:bg-slate-900/70 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/10 transition cursor-pointer"
          >
            {isFullscreen ? (
              <Minimize2 className="w-3.5 h-3.5" />
            ) : (
              <Maximize2 className="w-3.5 h-3.5" />
            )}
          </button>

          <div
            aria-label={`Time left: ${timeLeft} seconds`}
            className={`min-h-[40px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border font-mono text-xs sm:text-sm font-black shadow-xs ${timerPillClass}`}
          >
            <Clock className="w-4 h-4 shrink-0" />
            <span className="hidden sm:inline font-sans text-[11px] font-extrabold uppercase tracking-wide opacity-80">
              Time Left
            </span>
            <span>{formatTime(timeLeft)}</span>
          </div>
        </div>
      </header>

      {/* Top Countdown Progress Bar */}
      <div className="relative z-10 shrink-0 h-2 w-full bg-slate-200/80 dark:bg-slate-800/90 overflow-hidden">
        <div
          style={{ width: `${pct}%` }}
          className={`h-full transition-all duration-500 ease-linear ${barColorClass}`}
        />
      </div>

      {/* Center Interactive Stage */}
      <main className="relative z-10 flex-1 min-h-0 overflow-y-auto px-4 py-4">
        <div className="max-w-3xl mx-auto w-full">{children}</div>
      </main>

      {/* Pinned Bottom Answer Dock */}
      {(options && options.length > 0) || bottomDockExtra ? (
        <footer
          style={keyboardOffset > 0 ? { marginBottom: keyboardOffset } : undefined}
          className="relative z-10 shrink-0 px-4 pt-2.5 pb-4 pb-safe border-t border-indigo-200/70 dark:border-white/10 bg-white/90 dark:bg-[#090D16]/90 backdrop-blur-xl transition-[margin] duration-150"
        >
          <div className="max-w-3xl mx-auto w-full space-y-2.5">
            {options && options.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {options.map((opt, idx) => {
                  let btnStyle =
                    'border-slate-200 bg-white text-slate-800 hover:border-[#4F46E5] hover:bg-indigo-50/70 dark:border-white/10 dark:bg-slate-900/80 dark:text-slate-100 dark:hover:border-[#22D3EE] dark:hover:bg-[#22D3EE]/10';

                  if (opt.state === 'correct') {
                    btnStyle =
                      'border-[#84CC16] bg-[#84CC16]/20 text-emerald-900 dark:text-[#84CC16] ring-2 ring-[#84CC16]/50';
                  } else if (opt.state === 'wrong') {
                    btnStyle =
                      'border-rose-500 bg-rose-500/15 text-rose-800 dark:text-rose-300 ring-2 ring-rose-500/40';
                  } else if (opt.state === 'dimmed') {
                    btnStyle =
                      'border-slate-200/60 bg-slate-100/60 text-slate-400 dark:border-white/5 dark:bg-slate-900/40 dark:text-slate-500 opacity-70';
                  } else if (opt.selected) {
                    btnStyle =
                      'border-[#4F46E5] bg-indigo-600/10 text-indigo-900 ring-2 ring-[#4F46E5]/30 dark:border-[#22D3EE] dark:bg-[#22D3EE]/15 dark:text-[#22D3EE] dark:ring-[#22D3EE]/35';
                  }

                  return (
                    <button
                      key={idx}
                      type="button"
                      disabled={opt.disabled}
                      onClick={opt.onClick}
                      className={`min-h-[54px] w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl border text-left text-xs sm:text-sm font-bold transition cursor-pointer disabled:cursor-not-allowed ${btnStyle}`}
                    >
                      <span
                        className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-xs font-black ${
                          opt.state === 'correct'
                            ? 'bg-[#84CC16] text-slate-950'
                            : opt.state === 'wrong'
                            ? 'bg-rose-500 text-white'
                            : opt.selected
                            ? 'bg-[#4F46E5] text-white dark:bg-[#22D3EE] dark:text-slate-950'
                            : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200'
                        }`}
                      >
                        {OPTION_LETTERS[idx] ?? idx + 1}
                      </span>
                      <span className="leading-snug flex-1">{opt.label}</span>
                    </button>
                  );
                })}
              </div>
            )}
            {bottomDockExtra}
          </div>
        </footer>
      ) : null}

      {/* Exit Confirmation Dialog */}
      {showExitConfirm && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-sm">
          <div className="w-full max-w-sm rounded-2xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-white/15 p-5 shadow-2xl space-y-4">
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-xl bg-amber-500/15 text-amber-600 dark:text-[#F59E0B] flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
                  Leave Active Arena Run?
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">
                  Exiting now will cancel your current run and reset your streak progress.
                </p>
              </div>
            </div>
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowExitConfirm(false)}
                className="min-h-[40px] px-3.5 py-2 rounded-xl border border-slate-200 dark:border-white/15 text-xs font-bold cursor-pointer"
              >
                Keep Playing
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowExitConfirm(false);
                  onExit();
                }}
                className="min-h-[40px] px-3.5 py-2 rounded-xl bg-rose-600 text-white text-xs font-extrabold cursor-pointer"
              >
                Exit Arena
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
