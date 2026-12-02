import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  CREDENTIALS_KEY,
  findActiveCredential,
  issueCredential,
  type Credential,
} from '../src/data/credential';
import {
  STORAGE_KEY_ENROLLMENTS,
} from '../src/data/enrollmentStorage';
import {
  joinWaitlist,
  promoteNextWaitlist,
  readWaitlistFromStorage,
  STORAGE_KEY_WAITLIST,
} from '../src/data/waitlistStorage';
import { updateSessionWithPriorityWaitlist } from '../src/data/sessionUpdateStorage';
import { DEFAULT_SESSIONS, STORAGE_KEY_SESSIONS } from '../src/data/agendaStorage';
import type { Enrollment, WaitlistEntry } from '../src/types';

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
  let randomByte = 7;

  beforeEach(() => {
    storage.clear();
    randomByte = 7;
    storage.set(STORAGE_KEY_SESSIONS, JSON.stringify([session]));
    vi.stubGlobal('localStorage', testLocalStorage);
    vi.stubGlobal('window', new EventTarget());
    vi.stubGlobal('crypto', {
      randomUUID: () => `id-${Math.random()}`,
      getRandomValues: (bytes: Uint8Array) => {
        bytes.fill(randomByte++);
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

  it('moves newest enrollments to the priority queue before regular FIFO entries', () => {
    const fullSession = { ...session, capacity: 4, reserved: 4 };
    const overlappingSession = {
      ...DEFAULT_SESSIONS[0],
      id: 'ses-overlap',
      name: 'Otra sesión en paralelo',
      date: '2026-12-02',
      startTime: '14:30',
      endTime: '15:30',
      location: 'Otra sala',
    };
    storage.set(
      STORAGE_KEY_SESSIONS,
      JSON.stringify([fullSession, overlappingSession])
    );

    const enrollments: Enrollment[] = [1, 2, 3, 4].map((number) => ({
      id: `enr-${number}`,
      sessionId: fullSession.id,
      sessionName: fullSession.name,
      date: fullSession.date,
      startTime: fullSession.startTime,
      endTime: fullSession.endTime,
      location: fullSession.location,
      enrolledAt: `2026-12-01T10:0${number}:00.000Z`,
    }));
    storage.set(STORAGE_KEY_ENROLLMENTS, JSON.stringify(enrollments));

    for (const enrollment of enrollments) {
      issueCredential(
        {
          id: enrollment.id,
          sessionId: enrollment.sessionId,
          attendeeId: enrollment.id,
          status: 'confirmada',
        },
        testLocalStorage
      );
    }

    const regularEntry: WaitlistEntry = {
      id: 'wait-regular',
      seq: 1,
      position: 1,
      sessionId: fullSession.id,
      sessionName: fullSession.name,
      date: fullSession.date,
      startTime: fullSession.startTime,
      endTime: fullSession.endTime,
      location: fullSession.location,
      joinedAt: '2026-12-01T10:30:00.000Z',
    };
    storage.set(STORAGE_KEY_WAITLIST, JSON.stringify([regularEntry]));

    const result = updateSessionWithPriorityWaitlist(fullSession.id, {
      capacity: 2,
      date: '2026-12-02',
      startTime: '14:00',
      endTime: '15:00',
      location: 'Auditorio B',
    });

    expect(result).toMatchObject({
      success: true,
      displacedCount: 2,
      scheduleConflicts: [overlappingSession.name],
    });
    expect(result.session).toMatchObject({ capacity: 2, reserved: 2 });
    expect(JSON.parse(storage.get(STORAGE_KEY_ENROLLMENTS) ?? '[]')).toMatchObject([
      { id: 'enr-1', date: '2026-12-02', startTime: '14:00' },
      { id: 'enr-2', date: '2026-12-02', startTime: '14:00' },
    ]);

    const queue = readWaitlistFromStorage();
    expect(queue).toMatchObject([
      { id: 'enr-3', priority: true, position: 1, date: '2026-12-02' },
      { id: 'enr-4', priority: true, position: 2, date: '2026-12-02' },
      { id: 'wait-regular', position: 3 },
    ]);
    const credentials = JSON.parse(storage.get(CREDENTIALS_KEY) ?? '[]') as Credential[];
    const displacedCredentials = credentials.filter((credential) =>
      ['enr-3', 'enr-4'].includes(credential.reservationId)
    );
    expect(displacedCredentials).toHaveLength(2);
    expect(displacedCredentials.every((credential) => credential.revokedAt !== null)).toBe(true);
    expect(
      findActiveCredential(displacedCredentials[0].token, testLocalStorage)
    ).toBeNull();

    const promoted = promoteNextWaitlist(fullSession.id);
    expect(promoted.entry?.id).toBe('enr-3');
    expect(readWaitlistFromStorage()[0]).toMatchObject({
      id: 'enr-4',
      priority: true,
      position: 1,
    });
  });

  it('rejects a room and time collision without changing session data', () => {
    const conflictSession = {
      ...DEFAULT_SESSIONS[0],
      id: 'ses-conflict',
      date: session.date,
      startTime: '12:30',
      endTime: '13:30',
      location: session.location,
    };
    storage.set(
      STORAGE_KEY_SESSIONS,
      JSON.stringify([session, conflictSession])
    );

    const result = updateSessionWithPriorityWaitlist(session.id, {
      capacity: session.capacity,
      date: session.date,
      startTime: session.startTime,
      endTime: session.endTime,
      location: session.location,
    });

    expect(result).toMatchObject({ success: false, code: 'INVALID_SESSION' });
    expect(JSON.parse(storage.get(STORAGE_KEY_SESSIONS) ?? '[]')[0]).toEqual(session);
  });

  it('does not displace registrations whose attendance has already been checked in', () => {
    const fullSession = { ...session, capacity: 2, reserved: 2 };
    const enrollments: Enrollment[] = [1, 2].map((number) => ({
      id: `enr-${number}`,
      sessionId: fullSession.id,
      sessionName: fullSession.name,
      date: fullSession.date,
      startTime: fullSession.startTime,
      endTime: fullSession.endTime,
      location: fullSession.location,
      enrolledAt: `2026-12-01T10:0${number}:00.000Z`,
    }));
    storage.set(STORAGE_KEY_SESSIONS, JSON.stringify([fullSession]));
    storage.set(STORAGE_KEY_ENROLLMENTS, JSON.stringify(enrollments));
    storage.set(
      'eventovivo_checkins',
      JSON.stringify(
        enrollments.map((enrollment) => ({
          id: `check-${enrollment.id}`,
          reservationId: enrollment.id,
          sessionId: fullSession.id,
          attendeeId: enrollment.id,
          token: 'already-used',
          checkedInAt: '2026-12-01T11:00:00.000Z',
        }))
      )
    );

    const result = updateSessionWithPriorityWaitlist(fullSession.id, {
      capacity: 1,
      date: fullSession.date,
      startTime: fullSession.startTime,
      endTime: fullSession.endTime,
      location: fullSession.location,
    });

    expect(result).toMatchObject({ success: false, code: 'CHECKED_IN_ATTENDEES' });
    expect(JSON.parse(storage.get(STORAGE_KEY_ENROLLMENTS) ?? '[]')).toHaveLength(2);
  });
});
