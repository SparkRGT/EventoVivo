// US-04: Emitir credencial QR o código único por inscripción.
// Criterio: genera un token criptográfico individual, no predecible, solo para
// participantes con reserva confirmada.

export type ReservationStatus = 'confirmada' | 'en_espera' | 'cancelada';

export interface ReservationRef {
  id: string;
  sessionId: string;
  attendeeId: string;
  status: ReservationStatus;
}

export interface Credential {
  reservationId: string;
  sessionId: string;
  attendeeId: string;
  token: string;
  issuedAt: string;
  revokedAt: string | null;
}

/** Lo mínimo que usamos de localStorage; permite probar con un almacenamiento falso. */
export interface KeyValueStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export const CREDENTIALS_KEY = 'eventovivo_credentials';

/** 16 bytes = 128 bits de aleatoriedad. */
const TOKEN_BYTES = 16;
const MAX_ATTEMPTS = 5;

export type RandomSource = (length: number) => Uint8Array;

/** Bytes aleatorios del generador criptográfico del navegador (no Math.random). */
export const cryptoRandomBytes: RandomSource = (length) => {
  const bytes = new Uint8Array(length);
  crypto.getRandomValues(bytes);
  return bytes;
};

/** Texto seguro para URLs y códigos QR (letras, números, guion y guion bajo). */
export function encodeBase64Url(bytes: Uint8Array): string {
  let binary = '';
  bytes.forEach((b) => {
    binary += String.fromCharCode(b);
  });
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export function generateToken(source: RandomSource = cryptoRandomBytes): string {
  return encodeBase64Url(source(TOKEN_BYTES));
}

function readAll(storage: KeyValueStorage): Credential[] {
  const raw = storage.getItem(CREDENTIALS_KEY);
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as Credential[]) : [];
  } catch {
    return [];
  }
}

function writeAll(storage: KeyValueStorage, credentials: Credential[]): void {
  storage.setItem(CREDENTIALS_KEY, JSON.stringify(credentials));
}

export interface IssueOptions {
  now?: Date;
  source?: RandomSource;
}

/**
 * Emite la credencial de una reserva confirmada.
 * Si la reserva ya tiene una credencial vigente, devuelve esa misma (no duplica).
 */
export function issueCredential(
  reservation: ReservationRef,
  storage: KeyValueStorage,
  options: IssueOptions = {},
): Credential {
  if (reservation.status !== 'confirmada') {
    throw new Error('Solo las reservas confirmadas reciben credencial');
  }

  const all = readAll(storage);
  const active = all.find((c) => c.reservationId === reservation.id && c.revokedAt === null);
  if (active) return active;

  let token = '';
  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt += 1) {
    const candidate = generateToken(options.source);
    if (!all.some((c) => c.token === candidate)) {
      token = candidate;
      break;
    }
  }
  if (!token) throw new Error('No se pudo generar un token único');

  const credential: Credential = {
    reservationId: reservation.id,
    sessionId: reservation.sessionId,
    attendeeId: reservation.attendeeId,
    token,
    issuedAt: (options.now ?? new Date()).toISOString(),
    revokedAt: null,
  };
  writeAll(storage, [...all, credential]);
  return credential;
}

/** Revoca la credencial vigente de una reserva (por ejemplo, al cancelarla: US-03). */
export function revokeCredential(
  reservationId: string,
  storage: KeyValueStorage,
  now: Date = new Date(),
): Credential | null {
  const all = readAll(storage);
  const index = all.findIndex((c) => c.reservationId === reservationId && c.revokedAt === null);
  if (index === -1) return null;
  const revoked: Credential = { ...all[index], revokedAt: now.toISOString() };
  all[index] = revoked;
  writeAll(storage, all);
  return revoked;
}

/** Busca una credencial vigente por su token (la usará la validación de ingreso, US-05). */
export function findActiveCredential(token: string, storage: KeyValueStorage): Credential | null {
  return readAll(storage).find((c) => c.token === token && c.revokedAt === null) ?? null;
}
