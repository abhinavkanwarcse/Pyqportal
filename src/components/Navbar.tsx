import React, { useEffect, useRef, useState } from 'react';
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
  CalendarCheck,
  Flame,
  Bell,
  FileText,
  MessagesSquare,
  Clock,
  QrCode,
  Crown,
  User,
  Users,
  GraduationCap,
  Smartphone,
} from 'lucide-react';
import { getStreakAndNotifications } from '../services/api.js';
import { isCapacitorApk } from '../services/nativeBridge.js';
import {
  dispatchMobileNotification,
  requestMobileNotificationPermission,
} from '../services/mobileNotifications.js';
import { NotificationItem } from '../types.js';

export type NavSection = 'dashboard' | 'browse' | 'planner' | 'circles' | 'mentors' | 'upload' | 'ai-helper' | 'leaderboard' | 'profile' | 'settings' | 'docs' | 'admin';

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
  onOpenQrScanner?: () => void;
  isProSubscriber?: boolean;
  onOpenProModal?: () => void;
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
  onOpenQrScanner,
  isProSubscriber = false,
  onOpenProModal,
}) => {
  const shouldReduceMotion = useReducedMotion();
  const isExamMode = themeMode === 'exam';
  const [streakDays, setStreakDays] = useState<number>(0);
  const [activeToday, setActiveToday] = useState<boolean>(false);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [bellOpen, setBellOpen] = useState<boolean>(false);
  const [unreadCount, setUnreadCount] = useState<number>(0);
  const bellRef = useRef<HTMLDivElement | null>(null);

  const loadStreakAndNotifs = () => {
    getStreakAndNotifications(branch || 'CSE', semester || '3')
      .then((data) => {
        setStreakDays(data.streakDays || 0);
        setActiveToday(Boolean(data.activeToday));
        setNotifications(data.notifications || []);
        try {
          const seenRaw = localStorage.getItem('academia_seen_notifs');
          const seenSet = new Set<string>(seenRaw ? JSON.parse(seenRaw) : []);
          const unseenList = (data.notifications || []).filter((n) => !seenSet.has(n.id));
          setUnreadCount(unseenList.length);
          unseenList.slice(0, 3).forEach((n) => {
            void dispatchMobileNotification({
              id: `nav-${n.id}`,
              title: n.title || 'AcademiaPYQ Alert',
              body: n.detail,
              dedupe: true,
            });
          });
        } catch {
          setUnreadCount((data.notifications || []).length);
        }
      })
      .catch(() => {
        // ignore transient network failure
      });
  };

  useEffect(() => {
    if ((window as any).Capacitor) {
      void requestMobileNotificationPermission();
    }
    loadStreakAndNotifs();
    const onStreakEvent = () => loadStreakAndNotifs();
    window.addEventListener('academia-streak-updated', onStreakEvent);
    const pollId = window.setInterval(loadStreakAndNotifs, 60000);
    return () => {
      window.removeEventListener('academia-streak-updated', onStreakEvent);
      window.clearInterval(pollId);
    };
  }, [branch, semester]);

  useEffect(() => {
    const onOutsideClick = (e: MouseEvent) => {
      if (bellRef.current && !bellRef.current.contains(e.target as Node)) {
        setBellOpen(false);
      }
    };
    if (bellOpen) document.addEventListener('mousedown', onOutsideClick);
    return () => document.removeEventListener('mousedown', onOutsideClick);
  }, [bellOpen]);

  const handleToggleBell = () => {
    const next = !bellOpen;
    setBellOpen(next);
    if (next) {
      void requestMobileNotificationPermission();
    }
    if (next && notifications.length > 0) {
      try {
        localStorage.setItem(
          'academia_seen_notifs',
          JSON.stringify(notifications.map((n) => n.id))
        );
      } catch {
        // ignore
      }
      setUnreadCount(0);
    }
  };

  const navTabs: { id: NavSection; label: string; icon: React.FC<{ className?: string }> }[] = [
    { id: 'browse', label: 'Browse', icon: Compass },
    { id: 'dashboard', label: 'Overview', icon: LayoutGrid },
    { id: 'planner', label: 'Planner', icon: CalendarCheck },
    { id: 'circles', label: 'Circles', icon: Users },
    { id: 'mentors', label: 'Mentors', icon: GraduationCap },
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

      <div className="max-w-[1440px] mx-auto px-2.5 sm:px-4 lg:px-5">
        <div className="flex items-center justify-between h-14 sm:h-16 gap-1 sm:gap-2 min-w-0">
          {/* Left: Sidebar Hamburger Toggle & Brand Logo */}
          <div className="flex items-center shrink-0">
            <button
              id="sidebar-toggle-btn"
              onClick={onOpenSidebar}
              className={`min-h-[38px] min-w-[38px] flex items-center justify-center p-1.5 sm:p-2 rounded-xl transition border mr-1.5 sm:mr-3 cursor-pointer shrink-0 ${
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
              className="flex items-center space-x-1.5 sm:space-x-2.5 cursor-pointer select-none"
            >
              <div
                className={`w-7 h-7 sm:w-9 sm:h-9 flex items-center justify-center text-white shrink-0 ${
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
                <BookOpen className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              </div>
              <div className="flex items-center space-x-2">
                <span
                  className={`font-bold text-[13px] sm:text-lg tracking-tight whitespace-nowrap ${
                    isExamMode ? 'text-[#F8FAFC]' : 'text-[#14171f]'
                  }`}
                  style={{ fontFamily: '"Red Hat Text", sans-serif' }}
                >
                  AcademiaPYQ
                </span>
                {branch && branch !== 'all' && (
                  <span
                    className={`hidden xl:inline-flex px-2 py-0.5 text-[10px] font-bold rounded-full border ${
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
            className={`hidden lg:flex items-center gap-0.5 p-1 rounded-full border shrink-0 ${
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
                  className={`relative px-1.5 xl:px-2.5 py-1.5 rounded-full text-[11px] xl:text-xs font-semibold flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap ${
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

          {/* Center: Quick Search Bar (Desktop) */}
          <div className="hidden md:block flex-1 min-w-[96px] max-w-[180px] xl:max-w-[230px] mx-0.5">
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

          {/* Right: Daily Streak, Notification Bell, Theme Toggle, Quick Upload & Role/Pass Pill */}
          <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
            {/* Daily Study Streak Flame Badge */}
            <div
              title={
                activeToday
                  ? `Daily Study Streak: ${streakDays} day(s) • +5 pts/day claimed today!`
                  : 'Daily Study Streak • Complete a quiz, syllabus unit, or doubt reply to earn +5 pts/day'
              }
              className={`inline-flex items-center gap-1 px-2 sm:px-2.5 py-1 rounded-full text-[11px] sm:text-xs font-bold border transition select-none ${
                activeToday
                  ? isExamMode
                    ? 'bg-amber-500/15 border-amber-400/40 text-amber-300'
                    : 'bg-amber-50 border-amber-200 text-amber-700'
                  : isExamMode
                  ? 'bg-[#090D16] border-[#334155] text-[#94A3B8]'
                  : 'bg-[#fbfaf5] border-[rgba(20,30,10,0.08)] text-[#5b6170]'
              }`}
            >
              <Flame
                className={`w-3.5 h-3.5 ${
                  activeToday
                    ? 'text-orange-500 fill-orange-500'
                    : isExamMode
                    ? 'text-[#94A3B8]'
                    : 'text-[#5b6170]'
                }`}
              />
              <span className="font-mono tabular-nums">{streakDays}d</span>
            </div>

            {/* In-App Notification Bell Dropdown */}
            <div className="relative" ref={bellRef}>
              <button
                type="button"
                onClick={handleToggleBell}
                aria-label="Open notifications"
                title="Notifications & Exam Alerts"
                className={`relative p-1.5 sm:p-2 rounded-full border transition cursor-pointer ${
                  isExamMode
                    ? 'bg-[#090D16] border-[#334155] text-[#CBD5E1] hover:text-[#22D3EE]'
                    : 'bg-[#fbfaf5] border-[rgba(20,30,10,0.08)] text-[#5b6170] hover:text-[#14171f] hover:bg-white'
                }`}
              >
                <Bell className="w-4 h-4" />
                {unreadCount > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-4 px-1 rounded-full bg-rose-500 text-white text-[9px] font-extrabold flex items-center justify-center shadow-xs">
                    {unreadCount}
                  </span>
                )}
              </button>

              {bellOpen && (
                <div
                  className={`absolute right-0 mt-2 w-80 max-w-[90vw] rounded-2xl border shadow-2xl overflow-hidden z-50 ${
                    isExamMode
                      ? 'bg-[#090D16]/95 border-[#334155] text-[#F8FAFC] backdrop-blur-xl'
                      : 'bg-white/95 border-slate-200 text-slate-900 backdrop-blur-xl'
                  }`}
                >
                  <div
                    className={`px-4 py-3 border-b flex items-center justify-between ${
                      isExamMode ? 'border-white/10' : 'border-slate-100'
                    }`}
                  >
                    <span className="text-xs font-extrabold uppercase tracking-wider">
                      Campus &amp; Study Updates
                    </span>
                    <span
                      className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${
                        activeToday
                          ? isExamMode
                            ? 'bg-lime-400/15 text-lime-300'
                            : 'bg-emerald-50 text-emerald-700'
                          : isExamMode
                          ? 'bg-white/10 text-slate-300'
                          : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {activeToday ? 'Streak Active (+5 pts)' : '+5 pts/day available'}
                    </span>
                  </div>

                  <div className="max-h-72 overflow-y-auto divide-y divide-slate-100 dark:divide-white/5">
                    {notifications.length === 0 ? (
                      <div className="p-5 text-center text-xs text-slate-500 dark:text-slate-400">
                        All caught up! New PYQs, doubt replies, and exam alerts will appear here.
                      </div>
                    ) : (
                      notifications.map((n) => (
                        <button
                          key={n.id}
                          type="button"
                          onClick={() => {
                            if (n.actionSection) setActiveSection(n.actionSection);
                            setBellOpen(false);
                          }}
                          className={`w-full text-left px-4 py-3 flex items-start gap-2.5 transition cursor-pointer ${
                            isExamMode ? 'hover:bg-white/5' : 'hover:bg-slate-50'
                          }`}
                        >
                          <div
                            className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 mt-0.5 ${
                              n.type === 'exam'
                                ? 'bg-amber-500/15 text-amber-500'
                                : n.type === 'doubt'
                                ? 'bg-emerald-500/15 text-emerald-500'
                                : 'bg-indigo-500/15 text-indigo-500'
                            }`}
                          >
                            {n.type === 'exam' ? (
                              <Clock className="w-3.5 h-3.5" />
                            ) : n.type === 'doubt' ? (
                              <MessagesSquare className="w-3.5 h-3.5" />
                            ) : (
                              <FileText className="w-3.5 h-3.5" />
                            )}
                          </div>
                          <div className="min-w-0 flex-1 space-y-0.5">
                            <p className="text-xs font-bold truncate">{n.title}</p>
                            <p
                              className={`text-[11px] line-clamp-2 ${
                                isExamMode ? 'text-slate-400' : 'text-slate-500'
                              }`}
                            >
                              {n.detail}
                            </p>
                          </div>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            {!isCapacitorApk() && (
              <a
                id="navbar-download-apk"
                href={
                  ((import.meta as any).env?.VITE_ANDROID_APK_URL as string) ||
                  'https://github.com/abhinavkanwarcse/Pyqportal/releases/latest/download/AcademiaPYQ.apk'
                }
                target="_blank"
                rel="noopener noreferrer"
                title="Download Android App (.apk)"
                className={`hidden sm:inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold border transition ${
                  isExamMode
                    ? 'bg-[#22D3EE]/15 border-[#22D3EE]/40 text-[#22D3EE] hover:bg-[#22D3EE]/25'
                    : 'bg-indigo-50 border-indigo-200 text-indigo-700 hover:bg-indigo-100'
                }`}
              >
                <Smartphone className="w-3 h-3" />
                <span className="hidden xl:inline">Get APK</span>
              </a>
            )}

            {onOpenProModal && (
              <button
                id="navbar-pro-pill"
                type="button"
                onClick={onOpenProModal}
                className={`hidden sm:inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-extrabold border transition cursor-pointer ${
                  isProSubscriber
                    ? 'bg-amber-400/20 text-amber-600 dark:text-amber-300 border-amber-400/50'
                    : 'bg-gradient-to-r from-amber-400 to-orange-400 text-slate-950 border-transparent shadow-xs hover:brightness-105'
                }`}
                title="AcademiaPYQ Pro Pass"
              >
                <Crown className="w-3 h-3" />
                <span className="hidden 2xl:inline">{isProSubscriber ? 'Pro Active' : 'Upgrade to Pro'}</span>
                <span className="2xl:hidden">{isProSubscriber ? 'Pro' : 'Pro'}</span>
              </button>
            )}

            {onOpenQrScanner && (
              <button
                type="button"
                onClick={onOpenQrScanner}
                aria-label="Scan Shared PYQ QR"
                title="Scan Shared PYQ QR"
                className={`hidden sm:inline-flex md:hidden p-1.5 sm:p-2 rounded-full border transition cursor-pointer ${
                  isExamMode
                    ? 'bg-[#090D16] border-[#334155] text-[#CBD5E1] hover:text-[#22D3EE]'
                    : 'bg-[#fbfaf5] border-[rgba(20,30,10,0.08)] text-[#5b6170] hover:text-[#14171f] hover:bg-white'
                }`}
              >
                <QrCode className="w-4 h-4" />
              </button>
            )}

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
              className={`hidden sm:inline-flex items-center space-x-1 px-2.5 xl:px-3 py-1.5 rounded-full text-xs font-semibold transition cursor-pointer shrink-0 ${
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
              id="navbar-profile-btn"
              type="button"
              onClick={() => setActiveSection('profile')}
              aria-label="Open Student Profile"
              title="Student Profile & Settings"
              className={`p-1.5 sm:p-2 rounded-full border transition cursor-pointer ${
                activeSection === 'profile'
                  ? 'bg-indigo-600 text-white border-indigo-600'
                  : isExamMode
                  ? 'bg-[#090D16] border-[#334155] text-[#CBD5E1] hover:text-[#22D3EE]'
                  : 'bg-[#fbfaf5] border-[rgba(20,30,10,0.08)] text-[#5b6170] hover:text-[#14171f] hover:bg-white'
              }`}
            >
              <User className="w-4 h-4" />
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
