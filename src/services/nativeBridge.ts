import { Browser } from '@capacitor/browser';
import { Share } from '@capacitor/share';

export const LIVE_APP_URL = 'https://academiapyq.onrender.com';

export function isCapacitorApk(): boolean {
  return typeof window !== 'undefined' && Boolean((window as any).Capacitor);
}

/**
 * Opens a PDF, download link, or external page using Android Chrome Custom Tabs /
 * system browser inside Capacitor APK so PDFs render and download properly.
 */
export async function openExternalUrl(url: string): Promise<void> {
  if (!url || url === '#') return;
  if (isCapacitorApk()) {
    const opened = window.open(url, '_system');
    if (opened) return;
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
