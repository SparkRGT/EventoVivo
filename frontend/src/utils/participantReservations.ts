import type { Enrollment, Reservation, WaitlistEntry } from '../types';

function formatDateTime(iso: string): string {
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? iso : date.toLocaleString();
}

export function toParticipantReservations(
  enrollments: Enrollment[],
  waitlist: WaitlistEntry[]
): Reservation[] {
  const confirmed: Reservation[] = [...enrollments]
    .sort(
      (a, b) =>
        a.date.localeCompare(b.date) ||
        a.startTime.localeCompare(b.startTime) ||
        a.enrolledAt.localeCompare(b.enrolledAt)
    )
    .map((enrollment) => ({
      id: enrollment.id,
      sessionId: enrollment.sessionId,
      sessionTitle: enrollment.sessionName,
      room: enrollment.location,
      startTime: enrollment.startTime,
      endTime: enrollment.endTime,
      reservedAt: formatDateTime(enrollment.enrolledAt),
      status: 'confirmed' as const,
      qrCodeToken: enrollment.qrCredentialToken ?? '',
    }));

  const queued: Reservation[] = [...waitlist]
    .sort(
      (a, b) =>
        Number(Boolean(b.priority)) - Number(Boolean(a.priority)) || a.seq - b.seq
    )
    .map((entry) => ({
      id: entry.id,
      sessionId: entry.sessionId,
      sessionTitle: entry.sessionName,
      room: entry.location,
      startTime: entry.startTime,
      endTime: entry.endTime,
      reservedAt: formatDateTime(entry.joinedAt),
      status: 'waitlist' as const,
      waitlistPosition: entry.position,
      qrCodeToken: '',
    }));

  return [...confirmed, ...queued];
}
