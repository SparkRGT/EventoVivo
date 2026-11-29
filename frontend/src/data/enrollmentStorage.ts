import { useEffect, useState } from 'react';
import type { Enrollment } from '../types';
import type { SessionItem } from '../types/organizer';
import {
  STORAGE_KEY_SESSIONS,
  SESSIONS_UPDATED_EVENT,
  publishSessionsUpdated,
  readSessionsFromStorage,
} from './agendaStorage';
import { findScheduleConflict, hasFreeSeat } from '../utils/enrollmentValidation';

export const STORAGE_KEY_ENROLLMENTS = 'eventovivo_participant_enrollments';
export const ENROLLMENTS_UPDATED_EVENT = 'eventovivo:enrollments-updated';

/** Cerrojo cooperativo entre pestañas para la sección crítica de asignación de plaza. */
const STORAGE_KEY_LOCK = 'eventovivo_enrollment_lock';
const LOCK_TTL_MS = 2000;
const LOCK_WAIT_MS = 1500;

export type EnrollmentResultCode =
  | 'OK'
  | 'FULL'
  | 'TIME_CONFLICT'
  | 'ALREADY_ENROLLED'
  | 'SESSION_NOT_FOUND'
  | 'BUSY';

export interface EnrollmentResult {
  success: boolean;
  code: EnrollmentResultCode;
  message: string;
  enrollment?: Enrollment;
}

function isEnrollment(value: unknown): value is Enrollment {
  if (typeof value !== 'object' || value === null) return false;
  const item = value as Partial<Enrollment>;
  return (
    typeof item.id === 'string' &&
    typeof item.sessionId === 'string' &&
    typeof item.sessionName === 'string' &&
    typeof item.date === 'string' &&
    typeof item.startTime === 'string' &&
    typeof item.endTime === 'string'
  );
}

export function readEnrollmentsFromStorage(): Enrollment[] {
  try {
    const saved = localStorage.getItem(STORAGE_KEY_ENROLLMENTS);
    if (!saved) return [];
    const parsed: unknown = JSON.parse(saved);
    if (Array.isArray(parsed)) return parsed.filter(isEnrollment);
  } catch {
    return [];
  }
  return [];
}

function writeEnrollments(enrollments: Enrollment[]): void {
  localStorage.setItem(STORAGE_KEY_ENROLLMENTS, JSON.stringify(enrollments));
  window.dispatchEvent(new Event(ENROLLMENTS_UPDATED_EVENT));
}

function sleepSync(ms: number): void {
  const until = Date.now() + ms;
  while (Date.now() < until) {
    // espera activa mínima: la sección crítica dura microsegundos
  }
}

function acquireLock(owner: string): boolean {
  const deadline = Date.now() + LOCK_WAIT_MS;

  while (Date.now() < deadline) {
    let current: { owner: string; expiresAt: number } | null = null;
    try {
      const raw = localStorage.getItem(STORAGE_KEY_LOCK);
      current = raw ? (JSON.parse(raw) as { owner: string; expiresAt: number }) : null;
    } catch {
      current = null;
    }

    if (!current || current.expiresAt <= Date.now()) {
      const record = JSON.stringify({ owner, expiresAt: Date.now() + LOCK_TTL_MS });
      localStorage.setItem(STORAGE_KEY_LOCK, record);
      // Última escritura gana: solo quien ve su propio registro posee el cerrojo.
      if (localStorage.getItem(STORAGE_KEY_LOCK) === record) return true;
    }

    sleepSync(10);
  }

  return false;
}

function releaseLock(owner: string): void {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_LOCK);
    if (!raw) return;
    const current = JSON.parse(raw) as { owner: string };
    if (current.owner === owner) localStorage.removeItem(STORAGE_KEY_LOCK);
  } catch {
    localStorage.removeItem(STORAGE_KEY_LOCK);
  }
}

