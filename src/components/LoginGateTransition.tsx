import React, { useEffect, useState } from 'react';
import { BookOpen } from 'lucide-react';

interface LoginGateTransitionProps {
  isOpen: boolean;
  theme?: 'dark' | 'light';
  onComplete: () => void;
}

/**
 * Lightweight 0.85s GPU-only Futuristic Forged-Iron Vault Gate.
 * Consistent physical brushed-iron & gunmetal steel finish across Day & Night modes.
 * Zero WebGL, zero backdrop-blur, unmounts completely at 0.85s.
 */
export const LoginGateTransition: React.FC<LoginGateTransitionProps> = ({
  isOpen,
  onComplete,
}) => {
  const [phase, setPhase] = useState<'unlock' | 'parting'>('unlock');
  const [seamFlash, setSeamFlash] = useState(false);
  const [passThrough, setPassThrough] = useState(false);

  useEffect(() => {
    if (!isOpen) return;

    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (reducedMotion) {
      onComplete();
      return;
    }

    setPhase('unlock');
    setSeamFlash(false);
    setPassThrough(false);

    // Step 1 (0.0s - 0.3s): Rotate outer steel lock ring 90deg & flash energy seal
    const flashTimer = window.setTimeout(() => {
      setSeamFlash(true);
    }, 20);

    // Step 2 (0.3s): Heavy iron hydraulic slide
    const partTimer = window.setTimeout(() => {
      setPhase('parting');
    }, 300);

    // 0.45s: Enable pointer-events-none so mobile users can tap immediately
    const pointerTimer = window.setTimeout(() => {
      setPassThrough(true);
    }, 450);

    // 0.85s: Unmount completely for 0 MB idle RAM
    const doneTimer = window.setTimeout(() => {
      onComplete();
    }, 850);

    return () => {
      window.clearTimeout(flashTimer);
      window.clearTimeout(partTimer);
      window.clearTimeout(pointerTimer);
      window.clearTimeout(doneTimer);
    };
  }, [isOpen, onComplete]);

  if (!isOpen) return null;

  const isParting = phase === 'parting';

  return (
    <div
      aria-hidden="true"
      className={`fixed inset-0 z-50 overflow-hidden ${
        passThrough ? 'pointer-events-none' : 'pointer-events-auto'
      }`}
    >
      {/* Left Forged-Iron Vault Door */}
      <div
        className="absolute left-0 top-0 bottom-0 w-[56%] bg-gradient-to-b from-[#1E2229] via-[#2C323D] to-[#171A21]"
        style={{
          clipPath: 'polygon(0 0, 88% 0, 100% 34%, 91% 50%, 100% 66%, 88% 100%, 0 100%)',
          willChange: 'transform, opacity',
          transform: isParting ? 'translate3d(-105%, 0, 0)' : 'translate3d(0, 0, 0)',
          transition: 'transform 550ms cubic-bezier(0.22, 1, 0.36, 1)',
        }}
      >
        {/* Brushed-Steel Directional Sheen Streak */}
        <div className="absolute inset-0 bg-gradient-to-tr from-white/[0.03] via-slate-300/[0.08] to-transparent pointer-events-none" />

        {/* Recessed Dark Iron Armor Plates (#12151B) + 1px Steel Bevels */}
        <div className="hidden sm:block absolute top-10 left-8 w-52 h-28 rounded-sm bg-[#12151B] border border-slate-400/25 pointer-events-none" />
        <div className="hidden sm:block absolute bottom-12 left-8 w-56 h-24 rounded-sm bg-[#12151B] border border-slate-400/25 pointer-events-none" />

        {/* Stamped Armor Grooves, Hexagonal Corner Bolts/Rivets & Chevron Energy Seal (Inline SVG) */}
        <svg
          className="absolute inset-0 w-full h-full pointer-events-none"
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          fill="none"
        >
          {/* Stamped armor panel grooves */}
          <path
            d="M 0 36 H 74 L 84 42 M 0 64 H 74 L 84 58"
            stroke="rgba(148, 163, 184, 0.22)"
            strokeWidth="0.35"
          />
          <path
            d="M 0 50 H 82"
            stroke="rgba(15, 23, 42, 0.85)"
            strokeWidth="0.6"
          />
          <path
            d="M 0 50.5 H 82"
            stroke="rgba(148, 163, 184, 0.25)"
            strokeWidth="0.2"
          />

          {/* Corner Hexagonal Iron Bolts / Rivets */}
          <polygon points="4,4 5.2,3.3 6.4,4 6.4,5.4 5.2,6.1 4,5.4" fill="#12151B" stroke="#94A3B8" strokeWidth="0.35" strokeOpacity="0.45" />
          <polygon points="4,94 5.2,93.3 6.4,94 6.4,95.4 5.2,96.1 4,95.4" fill="#12151B" stroke="#94A3B8" strokeWidth="0.35" strokeOpacity="0.45" />
          <polygon points="78,7 79.2,6.3 80.4,7 80.4,8.4 79.2,9.1 78,8.4" fill="#12151B" stroke="#94A3B8" strokeWidth="0.35" strokeOpacity="0.45" />
          <polygon points="78,92 79.2,91.3 80.4,92 80.4,93.4 79.2,94.1 78,93.4" fill="#12151B" stroke="#94A3B8" strokeWidth="0.35" strokeOpacity="0.45" />

          {/* Interlocking Chevron Energy Seal: Electric Cyan (#38BDF8) + Warm Tungsten Amber (#F59E0B) */}
          <path
            d="M 88 0 L 100 34 L 91 50 L 100 66 L 88 100"
            stroke="#38BDF8"
            strokeWidth="0.95"
            strokeOpacity={seamFlash ? '1' : '0.8'}
          />
          <path
            d="M 86.2 0 L 98.2 34 L 89.2 50 L 98.2 66 L 86.2 100"
            stroke="#F59E0B"
            strokeWidth="0.45"
            strokeOpacity={seamFlash ? '0.95' : '0.65'}
          />
        </svg>
      </div>

      {/* Right Forged-Iron Vault Door */}
      <div
        className="absolute right-0 top-0 bottom-0 w-[56%] bg-gradient-to-b from-[#1E2229] via-[#2C323D] to-[#171A21]"
        style={{
          clipPath: 'polygon(12% 0, 100% 0, 100% 100%, 12% 100%, 0 66%, 9% 50%, 0 34%)',
          willChange: 'transform, opacity',
          transform: isParting ? 'translate3d(105%, 0, 0)' : 'translate3d(0, 0, 0)',
          transition: 'transform 550ms cubic-bezier(0.22, 1, 0.36, 1)',
        }}
      >
        {/* Brushed-Steel Directional Sheen Streak */}
        <div className="absolute inset-0 bg-gradient-to-tr from-white/[0.03] via-slate-300/[0.08] to-transparent pointer-events-none" />

        {/* Recessed Dark Iron Armor Plates (#12151B) + 1px Steel Bevels */}
        <div className="hidden sm:block absolute top-10 right-8 w-52 h-28 rounded-sm bg-[#12151B] border border-slate-400/25 pointer-events-none" />
        <div className="hidden sm:block absolute bottom-12 right-8 w-56 h-24 rounded-sm bg-[#12151B] border border-slate-400/25 pointer-events-none" />

        {/* Stamped Armor Grooves, Hexagonal Corner Bolts/Rivets & Chevron Energy Seal (Inline SVG) */}
        <svg
          className="absolute inset-0 w-full h-full pointer-events-none"
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          fill="none"
        >
          {/* Stamped armor panel grooves */}
          <path
            d="M 100 36 H 26 L 16 42 M 100 64 H 26 L 16 58"
            stroke="rgba(148, 163, 184, 0.22)"
            strokeWidth="0.35"
          />
          <path
            d="M 100 50 H 18"
            stroke="rgba(15, 23, 42, 0.85)"
            strokeWidth="0.6"
          />
          <path
            d="M 100 50.5 H 18"
            stroke="rgba(148, 163, 184, 0.25)"
            strokeWidth="0.2"
          />

          {/* Corner Hexagonal Iron Bolts / Rivets */}
          <polygon points="94,4 95.2,3.3 96.4,4 96.4,5.4 95.2,6.1 94,5.4" fill="#12151B" stroke="#94A3B8" strokeWidth="0.35" strokeOpacity="0.45" />
          <polygon points="94,94 95.2,93.3 96.4,94 96.4,95.4 95.2,96.1 94,95.4" fill="#12151B" stroke="#94A3B8" strokeWidth="0.35" strokeOpacity="0.45" />
          <polygon points="19.6,7 20.8,6.3 22,7 22,8.4 20.8,9.1 19.6,8.4" fill="#12151B" stroke="#94A3B8" strokeWidth="0.35" strokeOpacity="0.45" />
          <polygon points="19.6,92 20.8,91.3 22,92 22,93.4 20.8,94.1 19.6,93.4" fill="#12151B" stroke="#94A3B8" strokeWidth="0.35" strokeOpacity="0.45" />

          {/* Interlocking Chevron Energy Seal: Electric Cyan (#38BDF8) + Warm Tungsten Amber (#F59E0B) */}
          <path
            d="M 12 0 L 0 34 L 9 50 L 0 66 L 12 100"
            stroke="#38BDF8"
            strokeWidth="0.95"
            strokeOpacity={seamFlash ? '1' : '0.8'}
          />
          <path
            d="M 13.8 0 L 1.8 34 L 10.8 50 L 1.8 66 L 13.8 100"
            stroke="#F59E0B"
            strokeWidth="0.45"
            strokeOpacity={seamFlash ? '0.95' : '0.65'}
          />
        </svg>
      </div>

      {/* Step 1 Cyan-and-Amber Unlock Flash Along Iron Seam (0.0s - 0.3s) */}
      <div
        className="absolute inset-y-0 left-1/2 -translate-x-1/2 w-[3px] pointer-events-none"
        style={{
          background:
            'linear-gradient(180deg, transparent 5%, #38BDF8 35%, #F59E0B 50%, #38BDF8 65%, transparent 95%)',
          willChange: 'transform, opacity',
          opacity: isParting ? 0 : seamFlash ? 1 : 0.35,
          transform: isParting ? 'scaleY(1.06)' : 'scaleY(1)',
          transition: 'opacity 220ms ease-out, transform 220ms ease-out',
        }}
      />

      {/* Central Brushed-Iron & Steel Mechanical Lock Ring */}
      <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
        <div
          className="relative w-24 h-24 flex items-center justify-center"
          style={{
            willChange: 'transform, opacity',
            transform: isParting ? 'scale(1.1)' : 'scale(1)',
            opacity: isParting ? 0 : 1,
            transition: 'transform 260ms cubic-bezier(0.22, 1, 0.36, 1), opacity 240ms ease-out',
          }}
        >
          {/* Outer Rotating Steel & Cyan/Amber Lock Ring (rotates 90deg during 0.0s - 0.3s) */}
          <svg
            viewBox="0 0 100 100"
            className="absolute inset-0 w-full h-full"
            style={{
              willChange: 'transform',
              transform: seamFlash ? 'rotate(90deg)' : 'rotate(0deg)',
              transition: 'transform 280ms cubic-bezier(0.22, 1, 0.36, 1)',
            }}
          >
            <circle
              cx="50"
              cy="50"
              r="45"
              fill="none"
              stroke="#94A3B8"
              strokeOpacity="0.45"
              strokeWidth="3"
              strokeDasharray="24 8 10 8"
            />
            <circle
              cx="50"
              cy="50"
              r="39"
              fill="none"
              stroke="#38BDF8"
              strokeWidth="2"
              strokeDasharray="20 12"
              strokeLinecap="round"
            />
            <circle
              cx="50"
              cy="50"
              r="34"
              fill="none"
              stroke="#F59E0B"
              strokeWidth="1.5"
              strokeDasharray="10 14"
              strokeLinecap="round"
            />
          </svg>

          {/* Inner Recessed Gunmetal Housing */}
          <div className="w-14 h-14 rounded-full bg-[#12151B] border border-slate-400/35 flex items-center justify-center">
            <BookOpen className="w-6 h-6 text-[#38BDF8]" />
          </div>
        </div>
      </div>
    </div>
  );
};
