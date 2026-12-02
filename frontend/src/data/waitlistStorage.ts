import { useEffect, useState } from 'react';
import type { Enrollment, WaitlistEntry } from '../types';
import {
  STORAGE_KEY_SESSIONS,
  SESSIONS_UPDATED_EVENT,
  publishSessionsUpdated,
  readSessionsFromStorage,
} from './agendaStorage';
import {
  ENROLLMENTS_UPDATED_EVENT,
  STORAGE_KEY_ENROLLMENTS,
  STORAGE_KEY_ENROLLMENT_LOCK,
  readEnrollmentsFromStorage,
} from './enrollmentStorage';
import { issueCredential, type KeyValueStorage } from './credential';
import { hasFreeSeat } from '../utils/enrollmentValidation';
import {
  acquireStorageLock,
  createLockOwner,
  releaseStorageLock,
} from '../utils/storageLock';
import { joinWaitlist as enqueueTurn, promoteNext, type WaitEntry } from '../utils/waitlist';

export const STORAGE_KEY_WAITLIST = 'eventovivo_participant_waitlist';
export const WAITLIST_UPDATED_EVENT = 'eventovivo:waitlist-updated';

export type WaitlistResultCode =
  | 'OK'
  | 'NOT_FULL'
  | 'ALREADY_ENROLLED'
  | 'ALREADY_WAITING'
  | 'SESSION_NOT_FOUND'
  | 'BUSY';

export interface WaitlistResult {
  success: boolean;
  code: WaitlistResultCode;
  message: string;
  entry?: WaitlistEntry;
}

function isWaitlistEntry(value: unknown): value is WaitlistEntry {
  if (typeof value !== 'object' || value === null) return false;
  const item = value as Partial<WaitlistEntry>;
  return (
    typeof item.id === 'string' &&
    typeof item.seq === 'number' &&
    typeof item.sessionId === 'string' &&
    typeof item.sessionName === 'string' &&
    typeof item.date === 'string' &&
    typeof item.startTime === 'string' &&
    typeof item.endTime === 'string' &&
    typeof item.location === 'string'
  );
}

export function readWaitlistFromStorage(): WaitlistEntry[] {
  try {
    const saved = localStorage.getItem(STORAGE_KEY_WAITLIST);
    if (!saved) return [];
    const parsed: unknown = JSON.parse(saved);
    if (Array.isArray(parsed)) return parsed.filter(isWaitlistEntry);
  } catch {
    return [];
  }
  return [];
}

function writeWaitlist(entries: WaitlistEntry[]): void {
  localStorage.setItem(STORAGE_KEY_WAITLIST, JSON.stringify(entries));
  window.dispatchEvent(new Event(WAITLIST_UPDATED_EVENT));
}

/** Prioriza las entradas trasladadas por reducción de aforo y preserva su FIFO. */
export function getSessionWaitlist(
  entries: WaitlistEntry[],
  sessionId: string
): WaitlistEntry[] {
  return entries
    .filter((entry) => entry.sessionId === sessionId)
    .sort(
      (a, b) =>
        Number(Boolean(b.priority)) - Number(Boolean(a.priority)) || a.seq - b.seq
    );
}

function createId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `wait-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function filterWaitlist(entries: WaitlistEntry[], attendeeId?: string): WaitlistEntry[] {
  if (!attendeeId) return entries;
  return entries.filter((entry) => entry.attendeeId === attendeeId);
}

/**
 * US-06: toma un turno FIFO en una sesión con aforo lleno.
 * La lectura → validación → escritura ocurre dentro de la misma sección crítica
 * que la inscripción (US-02), de modo que el orden de llegada es el orden de
 * los turnos y un participante no puede registrar dos turnos en la misma sesión.
 */
export function joinWaitlist(sessionId: string, attendeeId?: string): WaitlistResult {
  const lockOwner = createLockOwner('waitlist');

  if (!acquireStorageLock(STORAGE_KEY_ENROLLMENT_LOCK, lockOwner)) {
    return {
      success: false,
      code: 'BUSY',
      message:
        'Hay otra solicitud en proceso. Intenta nuevamente en unos segundos para no duplicar tu turno.',
    };
  }

  try {
    const sessions = readSessionsFromStorage();
    const entries = readWaitlistFromStorage();
    const enrollments = readEnrollmentsFromStorage();

    const session = sessions.find((item) => item.id === sessionId);
    if (!session) {
      return {
        success: false,
        code: 'SESSION_NOT_FOUND',
        message: 'La sesión ya no existe o fue retirada de la agenda.',
      };
    }

    if (
      enrollments.some(
        (enrollment) =>
          enrollment.sessionId === session.id &&
          (!attendeeId || enrollment.attendeeId === attendeeId)
      )
    ) {
      return {
        success: false,
        code: 'ALREADY_ENROLLED',
        message: `Ya tienes una plaza confirmada en «${session.name}»; no necesitas lista de espera.`,
      };
    }

    if (hasFreeSeat(session)) {
      return {
        success: false,
        code: 'NOT_FULL',
        message: `«${session.name}» todavía tiene ${session.capacity - session.reserved} plaza(s) libre(s). Reserva tu cupo directamente.`,
      };
    }

    const queue: WaitEntry[] = getSessionWaitlist(entries, session.id).map((entry) => ({
      attendeeId: entry.attendeeId ?? entry.id,
      position: entry.position,
    }));

    const turn = enqueueTurn(queue, attendeeId ?? session.id);
    if (!turn.ok || turn.position === undefined) {
      return {
        success: false,
        code: 'ALREADY_WAITING',
        message: `Ya estás en la lista de espera de «${session.name}».`,
      };
    }

    const seq = entries.reduce((max, entry) => Math.max(max, entry.seq), 0) + 1;
    const entry: WaitlistEntry = {
      id: createId(),
      seq,
      position: turn.position,
      attendeeId,
      sessionId: session.id,
      sessionName: session.name,
      date: session.date,
      startTime: session.startTime,
      endTime: session.endTime,
      location: session.location,
      joinedAt: new Date().toISOString(),
    };

    writeWaitlist([...entries, entry]);

    return {
      success: true,
      code: 'OK',
      message: `Quedaste en la lista de espera de «${session.name}» con el turno #${entry.position}. Se te avisará cuando se libere una plaza.`,
      entry,
    };
  } finally {
    releaseStorageLock(STORAGE_KEY_ENROLLMENT_LOCK, lockOwner);
  }
}

