import { describe, it, expect } from 'vitest';
import type { KeyValueStorage } from './credential';
import {
  issueCredential,
  reinstateCredential,
  revokeCredential,
  revokeCredentialByAttendee,
  seedCredentialsFromAttendees,
} from './credential';
import { readCheckIns, validateCheckIn } from './checkIn';

function createStorage(): KeyValueStorage {
  const data = new Map<string, string>();
  return {
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => {
      data.set(key, value);
    },
  };
}

function seededCredential(
  storage: KeyValueStorage,
  reservationId: string,
  sessionId: string,
  attendeeId: string,
  fill: number
) {
  return issueCredential(
    { id: reservationId, sessionId, attendeeId, status: 'confirmada' },
    storage,
    { source: () => new Uint8Array(16).fill(fill) }
  );
}

describe('US-05: validación QR única e idempotente', () => {
  it('registra la asistencia en el primer escaneo', () => {
    const storage = createStorage();
    const credential = seededCredential(storage, 'res-1', 'ses-1', 'att-1', 1);

    const result = validateCheckIn(credential.token, storage);

    expect(result.status).toBe('valid');
    expect(result.checkIn?.attendeeId).toBe('att-1');
    expect(readCheckIns(storage)).toHaveLength(1);
  });

  it('rechaza una lectura duplicada sin volver a registrar', () => {
    const storage = createStorage();
    const credential = seededCredential(storage, 'res-1', 'ses-1', 'att-1', 1);

    validateCheckIn(credential.token, storage);
    const duplicate = validateCheckIn(credential.token, storage);

    expect(duplicate.status).toBe('already_checked_in');
    expect(duplicate.checkIn?.attendeeId).toBe('att-1');
    expect(readCheckIns(storage)).toHaveLength(1);
  });

  it('resuelve dos escaneos rápidos en un único registro (idempotencia)', () => {
    const storage = createStorage();
    const credential = seededCredential(storage, 'res-1', 'ses-1', 'att-1', 1);

    const first = validateCheckIn(credential.token, storage);
    const second = validateCheckIn(credential.token, storage);

    expect(first.status).toBe('valid');
    expect(second.status).toBe('already_checked_in');
    expect(readCheckIns(storage)).toHaveLength(1);
  });

  it('rechaza un token falsificado o desconocido', () => {
    const storage = createStorage();
    seededCredential(storage, 'res-1', 'ses-1', 'att-1', 1);

    const result = validateCheckIn('FORGED-TOKEN-ERR403', storage);

    expect(result.status).toBe('invalid_token');
    expect(readCheckIns(storage)).toHaveLength(0);
  });

  it('rechaza una credencial revocada', () => {
    const storage = createStorage();
    const credential = seededCredential(storage, 'res-1', 'ses-1', 'att-1', 1);
    revokeCredential('res-1', storage);

    const result = validateCheckIn(credential.token, storage);

    expect(result.status).toBe('invalid_token');
    expect(readCheckIns(storage)).toHaveLength(0);
  });

  it('permite al mismo asistente entrar a sesiones distintas', () => {
    const storage = createStorage();
    const first = seededCredential(storage, 'res-1', 'ses-1', 'att-1', 1);
    const second = seededCredential(storage, 'res-2', 'ses-2', 'att-1', 2);

    expect(validateCheckIn(first.token, storage).status).toBe('valid');
    expect(validateCheckIn(second.token, storage).status).toBe('valid');
    expect(readCheckIns(storage)).toHaveLength(2);
  });

  it('aplica la clave compuesta (sesión, asistente) ante tokens distintos', () => {
    const storage = createStorage();
    const first = seededCredential(storage, 'res-1', 'ses-1', 'att-1', 1);
    const second = seededCredential(storage, 'res-2', 'ses-1', 'att-1', 2);

    expect(validateCheckIn(first.token, storage).status).toBe('valid');
    expect(validateCheckIn(second.token, storage).status).toBe('already_checked_in');
    expect(readCheckIns(storage)).toHaveLength(1);
  });
});

describe('Puente US-04 → US-05', () => {
  it('siembra credenciales de asistentes confirmados y permite el check-in', () => {
    const storage = createStorage();

    const created = seedCredentialsFromAttendees(
      [{ id: 'att-1', sessionId: 'ses-1', token: 'EV-DEMO-1', status: 'confirmado' }],
      storage
    );

    expect(created).toHaveLength(1);
    expect(validateCheckIn('EV-DEMO-1', storage).status).toBe('valid');
  });

  it('revoca y reinstaura la credencial de un asistente', () => {
    const storage = createStorage();
    seedCredentialsFromAttendees(
      [{ id: 'att-1', sessionId: 'ses-1', token: 'EV-DEMO-1', status: 'confirmado' }],
      storage
    );

    revokeCredentialByAttendee('att-1', 'ses-1', storage);
    expect(validateCheckIn('EV-DEMO-1', storage).status).toBe('invalid_token');

    reinstateCredential('att-1', storage);
    expect(validateCheckIn('EV-DEMO-1', storage).status).toBe('valid');
  });
});
