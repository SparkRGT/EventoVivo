import { describe, expect, it } from 'vitest';
import { base64ToBytes, bytesToBase64, hashPassword, verifyPassword } from './password';

describe('password hashing', () => {
  it('round-trips base64 byte arrays', () => {
    const bytes = new Uint8Array([0, 1, 2, 127, 128, 255]);
    expect(bytesToBase64(base64ToBytes(bytesToBase64(bytes)))).toBe(bytesToBase64(bytes));
  });

  it('generates a distinct salt and verifies the password', async () => {
    const first = await hashPassword('Segura2026');
    const second = await hashPassword('Segura2026');

    expect(first.salt).not.toBe(second.salt);
    expect(first.hash).not.toBe(second.hash);
    expect(
      await verifyPassword('Segura2026', {
        passwordHash: first.hash,
        passwordSalt: first.salt,
        passwordIterations: first.iterations,
      })
    ).toBe(true);
  });

  it('rejects an incorrect password', async () => {
    const record = await hashPassword('Segura2026');
    expect(
      await verifyPassword('Incorrecta2026', {
        passwordHash: record.hash,
        passwordSalt: record.salt,
        passwordIterations: record.iterations,
      })
    ).toBe(false);
  });
});
