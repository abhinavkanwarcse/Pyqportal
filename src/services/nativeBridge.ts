import { Browser } from '@capacitor/browser';
import { Share } from '@capacitor/share';

export const LIVE_APP_URL = 'https://academiapyq.onrender.com';

export function isCapacitorApk(): boolean {
  return typeof window !== 'undefined' && Boolean((window as any).Capacitor);
}

/**
 * Opens a PDF, external page, or Google Drive link using Capacitor Browser (Chrome Custom Tabs)
 * inside the Android APK.
 */
export async function openExternalUrl(url: string): Promise<void> {
  if (!url || url === '#') return;
  if (isCapacitorApk()) {
    try {
      await Browser.open({ url });
      return;
    } catch {
      window.location.href = url;
      return;
    }
  }
  window.open(url, '_blank', 'noopener,noreferrer');
}

/**
 * Triggers a native file download inside the Android APK (via WebView DownloadListener ->
 * Android DownloadManager, with Capacitor Browser fallback).
 */
export async function downloadExternalUrl(url: string): Promise<void> {
  if (!url || url === '#') return;
  if (isCapacitorApk()) {
    try {
      const iframe = document.createElement('iframe');
      iframe.style.display = 'none';
      iframe.src = url;
      document.body.appendChild(iframe);
      window.setTimeout(() => iframe.remove(), 8000);
      return;
    } catch {
      await openExternalUrl(url);
      return;
    }
  }
  window.open(url, '_blank', 'noopener,noreferrer');
}

/**
 * Opens the native Android Share Sheet (WhatsApp, Telegram, Gmail, etc.) inside
 * Capacitor APK, or navigator.share / clipboard on web.
 */
export async function shareAcademiaApp(): Promise<'shared' | 'copied' | 'cancelled'> {
  const title = 'AcademiaPYQ — IIIT Naya Raipur PYQ & AI Hub';
  const text =
    'Download AcademiaPYQ (Web & Android APK) for semester PYQs, AI study quizzes, exam planners, and campus chat!';
  const url = LIVE_APP_URL;

  if (isCapacitorApk()) {
    try {
      await Share.share({
        title,
        text,
        url,
        dialogTitle: 'Share AcademiaPYQ',
      });
      return 'shared';
    } catch {
      // User cancelled or share sheet failed -> fall back to clipboard
    }
  }

  if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
    try {
      await navigator.share({ title, text, url });
      return 'shared';
    } catch {
      return 'cancelled';
    }
  }

  if (typeof navigator !== 'undefined' && navigator.clipboard) {
    try {
      await navigator.clipboard.writeText(`${text}\n${url}`);
      return 'copied';
    } catch {
      // ignore
    }
  }

  return 'cancelled';
}
