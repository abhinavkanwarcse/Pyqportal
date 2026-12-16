import React, { useEffect, useMemo, useState } from 'react';
import {
  Settings,
  Bell,
  Sun,
  Moon,
  Smartphone,
  HardDriveDownload,
  Crown,
  User,
  Shield,
  Trash2,
  CheckCircle2,
  Send,
  Fingerprint,
  Wifi,
  Type,
  Vibrate,
  Share2,
  MessageSquareHeart,
  LogOut,
  Info,
} from 'lucide-react';
import { UserAccessStatus, UserDoc } from '../types.js';
import {
  dispatchMobileNotification,
  requestMobileNotificationPermission,
} from '../services/mobileNotifications.js';
import { getOfflineResourceIds } from '../services/offlineVault.js';
import {
  disableBiometricPasskey,
  enableBiometricPasskey,
  isBiometricEnabled,
  isPlatformBiometricSupported,
} from '../services/webauthn.js';

interface SettingsViewProps {
  themeMode: 'day' | 'exam';
  onToggleTheme: () => void;
  currentUser?: UserDoc | null;
  userRole: 'student' | 'admin' | null;
  accessStatus: UserAccessStatus;
  onOpenProfile: () => void;
  onOpenProModal: () => void;
  onSwitchRole: () => void;
}

function readBoolPref(key: string, defaultVal = true): boolean {
  try {
    const raw = localStorage.getItem(key);
    if (raw === null) return defaultVal;
    return raw !== 'false';
  } catch {
    return defaultVal;
  }
}

