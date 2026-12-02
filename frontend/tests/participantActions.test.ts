import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Enrollment, WaitlistEntry } from '../src/types';
import { CREDENTIALS_KEY, findActiveCredential, issueCredential } from '../src/data/credential';
import { enrollInSession } from '../src/data/enrollmentStorage';
import {
  STORAGE_KEY_ENROLLMENTS,
  readEnrollmentsFromStorage,
} from '../src/data/enrollmentStorage';
import {
  STORAGE_KEY_WAITLIST,
  readWaitlistFromStorage,
} from '../src/data/waitlistStorage';
import {
  STORAGE_KEY_SESSIONS,
  readSessionsFromStorage,
} from '../src/data/agendaStorage';
import { cancelEnrollment, leaveWaitlist } from '../src/data/participantActions';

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

const baseSession = {
  id: 'ses-cancel',
  name: 'Sesión cancelable',
  date: '2026-12-10',
  startTime: '10:00',
  endTime: '11:00',
  location: 'Auditorio',
  capacity: 1,
  reserved: 1,
  status: 'lleno' as const,
};

function seedConfirmedEnrollment(id: string, attendeeId: string): Enrollment {
  const credential = issueCredential(
    { id, sessionId: baseSession.id, attendeeId, status: 'confirmada' },
    testLocalStorage
  );
  return {
    id,
    sessionId: baseSession.id,
    sessionName: baseSession.name,
    attendeeId,
    date: baseSession.date,
    startTime: baseSession.startTime,
    endTime: baseSession.endTime,
    location: baseSession.location,
    enrolledAt: '2026-12-01T10:00:00.000Z',
    qrCredentialToken: credential.token,
  };
}

function seedWaitlistEntry(
  id: string,
  attendeeId: string,
  position: number,
  seq: number
): WaitlistEntry {
  return {
    id,
    seq,
    position,
    attendeeId,
    sessionId: baseSession.id,
    sessionName: baseSession.name,
    date: baseSession.date,
    startTime: baseSession.startTime,
    endTime: baseSession.endTime,
    location: baseSession.location,
    joinedAt: '2026-12-01T11:00:00.000Z',
  };
}

describe('participant cancellation and waitlist actions', () => {
  let nextByte = 21;

  beforeEach(() => {
    storage.clear();
    nextByte = 21;
    storage.set(STORAGE_KEY_SESSIONS, JSON.stringify([baseSession]));
    vi.stubGlobal('localStorage', testLocalStorage);
    vi.stubGlobal('window', new EventTarget());
    vi.stubGlobal('crypto', {
      randomUUID: () => `id-${nextByte++}`,
      getRandomValues: (bytes: Uint8Array) => {
        bytes.fill(nextByte++);
        return bytes;
      },
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('cancels an enrollment without a queue, revokes its QR and frees the seat', () => {
    const session = { ...baseSession, capacity: 2, reserved: 0, status: 'normal' as const };
    storage.set(STORAGE_KEY_SESSIONS, JSON.stringify([session]));

    const created = enrollInSession(session.id, 'att-01');
    const result = cancelEnrollment(created.enrollment!.id);

    expect(result).toMatchObject({ success: true, code: 'OK' });
    expect(readEnrollmentsFromStorage()).toEqual([]);
    expect(readWaitlistFromStorage()).toEqual([]);
    expect(readSessionsFromStorage()[0]).toMatchObject({ reserved: 0 });
    expect(
      findActiveCredential(created.enrollment!.qrCredentialToken!, testLocalStorage)
    ).toBeNull();
  });

  it('promotes the first waitlist turn and transfers the seat when cancelling', () => {
    const enrollment = seedConfirmedEnrollment('enr-cancel', 'att-01');
    const first = seedWaitlistEntry('wait-first', 'att-02', 1, 1);
    const second = seedWaitlistEntry('wait-second', 'att-03', 2, 2);
    storage.set(STORAGE_KEY_ENROLLMENTS, JSON.stringify([enrollment]));
    storage.set(STORAGE_KEY_WAITLIST, JSON.stringify([first, second]));

    const result = cancelEnrollment(enrollment.id);

    expect(result).toMatchObject({ success: true, code: 'OK', promoted: first });
    expect(findActiveCredential(enrollment.qrCredentialToken!, testLocalStorage)).toBeNull();

    const enrollments = readEnrollmentsFromStorage();
    expect(enrollments).toHaveLength(1);
    expect(enrollments[0]).toMatchObject({
      id: first.id,
      attendeeId: 'att-02',
      promotedFromWaitlist: true,
    });
    expect(
      findActiveCredential(enrollments[0].qrCredentialToken!, testLocalStorage)
    ).toMatchObject({ attendeeId: 'att-02', sessionId: baseSession.id });
    expect(readWaitlistFromStorage()).toMatchObject([
      { id: second.id, position: 1 },
    ]);
    expect(readSessionsFromStorage()[0].reserved).toBe(1);
  });

  it('leaves the waitlist and renumbers remaining turns', () => {
    const session = { ...baseSession, reserved: 1, waitlistCount: 2 };
    const first = seedWaitlistEntry('wait-first', 'att-02', 1, 1);
    const second = seedWaitlistEntry('wait-second', 'att-03', 2, 2);
    storage.set(STORAGE_KEY_SESSIONS, JSON.stringify([session]));
    storage.set(STORAGE_KEY_WAITLIST, JSON.stringify([first, second]));

    const result = leaveWaitlist(first.id);

    expect(result).toMatchObject({ success: true, code: 'OK' });
    expect(readWaitlistFromStorage()).toMatchObject([
      { id: second.id, position: 1 },
    ]);
    expect(readSessionsFromStorage()[0].waitlistCount).toBe(1);
    expect(storage.has(CREDENTIALS_KEY)).toBe(false);
  });

  it('rejects unknown ids for both actions', () => {
    expect(cancelEnrollment('missing')).toMatchObject({
      success: false,
      code: 'NOT_FOUND',
    });
    expect(leaveWaitlist('missing')).toMatchObject({
      success: false,
      code: 'NOT_FOUND',
    });
  });
});
