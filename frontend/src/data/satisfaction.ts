// US-09: Encuesta breve de satisfacción post-asistencia.
// Criterio: permite calificar del 1 al 5 exclusivamente a asistentes con QR
// validado en puerta. Cada asistente tiene una sola respuesta por sesión, que
// puede editar sin generar duplicados.

import { useEffect, useState } from 'react';
import type { KeyValueStorage } from './credential';
import { readCheckIns } from './checkIn';

export const SATISFACTION_KEY = 'eventovivo_satisfaction';
export const SATISFACTION_UPDATED_EVENT = 'eventovivo:satisfaction-updated';

const MAX_COMMENT_LENGTH = 280;

export type SatisfactionRating = 1 | 2 | 3 | 4 | 5;

const VALID_RATINGS: readonly SatisfactionRating[] = [1, 2, 3, 4, 5];

export interface SatisfactionResponse {
  id: string;
  sessionId: string;
  attendeeId: string;
  rating: SatisfactionRating;
  comment?: string;
  submittedAt: string;
  updatedAt?: string;
}

export type SatisfactionStatus =
  | 'created'
  | 'updated'
  | 'invalid_rating'
  | 'not_checked_in';

export interface SatisfactionInput {
  sessionId: string;
  attendeeId: string;
  rating: number;
  comment?: string;
}

export interface SatisfactionOptions {
  now?: Date;
  createId?: () => string;
}

export interface SatisfactionResult {
  success: boolean;
  status: SatisfactionStatus;
  message: string;
  response: SatisfactionResponse | null;
}

function isSatisfactionResponse(value: unknown): value is SatisfactionResponse {
  if (typeof value !== 'object' || value === null) return false;
  const item = value as Partial<SatisfactionResponse>;
  return (
    typeof item.id === 'string' &&
    typeof item.sessionId === 'string' &&
    typeof item.attendeeId === 'string' &&
    typeof item.rating === 'number' &&
    (VALID_RATINGS as readonly number[]).includes(item.rating) &&
    typeof item.submittedAt === 'string' &&
    (item.comment === undefined || typeof item.comment === 'string') &&
    (item.updatedAt === undefined || typeof item.updatedAt === 'string')
  );
}

export function readSatisfaction(storage: KeyValueStorage): SatisfactionResponse[] {
  const raw = storage.getItem(SATISFACTION_KEY);
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter(isSatisfactionResponse) : [];
  } catch {
    return [];
  }
}

function writeSatisfaction(
  storage: KeyValueStorage,
  responses: SatisfactionResponse[]
): void {
  storage.setItem(SATISFACTION_KEY, JSON.stringify(responses));
}

function createId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `sat-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function normalizeComment(comment?: string): string | undefined {
  const trimmed = comment?.trim();
  if (!trimmed) return undefined;
  return trimmed.slice(0, MAX_COMMENT_LENGTH);
}

/** Notifica a las vistas suscritas (hook `useSatisfaction`) del cambio. */
export function publishSatisfactionUpdated(): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event(SATISFACTION_UPDATED_EVENT));
  }
}

/**
 * Elegibilidad US-09: solo quien registró un QR válido en puerta (US-05) puede
 * calificar. Se exige un `CheckIn` para la misma sesión y el mismo asistente.
 */
export function isEligibleToRate(
  sessionId: string,
  attendeeId: string,
  storage: KeyValueStorage
): boolean {
  return readCheckIns(storage).some(
    (checkIn) => checkIn.sessionId === sessionId && checkIn.attendeeId === attendeeId
  );
}

export function getResponse(
  sessionId: string,
  attendeeId: string,
  storage: KeyValueStorage
): SatisfactionResponse | null {
  return (
    readSatisfaction(storage).find(
      (response) =>
        response.sessionId === sessionId && response.attendeeId === attendeeId
    ) ?? null
  );
}

/**
 * Crea o actualiza la encuesta de un asistente para una sesión.
 * - Rechaza calificaciones fuera del rango entero 1–5.
 * - Rechaza asistentes sin QR validado en puerta.
 * - Si ya existe respuesta, la actualiza conservando `id` y `submittedAt`.
 */
export function saveSatisfaction(
  input: SatisfactionInput,
  storage: KeyValueStorage,
  options: SatisfactionOptions = {}
): SatisfactionResult {
  const rating = input.rating;
  if (!Number.isInteger(rating) || !VALID_RATINGS.includes(rating as SatisfactionRating)) {
    return {
      success: false,
      status: 'invalid_rating',
      message: 'La calificación debe ser un número entero entre 1 y 5.',
      response: null,
    };
  }

  if (!isEligibleToRate(input.sessionId, input.attendeeId, storage)) {
    return {
      success: false,
      status: 'not_checked_in',
      message:
        'Solo pueden calificar los asistentes con un QR válido registrado en puerta.',
      response: null,
    };
  }

  const all = readSatisfaction(storage);
  const index = all.findIndex(
    (response) =>
      response.sessionId === input.sessionId &&
      response.attendeeId === input.attendeeId
  );
  const now = (options.now ?? new Date()).toISOString();
  const comment = normalizeComment(input.comment);

  if (index === -1) {
    const response: SatisfactionResponse = {
      id: (options.createId ?? createId)(),
      sessionId: input.sessionId,
      attendeeId: input.attendeeId,
      rating: rating as SatisfactionRating,
      comment,
      submittedAt: now,
    };
    writeSatisfaction(storage, [...all, response]);
    publishSatisfactionUpdated();
    return {
      success: true,
      status: 'created',
      message: 'Encuesta de satisfacción enviada. ¡Gracias por tu opinión!',
      response,
    };
  }

  const updated: SatisfactionResponse = {
    ...all[index],
    rating: rating as SatisfactionRating,
    comment,
    updatedAt: now,
  };
  all[index] = updated;
  writeSatisfaction(storage, all);
  publishSatisfactionUpdated();

  return {
    success: true,
    status: 'updated',
    message: 'Encuesta de satisfacción actualizada.',
    response: updated,
  };
}

/** Promedio simple de calificaciones; 0 cuando no hay respuestas. */
export function averageRating(responses: SatisfactionResponse[]): number {
  if (responses.length === 0) return 0;
  const total = responses.reduce((sum, response) => sum + response.rating, 0);
  return total / responses.length;
}

export function getSessionAverage(
  sessionId: string,
  storage: KeyValueStorage
): number {
  return averageRating(
    readSatisfaction(storage).filter((response) => response.sessionId === sessionId)
  );
}

export function getGlobalAverage(storage: KeyValueStorage): number {
  return averageRating(readSatisfaction(storage));
}

export function countResponses(storage: KeyValueStorage): number {
  return readSatisfaction(storage).length;
}

export function useSatisfaction(): SatisfactionResponse[] {
  const [responses, setResponses] = useState<SatisfactionResponse[]>(() =>
    typeof localStorage !== 'undefined' ? readSatisfaction(localStorage) : []
  );

  useEffect(() => {
    const sync = () => setResponses(readSatisfaction(localStorage));
    const handleStorage = (event: StorageEvent) => {
      if (event.key === SATISFACTION_KEY) sync();
    };

    window.addEventListener('storage', handleStorage);
    window.addEventListener(SATISFACTION_UPDATED_EVENT, sync);

    return () => {
      window.removeEventListener('storage', handleStorage);
      window.removeEventListener(SATISFACTION_UPDATED_EVENT, sync);
    };
  }, []);

  return responses;
}
