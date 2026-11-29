import { describe, it, expect } from 'vitest';
import {
  issueCredential,
  revokeCredential,
  findActiveCredential,
  generateToken,
  type KeyValueStorage,
  type ReservationRef,
} from '../src/data/credential';

function memoryStorage(): KeyValueStorage {
  const data = new Map<string, string>();
  return {
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => {
      data.set(key, value);
    },
  };
}

function reservation(overrides: Partial<ReservationRef> = {}): ReservationRef {
  return { id: 'r-001', sessionId: 'ideas', attendeeId: 'u-001', status: 'confirmada', ...overrides };
}

// ===== Ciclo 1: solo las reservas confirmadas reciben credencial =====
describe('Ciclo 1: quién recibe credencial', () => {
  it('emite una credencial con token a una reserva confirmada', () => {
    const credential = issueCredential(reservation(), memoryStorage());
    expect(credential.reservationId).toBe('r-001');
    expect(credential.token.length).toBeGreaterThan(0);
  });

  it('rechaza una reserva en espera', () => {
    expect(() => issueCredential(reservation({ status: 'en_espera' }), memoryStorage())).toThrow();
  });

  it('rechaza una reserva cancelada', () => {
    expect(() => issueCredential(reservation({ status: 'cancelada' }), memoryStorage())).toThrow();
  });
});

// ===== Ciclo 2: token individual y no predecible =====
describe('Ciclo 2: token criptográfico', () => {
  it('codifica 16 bytes (128 bits) como 22 caracteres seguros para URL', () => {
    const token = generateToken(() => new Uint8Array(16));
    expect(token).toBe('AAAAAAAAAAAAAAAAAAAAAA');
  });

  it('el token solo usa letras, números, guion y guion bajo', () => {
    const credential = issueCredential(reservation(), memoryStorage());
    expect(credential.token).toMatch(/^[A-Za-z0-9_-]{22}$/);
  });

  it('500 reservas distintas reciben 500 tokens distintos', () => {
    const storage = memoryStorage();
    const tokens = new Set<string>();
    for (let i = 0; i < 500; i += 1) {
      tokens.add(issueCredential(reservation({ id: `r-${i}`, attendeeId: `u-${i}` }), storage).token);
    }
    expect(tokens.size).toBe(500);
  });

  it('el token no contiene datos de la reserva ni del participante', () => {
    const credential = issueCredential(reservation(), memoryStorage());
    expect(credential.token.includes('r-001')).toBe(false);
    expect(credential.token.includes('u-001')).toBe(false);
  });
});

// ===== Ciclo 3: una credencial vigente por reserva, y revocable =====
describe('Ciclo 3: no duplicar y poder revocar', () => {
  it('emitir dos veces para la misma reserva devuelve el mismo token', () => {
    const storage = memoryStorage();
    const first = issueCredential(reservation(), storage);
    const second = issueCredential(reservation(), storage);
    expect(second.token).toBe(first.token);
  });

  it('la credencial emitida se puede encontrar por su token', () => {
    const storage = memoryStorage();
    const { token } = issueCredential(reservation(), storage);
    expect(findActiveCredential(token, storage)?.reservationId).toBe('r-001');
  });

  it('al revocar, el token deja de ser válido', () => {
    const storage = memoryStorage();
    const { token } = issueCredential(reservation(), storage);
    revokeCredential('r-001', storage);
    expect(findActiveCredential(token, storage)).toBeNull();
  });

  it('después de revocar, una nueva emisión genera otro token', () => {
    const storage = memoryStorage();
    const first = issueCredential(reservation(), storage);
    revokeCredential('r-001', storage);
    const second = issueCredential(reservation(), storage);
    expect(second.token === first.token).toBe(false);
  });
});
