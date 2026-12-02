import type { Enrollment, WaitlistEntry } from '../types';
import type { SessionItem } from '../types/organizer';
import { revokeCredential } from './credential';
import {
  publishSessionsUpdated,
  STORAGE_KEY_SESSIONS,
  readSessionsFromStorage,
} from './agendaStorage';
import {
  ENROLLMENTS_UPDATED_EVENT,
  STORAGE_KEY_ENROLLMENTS,
  STORAGE_KEY_ENROLLMENT_LOCK,
  readEnrollmentsFromStorage,
} from './enrollmentStorage';
import {
  WAITLIST_UPDATED_EVENT,
  STORAGE_KEY_WAITLIST,
  createPromotedEnrollment,
  getSessionWaitlist,
  readWaitlistFromStorage,
} from './waitlistStorage';
import { promoteNext } from '../utils/waitlist';
import {
  acquireStorageLock,
  createLockOwner,
  releaseStorageLock,
} from '../utils/storageLock';

export type ParticipantActionResultCode =
  | 'OK'
  | 'NOT_FOUND'
  | 'SESSION_NOT_FOUND'
  | 'BUSY';

export interface ParticipantActionResult {
  success: boolean;
  code: ParticipantActionResultCode;
  message: string;
  promoted?: WaitlistEntry;
}

function persistAll(
  sessions: SessionItem[],
  enrollments: Enrollment[],
  waitlist: WaitlistEntry[]
): void {
  localStorage.setItem(STORAGE_KEY_SESSIONS, JSON.stringify(sessions));
  localStorage.setItem(STORAGE_KEY_ENROLLMENTS, JSON.stringify(enrollments));
  localStorage.setItem(STORAGE_KEY_WAITLIST, JSON.stringify(waitlist));
  window.dispatchEvent(new Event(ENROLLMENTS_UPDATED_EVENT));
  window.dispatchEvent(new Event(WAITLIST_UPDATED_EVENT));
  publishSessionsUpdated();
}

function withWaitlistCount(
  session: SessionItem,
  waitlist: WaitlistEntry[],
  reserved: number
): SessionItem {
  return {
    ...session,
    reserved,
    waitlistCount: waitlist.filter((entry) => entry.sessionId === session.id).length,
  };
}

/**
 * US-03: cancelación desde el participante.
 * Revoca la credencial y, si hay cola, promueve al siguiente turno (prioridad
 * y luego FIFO) dentro de la misma sección crítica que la inscripción.
 */
