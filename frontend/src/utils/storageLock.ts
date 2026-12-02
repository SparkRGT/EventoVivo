/** Cerrojo cooperativo entre pestañas para secciones críticas sobre localStorage. */
const LOCK_TTL_MS = 2000;
const LOCK_WAIT_MS = 1500;

export interface StorageLockRecord {
  owner: string;
  expiresAt: number;
}

export function createLockOwner(prefix = 'lock'): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function sleepSync(ms: number): void {
  const until = Date.now() + ms;
  while (Date.now() < until) {
    // espera activa mínima: la sección crítica dura microsegundos
  }
}

/**
 * Toma el cerrojo `key` si está libre o si su dueño anterior ya expiró.
 * La última escritura gana: solo quien lee su propio registro posee el cerrojo.
 */
export function acquireStorageLock(key: string, owner: string): boolean {
  const deadline = Date.now() + LOCK_WAIT_MS;

  while (Date.now() < deadline) {
    let current: StorageLockRecord | null = null;
    try {
      const raw = localStorage.getItem(key);
      current = raw ? (JSON.parse(raw) as StorageLockRecord) : null;
    } catch {
      current = null;
    }

    if (!current || current.expiresAt <= Date.now()) {
      const record = JSON.stringify({ owner, expiresAt: Date.now() + LOCK_TTL_MS });
      localStorage.setItem(key, record);
      if (localStorage.getItem(key) === record) return true;
    }

    sleepSync(10);
  }

  return false;
}

/** Libera el cerrojo únicamente si sigue perteneciendo a `owner`. */
export function releaseStorageLock(key: string, owner: string): void {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return;
    const current = JSON.parse(raw) as { owner: string };
    if (current.owner === owner) localStorage.removeItem(key);
  } catch {
    localStorage.removeItem(key);
  }
}