function createId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `enr-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

/**
 * US-02: inscribe al participante asignando una única plaza.
 * Toda la lectura → validación → escritura ocurre dentro de una sección
 * crítica, de modo que la última plaza solo puede asignarse una vez.
 */
export function enrollInSession(sessionId: string): EnrollmentResult {
  const lockOwner = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

  if (!acquireLock(lockOwner)) {
    return {
      success: false,
      code: 'BUSY',
      message:
        'Hay otra inscripción en proceso. Intenta nuevamente en unos segundos para no duplicar la asignación de la plaza.',
    };
  }

  try {
    // Relectura fresca dentro de la sección crítica: nunca se confía en estado previo.
    const sessions: SessionItem[] = readSessionsFromStorage().map((session) => ({ ...session }));
    const enrollments = readEnrollmentsFromStorage();

    const session = sessions.find((item) => item.id === sessionId);
    if (!session) {
      return {
        success: false,
        code: 'SESSION_NOT_FOUND',
        message: 'La sesión ya no existe o fue retirada de la agenda.',
      };
    }

    if (enrollments.some((enrollment) => enrollment.sessionId === session.id)) {
      return {
        success: false,
        code: 'ALREADY_ENROLLED',
        message: `Ya tienes una inscripción confirmada en «${session.name}».`,
      };
    }

    if (!hasFreeSeat(session)) {
      return {
        success: false,
        code: 'FULL',
        message: `Aforo límite alcanzado en «${session.name}» (${session.reserved}/${session.capacity}). La última plaza ya fue asignada.`,
      };
    }

    const conflict = findScheduleConflict(session, enrollments);
    if (conflict) {
      return {
        success: false,
        code: 'TIME_CONFLICT',
        message: `Choque horario: ya estás inscrito en «${conflict.sessionName}» (${conflict.startTime} - ${conflict.endTime}) el ${conflict.date}. No puedes asistir a dos sesiones que se crucen.`,
      };
    }

    const enrollment: Enrollment = {
      id: createId(),
      sessionId: session.id,
      sessionName: session.name,
      date: session.date,
      startTime: session.startTime,
      endTime: session.endTime,
      location: session.location,
      enrolledAt: new Date().toISOString(),
    };

    const updatedSessions = sessions.map((item) => {
      if (item.id !== session.id) return item;
      const reserved = Math.min(item.capacity, item.reserved + 1);
      return {
        ...item,
        reserved,
        status: reserved >= item.capacity ? ('lleno' as const) : item.status,
      };
    });

    // Se confirma primero el cupo y luego la inscripción; ambas escrituras
    // ocurren mientras el cerrojo sigue tomado.
    localStorage.setItem(STORAGE_KEY_SESSIONS, JSON.stringify(updatedSessions));
    writeEnrollments([...enrollments, enrollment]);
    publishSessionsUpdated();

    return {
      success: true,
      code: 'OK',
      message: `¡Plaza confirmada en «${session.name}»! Quedaste inscrito el ${session.date} de ${session.startTime} a ${session.endTime} en ${session.location}.`,
      enrollment,
    };
  } finally {
    releaseLock(lockOwner);
  }
}

export function useEnrollments(): Enrollment[] {
  const [enrollments, setEnrollments] = useState<Enrollment[]>(() =>
    readEnrollmentsFromStorage()
  );

  useEffect(() => {
    const sync = () => setEnrollments(readEnrollmentsFromStorage());
    const handleStorage = (event: StorageEvent) => {
      if (event.key === STORAGE_KEY_ENROLLMENTS || event.key === STORAGE_KEY_SESSIONS) {
        sync();
      }
    };

    window.addEventListener('storage', handleStorage);
    window.addEventListener(ENROLLMENTS_UPDATED_EVENT, sync);
    window.addEventListener(SESSIONS_UPDATED_EVENT, sync);

    return () => {
      window.removeEventListener('storage', handleStorage);
      window.removeEventListener(ENROLLMENTS_UPDATED_EVENT, sync);
      window.removeEventListener(SESSIONS_UPDATED_EVENT, sync);
    };
  }, []);

  return enrollments;
}
