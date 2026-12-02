import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  CREDENTIALS_KEY,
  findActiveCredential,
  type Credential,
} from '../src/data/credential';
import {
  STORAGE_KEY_ENROLLMENTS,
} from '../src/data/enrollmentStorage';
import {
  joinWaitlist,
  promoteNextWaitlist,
  readWaitlistFromStorage,
} from '../src/data/waitlistStorage';
import { STORAGE_KEY_SESSIONS } from '../src/data/agendaStorage';

const session = {
  id: 'ses-full',
  name: 'Sesión llena',
  date: '2026-12-01',
  startTime: '12:00',
  endTime: '13:00',
  location: 'Auditorio',
  capacity: 1,
  reserved: 1,
  status: 'lleno' as const,
};

const storage = new Map<string, string>();

const testLocalStorage = {
  getItem: (key: string) => storage.get(key) ?? null,
  setItem: (key: string, value: string) => {
    storage.set(key, value);
  },
  removeItem: (key: string) => {
    storage.delete(key);
  },
};

describe('waitlist FIFO promotion', () => {
  beforeEach(() => {
    storage.clear();
    storage.set(STORAGE_KEY_SESSIONS, JSON.stringify([session]));
    vi.stubGlobal('localStorage', testLocalStorage);
    vi.stubGlobal('window', new EventTarget());
    vi.stubGlobal('crypto', {
      randomUUID: () => `id-${Math.random()}`,
      getRandomValues: (bytes: Uint8Array) => {
        bytes.fill(7);
        return bytes;
      },
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('promotes only the first queued turn, issues its QR credential, and renumbers the rest', () => {
    const first = joinWaitlist(session.id);
    const second = joinWaitlist(session.id);

    expect(first.success).toBe(true);
    expect(first.entry?.position).toBe(1);
    expect(second.success).toBe(true);
    expect(second.entry?.position).toBe(2);

    const result = promoteNextWaitlist(session.id);

    expect(result.success).toBe(true);
    expect(result.entry?.id).toBe(first.entry?.id);
    expect(result.enrollment).toMatchObject({
      id: first.entry?.id,
      sessionId: session.id,
      promotedFromWaitlist: true,
    });
    expect(result.enrollment?.qrCredentialToken).toMatch(/^[A-Za-z0-9_-]{22}$/);
    expect(
      findActiveCredential(result.enrollment!.qrCredentialToken!, testLocalStorage)
    ).toMatchObject<Partial<Credential>>({
      reservationId: first.entry!.id,
      sessionId: session.id,
      attendeeId: first.entry!.id,
    });
    expect(JSON.parse(storage.get(STORAGE_KEY_ENROLLMENTS) ?? '[]')).toEqual([
      result.enrollment,
    ]);
    expect(readWaitlistFromStorage()).toMatchObject([
      { id: second.entry?.id, position: 1 },
    ]);
    expect(JSON.parse(storage.get(CREDENTIALS_KEY) ?? '[]')).toHaveLength(1);
  });

  it('does not create an enrollment or credential when the queue is empty', () => {
    const result = promoteNextWaitlist(session.id);

    expect(result).toMatchObject({ success: true, code: 'EMPTY' });
    expect(result.enrollment).toBeUndefined();
    expect(storage.has(STORAGE_KEY_ENROLLMENTS)).toBe(false);
    expect(storage.has(CREDENTIALS_KEY)).toBe(false);
  });
});
