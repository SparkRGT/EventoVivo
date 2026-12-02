import { describe, expect, it } from 'vitest';
import {
  ACCESS_PATH,
  ADMIN_PATH,
  LOGIN_PATH,
  PARTICIPANT_PATH,
  REGISTER_PATH,
  normalizePath,
  resolveRoute,
} from './routing';

const participant = { role: 'participant' as const };
const admin = { role: 'admin' as const };

describe('route guard', () => {
  it('sends visitors without a session to login', () => {
    expect(resolveRoute(PARTICIPANT_PATH, null)).toEqual({
      area: 'login',
      redirect: LOGIN_PATH,
    });
    expect(resolveRoute(ADMIN_PATH, null)).toEqual({
      area: 'login',
      redirect: LOGIN_PATH,
    });
  });

  it('keeps login and registration public without a session', () => {
    expect(resolveRoute(LOGIN_PATH, null)).toEqual({ area: 'login' });
    expect(resolveRoute(REGISTER_PATH, null)).toEqual({ area: 'register' });
  });

  it('redirects authenticated users away from login and registration', () => {
    expect(resolveRoute(LOGIN_PATH, participant)).toEqual({
      area: 'participant',
      redirect: PARTICIPANT_PATH,
    });
    expect(resolveRoute(REGISTER_PATH, admin)).toEqual({
      area: 'admin',
      redirect: ADMIN_PATH,
    });
  });

  it('keeps each role inside its own interface', () => {
    expect(resolveRoute(PARTICIPANT_PATH, participant)).toEqual({ area: 'participant' });
    expect(resolveRoute(ADMIN_PATH, admin)).toEqual({ area: 'admin' });
    expect(resolveRoute(`${ADMIN_PATH}/agenda`, admin)).toEqual({ area: 'admin' });
  });

  it('redirects a role that asks for the other interface', () => {
    expect(resolveRoute(ADMIN_PATH, participant)).toEqual({
      area: 'participant',
      redirect: PARTICIPANT_PATH,
    });
    expect(resolveRoute(PARTICIPANT_PATH, admin)).toEqual({
      area: 'admin',
      redirect: ADMIN_PATH,
    });
  });

  it('redirects the legacy access route to login or the role home', () => {
    expect(resolveRoute(ACCESS_PATH, null)).toEqual({
      area: 'login',
      redirect: LOGIN_PATH,
    });
    expect(resolveRoute(ACCESS_PATH, participant)).toEqual({
      area: 'participant',
      redirect: PARTICIPANT_PATH,
    });
    expect(resolveRoute(ACCESS_PATH, admin)).toEqual({
      area: 'admin',
      redirect: ADMIN_PATH,
    });
  });

  it('normalizes trailing slashes and query/hash suffixes', () => {
    expect(normalizePath('')).toBe(PARTICIPANT_PATH);
    expect(normalizePath('/')).toBe(PARTICIPANT_PATH);
    expect(normalizePath('/admin/')).toBe(ADMIN_PATH);
    expect(normalizePath('/admin?tab=agenda')).toBe(ADMIN_PATH);
    expect(normalizePath('/admin#top')).toBe(ADMIN_PATH);
    expect(normalizePath('/admin//')).toBe(ADMIN_PATH);
  });

  it('treats unknown paths as participant routes', () => {
    expect(resolveRoute('/sesiones', participant)).toEqual({ area: 'participant' });
    expect(resolveRoute('/sesiones', admin)).toEqual({
      area: 'admin',
      redirect: ADMIN_PATH,
    });
  });
});