function writePref(key: string, val: string): void {
  try {
    localStorage.setItem(key, val);
  } catch {
    // ignore storage errors
  }
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  themeMode,
  onToggleTheme,
  currentUser,
  userRole,
  accessStatus,
  onOpenProfile,
  onOpenProModal,
  onSwitchRole,
}) => {
  const isExamMode = themeMode === 'exam';

  // Notifications & Haptics
  const [notifsEnabled, setNotifsEnabled] = useState<boolean>(() =>
    readBoolPref('academia_notifs_enabled', true)
  );
  const [examNotifs, setExamNotifs] = useState<boolean>(() =>
    readBoolPref('academia_notif_exams', true)
  );
  const [chatNotifs, setChatNotifs] = useState<boolean>(() =>
    readBoolPref('academia_notif_chat', true)
  );
  const [streakNotifs, setStreakNotifs] = useState<boolean>(() =>
    readBoolPref('academia_notif_streak', true)
  );
  const [hapticsEnabled, setHapticsEnabled] = useState<boolean>(() =>
    readBoolPref('academia_haptics_enabled', true)
  );
  const [notifFeedback, setNotifFeedback] = useState<string | null>(null);

  // Display & Accessibility
  const [fontScale, setFontScale] = useState<'sm' | 'md' | 'lg'>(() => {
    try {
      const saved = localStorage.getItem('academia_font_scale');
      if (saved === 'sm' || saved === 'lg') return saved;
    } catch {
      // ignore
    }
    return 'md';
  });

  // Data & Offline Downloads
  const [wifiOnlyDownloads, setWifiOnlyDownloads] = useState<boolean>(() =>
    readBoolPref('academia_wifi_only_downloads', false)
  );
  const [autoCacheBookmarks, setAutoCacheBookmarks] = useState<boolean>(() =>
    readBoolPref('academia_auto_cache_bookmarks', true)
  );
  const [offlineCount, setOfflineCount] = useState<number>(0);
  const [cacheCleared, setCacheCleared] = useState(false);

  // Biometric App Lock
  const [biometricSupported, setBiometricSupported] = useState(false);
  const [biometricOn, setBiometricOn] = useState<boolean>(() => isBiometricEnabled());
  const [biometricMsg, setBiometricMsg] = useState<string | null>(null);

  // Share / Sign Out confirmation
  const [shareFeedback, setShareFeedback] = useState<string | null>(null);
  const [showSignOutConfirm, setShowSignOutConfirm] = useState(false);

  const platformInfo = useMemo(() => {
    if (typeof navigator === 'undefined') {
      return { label: 'Web App', isApk: false };
    }
    const ua = navigator.userAgent || '';
    const isApk = Boolean((window as any).Capacitor) || /;\s*wv\)/i.test(ua);
    const isAndroid = /Android/i.test(ua);
    const isIos = /iPhone|iPad|iPod/i.test(ua);
    if (isApk) return { label: 'Android APK (Capacitor)', isApk: true };
    if (isAndroid) return { label: 'Android Mobile Web / PWA', isApk: false };
    if (isIos) return { label: 'iOS Safari / PWA', isApk: false };
    return { label: 'Desktop Web / PWA', isApk: false };
  }, []);

  useEffect(() => {
    void getOfflineResourceIds()
      .then((ids) => setOfflineCount(ids.size))
      .catch(() => setOfflineCount(0));
  }, [cacheCleared]);

  useEffect(() => {
    void isPlatformBiometricSupported().then(setBiometricSupported).catch(() => setBiometricSupported(false));
  }, []);

  const triggerHaptic = () => {
    if (!hapticsEnabled) return;
    try {
      navigator.vibrate?.(15);
    } catch {
      // ignore
    }
  };

  const handleEnableNotifications = async () => {
    triggerHaptic();
    const granted = await requestMobileNotificationPermission();
    writePref('academia_notifs_enabled', 'true');
    setNotifsEnabled(true);
    if (granted) {
      setNotifFeedback('Taskbar notifications enabled! Sending a test alert...');
      await dispatchMobileNotification({
        id: `test-notif-${Date.now()}`,
        title: 'AcademiaPYQ Alerts Active',
        body: 'Exam alerts, PYQ updates, and Pro approvals will appear here in your mobile taskbar.',
        dedupe: false,
      });
    } else {
      setNotifFeedback('Permission not granted yet. Enable notifications in Android App Settings.');
    }
  };

  const togglePref = (
    key: string,
    current: boolean,
    setter: React.Dispatch<React.SetStateAction<boolean>>
  ) => {
    triggerHaptic();
    const next = !current;
    setter(next);
    writePref(key, String(next));
    if (key === 'academia_notifs_enabled' && next) {
      void requestMobileNotificationPermission();
    }
  };

  const handleFontScaleChange = (scale: 'sm' | 'md' | 'lg') => {
    triggerHaptic();
    setFontScale(scale);
    writePref('academia_font_scale', scale);
    if (typeof document !== 'undefined') {
      document.documentElement.style.fontSize =
        scale === 'sm' ? '14px' : scale === 'lg' ? '17px' : '16px';
    }
  };

  const handleToggleBiometric = async () => {
    triggerHaptic();
    setBiometricMsg(null);
    if (biometricOn) {
      disableBiometricPasskey();
      setBiometricOn(false);
      setBiometricMsg('Biometric lock turned off.');
      return;
    }
    const res = await enableBiometricPasskey(currentUser?.name || 'IIIT-NR Student');
    if (res.ok) {
      setBiometricOn(true);
      setBiometricMsg('Fingerprint / Face Unlock enabled!');
    } else {
      setBiometricMsg(res.message || 'Biometric setup cancelled or unavailable.');
    }
  };

  const handleClearTransientCache = () => {
    triggerHaptic();
    try {
      localStorage.removeItem('academia_seen_teasers');
      localStorage.removeItem('academia_apk_notified_ids');
      localStorage.removeItem('academia_seen_notifs');
      setCacheCleared(true);
      window.setTimeout(() => setCacheCleared(false), 2500);
    } catch {
      // ignore
    }
  };

  const handleShareApp = async () => {
    triggerHaptic();
    const url = typeof window !== 'undefined' ? window.location.origin : 'https://academiapyq.vercel.app';
    try {
      if (navigator.share) {
        await navigator.share({
          title: 'AcademiaPYQ — IIIT Naya Raipur PYQ & AI Hub',
          text: 'Check out AcademiaPYQ for semester PYQs, AI study quizzes, and exam planners!',
          url,
        });
        return;
      }
      await navigator.clipboard.writeText(url);
      setShareFeedback('App link copied to clipboard!');
      window.setTimeout(() => setShareFeedback(null), 2500);
    } catch {
      // ignore share cancel
    }
  };

  const handleConfirmSignOut = () => {
    try {
      localStorage.removeItem('academia_token');
      localStorage.removeItem('academia_user');
      localStorage.removeItem('academia_user_role');
      localStorage.removeItem('academia_admin_key');
      sessionStorage.clear();
    } catch {
      // ignore
    }
    window.location.reload();
  };

  const renderSwitch = (active: boolean, onClick: () => void, label: string) => (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      className={`min-h-[34px] min-w-[56px] px-3 py-1 rounded-full text-[11px] font-extrabold transition cursor-pointer shrink-0 ${
        active
          ? 'bg-emerald-600 dark:bg-[#84CC16] text-white dark:text-slate-950'
          : 'bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
      }`}
    >
      {active ? 'ON' : 'OFF'}
    </button>
  );

  return (
    <div className="max-w-3xl mx-auto space-y-4 sm:space-y-5">
      {/* Header Banner */}
      <div className="rounded-2xl sm:rounded-3xl bg-gradient-to-r from-[#0F172A] via-[#1E293B] to-[#312E81] text-white p-5 sm:p-6 border border-white/10 shadow-lg flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-white/10 border border-white/15 flex items-center justify-center shrink-0">
            <Settings className="w-5 h-5 text-[#22D3EE]" />
          </div>
          <div>
            <h1 className="text-lg sm:text-xl font-extrabold tracking-tight">
              App &amp; Mobile APK Settings
            </h1>
            <p className="text-xs text-slate-300">
              {platformInfo.label} • Customize notifications, security, display &amp; storage
            </p>
          </div>
        </div>
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-[11px] font-bold">
          <Smartphone className="w-3.5 h-3.5 text-[#84CC16]" />
          <span>{platformInfo.isApk ? 'APK Mode' : 'Mobile & Web'}</span>
        </span>
      </div>

      {/* 1. Mobile Taskbar Notifications & Haptics */}
      <section className="rounded-2xl bg-white/95 dark:bg-slate-950/85 border border-slate-200 dark:border-white/10 p-4 sm:p-5 space-y-3.5 shadow-xs">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-indigo-50 dark:bg-cyan-500/15 text-indigo-600 dark:text-[#22D3EE] flex items-center justify-center shrink-0">
              <Bell className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm font-extrabold text-slate-900 dark:text-[#F8FAFC]">
                Mobile Taskbar Notifications
              </h2>
              <p className="text-xs text-slate-500 dark:text-[#94A3B8]">
                Show alerts in Android status bar &amp; notification shade
              </p>
            </div>
          </div>
          {renderSwitch(
            notifsEnabled,
            () => togglePref('academia_notifs_enabled', notifsEnabled, setNotifsEnabled),
            'Toggle Mobile Taskbar Notifications'
          )}
        </div>

        {notifsEnabled && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1 border-t border-slate-100 dark:border-white/10">
            <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900/80">
              <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                Exam &amp; PYQ Alerts
              </span>
              {renderSwitch(
                examNotifs,
                () => togglePref('academia_notif_exams', examNotifs, setExamNotifs),
                'Toggle Exam Alerts'
              )}
            </div>
            <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900/80">
              <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                Chat &amp; DM Alerts
              </span>
              {renderSwitch(
                chatNotifs,
                () => togglePref('academia_notif_chat', chatNotifs, setChatNotifs),
                'Toggle Chat Alerts'
              )}
            </div>
            <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900/80">
              <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                Daily Streak
              </span>
              {renderSwitch(
                streakNotifs,
                () => togglePref('academia_notif_streak', streakNotifs, setStreakNotifs),
                'Toggle Streak Alerts'
              )}
            </div>
          </div>
        )}

        <div className="flex items-center justify-between gap-2 flex-wrap pt-1">
          <button
            type="button"
            onClick={() => void handleEnableNotifications()}
            className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-600 dark:bg-[#22D3EE] text-white dark:text-slate-950 text-xs font-extrabold cursor-pointer"
          >
            <Send className="w-3.5 h-3.5" />
            <span>Allow &amp; Send Test Notification</span>
          </button>

          <div className="flex items-center gap-2">
            <Vibrate className="w-4 h-4 text-slate-400" />
            <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
              Haptics / Vibration
            </span>
            {renderSwitch(
              hapticsEnabled,
              () => togglePref('academia_haptics_enabled', hapticsEnabled, setHapticsEnabled),
              'Toggle Haptics'
            )}
          </div>
        </div>
        {notifFeedback && (
          <p className="text-xs font-semibold text-indigo-600 dark:text-[#22D3EE]">{notifFeedback}</p>
        )}
      </section>

      {/* 2. Display & Accessibility (Theme + Font Size) */}
      <section className="rounded-2xl bg-white/95 dark:bg-slate-950/85 border border-slate-200 dark:border-white/10 p-4 sm:p-5 space-y-3.5 shadow-xs">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-amber-50 dark:bg-amber-500/15 text-amber-600 dark:text-[#F59E0B] flex items-center justify-center shrink-0">
              {isExamMode ? <Moon className="w-5 h-5" /> : <Sun className="w-5 h-5" />}
            </div>
            <div className="min-w-0">
              <h2 className="text-sm font-extrabold text-slate-900 dark:text-[#F8FAFC]">
                Appearance &amp; Display
              </h2>
              <p className="text-xs text-slate-500 dark:text-[#94A3B8]">
                {isExamMode ? 'Night (Exam) Mode' : 'Day Mode'} • Text scaling for comfortable reading
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              triggerHaptic();
              onToggleTheme();
            }}
            className="min-h-[42px] px-4 py-2 rounded-xl border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-slate-900 text-xs font-extrabold text-slate-800 dark:text-slate-100 cursor-pointer shrink-0"
          >
            Switch to {isExamMode ? 'Day' : 'Night'}
          </button>
        </div>

        <div className="flex items-center justify-between gap-3 pt-2 border-t border-slate-100 dark:border-white/10 flex-wrap">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-200">
            <Type className="w-4 h-4 text-slate-400" />
            <span>App Font Size</span>
          </div>
          <div className="inline-flex rounded-xl bg-slate-100 dark:bg-slate-900 p-1 border border-slate-200 dark:border-white/10">
            {(
              [
                { id: 'sm', label: 'Small' },
                { id: 'md', label: 'Medium' },
                { id: 'lg', label: 'Large' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => handleFontScaleChange(opt.id)}
                className={`px-3 py-1 rounded-lg text-xs font-bold transition cursor-pointer ${
                  fontScale === opt.id
                    ? 'bg-indigo-600 dark:bg-[#22D3EE] text-white dark:text-slate-950 shadow-xs'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* 3. Security & Biometric App Lock */}
      <section className="rounded-2xl bg-white/95 dark:bg-slate-950/85 border border-slate-200 dark:border-white/10 p-4 sm:p-5 space-y-3 shadow-xs">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-purple-50 dark:bg-purple-500/15 text-purple-600 dark:text-[#D946EF] flex items-center justify-center shrink-0">
              <Fingerprint className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm font-extrabold text-slate-900 dark:text-[#F8FAFC]">
                Biometric App Lock
              </h2>
              <p className="text-xs text-slate-500 dark:text-[#94A3B8]">
                {biometricSupported
                  ? 'Protect your app with Fingerprint / Face Unlock'
                  : 'Device passkey biometrics unavailable in this browser'}
              </p>
            </div>
          </div>
          {renderSwitch(biometricOn, () => void handleToggleBiometric(), 'Toggle Biometric Lock')}
        </div>
        {biometricMsg && (
          <p className="text-xs font-semibold text-purple-600 dark:text-[#D946EF]">{biometricMsg}</p>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-2 border-t border-slate-100 dark:border-white/10">
          <button
            type="button"
            onClick={onOpenProfile}
            className="min-h-[48px] flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-slate-900 text-left cursor-pointer hover:border-indigo-400 transition"
          >
            <User className="w-4 h-4 text-indigo-600 dark:text-[#22D3EE] shrink-0" />
            <div className="min-w-0">
              <div className="text-xs font-extrabold text-slate-900 dark:text-white truncate">
                {currentUser?.name || 'Student Profile'}
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">
                Edit Semester &amp; Branch
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={onOpenProModal}
            className="min-h-[48px] flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl border border-amber-200 dark:border-amber-400/35 bg-amber-50/70 dark:bg-amber-500/10 text-left cursor-pointer hover:brightness-105 transition"
          >
            <Crown className="w-4 h-4 text-amber-500 shrink-0" />
            <div className="min-w-0">
              <div className="text-xs font-extrabold text-slate-900 dark:text-white">
                {accessStatus.isProSubscriber ? 'Pro Pass Active' : 'Upgrade to Pro'}
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">
                Direct UPI &amp; UTR Status
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={onSwitchRole}
            className="min-h-[48px] flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-slate-900 text-left cursor-pointer hover:border-purple-400 transition"
          >
            <Shield className="w-4 h-4 text-purple-600 dark:text-[#D946EF] shrink-0" />
            <div className="min-w-0">
              <div className="text-xs font-extrabold text-slate-900 dark:text-white">
                Role: {userRole === 'admin' ? 'Admin' : 'Student'}
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">
                Switch Student / Admin
              </div>
            </div>
          </button>
        </div>
      </section>

      {/* 4. Data Saver, Offline Downloads & Cache */}
      <section className="rounded-2xl bg-white/95 dark:bg-slate-950/85 border border-slate-200 dark:border-white/10 p-4 sm:p-5 space-y-3 shadow-xs">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-lime-400/15 text-emerald-600 dark:text-[#84CC16] flex items-center justify-center shrink-0">
              <Wifi className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm font-extrabold text-slate-900 dark:text-[#F8FAFC]">
                Data &amp; Offline Storage
              </h2>
              <p className="text-xs text-slate-500 dark:text-[#94A3B8]">
                {offlineCount} paper(s) cached for offline exam revision
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleClearTransientCache}
            className="min-h-[40px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-rose-200 dark:border-rose-400/35 bg-rose-50 dark:bg-rose-500/10 text-rose-700 dark:text-rose-300 text-xs font-bold cursor-pointer shrink-0"
          >
            {cacheCleared ? (
              <>
                <CheckCircle2 className="w-4 h-4" />
                <span>Cleared!</span>
              </>
            ) : (
              <>
                <Trash2 className="w-4 h-4" />
                <span>Clear Cache</span>
              </>
            )}
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2 border-t border-slate-100 dark:border-white/10">
          <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900/80">
            <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
              Wi-Fi Only Downloads
            </span>
            {renderSwitch(
              wifiOnlyDownloads,
              () =>
                togglePref(
                  'academia_wifi_only_downloads',
                  wifiOnlyDownloads,
                  setWifiOnlyDownloads
                ),
              'Toggle Wi-Fi Only Downloads'
            )}
          </div>
          <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900/80">
            <div className="flex items-center gap-1.5">
              <HardDriveDownload className="w-3.5 h-3.5 text-slate-400" />
              <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                Auto-Save Bookmarks
              </span>
            </div>
            {renderSwitch(
              autoCacheBookmarks,
              () =>
                togglePref(
                  'academia_auto_cache_bookmarks',
                  autoCacheBookmarks,
                  setAutoCacheBookmarks
                ),
              'Toggle Auto-Save Bookmarks'
            )}
          </div>
        </div>
      </section>

      {/* 5. Share, Feedback, About & Sign Out */}
      <section className="rounded-2xl bg-white/95 dark:bg-slate-950/85 border border-slate-200 dark:border-white/10 p-4 sm:p-5 space-y-3 shadow-xs">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-[#94A3B8]">
            <Info className="w-4 h-4 text-indigo-500 dark:text-[#22D3EE]" />
            <span>
              <strong>AcademiaPYQ v2.0.0</strong> • Built for IIIT Naya Raipur
            </span>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            {!platformInfo.isApk && (
              <a
                href={
                  ((import.meta as any).env?.VITE_ANDROID_APK_URL as string) ||
                  'https://github.com/abhinavkanwarcse/Pyqportal/releases/latest/download/AcademiaPYQ.apk'
                }
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[40px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-600 text-white text-xs font-extrabold hover:bg-indigo-700 transition"
              >
                <Smartphone className="w-3.5 h-3.5" />
                <span>Download APK</span>
              </a>
            )}
            <button
              type="button"
              onClick={() => void handleShareApp()}
              className="min-h-[40px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-slate-900 text-xs font-bold text-slate-700 dark:text-slate-200 cursor-pointer"
            >
              <Share2 className="w-3.5 h-3.5" />
              <span>Share App</span>
            </button>
            <a
              href="mailto:anuragdewangan06@gmail.com?subject=AcademiaPYQ%20App%20Feedback"
              className="min-h-[40px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-slate-900 text-xs font-bold text-slate-700 dark:text-slate-200"
            >
              <MessageSquareHeart className="w-3.5 h-3.5 text-rose-500" />
              <span>Send Feedback</span>
            </a>
            <button
              type="button"
              onClick={() => setShowSignOutConfirm(true)}
              className="min-h-[40px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-rose-600 text-white text-xs font-extrabold cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
        {shareFeedback && (
          <p className="text-xs font-semibold text-emerald-600 dark:text-[#84CC16]">
            {shareFeedback}
          </p>
        )}
      </section>

      {showSignOutConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-sm">
          <div className="w-full max-w-sm rounded-3xl bg-white dark:bg-[#0D1322] border border-slate-200 dark:border-white/15 p-5 space-y-4 shadow-2xl">
            <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
              Sign Out of AcademiaPYQ?
            </h3>
            <p className="text-xs text-slate-600 dark:text-[#94A3B8]">
              This will clear your current session and return you to the role/sign-in screen.
            </p>
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => setShowSignOutConfirm(false)}
                className="flex-1 min-h-[44px] rounded-xl border border-slate-200 dark:border-white/15 text-xs font-bold text-slate-700 dark:text-slate-200 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmSignOut}
                className="flex-1 min-h-[44px] rounded-xl bg-rose-600 text-white text-xs font-extrabold cursor-pointer"
              >
                Sign Out
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
