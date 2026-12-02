import { describe, expect, it } from 'vitest';
import type { AttendeeProfile } from '../src/types';
import type { EnrolledAttendee, SessionItem } from '../src/types/organizer';
import {
  issueCredential,
  findActiveCredential,
  type KeyValueStorage,
} from '../src/data/credential';
import {
  cancelAttendeeAndPromoteWaitlist,
  joinWaitlist,
  readAttendeesFromStorage,
  writeAttendeesToStorage,
} from '../src/data/waitlistStorage';

function memoryStorage(): KeyValueStorage {
  const data = new Map<string, string>();
  return {
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => {
      data.set(key, value);
    },
  };
}

const session: Pick<SessionItem, 'id' | 'name' | 'capacity' | 'reserved'> = {
  id: 'ses-full',
  name: 'Sesión llena',
  capacity: 1,
  reserved: 1,
};

function attendee(id: string): AttendeeProfile {
  return {
    id,
    fullName: `Participante ${id}`,
    email: `${id}@example.com`,
    ticketType: 'General',
    qrCredentialToken: '',
    registeredAt: '2026-12-01',
  };
}

function confirmedRegistration(): EnrolledAttendee {
  return {
    id: 'reservation-confirmed',
    attendeeId: 'attendee-confirmed',
    name: 'Participante confirmado',
    email: 'confirmed@example.com',
    sessionId: session.id,
    sessionName: session.name,
    qrCodeToken: '',
    status: 'confirmado',
  };
}

describe('waitlist FIFO promotion', () => {
  it('accepts waitlisted participants in order and promotes only the first after cancellation', () => {
    const storage = memoryStorage();
    const confirmed = confirmedRegistration();
    confirmed.qrCodeToken = issueCredential(
      {
        id: confirmed.id,
        sessionId: confirmed.sessionId,
        attendeeId: confirmed.attendeeId!,
        status: 'confirmada',
      },
      storage
    ).token;
    writeAttendeesToStorage([confirmed], storage);

    const first = joinWaitlist(session, attendee('attendee-first'), storage);
    const second = joinWaitlist(session, attendee('attendee-second'), storage);
    expect(first.success).toBe(true);
    expect(first.position).toBe(1);
    expect(second.position).toBe(2);

    const result = cancelAttendeeAndPromoteWaitlist(
      readAttendeesFromStorage(storage),
      confirmed.id,
      session.id,
      storage,
      new Date('2026-12-01T12:00:00.000Z')
    );

    expect(result.cancelled.status).toBe('cancelado');
    expect(findActiveCredential(confirmed.qrCodeToken, storage)).toBeNull();
    expect(result.promoted?.id).toBe(first.entry?.id);
    expect(result.promoted?.status).toBe('confirmado');
    expect(result.promoted?.qrCodeToken).toMatch(/^[A-Za-z0-9_-]{22}$/);
    expect(findActiveCredential(result.promoted!.qrCodeToken, storage)?.attendeeId).toBe(
      'attendee-first'
    );
    expect(
      result.attendees.find((entry) => entry.id === second.entry?.id)?.status
    ).toBe('en_espera');
  });

  it('rejects duplicate queue entries for the same participant and session', () => {
    const storage = memoryStorage();
    const first = joinWaitlist(session, attendee('attendee-first'), storage);
    const duplicate = joinWaitlist(session, attendee('attendee-first'), storage);

    expect(first.success).toBe(true);
    expect(duplicate.success).toBe(false);
    expect(duplicate.position).toBe(1);
    expect(readAttendeesFromStorage(storage)).toHaveLength(1);
  });

  it('leaves the released seat available when there is no one waiting', () => {
    const storage = memoryStorage();
    const confirmed = confirmedRegistration();
    writeAttendeesToStorage([confirmed], storage);

    const result = cancelAttendeeAndPromoteWaitlist(
      readAttendeesFromStorage(storage),
      confirmed.id,
      session.id,
      storage
    );

    expect(result.cancelled.status).toBe('cancelado');
    expect(result.promoted).toBeNull();
    expect(result.attendees).toHaveLength(1);
  });

  it('does not queue a participant while a seat is available', () => {
    const result = joinWaitlist(
      { ...session, reserved: 0 },
      attendee('attendee-first'),
      memoryStorage()
    );

    expect(result.success).toBe(false);
    expect(result.entry).toBeUndefined();
  });

  it('does not alter registrations when the cancelled attendee is not confirmed', () => {
    const storage = memoryStorage();
    const waiting = joinWaitlist(session, attendee('attendee-first'), storage).entry!;

    expect(() =>
      cancelAttendeeAndPromoteWaitlist(
        [waiting],
        waiting.id,
        session.id,
        storage
      )
    ).toThrow('No se encontró una inscripción confirmada para cancelar.');
    expect(readAttendeesFromStorage(storage)[0].status).toBe('en_espera');
  });
});
