const PASSKEY_ENABLED_KEY = 'academia_passkey_enabled';
const PASSKEY_CRED_ID_KEY = 'academia_passkey_cred_id';

function toBase64Url(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let str = '';
  for (let i = 0; i < bytes.byteLength; i++) {
    str += String.fromCharCode(bytes[i]);
  }
  return btoa(str).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(base64url: string): Uint8Array {
  const padded = base64url.replace(/-/g, '+').replace(/_/g, '/');
  const padLen = (4 - (padded.length % 4)) % 4;
  const bin = atob(padded + '='.repeat(padLen));
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    bytes[i] = bin.charCodeAt(i);
  }
  return bytes;
}

export async function isPlatformBiometricSupported(): Promise<boolean> {
  try {
    if (
      typeof window === 'undefined' ||
      !window.PublicKeyCredential ||
      typeof PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable !== 'function'
    ) {
      return false;
    }
    return await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable();
  } catch {
    return false;
  }
}

export function isBiometricEnabled(): boolean {
  try {
    return (
      localStorage.getItem(PASSKEY_ENABLED_KEY) === '1' &&
      Boolean(localStorage.getItem(PASSKEY_CRED_ID_KEY))
    );
  } catch {
    return false;
  }
}

export function disableBiometricPasskey(): void {
  try {
    localStorage.removeItem(PASSKEY_ENABLED_KEY);
    localStorage.removeItem(PASSKEY_CRED_ID_KEY);
  } catch {
    // ignore storage errors
  }
}

export async function enableBiometricPasskey(
  displayName = 'AcademiaPYQ Student'
): Promise<{ ok: boolean; message: string }> {
  const supported = await isPlatformBiometricSupported();
  if (!supported || !navigator.credentials?.create) {
    return {
      ok: false,
      message: 'Biometric / platform passkey is not supported on this browser or origin.',
    };
  }

  try {
    const challenge = crypto.getRandomValues(new Uint8Array(32));
    const userId = crypto.getRandomValues(new Uint8Array(16));

    const cred = (await navigator.credentials.create({
      publicKey: {
        challenge,
        rp: {
          name: 'AcademiaPYQ',
          id: window.location.hostname,
        },
        user: {
          id: userId,
          name: displayName.toLowerCase().replace(/\s+/g, '.') + '@iiitnr.edu.in',
          displayName,
        },
        pubKeyCredParams: [
          { type: 'public-key', alg: -7 },
          { type: 'public-key', alg: -257 },
        ],
        authenticatorSelection: {
          authenticatorAttachment: 'platform',
          userVerification: 'preferred',
        },
        timeout: 45_000,
      },
    })) as PublicKeyCredential | null;

    if (!cred) {
      return { ok: false, message: 'Passkey setup was cancelled.' };
    }

    localStorage.setItem(PASSKEY_CRED_ID_KEY, toBase64Url(cred.rawId));
    localStorage.setItem(PASSKEY_ENABLED_KEY, '1');
    return { ok: true, message: 'Fingerprint / Face Unlock enabled!' };
  } catch (err: any) {
    return {
      ok: false,
      message: err?.message || 'Unable to register platform passkey on this device.',
    };
  }
}

export async function unlockWithBiometricPasskey(): Promise<{ ok: boolean; message: string }> {
  const credId = localStorage.getItem(PASSKEY_CRED_ID_KEY);
  if (!credId || !navigator.credentials?.get) {
    return { ok: false, message: 'No registered biometric passkey found.' };
  }

  try {
    const challenge = crypto.getRandomValues(new Uint8Array(32));
    const rawId = fromBase64Url(credId);
    const assertion = await navigator.credentials.get({
      publicKey: {
        challenge,
        allowCredentials: [
          {
            type: 'public-key',
            id: rawId.buffer as ArrayBuffer,
          },
        ],
        userVerification: 'preferred',
        timeout: 45_000,
      },
    });

    if (!assertion) {
      return { ok: false, message: 'Biometric verification cancelled.' };
    }
    return { ok: true, message: 'Vault unlocked via Biometric Passkey!' };
  } catch (err: any) {
    return {
      ok: false,
      message: err?.message || 'Biometric verification failed.',
    };
  }
}