export function createPromotedEnrollment(
  entry: WaitlistEntry,
  storage: KeyValueStorage,
  now: Date = new Date()
): Enrollment {
  const attendeeId = entry.attendeeId ?? entry.id;
  const credential = issueCredential(
    {
      id: entry.id,
      sessionId: entry.sessionId,
      attendeeId,
      status: 'confirmada',
    },
    storage,
    { now }
  );

  return {
    id: entry.id,
    sessionId: entry.sessionId,
    sessionName: entry.sessionName,
    attendeeId,
    date: entry.date,
    startTime: entry.startTime,
    endTime: entry.endTime,
    location: entry.location,
    enrolledAt: now.toISOString(),
    qrCredentialToken: credential.token,
    promotedFromWaitlist: true,
  };
}

export interface WaitlistPromotionResult {
  success: boolean;
  code: 'OK' | 'EMPTY' | 'BUSY';
  message: string;
  entry?: WaitlistEntry;
  enrollment?: Enrollment;
}

/** Promueve y retira el turno más prioritario, emitiendo su credencial QR. */
export function promoteNextWaitlist(sessionId: string): WaitlistPromotionResult {
  const lockOwner = createLockOwner('waitlist-promotion');
  if (!acquireStorageLock(STORAGE_KEY_ENROLLMENT_LOCK, lockOwner)) {
    return {
      success: false,
      code: 'BUSY',
      message: 'Hay otra operación sobre las inscripciones. Intenta nuevamente.',
    };
  }

  try {
    const sessions = readSessionsFromStorage();
    const session = sessions.find((item) => item.id === sessionId);
    if (!session) {
      throw new Error('La sesión ya no existe o fue retirada de la agenda.');
    }

    const entries = readWaitlistFromStorage();
    const queue = getSessionWaitlist(entries, sessionId);
    if (queue.length === 0) {
      return {
        success: true,
        code: 'EMPTY',
        message: 'No hay participantes en lista de espera.',
      };
    }

    const { promoted, queue: remaining } = promoteNext(
      queue.map((entry) => ({ attendeeId: entry.id, position: entry.position }))
    );
    if (!promoted) {
      return {
        success: true,
        code: 'EMPTY',
        message: 'No hay participantes en lista de espera.',
      };
    }

    const entry = queue.find((item) => item.id === promoted.attendeeId);
    if (!entry) {
      throw new Error('No se pudo resolver el primer turno de la lista de espera.');
    }

    const enrollments = readEnrollmentsFromStorage();
    const existing = enrollments.find((item) => item.id === entry.id);
    const enrollment = createPromotedEnrollment(entry, localStorage);
    const updatedEnrollments = existing
      ? enrollments.map((item) => (item.id === entry.id ? enrollment : item))
      : [...enrollments, enrollment];
    const positions = new Map(remaining.map((item) => [item.attendeeId, item.position]));
    const updatedWaitlist = entries
      .filter((item) => item.id !== entry.id)
      .map((item) =>
        item.sessionId === sessionId
          ? { ...item, position: positions.get(item.id) ?? item.position }
          : item
      );

    localStorage.setItem(STORAGE_KEY_ENROLLMENTS, JSON.stringify(updatedEnrollments));
    window.dispatchEvent(new Event(ENROLLMENTS_UPDATED_EVENT));
    writeWaitlist(updatedWaitlist);
    publishSessionsUpdated();

    return {
      success: true,
      code: 'OK',
      message: `Se promovió el turno #${entry.position} de «${session.name}» y se emitió su credencial QR.`,
      entry,
      enrollment,
    };
  } finally {
    releaseStorageLock(STORAGE_KEY_ENROLLMENT_LOCK, lockOwner);
  }
}

export function useWaitlist(attendeeId?: string): WaitlistEntry[] {
  const [entries, setEntries] = useState<WaitlistEntry[]>(() =>
    filterWaitlist(readWaitlistFromStorage(), attendeeId)
  );

  useEffect(() => {
    const sync = () => setEntries(filterWaitlist(readWaitlistFromStorage(), attendeeId));
    const handleStorage = (event: StorageEvent) => {
      if (event.key === STORAGE_KEY_WAITLIST || event.key === STORAGE_KEY_SESSIONS) {
        sync();
      }
    };

    sync();
    window.addEventListener('storage', handleStorage);
    window.addEventListener(WAITLIST_UPDATED_EVENT, sync);
    window.addEventListener(SESSIONS_UPDATED_EVENT, sync);

    return () => {
      window.removeEventListener('storage', handleStorage);
      window.removeEventListener(WAITLIST_UPDATED_EVENT, sync);
      window.removeEventListener(SESSIONS_UPDATED_EVENT, sync);
    };
  }, [attendeeId]);

  return entries;
}
