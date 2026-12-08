import React from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import {
  Menu,
  Search,
  X,
  BookOpen,
  Upload,
  Trophy,
  LayoutGrid,
  Compass,
  Sparkles,
  Shield,
  Sun,
  Moon,
} from 'lucide-react';

export type NavSection = 'dashboard' | 'browse' | 'upload' | 'ai-helper' | 'leaderboard' | 'docs' | 'admin';

interface NavbarProps {
  onOpenSidebar: () => void;
  search: string;
  setSearch: (search: string) => void;
  activeSection: NavSection;
  setActiveSection: (section: NavSection) => void;
  branch?: string;
  semester?: string;
  userRole?: 'student' | 'admin' | null;
  themeMode?: 'day' | 'exam';
  onToggleTheme?: () => void;
  onOpenRoleSwitcher?: () => void;
  onOpenUploadModal?: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  onOpenSidebar,
  search,
  setSearch,
  activeSection,
  setActiveSection,
  branch,
  semester,
  userRole,
  themeMode = 'day',
  onToggleTheme,
  onOpenRoleSwitcher,
  onOpenUploadModal,
}) => {
  const shouldReduceMotion = useReducedMotion();
  const isExamMode = themeMode === 'exam';

  const navTabs: { id: NavSection; label: string; icon: React.FC<{ className?: string }> }[] = [
    { id: 'browse', label: 'Browse', icon: Compass },
    { id: 'dashboard', label: 'Overview', icon: LayoutGrid },
    { id: 'ai-helper', label: 'AI Study', icon: Sparkles },
    { id: 'leaderboard', label: 'Ranks', icon: Trophy },
    ...(userRole === 'admin' ? [{ id: 'admin' as NavSection, label: 'Admin', icon: Shield }] : []),
  ];

  return (
    <header
      className={`sticky top-0 z-40 backdrop-blur-xl transition-colors duration-300 ${
        isExamMode
          ? 'bg-[#04070F]/85 border-b border-white/10 text-[#F8FAFC]'
          : 'bg-white/80 border-b border-indigo-200/60 text-[#14171f] shadow-sm'
      }`}
    >
      {/* Signature Hairline */}
      {!isExamMode && (
        <div aria-hidden="true" className="pointer-events-none absolute bottom-0 inset-x-0 h-[1.5px] overflow-hidden">
          <div
            className="w-full h-full opacity-75"
            style={{
              background: 'linear-gradient(90deg, #65a30d 0%, #059669 50%, #c026d3 100%)',
            }}
          />
        </div>
      )}

      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-14 sm:h-16 gap-2 sm:gap-3">
          {/* Left: Sidebar Hamburger Toggle & Brand Logo */}
          <div className="flex items-center shrink-0 min-w-0">
            <button
              id="sidebar-toggle-btn"
              onClick={onOpenSidebar}
              className={`p-1.5 sm:p-2 rounded-xl transition border mr-2 sm:mr-3 cursor-pointer ${
                isExamMode
                  ? 'bg-[#111827]/80 border-[#334155] text-[#CBD5E1] hover:text-[#22D3EE] hover:border-[#22D3EE]/50'
                  : 'text-[#14171f] hover:bg-[#ecfccb]/50 border-[rgba(20,30,10,0.08)]'
              }`}
              title="Open Navigation Menu & Branch Filters"
              aria-label="Open Sidebar Menu"
            >
              <Menu className="w-4 h-4 sm:w-5 sm:h-5" />
            </button>

            <div
              onClick={() => setActiveSection('browse')}
              className="flex items-center space-x-2 sm:space-x-2.5 cursor-pointer select-none min-w-0"
            >
              <div
                className={`w-8 h-8 sm:w-9 sm:h-9 flex items-center justify-center text-white shrink-0 ${
                  isExamMode
                    ? 'rounded-xl bg-gradient-to-br from-[#4F46E5] to-[#2563EB] shadow-lg shadow-[#2563EB]/30'
                    : 'rounded-full shadow-sm'
                }`}
                style={
                  !isExamMode
                    ? { background: 'linear-gradient(135deg, #84CC16 0%, #D946EF 100%)' }
                    : undefined
                }
              >
                <BookOpen className="w-4 h-4" />
              </div>
              <div className="flex items-center space-x-2 min-w-0">
                <span
                  className={`font-bold text-sm sm:text-lg tracking-tight truncate ${
                    isExamMode ? 'text-[#F8FAFC]' : 'text-[#14171f]'
                  }`}
                  style={{ fontFamily: '"Red Hat Text", sans-serif' }}
                >
                  AcademiaPYQ
                </span>
                {branch && branch !== 'all' && (
                  <span
                    className={`hidden sm:inline-flex px-2 py-0.5 text-[10px] font-bold rounded-full border ${
                      isExamMode
                        ? 'bg-[#2563EB]/20 text-[#22D3EE] border-[#22D3EE]/40'
                        : 'bg-[#ecfccb] text-[#3f6212] border-[#65a30d]/35'
                    }`}
                    style={{ fontFamily: '"JetBrains Mono", monospace' }}
                  >
                    {branch}
                    {semester && semester !== 'all' ? ` • S${semester}` : ''}
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Center-Left: Animated Pill Tab Navigation (Desktop) */}
          <nav
            aria-label="Portal Navigation"
            className={`hidden lg:flex items-center gap-1 p-1 rounded-full border shrink-0 ${
              isExamMode
                ? 'bg-[#090D16] border-[#334155]'
                : 'bg-[#f4f7f2] border-[rgba(20,30,10,0.06)]'
            }`}
          >
            {navTabs.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeSection === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveSection(tab.id)}
                  className={`relative px-3 py-1.5 rounded-full text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer ${
                    isActive
                      ? 'text-white'
                      : isExamMode
                      ? 'text-[#CBD5E1] hover:text-[#F8FAFC]'
                      : 'text-[#5b6170] hover:text-[#14171f]'
                  }`}
                >
                  {isActive && (
                    <motion.span
                      layoutId="portalNavPill"
                      transition={{ type: 'spring', stiffness: 360, damping: 28 }}
                      className={`absolute inset-0 rounded-full ${
                        isExamMode
                          ? `bg-gradient-to-r from-[#4F46E5] to-[#2563EB] border border-[#22D3EE]/40 shadow-sm ${
                              tab.id === 'browse' ? 'cyber-beam' : ''
                            }`
                          : 'bg-[#14171f]'
                      }`}
                    />
                  )}
                  <span className="relative z-10 flex items-center gap-1.5">
                    {isActive && (
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${
                          isExamMode ? 'bg-[#22D3EE]' : 'bg-[#84CC16]'
                        }`}
                      />
                    )}
                    {!isActive && <Icon className="w-3.5 h-3.5" />}
                    <span>{tab.label}</span>
                  </span>
                </button>
              );
            })}
          </nav>

          {/* Center: Quick Search Bar (Tablet & Desktop) */}
          <div className="hidden md:block flex-1 max-w-sm lg:max-w-xs xl:max-w-sm mx-2">
            <div className="relative w-full">
              <Search
                className={`w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none ${
                  isExamMode ? 'text-[#94A3B8]' : 'text-[#5b6170]'
                }`}
              />
              <input
                id="navbar-quick-search-input"
                type="text"
                placeholder="Search PYQs, notes, CS201..."
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  if (activeSection !== 'browse') {
                    setActiveSection('browse');
                  }
                }}
                className={`w-full pl-9 pr-8 py-2 rounded-full text-xs sm:text-sm border transition focus:outline-none focus:ring-2 ${
                  isExamMode
                    ? 'bg-[#090D16] border-[#334155] text-[#F8FAFC] placeholder:text-[#94A3B8] focus:ring-[#22D3EE] focus:border-[#22D3EE]'
                    : 'bg-[#fbfaf5] hover:bg-white focus:bg-white border-[rgba(20,30,10,0.10)] text-[#14171f] placeholder:text-[#5b6170]/70 focus:ring-[#84CC16]/35 focus:border-[#65a30d]'
                }`}
              />
              {search && (
                <button
                  id="navbar-clear-search-btn"
                  onClick={() => setSearch('')}
                  className={`absolute right-2.5 top-1/2 -translate-y-1/2 p-0.5 rounded-full cursor-pointer ${
                    isExamMode ? 'text-[#94A3B8] hover:text-[#F8FAFC]' : 'text-[#5b6170] hover:text-[#14171f]'
                  }`}
                  title="Clear search"
                  aria-label="Clear search"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* Right: Theme Toggle, Quick Upload & Role/Pass Pill */}
          <div className="flex items-center space-x-1.5 sm:space-x-2 shrink-0">
            {onToggleTheme && (
              <button
                type="button"
                onClick={onToggleTheme}
                aria-label={isExamMode ? 'Switch to light mode' : 'Switch to night mode'}
                title={isExamMode ? 'Switch to Light Mode' : 'Switch to Night Mode'}
                className={`p-1.5 sm:p-2 rounded-full border transition cursor-pointer ${
                  isExamMode
                    ? 'bg-[#090D16] border-[#334155] text-[#CBD5E1] hover:text-[#22D3EE]'
                    : 'bg-[#fbfaf5] border-[rgba(20,30,10,0.08)] text-[#5b6170] hover:text-[#14171f] hover:bg-white'
                }`}
              >
                <AnimatePresence mode="wait" initial={false}>
                  {isExamMode ? (
                    <motion.span
                      key="portal-sun"
                      initial={shouldReduceMotion ? false : { rotate: -90, opacity: 0 }}
                      animate={{ rotate: 0, opacity: 1 }}
                      exit={shouldReduceMotion ? undefined : { rotate: 90, opacity: 0 }}
                      transition={{ duration: 0.25 }}
                      className="block"
                    >
                      <Sun className="w-4 h-4" />
                    </motion.span>
                  ) : (
                    <motion.span
                      key="portal-moon"
                      initial={shouldReduceMotion ? false : { rotate: 90, opacity: 0 }}
                      animate={{ rotate: 0, opacity: 1 }}
                      exit={shouldReduceMotion ? undefined : { rotate: -90, opacity: 0 }}
                      transition={{ duration: 0.25 }}
                      className="block"
                    >
                      <Moon className="w-4 h-4" />
                    </motion.span>
                  )}
                </AnimatePresence>
              </button>
            )}

            <button
              id="navbar-quick-upload-btn"
              onClick={() => (onOpenUploadModal ? onOpenUploadModal() : setActiveSection('upload'))}
              className={`inline-flex items-center space-x-1.5 p-1.5 sm:px-3.5 sm:py-1.5 rounded-full text-xs font-semibold transition cursor-pointer ${
                isExamMode
                  ? 'bg-[#84CC16] text-[#0F172A] shadow-sm hover:opacity-90'
                  : 'text-white shadow-[0_4px_14px_-4px_rgba(101,163,13,0.45)] hover:brightness-105'
              }`}
              style={
                !isExamMode
                  ? { background: 'linear-gradient(135deg, #84cc16 0%, #65a30d 100%)' }
                  : undefined
              }
              title="Upload Notes or PYQ"
            >
              <Upload className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Upload</span>
            </button>

            <button
              id="navbar-role-pill"
              onClick={onOpenRoleSwitcher}
              className={`inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-full text-[11px] sm:text-xs font-semibold border transition cursor-pointer ${
                userRole === 'admin'
                  ? isExamMode
                    ? 'bg-[#F59E0B]/15 text-[#F59E0B] border-[#F59E0B]/50 hover:bg-[#F59E0B]/25'
                    : 'bg-[#fae8ff] text-[#86198f] border-[#c026d3]/30 hover:bg-[#f5d0fe]/60'
                  : isExamMode
                  ? 'bg-[#090D16] text-[#F8FAFC] border-[#10B981]/50 hover:border-[#22D3EE]/50'
                  : 'bg-white text-[#14171f] border-[rgba(20,30,10,0.08)] hover:bg-[#ecfccb]/40'
              }`}
              title="Click to switch role between Student and Admin"
            >
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  userRole === 'admin'
                    ? isExamMode
                      ? 'bg-[#F59E0B]'
                      : 'bg-[#c026d3]'
                    : isExamMode
                    ? 'bg-[#10B981]'
                    : 'bg-[#059669]'
                }`}
              />
              <span className="sm:hidden">{userRole === 'admin' ? 'Admin' : 'Student'}</span>
              <span className="hidden sm:inline">{userRole === 'admin' ? 'Admin 🔒' : 'Student Pass'}</span>
            </button>
          </div>
        </div>

        {/* Mobile Search Row (< md) */}
        <div className="md:hidden pb-2.5">
          <div className="relative w-full">
            <Search
              className={`w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none ${
                isExamMode ? 'text-[#94A3B8]' : 'text-[#5b6170]'
              }`}
            />
            <input
              type="text"
              placeholder="Search PYQs, notes, CS201..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                if (activeSection !== 'browse') {
                  setActiveSection('browse');
                }
              }}
              className={`w-full pl-8 pr-8 py-1.5 rounded-full text-xs border transition focus:outline-none focus:ring-2 ${
                isExamMode
                  ? 'bg-[#090D16] border-[#334155] text-[#F8FAFC] placeholder:text-[#94A3B8] focus:ring-[#22D3EE] focus:border-[#22D3EE]'
                  : 'bg-[#fbfaf5] hover:bg-white focus:bg-white border-[rgba(20,30,10,0.10)] text-[#14171f] placeholder:text-[#5b6170]/70 focus:ring-[#84CC16]/35 focus:border-[#65a30d]'
              }`}
            />
            {search && (
              <button
                onClick={() => setSearch('')}
                className={`absolute right-2.5 top-1/2 -translate-y-1/2 p-0.5 rounded-full cursor-pointer ${
                  isExamMode ? 'text-[#94A3B8] hover:text-[#F8FAFC]' : 'text-[#5b6170] hover:text-[#14171f]'
                }`}
                title="Clear search"
                aria-label="Clear search"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};
