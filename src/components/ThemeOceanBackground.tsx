import React from 'react';

interface ThemeOceanBackgroundProps {
  theme: 'dark' | 'light';
}

const NIGHT_STARS = Array.from({ length: 24 }, (_, i) => {
  const colors = ['#ffffff', '#38BDF8', '#A5B4FC'];
  return {
    id: i,
    left: `${(i * 37 + 6) % 94}%`,
    top: `${(i * 21 + 8) % 62}%`,
    size: i % 5 === 0 ? 3 : 2,
    color: colors[i % colors.length],
    duration: `${2.4 + ((i * 11) % 32) / 10}s`,
    delay: `${((i * 7) % 30) / 10}s`,
    mobileHidden: i >= 12,
  };
});

const HORIZON_MOTES = Array.from({ length: 14 }, (_, i) => ({
  id: i,
  left: `${(i * 29 + 8) % 92}%`,
  bottom: `${110 + ((i * 19) % 130)}px`,
  size: i % 3 === 0 ? 4 : 3,
  duration: `${6.5 + (i % 5) * 1.1}s`,
  delay: `${((i * 8) % 36) / 10}s`,
  mobileHidden: i >= 7,
}));

/**
 * Ultra-lightweight Dual-Horizon Ocean Tide wallpaper (Day & Night Mode).
 * Pure CSS translate3d & opacity GPU transforms, zero WebGL, zero JS RAF loops.
 */
