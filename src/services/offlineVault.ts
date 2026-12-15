import { ResourceDoc } from '../types.js';

const DB_NAME = 'academia_offline_vault_db';
const DB_VERSION = 1;
const STORE_NAME = 'pyqs';

interface OfflineVaultRecord {
  resourceId: string;
  resource: ResourceDoc;
  blob: Blob;
  savedAt: string;
}

function openVaultDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB is not supported in this browser.'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'resourceId' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error('Failed to open IndexedDB'));
  });
}

export async function saveResourceOffline(
  resource: ResourceDoc,
  fileUrl: string
): Promise<void> {
  let blob: Blob;
  try {
    const res = await fetch(fileUrl);
    if (!res.ok) throw new Error('Fetch failed');
    blob = await res.blob();
  } catch {
    // Store offline metadata card summary if remote CORS blocks direct binary fetch
    blob = new Blob(
      [
        `AcademiaPYQ Offline Card\nTitle: ${resource.title}\nBranch: ${resource.branch}\nSemester: ${resource.semester}\nSubject: ${resource.subjectCode || 'N/A'}\nURL: ${fileUrl}\n`,
      ],
      { type: 'text/plain' }
    );
  }

  const db = await openVaultDB();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    const record: OfflineVaultRecord = {
      resourceId: resource._id,
      resource,
      blob,
      savedAt: new Date().toISOString(),
    };
    store.put(record);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error || new Error('Failed to save offline'));
  });
  window.dispatchEvent(new Event('academia-offline-updated'));
}

export async function removeResourceOffline(resourceId: string): Promise<void> {
  const db = await openVaultDB();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).delete(resourceId);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error || new Error('Failed to remove offline item'));
  });
  window.dispatchEvent(new Event('academia-offline-updated'));
}

export async function getOfflineResourceIds(): Promise<Set<string>> {
  try {
    const db = await openVaultDB();
    return await new Promise<Set<string>>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).getAllKeys();
      req.onsuccess = () => resolve(new Set((req.result || []).map(String)));
      req.onerror = () => reject(req.error);
    });
  } catch {
    return new Set<string>();
  }
}

export async function getOfflineResources(): Promise<ResourceDoc[]> {
  try {
    const db = await openVaultDB();
    return await new Promise<ResourceDoc[]>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).getAll();
      req.onsuccess = () => {
        const records = (req.result || []) as OfflineVaultRecord[];
        resolve(records.map((r) => r.resource));
      };
      req.onerror = () => reject(req.error);
    });
  } catch {
    return [];
  }
}

export async function openOfflineResource(resourceId: string): Promise<boolean> {
  try {
    const db = await openVaultDB();
    const record = await new Promise<OfflineVaultRecord | undefined>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).get(resourceId);
      req.onsuccess = () => resolve(req.result as OfflineVaultRecord | undefined);
      req.onerror = () => reject(req.error);
    });
    if (!record?.blob) return false;
    const objectUrl = URL.createObjectURL(record.blob);
    window.open(objectUrl, '_blank', 'noopener,noreferrer');
    window.setTimeout(() => URL.revokeObjectURL(objectUrl), 60_000);
    return true;
  } catch {
    return false;
  }
}
