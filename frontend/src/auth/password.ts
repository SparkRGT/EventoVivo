import type { UserAccount } from './types';

export const DEFAULT_ITERATIONS = 120_000;
export const SALT_BYTES = 16;

export interface PasswordRecord {
  hash: string;
  salt: string;
  iterations: number;
}

export interface PasswordOptions {
  iterations?: number;
  salt?: Uint8Array;
}

export function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  bytes.forEach((byte) => {
    binary += String.fromCharCode(byte);
  });
  return btoa(binary);
}

export function base64ToBytes(value: string): Uint8Array<ArrayBuffer> {
  const binary = atob(value);
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index);
  }
  return bytes;
}

function copyBytes(value: Uint8Array): Uint8Array<ArrayBuffer> {
  const copy = new Uint8Array(value.byteLength);
  copy.set(value);
  return copy;
}

function encodeText(value: string): Uint8Array<ArrayBuffer> {
  return copyBytes(new TextEncoder().encode(value));
}

function constantTimeEquals(left: Uint8Array, right: Uint8Array): boolean {
  if (left.length !== right.length) return false;
  let difference = 0;
  for (let index = 0; index < left.length; index += 1) {
    difference |= left[index] ^ right[index];
  }
  return difference === 0;
}

export async function hashPassword(
  password: string,
  options: PasswordOptions = {}
): Promise<PasswordRecord> {
  const salt = options.salt
    ? copyBytes(options.salt)
    : crypto.getRandomValues(new Uint8Array(SALT_BYTES));
  const iterations = options.iterations ?? DEFAULT_ITERATIONS;
  const key = await crypto.subtle.importKey(
    'raw',
    encodeText(password),
    'PBKDF2',
    false,
    ['deriveBits']
  );
  const derived = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt,
      iterations,
      hash: 'SHA-256',
    },
    key,
    256
  );

  return {
    hash: bytesToBase64(new Uint8Array(derived)),
    salt: bytesToBase64(salt),
    iterations,
  };
}

type PasswordSource = Pick<UserAccount, 'passwordHash' | 'passwordSalt' | 'passwordIterations'>;

export async function verifyPassword(password: string, account: PasswordSource): Promise<boolean> {
  const record = await hashPassword(password, {
    salt: base64ToBytes(account.passwordSalt),
    iterations: account.passwordIterations,
  });
  const stored = base64ToBytes(account.passwordHash);
  const candidate = base64ToBytes(record.hash);
  return constantTimeEquals(stored, candidate);
}
