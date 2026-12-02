import type { WaitlistEntry } from '../types';
import type { SessionItem } from '../types/organizer';
import {
  publishSessionsUpdated,
  readSessionsFromStorage,
  STORAGE_KEY_SESSIONS,
} from './agendaStorage';
import {
  ENROLLMENTS_UPDATED_EVENT,
  readEnrollmentsFromStorage,
  STORAGE_KEY_ENROLLMENTS,
  STORAGE_KEY_ENROLLMENT_LOCK,
} from './enrollmentStorage';
import {
  CREDENTIALS_KEY,
  revokeCredential,
} from './credential';
import { readCheckIns } from './checkIn';
import {
  acquireStorageLock,
  createLockOwner,
  releaseStorageLock,
} from '../utils/storageLock';
import { timeToMinutes, validateSessionUS00 } from '../utils/validation';
import {
  readWaitlistFromStorage,
  STORAGE_KEY_WAITLIST,
  WAITLIST_UPDATED_EVENT,
} from './waitlistStorage';

export interface SessionScheduleUpdate {
  capacity: number;
  date: string;
  startTime: string;
  endTime: string;
  location: string;
}

export interface SessionUpdateResult {
  success: boolean;
  code:
    | 'OK'
    | 'BUSY'
    | 'SESSION_NOT_FOUND'
    | 'INVALID_SESSION'
    | 'UNTRACKED_RESERVATIONS'
    | 'CHECKED_IN_ATTENDEES';
  message: string;
  session?: SessionItem;
  displacedCount?: number;
  scheduleConflicts?: string[];
}

function sessionWaitlist(entries: WaitlistEntry[], sessionId: string): WaitlistEntry[] {
  return entries
    .filter((entry) => entry.sessionId === sessionId)
    .sort(
      (a, b) =>
        Number(Boolean(b.priority)) - Number(Boolean(a.priority)) || a.seq - b.seq
    );
}

function renumberSessionWaitlist(
  entries: WaitlistEntry[],
  sessionId: string
): WaitlistEntry[] {
  const queue = sessionWaitlist(entries, sessionId);
  return [
    ...entries.filter((entry) => entry.sessionId !== sessionId),
    ...queue.map((entry, index) => ({ ...entry, position: index + 1 })),
  ];
}

function overlappingSessions(
  current: SessionItem,
  sessions: SessionItem[],
  update: SessionScheduleUpdate
): string[] {
  const start = timeToMinutes(update.startTime);
  const end = timeToMinutes(update.endTime);
  return sessions
    .filter((session) => {
      if (session.id === current.id || session.date !== update.date) return false;
      return (
        Math.max(start, timeToMinutes(session.startTime)) <
        Math.min(end, timeToMinutes(session.endTime))
      );
    })
    .map((session) => session.name);
}

/**
 * Actualiza el aforo y horario; si el nuevo aforo no cubre las inscripciones,
 * desplaza las más recientes a una cola prioritaria delante de la FIFO normal.
 */