export const ThemeOceanBackground: React.FC<ThemeOceanBackgroundProps> = ({ theme }) => {
  const isDark = theme === 'dark';

  return (
    <>
      {/* Dynamic Sky-to-Horizon Canvas */}
      <div
        aria-hidden="true"
        className={`fixed inset-0 -z-10 transition-colors duration-500 ${
          isDark
            ? 'bg-gradient-to-b from-[#04070F] via-[#0B1224] to-[#172554]'
            : 'bg-gradient-to-b from-[#F8FAFC] via-[#EFF6FF] to-[#E0F2FE]'
        }`}
      />

      {/* Sky Atmosphere Above the Waves (Sun + Clouds + Motes in Day; Moon + Stars + Sparks in Night) */}
      <div
        aria-hidden="true"
        className="fixed inset-0 overflow-hidden pointer-events-none z-0"
      >
        {!isDark ? (
          <>
            {/* Day Mode: Morning Sun Disc + Warm Golden Halo (clear of navbar) */}
            <div className="absolute top-24 right-0 sm:right-3 w-36 h-36 sm:w-44 sm:h-44 flex items-center justify-center">
              <div
                className="absolute inset-0 rounded-full"
                style={{
                  background:
                    'radial-gradient(circle, rgba(253, 224, 71, 0.55) 0%, rgba(254, 240, 138, 0.25) 45%, transparent 72%)',
                }}
              />
              <div className="relative w-12 h-12 sm:w-14 sm:h-14 rounded-full bg-gradient-to-br from-[#FDE047] via-[#FACC15] to-[#F59E0B] shadow-[0_0_28px_rgba(250,204,21,0.75)]" />
            </div>

            {/* Day Mode: 3 Soft Drifting Clouds */}
            <svg
              viewBox="0 0 180 60"
              className="ocean-cloud absolute top-24 left-[6%] w-36 sm:w-44 text-white/85"
              style={{ animation: 'cloud-drift 38s ease-in-out infinite', willChange: 'transform' }}
            >
              <path
                fill="currentColor"
                d="M36 48 H144 C156 48 164 40 164 30 C164 21 157 14 148 13 C144 5 134 0 123 0 C111 0 101 7 97 16 C92 13 86 11 79 11 C65 11 54 20 52 32 C42 32 36 39 36 48 Z"
              />
            </svg>
            <svg
              viewBox="0 0 180 60"
              className="ocean-cloud hidden sm:block absolute top-36 left-[42%] w-32 text-white/75"
              style={{ animation: 'cloud-drift 46s ease-in-out 4s infinite', willChange: 'transform' }}
            >
              <path
                fill="currentColor"
                d="M36 48 H144 C156 48 164 40 164 30 C164 21 157 14 148 13 C144 5 134 0 123 0 C111 0 101 7 97 16 C92 13 86 11 79 11 C65 11 54 20 52 32 C42 32 36 39 36 48 Z"
              />
            </svg>
            <svg
              viewBox="0 0 180 60"
              className="ocean-cloud hidden md:block absolute top-28 right-[22%] w-28 text-sky-100/85"
              style={{ animation: 'cloud-drift 52s ease-in-out 8s infinite', willChange: 'transform' }}
            >
              <path
                fill="currentColor"
                d="M36 48 H144 C156 48 164 40 164 30 C164 21 157 14 148 13 C144 5 134 0 123 0 C111 0 101 7 97 16 C92 13 86 11 79 11 C65 11 54 20 52 32 C42 32 36 39 36 48 Z"
              />
            </svg>

            {/* Day Mode: Sunlit Motes Above the Water */}
            {HORIZON_MOTES.map((mote) => (
              <span
                key={`day-mote-${mote.id}`}
                className={`ocean-mote absolute rounded-full bg-amber-100/90 shadow-[0_0_6px_rgba(254,240,138,0.85)] ${
                  mote.mobileHidden ? 'hidden sm:block' : ''
                }`}
                style={{
                  left: mote.left,
                  bottom: mote.bottom,
                  width: mote.size,
                  height: mote.size,
                  animation: `mote-rise ${mote.duration} ease-in-out ${mote.delay} infinite`,
                  willChange: 'transform, opacity',
                }}
              />
            ))}
          </>
        ) : (
          <>
            {/* Night Mode: Luminous Crescent Moon + Soft Halo (clear of navbar) */}
            <div className="absolute top-24 right-6 sm:right-12 w-32 h-32 sm:w-40 sm:h-40 flex items-center justify-center">
              <div
                className="absolute inset-0 rounded-full"
                style={{
                  background:
                    'radial-gradient(circle, rgba(56, 189, 248, 0.28) 0%, rgba(165, 180, 252, 0.12) 45%, transparent 72%)',
                }}
              />
              <svg
                viewBox="0 0 36 36"
                className="relative w-11 h-11 sm:w-12 sm:h-12 text-[#F8FAFC] drop-shadow-[0_0_16px_rgba(56,189,248,0.65)]"
              >
                <path
                  fill="currentColor"
                  d="M25.5 23.2A11.5 11.5 0 0 1 12.8 10.5c0-1.4.25-2.75.7-4A12 12 0 1 0 29.5 22.5c-1.25.45-2.6.7-4 .7Z"
                />
              </svg>
            </div>

            {/* Night Mode: Twinkling Stars */}
            {NIGHT_STARS.map((star) => (
              <span
                key={`night-star-${star.id}`}
                className={`night-anim absolute rounded-full ${
                  star.mobileHidden ? 'hidden sm:block' : ''
                }`}
                style={{
                  left: star.left,
                  top: star.top,
                  width: star.size,
                  height: star.size,
                  backgroundColor: star.color,
                  animation: `twinkleStar ${star.duration} ease-in-out ${star.delay} infinite`,
                  willChange: 'transform, opacity',
                }}
              />
            ))}

            {/* Night Mode: Single Passing Comet with Glowing Head & Tail */}
            <div
              className="ocean-comet absolute top-20 left-0 flex items-center opacity-0"
              style={{
                animation: 'comet-pass 14s linear 0.5s infinite both',
                willChange: 'transform, opacity',
              }}
            >
              <span className="w-2.5 h-2.5 rounded-full bg-white shadow-[0_0_14px_4px_rgba(56,189,248,0.95)] shrink-0" />
              <span
                className="w-36 sm:w-48 h-[2.5px] -ml-1 rounded-full"
                style={{
                  background:
                    'linear-gradient(90deg, rgba(255,255,255,0.95) 0%, rgba(56,189,248,0.75) 45%, rgba(129,140,248,0.3) 75%, transparent 100%)',
                }}
              />
            </div>

            {/* Night Mode: Bioluminescent Sparks Rising Off the Wave Crest */}
            {HORIZON_MOTES.slice(0, 12).map((mote, i) => (
              <span
                key={`night-spark-${mote.id}`}
                className={`ocean-mote absolute rounded-full ${
                  i % 2 === 0 ? 'bg-cyan-300/80' : 'bg-indigo-300/75'
                } ${mote.mobileHidden ? 'hidden sm:block' : ''}`}
                style={{
                  left: mote.left,
                  bottom: mote.bottom,
                  width: mote.size,
                  height: mote.size,
                  animation: `mote-rise ${mote.duration} ease-in-out ${mote.delay} infinite`,
                  willChange: 'transform, opacity',
                }}
              />
            ))}
          </>
        )}
        {/* Aeroplane Passing in Both Day & Night Modes */}
        <div
          className="ocean-plane absolute top-28 sm:top-32 left-0 flex items-center opacity-0"
          style={{
            animation: 'plane-fly 26s linear 2s infinite both',
            willChange: 'transform, opacity',
          }}
        >
          {/* Contrail */}
          <span
            className={`w-16 sm:w-24 h-[1.5px] rounded-full mr-1 ${
              isDark
                ? 'bg-gradient-to-r from-transparent via-sky-300/20 to-sky-200/45'
                : 'bg-gradient-to-r from-transparent via-white/40 to-white/80'
            }`}
          />
          {/* Minimal Aeroplane SVG with Realistic Night Aviation Lights */}
          <div className="relative flex items-center">
            <svg
              viewBox="0 0 32 20"
              className={`overflow-visible w-9 h-5 sm:w-10 sm:h-6 ${
                isDark ? 'text-slate-200/85' : 'text-slate-600/55'
              }`}
            >
              <path
                fill="currentColor"
                d="M30 10 L21 8.2 L12 1 L9.5 1 L14 8.2 L5.5 8.5 L2.5 5 L0.8 5 L2.8 10 L0.8 15 L2.5 15 L5.5 11.5 L14 11.8 L9.5 19 L12 19 L21 11.8 Z"
              />
              {isDark && (
                <>
                  {/* Blinking Wingtip Navigation Beacons (Red Port & Green Starboard) */}
                  <g
                    className="wing-blink"
                    style={{ animation: 'wing-blink 1.4s ease-in-out infinite' }}
                  >
                    <circle cx="11" cy="1.5" r="2.8" fill="#F43F5E" fillOpacity="0.45" />
                    <circle cx="11" cy="1.5" r="1.4" fill="#FB7185" />
                    <circle cx="11" cy="18.5" r="2.8" fill="#34D399" fillOpacity="0.45" />
                    <circle cx="11" cy="18.5" r="1.4" fill="#34D399" />
                  </g>
                  {/* Tail Strobe & Nose Landing Light */}
                  <circle cx="2" cy="10" r="1.8" fill="#FFFFFF" className="night-anim animate-pulse" />
                  <circle cx="30" cy="10" r="2.4" fill="#FDE047" fillOpacity="0.45" />
                  <circle cx="30" cy="10" r="1.3" fill="#FEF08A" />
                </>
              )}
            </svg>
            {/* Forward Landing Light Beam Cone in Night Mode */}
            {isDark && (
              <span
                className="w-12 sm:w-16 h-5 -ml-1 pointer-events-none blur-[2px]"
                style={{
                  background:
                    'linear-gradient(90deg, rgba(254, 240, 138, 0.45) 0%, rgba(254, 240, 138, 0.12) 55%, transparent 100%)',
                  clipPath: 'polygon(0 44%, 100% 0%, 100% 100%, 0 56%)',
                }}
              />
            )}
          </div>
        </div>
      </div>

      {/* Live Seamless Drifting Ocean Waves */}
      <div
        aria-hidden="true"
        className="fixed bottom-0 inset-x-0 h-44 overflow-hidden pointer-events-none z-0"
      >
        {/* Night Mode Soft Breathing Bluish-Neon Horizon Glow */}
        {isDark && (
          <div className="night-anim absolute -bottom-12 inset-x-0 h-36 bg-cyan-500/20 blur-3xl animate-pulse" />
        )}

        {/* Sun / Moon Shimmer Reflection on the Water */}
        <div
          className="absolute bottom-6 right-4 sm:right-8 w-28 h-20 rounded-full blur-xl"
          style={{
            background: isDark
              ? 'radial-gradient(ellipse, rgba(56, 189, 248, 0.28) 0%, transparent 72%)'
              : 'radial-gradient(ellipse, rgba(253, 224, 71, 0.35) 0%, transparent 72%)',
          }}
        />

        {/* Colorful Swimming & Leaping Tropical Fish in the Ocean */}
        {/* 1. Coral-Orange Clownfish (Swims Right) */}
        <svg
          viewBox="0 0 40 20"
          className="ocean-fish absolute bottom-6 left-0 w-8 h-4"
          style={{
            animation: 'fish-swim-right 20s linear infinite',
            willChange: 'transform, opacity',
          }}
        >
          <path d="M9 10 L1 4 L3 10 L1 16 Z" fill="#FB923C" />
          <path d="M32 10 C25 3, 14 3, 8 10 C14 17, 25 17, 32 10 Z" fill="#F97316" />
          <path d="M18 4.8 C19.5 8, 19.5 12, 18 15.2" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" fill="none" />
          <circle cx="27" cy="8.5" r="1.2" fill="#0F172A" />
        </svg>

        {/* 2. Golden-Yellow Tang (Swims Left) */}
        <svg
          viewBox="0 0 40 20"
          className="ocean-fish hidden sm:block absolute bottom-12 left-0 w-7 h-3.5"
          style={{
            animation: 'fish-swim-left 24s linear 3s infinite',
            willChange: 'transform, opacity',
          }}
        >
          <path d="M9 10 L2 5 L3.5 10 L2 15 Z" fill="#FDE047" />
          <path d="M32 10 C25 2.5, 14 2.5, 8 10 C14 17.5, 25 17.5, 32 10 Z" fill="#FACC15" />
          <circle cx="27" cy="8.5" r="1.2" fill="#0F172A" />
        </svg>

        {/* 3. Magenta-Violet Reef Fish (Swims Right) */}
        <svg
          viewBox="0 0 40 20"
          className="ocean-fish absolute bottom-14 left-0 w-7 h-3.5"
          style={{
            animation: 'fish-swim-right 27s linear 8s infinite',
            willChange: 'transform, opacity',
          }}
        >
          <path d="M9 10 L1 4 L3 10 L1 16 Z" fill="#F472B6" />
          <path d="M32 10 C25 3, 14 3, 8 10 C14 17, 25 17, 32 10 Z" fill="#D946EF" />
          <path d="M20 5 C21.5 8, 21.5 12, 20 15" stroke="#FDE047" strokeWidth="1.6" strokeLinecap="round" fill="none" />
          <circle cx="27" cy="8.5" r="1.2" fill="#0F172A" />
        </svg>

        {/* 4. Emerald-Mint Tropical Fish (Swims Left) */}
        <svg
          viewBox="0 0 40 20"
          className="ocean-fish hidden sm:block absolute bottom-4 left-0 w-6 h-3"
          style={{
            animation: 'fish-swim-left 18s linear 10s infinite',
            willChange: 'transform, opacity',
          }}
        >
          <path d="M9 10 L2 5 L3.5 10 L2 15 Z" fill="#34D399" />
          <path d="M32 10 C25 3, 14 3, 8 10 C14 17, 25 17, 32 10 Z" fill="#10B981" />
          <circle cx="27" cy="8.5" r="1.2" fill="#0F172A" />
        </svg>

        {/* 5. Electric Cyan-Indigo Fish (Swims Right) */}
        <svg
          viewBox="0 0 40 20"
          className="ocean-fish hidden md:block absolute bottom-9 left-0 w-6 h-3"
          style={{
            animation: 'fish-swim-right 23s linear 14s infinite',
            willChange: 'transform, opacity',
          }}
        >
          <path d="M9 10 L2 5 L3.5 10 L2 15 Z" fill="#818CF8" />
          <path d="M32 10 C25 3, 14 3, 8 10 C14 17, 25 17, 32 10 Z" fill="#06B6D4" />
          <circle cx="27" cy="8.5" r="1.2" fill="#0F172A" />
        </svg>

        {/* 6. Leaping Coral-Gold Fish #1 */}
        <svg
          viewBox="0 0 40 20"
          className="ocean-fish absolute bottom-14 left-[26%] w-8 h-4"
          style={{
            animation: 'fish-jump 10s ease-in-out 2s infinite',
            willChange: 'transform, opacity',
          }}
        >
          <path d="M9 10 L1 4 L3 10 L1 16 Z" fill="#FACC15" />
          <path d="M32 10 C25 3, 14 3, 8 10 C14 17, 25 17, 32 10 Z" fill="#FB7185" />
          <circle cx="27" cy="8.5" r="1.2" fill="#0F172A" />
        </svg>

        {/* 7. Leaping Cyan-Lime Fish #2 */}
        <svg
          viewBox="0 0 40 20"
          className="ocean-fish hidden sm:block absolute bottom-14 left-[64%] w-7 h-3.5"
          style={{
            animation: 'fish-jump 12s ease-in-out 6.5s infinite',
            willChange: 'transform, opacity',
          }}
        >
          <path d="M9 10 L1 4 L3 10 L1 16 Z" fill="#A3E635" />
          <path d="M32 10 C25 3, 14 3, 8 10 C14 17, 25 17, 32 10 Z" fill="#38BDF8" />
          <circle cx="27" cy="8.5" r="1.2" fill="#0F172A" />
        </svg>

        {/* Back Wave (24s seamless left drift) */}
        <svg
          className={`ocean-wave-left absolute bottom-0 left-0 w-[200%] h-full ${
            isDark ? 'opacity-25' : 'opacity-50'
          }`}
          style={{ willChange: 'transform' }}
          viewBox="0 0 2880 160"
          preserveAspectRatio="none"
        >
          <path
            d="M0,72 C240,32 480,112 720,72 C960,32 1200,112 1440,72 C1680,32 1920,112 2160,72 C2400,32 2640,112 2880,72 L2880,160 L0,160 Z"
            fill={isDark ? '#0284C7' : '#38BDF8'}
          />
        </svg>

        {/* Front Wave (18s seamless right drift) */}
        <svg
          className="ocean-wave-right absolute bottom-0 left-0 w-[200%] h-full"
          style={{ willChange: 'transform' }}
          viewBox="0 0 2880 160"
          preserveAspectRatio="none"
        >
          <path
            d="M0,96 C240,132 480,60 720,96 C960,132 1200,60 1440,96 C1680,132 1920,60 2160,96 C2400,132 2640,60 2880,96 L2880,160 L0,160 Z"
            fill={isDark ? '#06B6D4' : '#22D3EE'}
            fillOpacity={isDark ? 0.2 : 0.42}
          />
          <path
            d="M0,96 C240,132 480,60 720,96 C960,132 1200,60 1440,96 C1680,132 1920,60 2160,96 C2400,132 2640,60 2880,96"
            fill="none"
            stroke={isDark ? '#38BDF8' : '#0EA5E9'}
            strokeWidth="1.5"
            strokeOpacity={isDark ? 0.85 : 0.65}
          />
        </svg>
      </div>
    </>
  );
};
