import { describe, it, expect } from 'vitest';
import type { KeyValueStorage } from './credential';
import { issueCredential } from './credential';
import { validateCheckIn } from './checkIn';
import {
  averageRating,
  countResponses,
  getGlobalAverage,
  getResponse,
  getSessionAverage,
  isEligibleToRate,
  readSatisfaction,
  saveSatisfaction,
} from './satisfaction';

function createStorage(): KeyValueStorage {
  const data = new Map<string, string>();
  return {
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => {
      data.set(key, value);
    },
  };
}

function checkInAttendee(
  storage: KeyValueStorage,
  reservationId: string,
  sessionId: string,
  attendeeId: string,
  fill = 1
) {
  const credential = issueCredential(
    { id: reservationId, sessionId, attendeeId, status: 'confirmada' },
    storage,
    { source: () => new Uint8Array(16).fill(fill) }
  );
  return validateCheckIn(credential.token, storage);
}

const AT = new Date('2026-12-01T10:00:00.000Z');
const LATER = new Date('2026-12-01T11:00:00.000Z');

describe('US-09: encuesta de satisfacción post-asistencia', () => {
  it('rechaza calificaciones fuera del rango entero 1-5', () => {
    const storage = createStorage();
    checkInAttendee(storage, 'res-1', 'ses-1', 'att-1');

    for (const rating of [0, 6, -1, 2.5, Number.NaN]) {
      const result = saveSatisfaction(
        { sessionId: 'ses-1', attendeeId: 'att-1', rating },
        storage
      );
      expect(result.success).toBe(false);
      expect(result.status).toBe('invalid_rating');
      expect(result.response).toBeNull();
    }

    expect(readSatisfaction(storage)).toHaveLength(0);
  });

  it('rechaza a quien no tiene QR validado en puerta', () => {
    const storage = createStorage();

    const result = saveSatisfaction(
      { sessionId: 'ses-1', attendeeId: 'att-1', rating: 5 },
      storage
    );

    expect(result.success).toBe(false);
    expect(result.status).toBe('not_checked_in');
    expect(readSatisfaction(storage)).toHaveLength(0);
  });

  it('registra una encuesta válida con comentario opcional', () => {
    const storage = createStorage();
    checkInAttendee(storage, 'res-1', 'ses-1', 'att-1');

    const result = saveSatisfaction(
      {
        sessionId: 'ses-1',
        attendeeId: 'att-1',
        rating: 5,
        comment: '  Excelente taller  ',
      },
      storage,
      { now: AT, createId: () => 'sat-1' }
    );

    expect(result.success).toBe(true);
    expect(result.status).toBe('created');
    expect(result.response).toMatchObject({
      id: 'sat-1',
      sessionId: 'ses-1',
      attendeeId: 'att-1',
      rating: 5,
      comment: 'Excelente taller',
      submittedAt: AT.toISOString(),
    });
    expect(readSatisfaction(storage)).toHaveLength(1);
  });

  it('permite editar la encuesta sin duplicarla y conserva el envío original', () => {
    const storage = createStorage();
    checkInAttendee(storage, 'res-1', 'ses-1', 'att-1');

    const first = saveSatisfaction(
      { sessionId: 'ses-1', attendeeId: 'att-1', rating: 4, comment: 'Bien' },
      storage,
      { now: AT, createId: () => 'sat-1' }
    );

    const updated = saveSatisfaction(
      { sessionId: 'ses-1', attendeeId: 'att-1', rating: 2, comment: 'Puede mejorar' },
      storage,
      { now: LATER, createId: () => 'sat-2' }
    );

    expect(updated.status).toBe('updated');
    expect(readSatisfaction(storage)).toHaveLength(1);

    const stored = getResponse('ses-1', 'att-1', storage);
    expect(stored?.id).toBe('sat-1');
    expect(stored?.rating).toBe(2);
    expect(stored?.comment).toBe('Puede mejorar');
    expect(stored?.submittedAt).toBe(first.response?.submittedAt);
    expect(stored?.updatedAt).toBe(LATER.toISOString());
  });

  it('permite al mismo asistente calificar sesiones distintas', () => {
    const storage = createStorage();
    checkInAttendee(storage, 'res-1', 'ses-1', 'att-1', 1);
    checkInAttendee(storage, 'res-2', 'ses-2', 'att-1', 2);

    expect(
      saveSatisfaction({ sessionId: 'ses-1', attendeeId: 'att-1', rating: 5 }, storage)
        .success
    ).toBe(true);
    expect(
      saveSatisfaction({ sessionId: 'ses-2', attendeeId: 'att-1', rating: 3 }, storage)
        .success
    ).toBe(true);

    expect(readSatisfaction(storage)).toHaveLength(2);
  });

  it('calcula promedio global y por sesión', () => {
    const storage = createStorage();
    checkInAttendee(storage, 'res-1', 'ses-1', 'att-1', 1);
    checkInAttendee(storage, 'res-2', 'ses-1', 'att-2', 2);
    checkInAttendee(storage, 'res-3', 'ses-2', 'att-1', 3);

    saveSatisfaction({ sessionId: 'ses-1', attendeeId: 'att-1', rating: 5 }, storage);
    saveSatisfaction({ sessionId: 'ses-1', attendeeId: 'att-2', rating: 3 }, storage);
    saveSatisfaction({ sessionId: 'ses-2', attendeeId: 'att-1', rating: 4 }, storage);

    expect(getSessionAverage('ses-1', storage)).toBe(4);
    expect(getGlobalAverage(storage)).toBeCloseTo(4, 5);
    expect(countResponses(storage)).toBe(3);
    expect(averageRating([])).toBe(0);
    expect(getSessionAverage('ses-x', storage)).toBe(0);
  });

  it('normaliza el comentario vacío a ausente y recorta la longitud', () => {
    const storage = createStorage();
    checkInAttendee(storage, 'res-1', 'ses-1', 'att-1', 1);
    checkInAttendee(storage, 'res-2', 'ses-2', 'att-2', 2);

    saveSatisfaction(
      { sessionId: 'ses-1', attendeeId: 'att-1', rating: 3, comment: '   ' },
      storage
    );
    expect(getResponse('ses-1', 'att-1', storage)?.comment).toBeUndefined();

    saveSatisfaction(
      { sessionId: 'ses-2', attendeeId: 'att-2', rating: 4, comment: 'x'.repeat(400) },
      storage
    );
    expect(getResponse('ses-2', 'att-2', storage)?.comment).toHaveLength(280);
  });

  it('expone la elegibilidad según el check-in de puerta', () => {
    const storage = createStorage();
    checkInAttendee(storage, 'res-1', 'ses-1', 'att-1');

    expect(isEligibleToRate('ses-1', 'att-1', storage)).toBe(true);
    expect(isEligibleToRate('ses-1', 'att-2', storage)).toBe(false);
    expect(isEligibleToRate('ses-2', 'att-1', storage)).toBe(false);
  });
});
