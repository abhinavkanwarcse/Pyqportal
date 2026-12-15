import React, { useEffect, useState } from 'react';
import {
  User,
  Mail,
  GraduationCap,
  Award,
  Flame,
  Gamepad2,
  Crown,
  Save,
  CheckCircle2,
  Fingerprint,
  Sun,
  Moon,
  LogOut,
  Target,
  Loader2,
} from 'lucide-react';
import { AcademicBranch, StudentProfileData, UserAccessStatus } from '../types.js';
import { getStudentProfile, updateStudentProfile } from '../services/api.js';
import {
  disableBiometricPasskey,
  enableBiometricPasskey,
  isBiometricEnabled,
} from '../services/webauthn.js';

interface ProfileViewProps {
  accessStatus: UserAccessStatus;
  portalTheme: 'dark' | 'light';
  onToggleTheme: () => void;
  onOpenProModal: () => void;
  onLogout: () => void;
  onProfileSaved?: (profile: StudentProfileData) => void;
}

export const ProfileView: React.FC<ProfileViewProps> = ({
  accessStatus,
  portalTheme,
  onToggleTheme,
  onOpenProModal,
  onLogout,
  onProfileSaved,
}) => {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savedToast, setSavedToast] = useState<string | null>(null);

  const [name, setName] = useState('IIIT-NR Student');
  const [email, setEmail] = useState('student@iiitnr.edu.in');
  const [branch, setBranch] = useState<AcademicBranch>('CSE');
  const [semester, setSemester] = useState<number>(3);
  const [goal, setGoal] = useState('');
  const [stats, setStats] = useState<{
    points: number;
    streakDays: number;
    badges: string[];
  }>({ points: 0, streakDays: 0, badges: [] });

  const [bioEnabled, setBioEnabled] = useState(() => isBiometricEnabled());
  const [bioMsg, setBioMsg] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    setLoading(true);
    getStudentProfile()
      .then((p) => {
        if (!mounted) return;
        setName(p.name || 'IIIT-NR Student');
        setEmail(p.email || 'student@iiitnr.edu.in');
        setBranch((p.branch as AcademicBranch) || 'CSE');
        setSemester(p.semester || 3);
        setGoal(p.goal || '');
        setStats({
          points: p.points || 0,
          streakDays: p.streakDays || 0,
          badges: p.badges || [],
        });
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;
    setSaving(true);
    setSavedToast(null);
    try {
      const updated = await updateStudentProfile({
        name: name.trim() || 'IIIT-NR Student',
        email: email.trim() || 'student@iiitnr.edu.in',
        branch,
        semester,
        goal: goal.trim(),
      });
      onProfileSaved?.(updated);
      setSavedToast('Profile changes saved!');
      window.setTimeout(() => setSavedToast(null), 2600);
    } finally {
      setSaving(false);
    }
  };

  const handleToggleBiometric = async () => {
    if (bioEnabled) {
      disableBiometricPasskey();
      setBioEnabled(false);
      setBioMsg('Fingerprint / Face Unlock disabled.');
      return;
    }
    const res = await enableBiometricPasskey(name);
    setBioEnabled(res.ok);
    setBioMsg(res.message);
  };

  const initials = name
    .split(' ')
    .map((n) => n[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  if (loading) {
    return (
      <div className="py-20 flex flex-col items-center justify-center gap-2 text-xs font-semibold text-slate-500 dark:text-cyan-300">
        <Loader2 className="w-6 h-6 animate-spin" />
        <span>Loading Student Profile...</span>
      </div>
    );
  }

  return (
    <div className="space-y-5 sm:space-y-6 animate-in fade-in duration-300">
      {/* 1. Profile Hero Card */}
      <div className="bg-gradient-to-br from-indigo-950 via-slate-900 to-indigo-900 dark:bg-none dark:bg-slate-950/85 dark:backdrop-blur-md rounded-2xl sm:rounded-3xl p-5 sm:p-8 text-white border border-indigo-800/40 dark:border-white/10 shadow-xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4 min-w-0">
          <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-gradient-to-br from-[#84CC16] to-emerald-500 text-slate-950 font-extrabold text-xl sm:text-2xl flex items-center justify-center shrink-0 shadow-lg">
            {initials || 'ST'}
          </div>
          <div className="min-w-0 space-y-1">
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-lg sm:text-2xl font-extrabold truncate">{name}</h1>
              {accessStatus.isProSubscriber ? (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-400 text-slate-950 text-[10px] font-extrabold">
                  <Crown className="w-3 h-3" />
                  <span>PRO ACTIVE</span>
                </span>
              ) : (
                <span className="px-2.5 py-0.5 rounded-full bg-white/15 text-slate-200 text-[10px] font-bold">
                  Free Student Pass
                </span>
              )}
            </div>
            <p className="text-xs sm:text-sm text-indigo-200 truncate">{email}</p>
            <div className="flex items-center gap-2 flex-wrap text-[11px] font-bold">
              <span className="px-2 py-0.5 rounded-md bg-white/10 border border-white/15">
                {branch} • Sem {semester}
              </span>
              {goal && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-cyan-500/20 text-cyan-200 border border-cyan-400/30">
                  <Target className="w-3 h-3" />
                  <span>{goal}</span>
                </span>
              )}
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={onOpenProModal}
          className="min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-amber-400 to-orange-400 text-slate-950 text-xs font-extrabold shadow-md hover:brightness-105 transition cursor-pointer shrink-0"
        >
          <Crown className="w-4 h-4" />
          <span>{accessStatus.isProSubscriber ? 'Manage Pro Pass' : 'Upgrade to Pro'}</span>
        </button>
      </div>

      {/* 2. Quick Stats Bento */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-white/95 dark:bg-slate-950/80 rounded-2xl p-4 border border-sky-100 dark:border-white/10 flex items-center gap-3 shadow-xs">
          <div className="w-10 h-10 rounded-xl bg-indigo-50 dark:bg-indigo-500/20 text-indigo-600 dark:text-indigo-300 flex items-center justify-center shrink-0">
            <Award className="w-5 h-5" />
          </div>
          <div>
            <div className="text-lg font-extrabold text-slate-900 dark:text-white">{stats.points}</div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400">Total Points</div>
          </div>
        </div>

        <div className="bg-white/95 dark:bg-slate-950/80 rounded-2xl p-4 border border-sky-100 dark:border-white/10 flex items-center gap-3 shadow-xs">
          <div className="w-10 h-10 rounded-xl bg-amber-50 dark:bg-amber-500/20 text-amber-600 dark:text-amber-300 flex items-center justify-center shrink-0">
            <Flame className="w-5 h-5" />
          </div>
          <div>
            <div className="text-lg font-extrabold text-slate-900 dark:text-white">{stats.streakDays}d</div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400">Study Streak</div>
          </div>
        </div>

        <div className="bg-white/95 dark:bg-slate-950/80 rounded-2xl p-4 border border-sky-100 dark:border-white/10 flex items-center gap-3 shadow-xs">
          <div className="w-10 h-10 rounded-xl bg-cyan-50 dark:bg-cyan-500/20 text-cyan-600 dark:text-cyan-300 flex items-center justify-center shrink-0">
            <Gamepad2 className="w-5 h-5" />
          </div>
          <div>
            <div className="text-lg font-extrabold text-slate-900 dark:text-white">
              {accessStatus.brainGameWins || 0}
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400">Game Wins</div>
          </div>
        </div>

        <div className="bg-white/95 dark:bg-slate-950/80 rounded-2xl p-4 border border-sky-100 dark:border-white/10 flex items-center gap-3 shadow-xs">
          <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-lime-400/20 text-emerald-600 dark:text-lime-300 flex items-center justify-center shrink-0">
            <GraduationCap className="w-5 h-5" />
          </div>
          <div>
            <div className="text-lg font-extrabold text-slate-900 dark:text-white">
              {accessStatus.unlockedResourceIds.length}
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400">Unlocked Items</div>
          </div>
        </div>
      </div>

      {/* 3. Edit Profile Form + Preferences */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <form
          onSubmit={handleSave}
          className="lg:col-span-2 bg-white/95 dark:bg-slate-950/80 rounded-2xl p-5 sm:p-6 border border-sky-100 dark:border-white/10 shadow-sm space-y-4"
        >
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white">
              Edit Student Profile
            </h2>
            {savedToast && (
              <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-600 dark:text-lime-300">
                <CheckCircle2 className="w-4 h-4" />
                <span>{savedToast}</span>
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                <User className="w-3.5 h-3.5" />
                <span>Full Name</span>
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-[#090D16] border border-slate-200 dark:border-[#334155] text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
                required
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                <Mail className="w-3.5 h-3.5" />
                <span>Campus Email</span>
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-[#090D16] border border-slate-200 dark:border-[#334155] text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
                required
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                Academic Branch
              </label>
              <select
                value={branch}
                onChange={(e) => setBranch(e.target.value as AcademicBranch)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-[#090D16] border border-slate-200 dark:border-[#334155] text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
              >
                <option value="CSE">CSE — Computer Science</option>
                <option value="DSAI">DSAI — Data Science &amp; AI</option>
                <option value="ECE">ECE — Electronics &amp; Comm.</option>
              </select>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                Current Semester
              </label>
              <select
                value={semester}
                onChange={(e) => setSemester(Number(e.target.value))}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-[#090D16] border border-slate-200 dark:border-[#334155] text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
              >
                {[1, 2, 3, 4, 5, 6, 7, 8].map((s) => (
                  <option key={s} value={s}>
                    Semester {s}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
              <Target className="w-3.5 h-3.5" />
              <span>Target Exam Goal (Optional)</span>
            </label>
            <input
              type="text"
              value={goal}
              onChange={(e) => setGoal(e.target.value)}
              placeholder="e.g., 9.0+ SGPA in End-Sem or Master DSA & OS"
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-[#090D16] border border-slate-200 dark:border-[#334155] text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
            />
          </div>

          <button
            type="submit"
            disabled={saving}
            className="min-h-[44px] inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 dark:bg-[#84CC16] dark:text-[#0F172A] text-white text-xs sm:text-sm font-extrabold shadow-sm transition cursor-pointer disabled:opacity-50"
          >
            <Save className="w-4 h-4" />
            <span>{saving ? 'Saving...' : 'Save Profile Changes'}</span>
          </button>
        </form>

        {/* Preferences & Security Card */}
        <div className="bg-white/95 dark:bg-slate-950/80 rounded-2xl p-5 sm:p-6 border border-sky-100 dark:border-white/10 shadow-sm space-y-4">
          <h2 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white">
            Preferences &amp; Security
          </h2>

          <div className="space-y-3">
            <button
              type="button"
              onClick={onToggleTheme}
              className="w-full min-h-[44px] flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-[#090D16] border border-slate-200 dark:border-[#334155] text-xs font-bold cursor-pointer"
            >
              <span className="inline-flex items-center gap-2">
                {portalTheme === 'dark' ? (
                  <Moon className="w-4 h-4 text-cyan-400" />
                ) : (
                  <Sun className="w-4 h-4 text-amber-500" />
                )}
                <span>Portal Theme</span>
              </span>
              <span className="px-2 py-0.5 rounded-full bg-indigo-100 dark:bg-cyan-500/20 text-indigo-700 dark:text-cyan-300">
                {portalTheme === 'dark' ? 'Night Mode' : 'Day Mode'}
              </span>
            </button>

            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-[#090D16] border border-slate-200 dark:border-[#334155] space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-2 text-xs font-bold">
                  <Fingerprint className="w-4 h-4 text-indigo-600 dark:text-cyan-400" />
                  <span>Biometric Unlock</span>
                </span>
                <button
                  type="button"
                  onClick={handleToggleBiometric}
                  className={`px-2.5 py-1 rounded-full text-[11px] font-bold cursor-pointer ${
                    bioEnabled
                      ? 'bg-[#84CC16] text-slate-950'
                      : 'bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-200'
                  }`}
                >
                  {bioEnabled ? 'ON' : 'Enable'}
                </button>
              </div>
              {bioMsg && (
                <p className="text-[11px] text-slate-500 dark:text-cyan-300">{bioMsg}</p>
              )}
            </div>

            <button
              type="button"
              onClick={onLogout}
              className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-rose-50 dark:bg-rose-500/15 hover:bg-rose-100 text-rose-600 dark:text-rose-300 border border-rose-200 dark:border-rose-400/30 text-xs font-bold transition cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              <span>Logout &amp; Switch Role</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
