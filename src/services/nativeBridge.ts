import { Capacitor } from '@capacitor/core';
import { Browser } from '@capacitor/browser';
import { Share } from '@capacitor/share';

export const LIVE_APP_URL = 'https://academiapyq.onrender.com';

export function isCapacitorApk(): boolean {
  if (typeof window === 'undefined') return false;
  return Capacitor.isNativePlatform() || Boolean((window as any).AcademiaNative);
}

/**
 * Opens a PDF, external page, or Google Drive link inside the Android APK.
 * Uses native Android DownloadManager + Intent.ACTION_VIEW for documents (like WhatsApp),
 * and Capacitor Browser for external links like Google Drive.
 */
export async function openExternalUrl(url: string, rawFileUrl?: string): Promise<void> {
  if (!url || url === '#') return;
  if (isCapacitorApk()) {
    const checkTarget = (rawFileUrl || url).toLowerCase();
    const isExternalWebLink =
      checkTarget.includes('drive.google.com') ||
      checkTarget.includes('youtube.com') ||
      checkTarget.includes('youtu.be');

    const nativeBridge = (window as any).AcademiaNative;
    if (!isExternalWebLink && nativeBridge && typeof nativeBridge.openFile === 'function') {
      const mime = checkTarget.includes('.docx')
        ? 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
        : checkTarget.includes('.doc')
        ? 'application/msword'
        : checkTarget.includes('.png')
        ? 'image/png'
        : checkTarget.includes('.jpg') || checkTarget.includes('.jpeg')
        ? 'image/jpeg'
        : 'application/pdf';
      nativeBridge.openFile(url, mime);
      return;
    }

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

export const APK_DOWNLOAD_URL =
  ((import.meta as any).env?.VITE_ANDROID_APK_URL as string) ||
  'https://github.com/abhinavkanwarcse/Pyqportal/releases/latest/download/AcademiaPYQ.apk';

/**
 * Opens the native Android Share Sheet (WhatsApp, Telegram, Gmail, etc.) inside
 * Capacitor APK, or navigator.share / clipboard on web.
 */
export async function shareAcademiaApp(): Promise<'shared' | 'copied' | 'cancelled'> {
  const title = 'AcademiaPYQ — IIIT Naya Raipur PYQ & AI Hub';
  const text =
    `Download AcademiaPYQ (Web & Android APK) for semester PYQs, AI study quizzes, exam planners, and campus chat!\n\n` +
    `Web Portal: ${LIVE_APP_URL}\n` +
    `Android APK: ${APK_DOWNLOAD_URL}`;
  const url = LIVE_APP_URL;

  if (isCapacitorApk()) {
    const nativeBridge = (window as any).AcademiaNative;
    if (nativeBridge && typeof nativeBridge.shareText === 'function') {
      try {
        nativeBridge.shareText(title, text);
        return 'shared';
      } catch {
        // Fall through to Capacitor Share plugin
      }
    }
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
