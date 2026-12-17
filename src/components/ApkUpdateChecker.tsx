import React, { useEffect, useState } from 'react';
import { Download, Sparkles, X } from 'lucide-react';
import { dispatchMobileNotification } from '../services/mobileNotifications.js';
import { isCapacitorApk } from '../services/nativeBridge.js';

export const APP_VERSION = '1.0.1';
const RELEASE_API_URL =
  ((import.meta as any).env?.VITE_ANDROID_APK_RELEASE_API as string) ||
  'https://api.github.com/repos/abhinavkanwarcse/Pyqportal/releases/latest';
const DEFAULT_APK_DOWNLOAD_URL =
  ((import.meta as any).env?.VITE_ANDROID_APK_URL as string) ||
  'https://github.com/abhinavkanwarcse/Pyqportal/releases/latest/download/AcademiaPYQ.apk';
const SESSION_CHECKED_KEY = 'academia_apk_update_checked';

interface ReleaseUpdateInfo {
  latestVersion: string;
  tagName: string;
  releaseName: string;
  notes: string;
  downloadUrl: string;
}

function parseSemver(version: string): [number, number, number] {
  const cleaned = version.trim().replace(/^v/i, '').split('-')[0];
  const parts = cleaned.split('.').map((n) => Number.parseInt(n, 10) || 0);
  return [parts[0] || 0, parts[1] || 0, parts[2] || 0];
}

function isNewerVersion(latest: string, current: string): boolean {
  const [lMaj, lMin, lPat] = parseSemver(latest);
  const [cMaj, cMin, cPat] = parseSemver(current);
  if (lMaj !== cMaj) return lMaj > cMaj;
  if (lMin !== cMin) return lMin > cMin;
  return lPat > cPat;
}

export const ApkUpdateChecker: React.FC = () => {
  const [updateInfo, setUpdateInfo] = useState<ReleaseUpdateInfo | null>(null);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    const isApk = isCapacitorApk();
    if (!isApk) return;

    try {
      if (sessionStorage.getItem(SESSION_CHECKED_KEY) === '1') return;
      sessionStorage.setItem(SESSION_CHECKED_KEY, '1');
    } catch {
      // ignore storage errors
    }

    let cancelled = false;
    const checkLatestRelease = async () => {
      try {
        const res = await fetch(RELEASE_API_URL, {
          headers: { Accept: 'application/vnd.github+json' },
        });
        if (!res.ok) return;
        const data = (await res.json()) as {
          tag_name?: string;
          name?: string;
          body?: string;
          assets?: Array<{ name?: string; browser_download_url?: string }>;
        };
        const tagName = (data.tag_name || '').trim();
        if (!tagName || !isNewerVersion(tagName, APP_VERSION)) return;

        const apkAsset = (data.assets || []).find((a) =>
          (a.name || '').toLowerCase().endsWith('.apk')
        );
        const downloadUrl =
          apkAsset?.browser_download_url || DEFAULT_APK_DOWNLOAD_URL;

        if (cancelled) return;
        setUpdateInfo({
          latestVersion: tagName.replace(/^v/i, ''),
          tagName,
          releaseName: data.name || `AcademiaPYQ ${tagName}`,
          notes: (data.body || '').trim(),
          downloadUrl,
        });

        void dispatchMobileNotification({
          id: `apk-update-${tagName}`,
          title: 'AcademiaPYQ Update Available',
          body: `Version ${tagName} is ready. Tap Update Now in the app.`,
          dedupe: true,
        });
      } catch {
        // Silent fail when offline or rate-limited
      }
    };

    void checkLatestRelease();
    return () => {
      cancelled = true;
    };
  }, []);

  if (!updateInfo || dismissed) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="apk-update-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 bg-slate-950/75 backdrop-blur-sm"
    >
      <div className="relative w-[calc(100vw-1.5rem)] max-w-md max-h-[90dvh] overflow-y-auto rounded-3xl bg-white dark:bg-[#0D1322] border border-slate-200 dark:border-white/15 p-5 shadow-2xl space-y-4">
        <button
          type="button"
          onClick={() => setDismissed(true)}
          aria-label="Close update notice"
          className="absolute top-3.5 right-3.5 min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-full text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="flex items-center gap-3 pr-8">
          <div className="w-11 h-11 rounded-2xl bg-indigo-600 dark:bg-[#22D3EE] text-white dark:text-slate-950 flex items-center justify-center shrink-0 shadow-md">
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 dark:bg-[#84CC16]/20 text-emerald-700 dark:text-[#84CC16] border border-emerald-200 dark:border-[#84CC16]/40">
              v{APP_VERSION} → {updateInfo.tagName}
            </span>
            <h2
              id="apk-update-title"
              className="text-base font-extrabold text-slate-900 dark:text-white mt-1"
            >
              New App Update Available
            </h2>
          </div>
        </div>

        <p className="text-xs leading-relaxed text-slate-600 dark:text-[#CBD5E1]">
          {updateInfo.notes
            ? updateInfo.notes.slice(0, 240)
            : `${updateInfo.releaseName} is ready with the latest fixes and improvements.`}
        </p>

        <div className="flex items-center gap-2.5 pt-1">
          <button
            type="button"
            onClick={() => setDismissed(true)}
            className="flex-1 min-h-[44px] rounded-xl border border-slate-200 dark:border-white/15 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
          >
            Later
          </button>
          <a
            href={updateInfo.downloadUrl}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => setDismissed(true)}
            className="flex-1 min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-xl bg-indigo-600 dark:bg-[#84CC16] text-white dark:text-[#0F172A] text-xs font-extrabold shadow-md hover:opacity-95"
          >
            <Download className="w-4 h-4" />
            <span>Update Now</span>
          </a>
        </div>
      </div>
    </div>
  );
};
