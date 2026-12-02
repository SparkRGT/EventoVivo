import { useEffect, useState } from 'react';
import type { AttendeeProfile } from '../types';
import type { EnrolledAttendee, SessionItem } from '../types/organizer';
import {
  issueCredential,
  revokeCredential,
  type KeyValueStorage,
} from './credential';

export const STORAGE_KEY_ATTENDEES = 'eventovivo_enrolled_attendees';
export const WAITLIST_UPDATED_EVENT = 'eventovivo:waitlist-updated';

export interface WaitlistResult {
  success: boolean;
  message: string;
  entry?: EnrolledAttendee;
  position?: number;
}

function isEnrolledAttendee(value: unknown): value is EnrolledAttendee {
  if (typeof value !== 'object' || value === null) return false;
  const attendee = value as Partial<EnrolledAttendee>;
  return (
    typeof attendee.id === 'string' &&
    typeof attendee.name === 'string' &&
    typeof attendee.email === 'string' &&
    typeof attendee.sessionId === 'string' &&
    typeof attendee.sessionName === 'string' &&
    typeof attendee.qrCodeToken === 'string' &&
    (attendee.status === 'confirmado' ||
      attendee.status === 'en_espera' ||
      attendee.status === 'cancelado')
  );
}

export function readAttendeesFromStorage(
  storage: KeyValueStorage = localStorage
): EnrolledAttendee[] {
  try {
    const raw = storage.getItem(STORAGE_KEY_ATTENDEES);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter(isEnrolledAttendee) : [];
  } catch {
    return [];
  }
}

export function writeAttendeesToStorage(
  attendees: EnrolledAttendee[],
  storage: KeyValueStorage = localStorage
): void {
  storage.setItem(STORAGE_KEY_ATTENDEES, JSON.stringify(attendees));
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event(WAITLIST_UPDATED_EVENT));
  }
}

function createId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `wait-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export function joinWaitlist(
  session: Pick<SessionItem, 'id' | 'name' | 'capacity' | 'reserved'>,
  attendee: Pick<AttendeeProfile, 'id' | 'fullName' | 'email'>,
  storage: KeyValueStorage = localStorage,
  now: Date = new Date()
): WaitlistResult {
  if (session.reserved < session.capacity) {
    return {
      success: false,
      message: 'La sesión todavía tiene cupos disponibles. Actualiza la agenda e intenta reservar.',
    };
  }

  const attendees = readAttendeesFromStorage(storage);
  const existing = attendees.find(
    (entry) =>
      entry.sessionId === session.id &&
      entry.attendeeId === attendee.id &&
      entry.status !== 'cancelado'
  );
  if (existing) {
    if (existing.status === 'en_espera') {
      const position = waitlistPosition(existing, attendees);
      return {
        success: false,
        message: `Ya estás en la lista de espera, en la posición #${position}.`,
        entry: existing,
        position,
      };
    }
    return {
      success: false,
      message: 'Ya tienes una inscripción confirmada en esta sesión.',
      entry: existing,
    };
  }

  const position =
    attendees.filter(
      (entry) => entry.sessionId === session.id && entry.status === 'en_espera'
    ).length + 1;
  const entry: EnrolledAttendee = {
    id: createId(),
    attendeeId: attendee.id,
    name: attendee.fullName,
    email: attendee.email,
    sessionId: session.id,
    sessionName: session.name,
    qrCodeToken: '',
    status: 'en_espera',
    queuedAt: now.toISOString(),
  };
  writeAttendeesToStorage([...attendees, entry], storage);

  return {
    success: true,
    message: `Te uniste a la lista de espera de «${session.name}» en la posición #${position}.`,
    entry,
    position,
  };
}

export function leaveWaitlist(
  entryId: string,
  storage: KeyValueStorage = localStorage,
  now: Date = new Date()
): boolean {
  const attendees = readAttendeesFromStorage(storage);
  const index = attendees.findIndex(
    (entry) => entry.id === entryId && entry.status === 'en_espera'
  );
  if (index === -1) return false;

  attendees[index] = {
    ...attendees[index],
    status: 'cancelado',
    cancelledAt: now.toISOString(),
  };
  writeAttendeesToStorage(attendees, storage);
  return true;
}

export function waitlistPosition(
  entry: EnrolledAttendee,
  attendees: EnrolledAttendee[]
): number {
  const queue = attendees.filter(
    (candidate) =>
      candidate.sessionId === entry.sessionId && candidate.status === 'en_espera'
  );
  const index = queue.findIndex((candidate) => candidate.id === entry.id);
  return index === -1 ? 0 : index + 1;
}

export interface CancellationPromotionResult {
  attendees: EnrolledAttendee[];
  cancelled: EnrolledAttendee;
  promoted: EnrolledAttendee | null;
}

export function cancelAttendeeAndPromoteWaitlist(
  attendees: EnrolledAttendee[],
  attendeeId: string,
  sessionId: string,
  storage: KeyValueStorage = localStorage,
  now: Date = new Date()
): CancellationPromotionResult {
  const cancelledIndex = attendees.findIndex(
    (entry) =>
      entry.id === attendeeId &&
      entry.sessionId === sessionId &&
      entry.status === 'confirmado'
  );
  if (cancelledIndex === -1) {
    throw new Error('No se encontró una inscripción confirmada para cancelar.');
  }

  const promotedIndex = attendees.findIndex(
    (entry) => entry.sessionId === sessionId && entry.status === 'en_espera'
  );
  const cancelled = {
    ...attendees[cancelledIndex],
    status: 'cancelado' as const,
    cancelledAt: now.toISOString(),
  };
  let promoted: EnrolledAttendee | null = null;

  if (promotedIndex !== -1) {
    const waiting = attendees[promotedIndex];
    const credential = issueCredential(
      {
        id: waiting.id,
        sessionId: waiting.sessionId,
        attendeeId: waiting.attendeeId ?? waiting.id,
        status: 'confirmada',
      },
      storage,
      { now }
    );
    promoted = {
      ...waiting,
      status: 'confirmado',
      qrCodeToken: credential.token,
      promotedAt: now.toISOString(),
    };
  }

  revokeCredential(cancelled.id, storage, now);

  const updatedAttendees = attendees.map((entry, index) => {
    if (index === cancelledIndex) return cancelled;
    if (index === promotedIndex && promoted) return promoted;
    return entry;
  });
  writeAttendeesToStorage(updatedAttendees, storage);

  return { attendees: updatedAttendees, cancelled, promoted };
}

export function useWaitlistAttendees(): EnrolledAttendee[] {
  const [attendees, setAttendees] = useState<EnrolledAttendee[]>(() =>
    readAttendeesFromStorage()
  );

  useEffect(() => {
    const sync = () => setAttendees(readAttendeesFromStorage());
    const handleStorage = (event: StorageEvent) => {
      if (event.key === STORAGE_KEY_ATTENDEES) sync();
    };

    window.addEventListener(WAITLIST_UPDATED_EVENT, sync);
    window.addEventListener('storage', handleStorage);
    return () => {
      window.removeEventListener(WAITLIST_UPDATED_EVENT, sync);
      window.removeEventListener('storage', handleStorage);
    };
  }, []);

  return attendees;
}