export function updateSessionWithPriorityWaitlist(
  sessionId: string,
  update: SessionScheduleUpdate
): SessionUpdateResult {
  const lockOwner = createLockOwner('session-update');
  if (!acquireStorageLock(STORAGE_KEY_ENROLLMENT_LOCK, lockOwner)) {
    return {
      success: false,
      code: 'BUSY',
      message: 'Hay otra operación sobre las inscripciones. Intenta nuevamente.',
    };
  }

  try {
    const sessions = readSessionsFromStorage();
    const current = sessions.find((item) => item.id === sessionId);
    if (!current) {
      return {
        success: false,
        code: 'SESSION_NOT_FOUND',
        message: 'La sesión ya no existe o fue retirada de la agenda.',
      };
    }

    const validation = validateSessionUS00(
      {
        name: current.name,
        capacity: update.capacity,
        location: update.location,
        date: update.date,
        startTime: update.startTime,
        endTime: update.endTime,
      },
      sessions,
      current.id
    );
    if (!validation.isValid) {
      return {
        success: false,
        code: 'INVALID_SESSION',
        message: Object.values(validation.errors).filter(Boolean).join(' '),
      };
    }

    const enrollments = readEnrollmentsFromStorage();
    const sessionEnrollments = enrollments.filter(
      (enrollment) => enrollment.sessionId === sessionId
    );
    const occupied = Math.max(current.reserved, sessionEnrollments.length);
    const excess = Math.max(0, occupied - update.capacity);

    if (excess > 0 && current.reserved !== sessionEnrollments.length) {
      return {
        success: false,
        code: 'UNTRACKED_RESERVATIONS',
        message:
          'No se puede reducir el aforo: el contador de plazas no coincide con las inscripciones individuales necesarias para reubicar excedentes.',
      };
    }

    const checkIns = readCheckIns(localStorage);
    const movable = sessionEnrollments
      .filter(
        (enrollment) =>
          !checkIns.some(
            (checkIn) =>
              checkIn.sessionId === sessionId &&
              (checkIn.reservationId === enrollment.id ||
                checkIn.attendeeId === enrollment.id)
          )
      )
      .sort((a, b) => b.enrolledAt.localeCompare(a.enrolledAt));

    if (movable.length < excess) {
      return {
        success: false,
        code: 'CHECKED_IN_ATTENDEES',
        message:
          'No se puede reducir tanto el aforo porque algunos excedentes ya registraron su asistencia.',
      };
    }

    const displaced = movable.slice(0, excess).reverse();
    const displacedIds = new Set(displaced.map((enrollment) => enrollment.id));
    const allWaitlist = readWaitlistFromStorage();
    const updatedSession: SessionItem = {
      ...current,
      ...update,
      reserved: occupied - excess,
      status: occupied - excess >= update.capacity ? 'lleno' : 'normal',
      waitlistCount:
        allWaitlist.filter((entry) => entry.sessionId === sessionId).length + excess,
    };

    let nextSeq = allWaitlist.reduce((max, entry) => Math.max(max, entry.seq), 0);
    const sessionQueue = allWaitlist.filter((entry) => entry.sessionId === sessionId);
    const displacedWaitlist: WaitlistEntry[] = displaced.map((enrollment) => {
      nextSeq += 1;
      return {
        id: enrollment.id,
        seq: nextSeq,
        position: 0,
        priority: true,
        sessionId,
        sessionName: updatedSession.name,
        date: update.date,
        startTime: update.startTime,
        endTime: update.endTime,
        location: update.location,
        joinedAt: enrollment.enrolledAt,
      };
    });

    const updatedWaitlist = renumberSessionWaitlist(
      [
        ...allWaitlist.filter(
          (entry) => entry.sessionId !== sessionId && !displacedIds.has(entry.id)
        ),
        ...sessionQueue.filter((entry) => !displacedIds.has(entry.id)),
        ...displacedWaitlist,
      ],
      sessionId
    ).map((entry) =>
      entry.sessionId === sessionId
        ? {
            ...entry,
            sessionName: updatedSession.name,
            date: update.date,
            startTime: update.startTime,
            endTime: update.endTime,
            location: update.location,
          }
        : entry
    );

    const updatedEnrollments = enrollments
      .filter((enrollment) => !displacedIds.has(enrollment.id))
      .map((enrollment) =>
        enrollment.sessionId === sessionId
          ? {
              ...enrollment,
              date: update.date,
              startTime: update.startTime,
              endTime: update.endTime,
              location: update.location,
            }
          : enrollment
      );
    const updatedSessions = sessions.map((item) =>
      item.id === sessionId ? updatedSession : item
    );

    const keys = [
      STORAGE_KEY_SESSIONS,
      STORAGE_KEY_ENROLLMENTS,
      STORAGE_KEY_WAITLIST,
      CREDENTIALS_KEY,
    ];
    const previousValues = new Map(keys.map((key) => [key, localStorage.getItem(key)]));

    try {
      for (const enrollment of displaced) {
        revokeCredential(enrollment.id, localStorage);
      }
      localStorage.setItem(STORAGE_KEY_SESSIONS, JSON.stringify(updatedSessions));
      localStorage.setItem(STORAGE_KEY_ENROLLMENTS, JSON.stringify(updatedEnrollments));
      localStorage.setItem(STORAGE_KEY_WAITLIST, JSON.stringify(updatedWaitlist));
      window.dispatchEvent(new Event(WAITLIST_UPDATED_EVENT));
      window.dispatchEvent(new Event(ENROLLMENTS_UPDATED_EVENT));
      publishSessionsUpdated();
    } catch (error) {
      for (const [key, value] of previousValues) {
        try {
          if (value === null) localStorage.removeItem(key);
          else localStorage.setItem(key, value);
        } catch (rollbackError) {
          console.error(
            `Failed to restore localStorage key "${key}" after session update.`,
            rollbackError
          );
        }
      }
      throw error;
    }

    return {
      success: true,
      code: 'OK',
      message:
        excess > 0
          ? `Sesión actualizada; ${excess} inscripción(es) pasaron a la lista de espera prioritaria.`
          : 'Sesión actualizada correctamente.',
      session: updatedSession,
      displacedCount: excess,
      scheduleConflicts: overlappingSessions(current, sessions, update),
    };
  } finally {
    releaseStorageLock(STORAGE_KEY_ENROLLMENT_LOCK, lockOwner);
  }
}
