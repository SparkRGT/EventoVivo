import { useEffect, useState } from 'react';
import type { Session } from '../types';
import type { SessionItem } from '../types/organizer';

export const STORAGE_KEY_SESSIONS = 'eventovivo_organizer_sessions';
export const SESSIONS_UPDATED_EVENT = 'eventovivo:sessions-updated';

export const DEFAULT_SESSIONS: SessionItem[] = [
  {
    id: 'ses-01',
    name: 'Hackatón 2026-2',
    startTime: '14:00',
    endTime: '15:30',
    date: '2026-11-18',
    location: 'Manabí',
    capacity: 30,
    reserved: 30,
    status: 'lleno',
  },
  {
    id: 'ses-02',
    name: 'Hackatón 2026-2',
    startTime: '16:00',
    endTime: '17:30',
    date: '2026-11-18',
    location: 'Software 2',
    capacity: 30,
    reserved: 30,
    status: 'lleno',
  },
  {
    id: 'ses-03',
    name: 'Hackatón 2026-2',
    startTime: '09:00',
    endTime: '10:30',
    date: '2026-11-18',
    location: 'Manabí',
    capacity: 30,
    reserved: 30,
    status: 'normal',
  },
  {
    id: 'ses-04',
    name: 'Taller TDD: pruebas unitarias en verde',
    startTime: '09:00',
    endTime: '10:30',
    date: '2026-11-19',
    location: 'Lab de Software 1',
    capacity: 20,
    reserved: 19,
    status: 'normal',
  },
  {
    id: 'ses-05',
    name: 'Charla: Arquitectura limpia aplicada',
    startTime: '10:00',
    endTime: '11:30',
    date: '2026-11-19',
    location: 'Auditorio Principal',
    capacity: 40,
    reserved: 12,
    status: 'normal',
  },
];

function isSessionItem(value: unknown): value is SessionItem {
  if (typeof value !== 'object' || value === null) return false;
  const item = value as Partial<SessionItem>;
  return (
    typeof item.id === 'string' &&
    typeof item.name === 'string' &&
    typeof item.startTime === 'string' &&
    typeof item.endTime === 'string' &&
    typeof item.date === 'string' &&
    typeof item.location === 'string' &&
    typeof item.capacity === 'number' &&
    typeof item.reserved === 'number'
  );
}

export function readSessionsFromStorage(): SessionItem[] {
  try {
    const saved = localStorage.getItem(STORAGE_KEY_SESSIONS);
    if (!saved) return DEFAULT_SESSIONS;
    const parsed: unknown = JSON.parse(saved);
    if (Array.isArray(parsed) && parsed.length > 0 && parsed.every(isSessionItem)) {
      return parsed;
    }
  } catch {
    return DEFAULT_SESSIONS;
  }
  return DEFAULT_SESSIONS;
}

export function toCatalogSession(item: SessionItem): Session {
  const capacity = Number.isFinite(item.capacity) ? Math.max(0, Math.floor(item.capacity)) : 0;
  const reserved = Number.isFinite(item.reserved) ? Math.max(0, Math.floor(item.reserved)) : 0;
  const reservedCount = Math.min(reserved, capacity);
  const category = item.category?.trim() || 'General';

  return {
    id: item.id,
    title: item.name,
    description: `${category} · ${item.location}`,
    speaker: item.speaker?.trim() || 'Por definir',
    speakerRole: 'ULEAM',
    room: item.location,
    startTime: item.startTime,
    endTime: item.endTime,
    date: item.date,
    category,
    capacity,
    reservedCount,
    waitlistCount: 0,
    status: reservedCount >= capacity ? 'full' : 'available',
  };
}

export function freeSlots(session: Session): number {
  return Math.max(0, session.capacity - session.reservedCount);
}

export function publishSessionsUpdated(): void {
  window.dispatchEvent(new Event(SESSIONS_UPDATED_EVENT));
}

export function useAgendaSessions(): Session[] {
  const [sessions, setSessions] = useState<Session[]>(() =>
    readSessionsFromStorage().map(toCatalogSession)
  );

  useEffect(() => {
    const sync = () => setSessions(readSessionsFromStorage().map(toCatalogSession));
    const handleStorage = (event: StorageEvent) => {
      if (event.key === STORAGE_KEY_SESSIONS) sync();
    };

    window.addEventListener('storage', handleStorage);
    window.addEventListener(SESSIONS_UPDATED_EVENT, sync);

    return () => {
      window.removeEventListener('storage', handleStorage);
      window.removeEventListener(SESSIONS_UPDATED_EVENT, sync);
    };
  }, []);

  return sessions;
}
