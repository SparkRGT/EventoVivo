import { describe, expect, it } from 'vitest';
import type { Enrollment, WaitlistEntry } from '../src/types';
import { toParticipantReservations } from '../src/utils/participantReservations';

const enrollment: Enrollment = {
  id: 'enr-1',
  sessionId: 'ses-1',
  sessionName: 'Sesión confirmada',
  attendeeId: 'att-01',
  date: '2026-12-02',
  startTime: '10:00',
  endTime: '11:00',
  location: 'Auditorio',
  enrolledAt: '2026-12-01T10:00:00.000Z',
  qrCredentialToken: 'TOKEN-1',
};

const entry: WaitlistEntry = {
  id: 'wait-1',
  seq: 2,
  position: 1,
  attendeeId: 'att-01',
  sessionId: 'ses-2',
  sessionName: 'Sesión en espera',
  date: '2026-12-03',
  startTime: '12:00',
  endTime: '13:00',
  location: 'Sala 2',
  joinedAt: '2026-12-01T11:00:00.000Z',
};

describe('participant reservations adapter', () => {
  it('maps confirmed enrollments and waitlist turns', () => {
    const reservations = toParticipantReservations([enrollment], [entry]);

    expect(reservations).toHaveLength(2);
    expect(reservations[0]).toMatchObject({
      id: 'enr-1',
      sessionTitle: 'Sesión confirmada',
      room: 'Auditorio',
      status: 'confirmed',
      qrCodeToken: 'TOKEN-1',
    });
    expect(reservations[1]).toMatchObject({
      id: 'wait-1',
      sessionTitle: 'Sesión en espera',
      status: 'waitlist',
      waitlistPosition: 1,
      qrCodeToken: '',
    });
  });

  it('sorts waitlist by priority and then FIFO sequence', () => {
    const regular: WaitlistEntry = {
      ...entry,
      id: 'wait-regular',
      seq: 1,
      position: 2,
      priority: false,
    };
    const priority: WaitlistEntry = {
      ...entry,
      id: 'wait-priority',
      seq: 3,
      position: 1,
      priority: true,
    };

    const reservations = toParticipantReservations([], [regular, priority]);

    expect(reservations.map((reservation) => reservation.id)).toEqual([
      'wait-priority',
      'wait-regular',
    ]);
  });

  it('returns an empty list when there are no reservations', () => {
    expect(toParticipantReservations([], [])).toEqual([]);
  });
});