export function cancelEnrollment(enrollmentId: string): ParticipantActionResult {
  const lockOwner = createLockOwner('participant-cancel');

  if (!acquireStorageLock(STORAGE_KEY_ENROLLMENT_LOCK, lockOwner)) {
    return {
      success: false,
      code: 'BUSY',
      message: 'Hay otra operación sobre las inscripciones. Intenta nuevamente.',
    };
  }

  try {
    const sessions = readSessionsFromStorage().map((session) => ({ ...session }));
    const enrollments = readEnrollmentsFromStorage();
    const waitlist = readWaitlistFromStorage();

    const enrollment = enrollments.find((item) => item.id === enrollmentId);
    if (!enrollment) {
      return {
        success: false,
        code: 'NOT_FOUND',
        message: 'La inscripción ya no existe o fue cancelada previamente.',
      };
    }

    const session = sessions.find((item) => item.id === enrollment.sessionId);
    if (!session) {
      return {
        success: false,
        code: 'SESSION_NOT_FOUND',
        message: 'La sesión de esta inscripción ya no está disponible.',
      };
    }

    let updatedEnrollments = enrollments.filter((item) => item.id !== enrollmentId);
    let updatedWaitlist = waitlist;
    let reserved = Math.max(0, session.reserved - 1);
    let promoted: WaitlistEntry | undefined;

    const queue = getSessionWaitlist(waitlist, session.id);
    if (queue.length > 0) {
      const { promoted: turn, queue: remaining } = promoteNext(
        queue.map((entry) => ({
          attendeeId: entry.id,
          position: entry.position,
        }))
      );
      const promotedEntry = turn
        ? queue.find((entry) => entry.id === turn.attendeeId)
        : undefined;

      if (promotedEntry) {
        const promotedEnrollment = createPromotedEnrollment(promotedEntry, localStorage);
        const positions = new Map(
          remaining.map((entry) => [entry.attendeeId, entry.position])
        );
        updatedEnrollments = [...updatedEnrollments, promotedEnrollment];
        updatedWaitlist = waitlist
          .filter((entry) => entry.id !== promotedEntry.id)
          .map((entry) =>
            entry.sessionId === session.id
              ? { ...entry, position: positions.get(entry.id) ?? entry.position }
              : entry
          );
        // La plaza se transfiere al siguiente turno: el aforo no baja.
        reserved = session.reserved;
        promoted = promotedEntry;
      }
    }

    revokeCredential(enrollment.id, localStorage);

    const updatedSessions = sessions.map((item) =>
      item.id === session.id ? withWaitlistCount(item, updatedWaitlist, reserved) : item
    );

    persistAll(updatedSessions, updatedEnrollments, updatedWaitlist);

    const promotionMessage = promoted
      ? ` Se promovió el turno #${promoted.position} de la lista de espera y se emitió su nueva credencial QR.`
      : ' No había lista de espera, por lo que el cupo quedó disponible.';

    return {
      success: true,
      code: 'OK',
      message: `Inscripción cancelada y credencial QR invalidada.${promotionMessage}`,
      promoted,
    };
  } finally {
    releaseStorageLock(STORAGE_KEY_ENROLLMENT_LOCK, lockOwner);
  }
}

/** US-06: el participante abandona la lista de espera de una sesión. */
export function leaveWaitlist(entryId: string): ParticipantActionResult {
  const lockOwner = createLockOwner('participant-waitlist-leave');

  if (!acquireStorageLock(STORAGE_KEY_ENROLLMENT_LOCK, lockOwner)) {
    return {
      success: false,
      code: 'BUSY',
      message: 'Hay otra operación sobre las inscripciones. Intenta nuevamente.',
    };
  }

  try {
    const sessions = readSessionsFromStorage().map((session) => ({ ...session }));
    const waitlist = readWaitlistFromStorage();
    const entry = waitlist.find((item) => item.id === entryId);

    if (!entry) {
      return {
        success: false,
        code: 'NOT_FOUND',
        message: 'El turno ya no existe o fue promovido previamente.',
      };
    }

    const session = sessions.find((item) => item.id === entry.sessionId);
    if (!session) {
      return {
        success: false,
        code: 'SESSION_NOT_FOUND',
        message: 'La sesión de este turno ya no está disponible.',
      };
    }

    const remaining = waitlist.filter((item) => item.id !== entryId);
    const renumbered = getSessionWaitlist(remaining, session.id);
    const positions = new Map(
      renumbered.map((item, index) => [item.id, index + 1])
    );
    const updatedWaitlist = remaining.map((item) =>
      item.sessionId === session.id
        ? { ...item, position: positions.get(item.id) ?? item.position }
        : item
    );

    const updatedSessions = sessions.map((item) =>
      item.id === session.id
        ? withWaitlistCount(item, updatedWaitlist, item.reserved)
        : item
    );

    localStorage.setItem(STORAGE_KEY_SESSIONS, JSON.stringify(updatedSessions));
    localStorage.setItem(STORAGE_KEY_WAITLIST, JSON.stringify(updatedWaitlist));
    window.dispatchEvent(new Event(WAITLIST_UPDATED_EVENT));
    publishSessionsUpdated();

    return {
      success: true,
      code: 'OK',
      message: `Saliste de la lista de espera de «${session.name}».`,
    };
  } finally {
    releaseStorageLock(STORAGE_KEY_ENROLLMENT_LOCK, lockOwner);
  }
}
