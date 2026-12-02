// US-05: Validar credencial QR una sola vez al ingreso.
// Criterio: registra asistencia en el primer escaneo y rechaza lecturas
// duplicadas (idempotencia) mediante la clave compuesta (sesión, asistente).

import type { Credential, KeyValueStorage } from './credential';
import { findActiveCredential } from './credential';

export const CHECKINS_KEY = 'eventovivo_checkins';

export type CheckInStatus = 'valid' | 'already_checked_in' | 'invalid_token';

export interface CheckIn {
  id: string;
  reservationId: string;
  sessionId: string;
  attendeeId: string;
  token: string;
  checkedInAt: string;
}

export interface CheckInResult {
  status: CheckInStatus;
  checkIn: CheckIn | null;
  credential: Credential | null;
  message: string;
}

export interface CheckInOptions {
  now?: Date;
  createId?: () => string;
}

function isCheckIn(value: unknown): value is CheckIn {
  if (typeof value !== 'object' || value === null) return false;
  const item = value as Partial<CheckIn>;
  return (
    typeof item.id === 'string' &&
    typeof item.reservationId === 'string' &&
    typeof item.sessionId === 'string' &&
    typeof item.attendeeId === 'string' &&
    typeof item.token === 'string' &&
    typeof item.checkedInAt === 'string'
  );
}

export function readCheckIns(storage: KeyValueStorage): CheckIn[] {
  const raw = storage.getItem(CHECKINS_KEY);
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter(isCheckIn) : [];
  } catch {
    return [];
  }
}

function createId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `chk-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

/**
 * Valida el token de una credencial y registra la asistencia una sola vez.
 * La lectura → verificación → escritura es síncrona, por lo que dos escaneos
 * consecutivos ven el primer registro y el segundo responde como duplicado.
 */
export function validateCheckIn(
  token: string,
  storage: KeyValueStorage,
  options: CheckInOptions = {}
): CheckInResult {
  const normalized = token.trim();
  const credential = normalized ? findActiveCredential(normalized, storage) : null;

  if (!credential) {
    return {
      status: 'invalid_token',
      checkIn: null,
      credential: null,
      message: 'Token criptográfico inválido, desconocido o revocado. Acceso denegado.',
    };
  }

  const existing = readCheckIns(storage).find(
    (item) =>
      item.sessionId === credential.sessionId && item.attendeeId === credential.attendeeId
  );

  if (existing) {
    return {
      status: 'already_checked_in',
      checkIn: existing,
      credential,
      message: 'La credencial ya fue utilizada. Acceso duplicado rechazado (idempotencia).',
    };
  }

  const checkIn: CheckIn = {
    id: (options.createId ?? createId)(),
    reservationId: credential.reservationId,
    sessionId: credential.sessionId,
    attendeeId: credential.attendeeId,
    token: credential.token,
    checkedInAt: (options.now ?? new Date()).toISOString(),
  };

  storage.setItem(CHECKINS_KEY, JSON.stringify([...readCheckIns(storage), checkIn]));

  return {
    status: 'valid',
    checkIn,
    credential,
    message: 'Acceso permitido. Asistencia registrada.',
  };
}
