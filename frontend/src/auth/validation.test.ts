import { describe, expect, it } from 'vitest';
import {
  ALLOWED_EMAIL_DOMAINS,
  normalizeEmail,
  normalizeUsername,
  validateEmail,
  validatePassword,
  validateUsername,
} from './validation';

describe('auth validation', () => {
  it('normalizes usernames and emails', () => {
    expect(normalizeUsername('  Sully.Toala ')).toBe('sully.toala');
    expect(normalizeEmail('  USER@GMAIL.COM ')).toBe('user@gmail.com');
  });

  it('accepts the configured email domains', () => {
    for (const domain of ALLOWED_EMAIL_DOMAINS) {
      expect(validateEmail(`persona@${domain}`).ok).toBe(true);
    }
  });

  it('rejects invalid email formats and unlisted domains', () => {
    expect(validateEmail('sin-arroba').code).toBe('INVALID_INPUT');
    expect(validateEmail('persona@example.com').code).toBe('INVALID_EMAIL_DOMAIN');
  });

  it('enforces username rules', () => {
    expect(validateUsername('ab').ok).toBe(false);
    expect(validateUsername('usuario con espacios').ok).toBe(false);
    expect(validateUsername('sully.toala').ok).toBe(true);
  });

  it('requires a password with letters, numbers and eight characters', () => {
    expect(validatePassword('12345678').code).toBe('WEAK_PASSWORD');
    expect(validatePassword('abcdefgh').code).toBe('WEAK_PASSWORD');
    expect(validatePassword('Segura2026').ok).toBe(true);
  });
});
