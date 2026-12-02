import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CREDENTIALS_KEY, findActiveCredential } from '../src/data/credential';
import { enrollInSession } from '../src/data/enrollmentStorage';
import { STORAGE_KEY_SESSIONS } from '../src/data/agendaStorage';

const session = {
  id: 'ses-free',
  name: 'Sesión con cupo',
  date: '2026-12-05',
  startTime: '09:00',
  endTime: '10:00',
  location: 'Laboratorio',
  capacity: 2,
  reserved: 0,
  status: 'normal' as const,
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

describe('enrollment credentials', () => {
  let nextId = 1;
  let nextByte = 11;

  beforeEach(() => {
    storage.clear();
    nextId = 1;
    nextByte = 11;
    storage.set(STORAGE_KEY_SESSIONS, JSON.stringify([session]));
    vi.stubGlobal('localStorage', testLocalStorage);
    vi.stubGlobal('window', new EventTarget());
    vi.stubGlobal('crypto', {
      randomUUID: () => `enr-${nextId++}`,
      getRandomValues: (bytes: Uint8Array) => {
        bytes.fill(nextByte++);
        return bytes;
      },
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('issues a real QR credential linked to the demo attendee', () => {
    const result = enrollInSession(session.id, 'att-01');

    expect(result.success).toBe(true);
    expect(result.enrollment).toMatchObject({
      sessionId: session.id,
      attendeeId: 'att-01',
    });
    expect(result.enrollment?.qrCredentialToken).toMatch(/^[A-Za-z0-9_-]{22}$/);
    expect(
      findActiveCredential(result.enrollment!.qrCredentialToken!, testLocalStorage)
    ).toMatchObject({
      reservationId: result.enrollment!.id,
      sessionId: session.id,
      attendeeId: 'att-01',
    });
    expect(JSON.parse(storage.get(CREDENTIALS_KEY) ?? '[]')).toHaveLength(1);
  });

  it('keeps the legacy behavior when no attendee identity is provided', () => {
    const result = enrollInSession(session.id);

    expect(result.success).toBe(true);
    expect(result.enrollment?.attendeeId).toBeUndefined();
    expect(result.enrollment?.qrCredentialToken).toBeUndefined();
    expect(storage.has(CREDENTIALS_KEY)).toBe(false);
  });
});
