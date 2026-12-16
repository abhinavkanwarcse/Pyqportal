/**
 * Mobile APK (Capacitor) & PWA Native Status-Bar Notification Bridge
 * Ensures notifications appear in the Android mobile taskbar / status bar
 * and in PWA/browser notification centers.
 */

const NOTIFIED_IDS_KEY = 'academia_apk_notified_ids';
const CHANNEL_ID = 'academiapyq_alerts';
let channelInitialized = false;

function getNotifiedIds(): string[] {
  try {
    const raw = localStorage.getItem(NOTIFIED_IDS_KEY);
    return raw ? (JSON.parse(raw) as string[]) : [];
  } catch {
    return [];
  }
}

function markNotifiedId(id: string): void {
  try {
    const existing = getNotifiedIds().filter((x) => x !== id);
    existing.unshift(id);
    localStorage.setItem(NOTIFIED_IDS_KEY, JSON.stringify(existing.slice(0, 50)));
  } catch {
    // ignore storage errors
  }
}

function hashToIntId(str: string): number {
  let hash = 0;
  for (let i = 0; i < str.length; i += 1) {
    hash = (hash * 31 + str.charCodeAt(i)) | 0;
  }
  return Math.abs(hash) % 2147483000 || 1;
}

async function ensureCapacitorChannel(): Promise<any | null> {
  const capLocal = (window as any).Capacitor?.Plugins?.LocalNotifications;
  if (!capLocal) return null;

  if (!channelInitialized && typeof capLocal.createChannel === 'function') {
    channelInitialized = true;
    try {
      await capLocal.createChannel({
        id: CHANNEL_ID,
        name: 'AcademiaPYQ Alerts',
        description: 'Exam alerts, study circle messages, and Pro Pass approvals',
        importance: 4, // High importance -> shows in Android taskbar & heads-up
        visibility: 1,
        vibration: true,
      });
    } catch {
      // ignore if channel already exists or unsupported
    }
  }
  return capLocal;
}

export async function requestMobileNotificationPermission(): Promise<boolean> {
  if (typeof window === 'undefined') return false;

  const capLocal = await ensureCapacitorChannel();
  if (capLocal?.requestPermissions) {
    try {
      const perm = await capLocal.requestPermissions();
      return perm?.display === 'granted';
    } catch {
      return false;
    }
  }

  if ('Notification' in window) {
    if (Notification.permission === 'granted') return true;
    if (Notification.permission !== 'denied') {
      try {
        const res = await Notification.requestPermission();
        return res === 'granted';
      } catch {
        return false;
      }
    }
  }
  return false;
}

export async function dispatchMobileNotification(params: {
  id: string;
  title: string;
  body: string;
  dedupe?: boolean;
}): Promise<void> {
  if (typeof window === 'undefined') return;
  const { id, title, body, dedupe = true } = params;

  if (dedupe && getNotifiedIds().includes(id)) return;

  // 1. Android APK via Capacitor LocalNotifications (shows in Android taskbar/status bar)
  const capLocal = await ensureCapacitorChannel();
  if (capLocal?.schedule) {
    try {
      const perm = capLocal.checkPermissions
        ? await capLocal.checkPermissions()
        : { display: 'granted' };
      if (perm?.display !== 'granted' && capLocal.requestPermissions) {
        const req = await capLocal.requestPermissions();
        if (req?.display !== 'granted') return;
      }
      await capLocal.schedule({
        notifications: [
          {
            id: hashToIntId(id),
            title,
            body,
            channelId: CHANNEL_ID,
            schedule: { at: new Date(Date.now() + 200) },
          },
        ],
      });
      if (dedupe) markNotifiedId(id);
      return;
    } catch {
      // fall through to Web/PWA notification
    }
  }

  // 2. PWA ServiceWorker / Web Notification fallback
  if ('Notification' in window && Notification.permission === 'granted') {
    try {
      if ('serviceWorker' in navigator) {
        const reg = await navigator.serviceWorker.ready;
        if (reg?.showNotification) {
          await reg.showNotification(title, {
            body,
            icon: '/images/campus-pass-avatar.png',
            badge: '/images/campus-pass-avatar.png',
            tag: id,
          });
          if (dedupe) markNotifiedId(id);
          return;
        }
      }
      new Notification(title, {
        body,
        icon: '/images/campus-pass-avatar.png',
        tag: id,
      });
      if (dedupe) markNotifiedId(id);
    } catch {
      // ignore notification errors in restricted WebViews
    }
  }
}
