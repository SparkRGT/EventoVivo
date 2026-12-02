import type { AuthResultCode } from './types';

export const ALLOWED_EMAIL_DOMAINS = [
  'hotmail.com',
  'outlook.com',
  'gmail.com',
  'uleam.edu.ec',
] as const;

export interface ValidationResult {
  ok: boolean;
  code: AuthResultCode;
  message: string;
}

export function normalizeUsername(value: string): string {
  return value.trim().toLowerCase();
}

export function normalizeEmail(value: string): string {
  return value.trim().toLowerCase();
}

export function validateUsername(value: string): ValidationResult {
  const username = value.trim();
  if (!/^[A-Za-z0-9._-]{3,24}$/.test(username)) {
    return {
      ok: false,
      code: 'INVALID_INPUT',
      message: 'El usuario debe tener entre 3 y 24 caracteres (letras, números, punto, guion o guion bajo).',
    };
  }
  return { ok: true, code: 'OK', message: '' };
}

export function validateEmail(value: string): ValidationResult {
  const email = normalizeEmail(value);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return {
      ok: false,
      code: 'INVALID_INPUT',
      message: 'Escribe un correo electrónico válido.',
    };
  }

  const domain = email.split('@')[1] ?? '';
  if (!ALLOWED_EMAIL_DOMAINS.includes(domain as (typeof ALLOWED_EMAIL_DOMAINS)[number])) {
    return {
      ok: false,
      code: 'INVALID_EMAIL_DOMAIN',
      message: 'Dominio no permitido. Usa Gmail, Hotmail, Outlook o uleam.edu.ec.',
    };
  }

  return { ok: true, code: 'OK', message: '' };
}

export function validatePassword(value: string): ValidationResult {
  if (value.length < 8 || !/[A-Za-z]/.test(value) || !/\d/.test(value)) {
    return {
      ok: false,
      code: 'WEAK_PASSWORD',
      message: 'La contraseña debe tener al menos 8 caracteres, una letra y un número.',
    };
  }
  return { ok: true, code: 'OK', message: '' };
}
