import React, { useEffect, useState } from 'react';
import {
  X,
  Search,
  LayoutDashboard,
  Sparkles,
  Upload,
  Terminal,
  ShieldCheck,
  LogOut,
  GraduationCap,
  Lock,
  Cpu,
  BrainCircuit,
  Radio,
  Layers,
  Database,
  ChevronRight,
  BookOpen,
  FileQuestion,
  FlaskConical,
  Trophy,
  RotateCcw,
  CalendarCheck,
  Fingerprint,
  User,
  Users,
  Settings,
  Share2,
} from 'lucide-react';
import { NavSection } from './Navbar.js';
import { ServerStatus } from '../types.js';
import { shareAcademiaApp } from '../services/nativeBridge.js';
import {
  disableBiometricPasskey,
  enableBiometricPasskey,
  isBiometricEnabled,
  isPlatformBiometricSupported,
  unlockWithBiometricPasskey,
} from '../services/webauthn.js';

interface SidebarDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  activeSection: NavSection;
  setActiveSection: (section: NavSection) => void;
  userRole: 'student' | 'admin' | null;
  onLogout: () => void;
  onOpenAdminLogin: () => void;
  onReplayIntro?: () => void;
  onBiometricUnlock?: () => void;
  branch: string;
  setBranch: (branch: string) => void;
  category: string;
  setCategory: (cat: string) => void;
  status: ServerStatus | null;
  totalResourcesCount?: number;
}

