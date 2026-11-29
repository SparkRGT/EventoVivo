import type { Enrollment } from '../types';
import type { SessionItem } from '../types/organizer';
import { timeToMinutes } from './validation';

export interface ScheduleConflict {
  sessionId: string;
  sessionName: string;
  date: string;
  startTime: string;
  endTime: string;
}

/**
 * Verifica solapamiento estricto de intervalos [inicio, fin).
 * Dos franjas que solo se tocan (10:30 y 10:30) no se consideran choque.
 */
export function rangesOverlap(
  startA: string,
  endA: string,
  startB: string,
  endB: string
): boolean {
  return (
    Math.max(timeToMinutes(startA), timeToMinutes(startB)) <
    Math.min(timeToMinutes(endA), timeToMinutes(endB))
  );
}

/**
 * Regla US-02: un participante no puede inscribirse en dos sesiones
 * que ocurran el mismo día en franjas horarias que se crucen.
 */
export function findScheduleConflict(
  target: Pick<SessionItem, 'id' | 'date' | 'startTime' | 'endTime'>,
  enrollments: Enrollment[]
): ScheduleConflict | null {
  for (const enrollment of enrollments) {
    if (enrollment.sessionId === target.id) continue;
    if (enrollment.date !== target.date) continue;
    if (
      !rangesOverlap(
        target.startTime,
        target.endTime,
        enrollment.startTime,
        enrollment.endTime
      )
    ) {
      continue;
    }

    return {
      sessionId: enrollment.sessionId,
      sessionName: enrollment.sessionName,
      date: enrollment.date,
      startTime: enrollment.startTime,
      endTime: enrollment.endTime,
    };
  }

  return null;
}

/** Regla US-02: la plaza solo se asigna si el aforo aún no está completo. */
export function hasFreeSeat(session: Pick<SessionItem, 'capacity' | 'reserved'>): boolean {
  return session.capacity > 0 && session.reserved < session.capacity;
}