export const SidebarDrawer: React.FC<SidebarDrawerProps> = ({
  isOpen,
  onClose,
  activeSection,
  setActiveSection,
  userRole,
  onLogout,
  onOpenAdminLogin,
  onReplayIntro,
  onBiometricUnlock,
  branch,
  setBranch,
  category,
  setCategory,
  status,
  totalResourcesCount = 0,
}) => {
  const [bioSupported, setBioSupported] = useState(false);
  const [bioEnabled, setBioEnabled] = useState(() => isBiometricEnabled());
  const [bioMessage, setBioMessage] = useState<string | null>(null);

  useEffect(() => {
    isPlatformBiometricSupported().then(setBioSupported);
  }, []);

  const handleToggleBiometric = async () => {
    if (bioEnabled) {
      disableBiometricPasskey();
      setBioEnabled(false);
      setBioMessage('Fingerprint / Face Unlock disabled.');
      return;
    }
    const res = await enableBiometricPasskey();
    setBioEnabled(res.ok);
    setBioMessage(res.message);
  };

  const handleBiometricUnlockNow = async () => {
    const res = await unlockWithBiometricPasskey();
    setBioMessage(res.message);
    if (res.ok) {
      onClose();
      onBiometricUnlock?.();
    }
  };
  if (!isOpen) return null;

  const handleNav = (section: NavSection) => {
    setActiveSection(section);
    onClose();
  };

  const handleBranchSelect = (selectedBranch: string) => {
    setBranch(selectedBranch);
    setActiveSection('browse');
    onClose();
  };

  const branches = [
    { id: '', label: 'All Branches', icon: Layers, iconChip: 'bg-indigo-100 text-indigo-600 border-indigo-200' },
    { id: 'CSE', label: 'Computer Science (CSE)', icon: Cpu, iconChip: 'bg-indigo-50 text-indigo-600 border-indigo-200/80' },
    { id: 'DSAI', label: 'Data Science & AI (DSAI)', icon: BrainCircuit, iconChip: 'bg-emerald-50 text-emerald-600 border-emerald-200/80' },
    { id: 'ECE', label: 'Electronics & Comm (ECE)', icon: Radio, iconChip: 'bg-amber-50 text-amber-600 border-amber-200/80' },
  ];

  return (
    <div className="fixed inset-0 z-50 overflow-hidden animate-in fade-in duration-200">
      {/* Backdrop overlay */}
      <div
        id="sidebar-backdrop"
        onClick={onClose}
        className="fixed inset-0 bg-slate-950/60 dark:bg-[#090D16]/70 backdrop-blur-sm transition-opacity"
      />

      {/* Drawer panel */}
      <aside
        id="sidebar-drawer-panel"
        className="fixed inset-y-0 left-0 max-w-xs w-full overflow-hidden bg-gradient-to-b from-slate-200/80 via-slate-100 to-sky-100/90 text-slate-900 dark:bg-gradient-to-b dark:from-[#04070F] dark:via-[#0B1224] dark:to-[#172554] dark:text-[#F8FAFC] shadow-2xl z-50 flex flex-col justify-between border-r border-cyan-200/70 dark:border-cyan-400/30 transition-transform transform animate-in slide-in-from-left duration-250"
      >
        {/* Soft Day Mode Sky-Cyan Bottom Glow */}
        <div
          aria-hidden="true"
          className="dark:hidden pointer-events-none absolute -bottom-12 inset-x-0 h-44 bg-gradient-to-t from-[#E0F2FE]/90 via-[#CCFBF1]/60 to-transparent blur-2xl z-0"
        />

        {/* Port Red Wingtip Edge Glow along Left Edge of Sidebar (Night Mode) */}
        <div
          aria-hidden="true"
          className="hidden dark:block pointer-events-none absolute left-0 inset-y-0 w-px bg-gradient-to-b from-transparent via-rose-500/40 to-transparent z-20"
        />

        {/* Top Header */}
        <div className="relative z-10 p-5 border-b border-slate-200/80 dark:border-[#334155]/70 flex items-center justify-between bg-[#F8FAFC]/90 dark:bg-transparent backdrop-blur-sm">
          <div className="flex items-center space-x-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-600 to-blue-600 dark:from-[#4F46E5] dark:to-[#2563EB] flex items-center justify-center text-white shadow-md shadow-indigo-200 dark:shadow-[#2563EB]/30">
              <GraduationCap className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-extrabold text-[#0F172A] dark:text-[#F8FAFC] text-base tracking-tight leading-none">
                AcademiaPYQ
              </h2>
              <span className="text-[10px] font-semibold text-slate-500 dark:text-[#CBD5E1]">
                Menu & Department Hub
              </span>
            </div>
          </div>

          <button
            id="sidebar-close-btn"
            onClick={onClose}
            className="w-8 h-8 rounded-full flex items-center justify-center bg-slate-100 hover:bg-slate-200 border border-slate-200/90 text-slate-600 hover:text-slate-900 dark:bg-transparent dark:border-transparent dark:text-[#CBD5E1] dark:hover:text-[#22D3EE] dark:hover:bg-[#111827] transition cursor-pointer"
            title="Close menu"
            aria-label="Close sidebar"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Nav & Filters Content */}
        <div className="relative z-10 flex-1 overflow-y-auto p-4 space-y-6">
          {/* User Role Card */}
          <div className="cyber-beam p-3 rounded-2xl bg-[#EEF2FF]/90 dark:bg-[#111827]/80 border border-indigo-200 dark:border-[#22D3EE]/30 flex items-center justify-between shadow-xs">
            <div className="flex items-center space-x-2.5">
              <div
                className={`w-8 h-8 rounded-xl flex items-center justify-center shadow-sm ${
                  userRole === 'admin'
                    ? 'bg-purple-600 text-white shadow-purple-200'
                    : 'bg-indigo-600 dark:bg-gradient-to-br dark:from-[#4F46E5] dark:to-[#2563EB] text-white shadow-indigo-200'
                }`}
              >
                {userRole === 'admin' ? (
                  <ShieldCheck className="w-4 h-4" />
                ) : (
                  <GraduationCap className="w-4 h-4" />
                )}
              </div>
              <div>
                <div className="text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                  {userRole === 'admin' ? 'Admin / Staff' : 'Student Mode'}
                </div>
                <div className="text-[10px] text-slate-600 dark:text-[#CBD5E1]">
                  {userRole === 'admin' ? 'Full moderation rights' : 'Free repository access'}
                </div>
              </div>
            </div>

            {userRole === 'student' && (
              <button
                id="sidebar-admin-login-btn"
                onClick={() => {
                  onClose();
                  onOpenAdminLogin();
                }}
                className="inline-flex items-center space-x-1.5 text-[10px] font-bold text-amber-800 dark:text-[#F59E0B] hover:text-amber-950 bg-amber-100 dark:bg-[#F59E0B]/15 hover:bg-amber-200/80 dark:hover:bg-[#F59E0B]/25 px-2.5 py-1 rounded-full border border-amber-300 dark:border-[#F59E0B]/50 transition shrink-0 cursor-pointer"
              >
                <span className="hidden dark:inline-flex relative h-2 w-2">
                  <span className="night-anim animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-500 opacity-75" />
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-rose-500" />
                </span>
                <span>Admin 🔒</span>
              </button>
            )}
          </div>

          {/* Department / Branch Filters */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between px-2 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-[#94A3B8]">
              <span>Filter By Branch</span>
              <span className="text-[9px] tracking-wide px-2 py-0.5 rounded-full bg-emerald-50 dark:bg-[#22D3EE]/15 text-emerald-700 dark:text-[#22D3EE] border border-emerald-200 dark:border-[#22D3EE]/35 font-bold">
                INSTANT FILTER
              </span>
            </div>

            <div className="space-y-1">
              {branches.map((b) => {
                const Icon = b.icon;
                const isSelected = (branch === '' && b.id === '') || branch === b.id;
                return (
                  <button
                    key={b.id || 'all'}
                    id={`sidebar-branch-${b.id || 'all'}`}
                    onClick={() => handleBranchSelect(b.id)}
                    className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold transition cursor-pointer ${
                      isSelected
                        ? 'bg-gradient-to-r from-indigo-600 to-cyan-500 dark:from-[#4F46E5] dark:to-[#2563EB] text-white font-bold shadow-sm dark:border dark:border-[#22D3EE]/40'
                        : 'text-slate-700 dark:text-[#CBD5E1] hover:bg-white/80 dark:hover:bg-[#111827]/70 hover:text-slate-900 dark:hover:text-[#F8FAFC]'
                    }`}
                  >
                    <div className="flex items-center space-x-2.5">
                      <span
                        className={`w-6 h-6 rounded-lg flex items-center justify-center border ${
                          isSelected
                            ? 'bg-white/20 border-white/30 text-white'
                            : `${b.iconChip} dark:bg-transparent dark:border-transparent dark:text-[#94A3B8]`
                        }`}
                      >
                        <Icon className="w-3.5 h-3.5" />
                      </span>
                      <span>{b.label}</span>
                    </div>
                    {isSelected && (
                      <span className="w-2 h-2 rounded-full bg-emerald-300 shadow-[0_0_8px_#6ee7b7] dark:bg-[#22D3EE] dark:shadow-none" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Navigation Links */}
          <div className="space-y-1.5">
            <div className="px-2 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-[#94A3B8]">
              <span>Navigation</span>
            </div>

            <div className="space-y-1">
              {/* Browse Resources */}
              <button
                id="sidebar-nav-browse"
                onClick={() => handleNav('browse')}
                className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-semibold transition cursor-pointer ${
                  activeSection === 'browse'
                    ? 'bg-gradient-to-r from-indigo-600 to-cyan-500 dark:from-[#4F46E5] dark:to-[#2563EB] text-white font-bold shadow-sm'
                    : 'text-slate-700 dark:text-[#F8FAFC] hover:bg-white/80 dark:hover:bg-[#111827]/70'
                }`}
              >
                <div className="flex items-center space-x-2.5">
                  <Search className="w-4 h-4" />
                  <span>Browse Notes & PYQs</span>
                </div>
                <span
                  className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${
                    activeSection === 'browse'
                      ? 'bg-white/20 text-white'
                      : 'bg-slate-100 dark:bg-[#111827] text-slate-600 dark:text-[#CBD5E1]'
                  }`}
                >
                  {totalResourcesCount}
                </span>
              </button>

              {/* Syllabus & Exam Planner */}
              <button
                id="sidebar-nav-planner"
                onClick={() => handleNav('planner')}
                className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-semibold transition cursor-pointer ${
                  activeSection === 'planner'
                    ? 'bg-gradient-to-r from-indigo-600 to-cyan-500 dark:from-[#4F46E5] dark:to-[#2563EB] text-white font-bold shadow-sm'
                    : 'text-slate-700 dark:text-[#F8FAFC] hover:bg-white/80 dark:hover:bg-[#111827]/70'
                }`}
              >
                <div className="flex items-center space-x-2.5">
                  <CalendarCheck className={`w-4 h-4 ${activeSection === 'planner' ? 'text-white' : 'text-emerald-600 dark:text-[#84CC16]'}`} />
                  <span>Exam Planner</span>
                </div>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 dark:bg-[#84CC16]/15 text-emerald-700 dark:text-[#84CC16] border border-emerald-200 dark:border-[#84CC16]/35">
                  Units 1-5
                </span>
              </button>

              {/* Social Circles (Branch & Semester Groups) */}
              <button
                id="sidebar-nav-circles"
                onClick={() => handleNav('circles')}
                className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-semibold transition cursor-pointer ${
                  activeSection === 'circles'
                    ? 'bg-gradient-to-r from-indigo-600 to-cyan-500 dark:from-[#4F46E5] dark:to-[#2563EB] text-white font-bold shadow-sm'
                    : 'text-slate-700 dark:text-[#F8FAFC] hover:bg-white/80 dark:hover:bg-[#111827]/70'
                }`}
              >
                <div className="flex items-center space-x-2.5">
                  <Users className={`w-4 h-4 ${activeSection === 'circles' ? 'text-white' : 'text-emerald-600 dark:text-emerald-400'}`} />
                  <span>Social Circles</span>
                </div>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-500/35">
                  Chat
                </span>
              </button>

              {/* 1-on-1 Peer Mentorship */}
              <button
                id="sidebar-nav-mentors"
                onClick={() => handleNav('mentors')}
                className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-semibold transition cursor-pointer ${
                  activeSection === 'mentors'
                    ? 'bg-gradient-to-r from-indigo-600 to-cyan-500 dark:from-[#4F46E5] dark:to-[#2563EB] text-white font-bold shadow-sm'
                    : 'text-slate-700 dark:text-[#F8FAFC] hover:bg-white/80 dark:hover:bg-[#111827]/70'
                }`}
              >
                <div className="flex items-center space-x-2.5">
                  <GraduationCap className={`w-4 h-4 ${activeSection === 'mentors' ? 'text-white' : 'text-indigo-600 dark:text-cyan-400'}`} />
                  <span>Peer Mentors</span>
                </div>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-indigo-50 dark:bg-cyan-500/15 text-indigo-700 dark:text-cyan-300 border border-indigo-200 dark:border-cyan-500/35">
                  1-on-1
                </span>
              </button>

              {/* AI Study Assistant */}
              <button
                id="sidebar-nav-ai"
                onClick={() => handleNav('ai-helper')}
                className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-semibold transition cursor-pointer ${
                  activeSection === 'ai-helper'
                    ? 'bg-gradient-to-r from-indigo-600 to-cyan-500 dark:from-[#4F46E5] dark:to-[#2563EB] text-white font-bold shadow-sm'
                    : 'text-slate-700 dark:text-[#F8FAFC] hover:bg-white/80 dark:hover:bg-[#111827]/70'
                }`}
              >
                <div className="flex items-center space-x-2.5">
                  <Sparkles className={`w-4 h-4 ${activeSection === 'ai-helper' ? 'text-white' : 'text-violet-600 dark:text-[#22D3EE]'}`} />
                  <span>AI Study Assistant</span>
                </div>
                <span className="cyber-beam text-[10px] font-bold px-2 py-0.5 rounded-full bg-gradient-to-r from-violet-600 to-fuchsia-500 dark:from-[#6D28D9] dark:to-[#7C3AED] text-white shadow-2xs">
                  Gemini ✨
                </span>
              </button>

              {/* Upload PYQ / Note */}
              <button
                id="sidebar-nav-upload"
                onClick={() => handleNav('upload')}
                className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-semibold transition cursor-pointer ${
                  activeSection === 'upload'
                    ? 'bg-gradient-to-r from-indigo-600 to-cyan-500 dark:from-[#4F46E5] dark:to-[#2563EB] text-white font-bold shadow-sm'
                    : 'text-slate-700 dark:text-[#F8FAFC] hover:bg-white/80 dark:hover:bg-[#111827]/70'
                }`}
              >
                <div className="flex items-center space-x-2.5">
                  <Upload className="w-4 h-4" />
                  <span>Upload Resource</span>
                </div>
                <ChevronRight className={`w-3.5 h-3.5 ${activeSection === 'upload' ? 'text-white' : 'text-slate-400 dark:text-[#94A3B8]'}`} />
              </button>

              {/* Student Profile */}
              <button
                id="sidebar-nav-profile"
                onClick={() => handleNav('profile')}
                className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-semibold transition cursor-pointer ${
                  activeSection === 'profile'
                    ? 'bg-gradient-to-r from-indigo-600 to-cyan-500 dark:from-[#4F46E5] dark:to-[#2563EB] text-white font-bold shadow-sm'
                    : 'text-slate-700 dark:text-[#F8FAFC] hover:bg-white/80 dark:hover:bg-[#111827]/70'
                }`}
              >
                <div className="flex items-center space-x-2.5">
                  <User className="w-4 h-4" />
                  <span>Student Profile</span>
                </div>
                <ChevronRight className={`w-3.5 h-3.5 ${activeSection === 'profile' ? 'text-white' : 'text-slate-400 dark:text-[#94A3B8]'}`} />
              </button>

              {/* Leaderboard */}
              <button
                id="sidebar-nav-leaderboard"
                onClick={() => handleNav('leaderboard')}
                className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-semibold transition cursor-pointer ${
                  activeSection === 'leaderboard'
                    ? 'bg-gradient-to-r from-indigo-600 to-cyan-500 dark:from-[#4F46E5] dark:to-[#2563EB] text-white font-bold shadow-sm'
                    : 'text-slate-700 dark:text-[#F8FAFC] hover:bg-white/80 dark:hover:bg-[#111827]/70'
                }`}
              >
                <div className="flex items-center space-x-2.5">
                  <Trophy className={`w-4 h-4 ${activeSection === 'leaderboard' ? 'text-white' : 'text-amber-500 dark:text-[#F59E0B]'}`} />
                  <span>Leaderboard</span>
                </div>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-100 dark:bg-[#F59E0B]/15 text-amber-800 dark:text-[#F59E0B] border border-amber-300 dark:border-[#F59E0B]/40">
                  Top 15 🏆
                </span>
              </button>

              {/* Dashboard Overview */}
              <button
                id="sidebar-nav-dashboard"
                onClick={() => handleNav('dashboard')}
                className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-semibold transition cursor-pointer ${
                  activeSection === 'dashboard'
                    ? 'bg-gradient-to-r from-indigo-600 to-cyan-500 dark:from-[#4F46E5] dark:to-[#2563EB] text-white font-bold shadow-sm'
                    : 'text-slate-700 dark:text-[#F8FAFC] hover:bg-white/80 dark:hover:bg-[#111827]/70'
                }`}
              >
                <div className="flex items-center space-x-2.5">
                  <LayoutDashboard className="w-4 h-4" />
                  <span>Statistics & Analytics</span>
                </div>
                <ChevronRight className={`w-3.5 h-3.5 ${activeSection === 'dashboard' ? 'text-white' : 'text-slate-400 dark:text-[#94A3B8]'}`} />
              </button>

              {/* Mobile APK & App Settings */}
              <button
                id="sidebar-nav-settings"
                onClick={() => handleNav('settings')}
                className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-semibold transition cursor-pointer ${
                  activeSection === 'settings'
                    ? 'bg-gradient-to-r from-indigo-600 to-cyan-500 dark:from-[#4F46E5] dark:to-[#2563EB] text-white font-bold shadow-sm'
                    : 'text-slate-700 dark:text-[#F8FAFC] hover:bg-white/80 dark:hover:bg-[#111827]/70'
                }`}
              >
                <div className="flex items-center space-x-2.5">
                  <Settings className="w-4 h-4" />
                  <span>App & APK Settings</span>
                </div>
                <ChevronRight className={`w-3.5 h-3.5 ${activeSection === 'settings' ? 'text-white' : 'text-slate-400 dark:text-[#94A3B8]'}`} />
              </button>

              {/* Admin Panel */}
              {userRole === 'admin' ? (
                <button
                  id="sidebar-nav-admin"
                  onClick={() => handleNav('admin')}
                  className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-semibold transition cursor-pointer ${
                    activeSection === 'admin'
                      ? 'bg-purple-700 text-white font-bold shadow-xs'
                      : 'text-purple-700 dark:text-[#D946EF] hover:bg-purple-50 dark:hover:bg-[#111827]/70'
                  }`}
                >
                  <div className="flex items-center space-x-2.5">
                    <ShieldCheck className="w-4 h-4" />
                    <span>Admin Control Panel</span>
                  </div>
                  <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-purple-100 dark:bg-[#7C3AED]/25 text-purple-800 dark:text-[#D946EF]">
                    Moderator
                  </span>
                </button>
              ) : (
                <button
                  id="sidebar-nav-admin-prompt"
                  onClick={() => {
                    onClose();
                    onOpenAdminLogin();
                  }}
                  className="w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-semibold text-slate-600 dark:text-[#CBD5E1] hover:bg-white/80 dark:hover:bg-[#111827]/70 transition cursor-pointer"
                >
                  <div className="flex items-center space-x-2.5">
                    <Lock className="w-4 h-4 text-slate-400 dark:text-[#94A3B8]" />
                    <span>Admin Panel</span>
                  </div>
                  <span className="inline-flex items-center space-x-1.5 text-[10px] font-bold text-slate-500 dark:text-[#F59E0B] bg-slate-100 dark:bg-[#F59E0B]/15 border border-slate-200 dark:border-[#F59E0B]/40 px-2 py-0.5 rounded-full">
                    <span className="hidden dark:inline-flex relative h-1.5 w-1.5">
                      <span className="night-anim animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-500 opacity-75" />
                      <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-rose-500" />
                    </span>
                    <span>Unlock 🔒</span>
                  </span>
                </button>
              )}

              {/* Biometric / Passkey Unlock Toggle */}
              <div className="rounded-xl border border-slate-200/80 dark:border-white/10 bg-white/75 dark:bg-[#090D16] p-3 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <Fingerprint className="w-4 h-4 text-indigo-600 dark:text-[#22D3EE] shrink-0" />
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-slate-800 dark:text-[#F8FAFC] truncate">
                        Fingerprint / Face Unlock
                      </p>
                      <p className="text-[10px] text-slate-500 dark:text-[#94A3B8]">
                        {bioSupported ? 'WebAuthn Passkey Ready' : 'Device Passkey Optional'}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleToggleBiometric}
                    className={`px-2.5 py-1 rounded-full text-[10px] font-bold transition cursor-pointer shrink-0 ${
                      bioEnabled
                        ? 'bg-[#84CC16] text-[#0F172A]'
                        : 'bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-200'
                    }`}
                  >
                    {bioEnabled ? 'ON' : 'Enable'}
                  </button>
                </div>

                {bioEnabled && (
                  <button
                    type="button"
                    onClick={handleBiometricUnlockNow}
                    className="w-full py-1.5 px-3 rounded-lg bg-indigo-600 dark:bg-cyan-500 text-white dark:text-slate-950 text-[11px] font-bold hover:opacity-95 transition cursor-pointer"
                  >
                    Verify Passkey &amp; Open Vault Gate
                  </button>
                )}

                {bioMessage && (
                  <p className="text-[10px] text-slate-600 dark:text-cyan-300 leading-snug">
                    {bioMessage}
                  </p>
                )}
              </div>

              {/* API Documentation */}
              <button
                id="sidebar-nav-docs"
                onClick={() => handleNav('docs')}
                className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-semibold transition cursor-pointer ${
                  activeSection === 'docs'
                    ? 'bg-gradient-to-r from-indigo-600 to-cyan-500 dark:from-[#4F46E5] dark:to-[#2563EB] text-white font-bold shadow-sm'
                    : 'text-slate-700 dark:text-[#F8FAFC] hover:bg-white/80 dark:hover:bg-[#111827]/70'
                }`}
              >
                <div className="flex items-center space-x-2.5">
                  <Terminal className="w-4 h-4" />
                  <span>API Docs & Schemas</span>
                </div>
                <ChevronRight className={`w-3.5 h-3.5 ${activeSection === 'docs' ? 'text-white' : 'text-slate-400 dark:text-[#94A3B8]'}`} />
              </button>
            </div>
          </div>
        </div>

        {/* Bottom Drawer Footer: Sky-Cyan Underglow Zone, Server Health & Logout */}
        <div className="relative z-10 p-4 border-t border-cyan-200/80 dark:border-[#22D3EE]/30 bg-gradient-to-t from-[#E0F2FE]/85 to-transparent dark:bg-none space-y-2.5">
          {/* Status pill */}
          <div className="flex items-center justify-between px-2 text-[11px] text-slate-600 dark:text-[#CBD5E1]">
            <span className="flex items-center space-x-1.5 font-medium">
              <span
                className={`inline-block h-2 w-2 rounded-full ${
                  status?.database.connected
                    ? 'bg-emerald-500 dark:bg-emerald-400'
                    : 'bg-amber-400'
                }`}
              />
              <span>{status?.database.connected ? 'MongoDB Connected' : 'In-Memory DB'}</span>
            </span>
            <div className="flex items-center space-x-1.5">
              {onReplayIntro && (
                <button
                  id="sidebar-replay-intro-btn"
                  type="button"
                  onClick={() => {
                    onClose();
                    onReplayIntro();
                  }}
                  title="Replay Iron-Armor Gate Transition"
                  className="inline-flex items-center space-x-1 px-2 py-0.5 rounded-sm bg-white/80 dark:bg-[#090D16] border border-slate-200 dark:border-[#334155] text-[10px] font-semibold text-slate-600 dark:text-[#CBD5E1] hover:text-indigo-600 dark:hover:text-[#22D3EE] transition cursor-pointer"
                >
                  <RotateCcw className="w-2.5 h-2.5" />
                  <span>Replay Gate ✨</span>
                </button>
              )}
              <span className="text-[10px] text-cyan-800 dark:text-[#22D3EE] bg-cyan-50 dark:bg-[#22D3EE]/15 border border-cyan-200 dark:border-[#22D3EE]/40 px-2 py-0.5 rounded-sm font-mono font-semibold">
                v1.0.8
              </span>
            </div>
          </div>

          {/* Share App via Native Share Sheet */}
          <button
            id="sidebar-share-app-btn"
            type="button"
            onClick={() => void shareAcademiaApp()}
            className="w-full flex items-center justify-center space-x-2 py-2.5 px-4 rounded-xl bg-indigo-50 dark:bg-[#22D3EE]/15 hover:bg-indigo-100 dark:hover:bg-[#22D3EE]/25 text-indigo-700 dark:text-[#22D3EE] border border-indigo-200 dark:border-[#22D3EE]/40 text-xs font-bold transition shadow-2xs cursor-pointer"
          >
            <Share2 className="w-4 h-4" />
            <span>Share App Link</span>
          </button>

          {/* Dedicated Logout Option */}
          <button
            id="sidebar-logout-btn"
            onClick={() => {
              onClose();
              onLogout();
            }}
            className="w-full flex items-center justify-center space-x-2 py-2.5 px-4 rounded-xl bg-rose-50 dark:bg-[#FFB4AB]/15 hover:bg-rose-100 dark:hover:bg-[#FFB4AB]/25 text-rose-600 dark:text-[#FFB4AB] border border-rose-200 dark:border-[#FFB4AB]/40 text-xs font-bold transition shadow-2xs cursor-pointer"
            title="Logout from session and return to role selection gate"
          >
            <span className="hidden dark:inline-flex relative h-2 w-2">
              <span className="night-anim animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-500 opacity-75" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-rose-500" />
            </span>
            <LogOut className="w-4 h-4 text-rose-600 dark:text-[#FFB4AB]" />
            <span>Logout &amp; Switch Role</span>
          </button>
        </div>
      </aside>
    </div>
  );
};
