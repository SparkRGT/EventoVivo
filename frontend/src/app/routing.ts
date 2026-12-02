import type { UserAccount } from '../auth/types';

export const PARTICIPANT_PATH = '/';
export const ADMIN_PATH = '/admin';
export const LOGIN_PATH = '/login';
export const REGISTER_PATH = '/registro';
export const ACCESS_PATH = '/acceso';

export type RouteArea = 'login' | 'register' | 'participant' | 'admin';

export interface RouteResolution {
  area: RouteArea;
  redirect?: string;
}

export function normalizePath(pathname: string): string {
  if (!pathname) return PARTICIPANT_PATH;
  const withoutQuery = pathname.split('?')[0]?.split('#')[0] ?? pathname;
  if (withoutQuery.length > 1 && withoutQuery.endsWith('/')) {
    return withoutQuery.replace(/\/+$/, '') || PARTICIPANT_PATH;
  }
  return withoutQuery || PARTICIPANT_PATH;
}

export function isAdminPath(pathname: string): boolean {
  const path = normalizePath(pathname);
  return path === ADMIN_PATH || path.startsWith(`${ADMIN_PATH}/`);
}

type SessionUser = Pick<UserAccount, 'role'> | null;

function homeFor(user: SessionUser): string {
  return user?.role === 'admin' ? ADMIN_PATH : PARTICIPANT_PATH;
}

/**
 * Resolución pura de la guarda de rutas.
 * - Sin sesión: solo login y registro son públicos; el resto redirige a login.
 * - Con sesión: login/registro redirigen a la interfaz del rol.
 * - Cada rol solo puede entrar a su propia interfaz.
 */
export function resolveRoute(pathname: string, user: SessionUser): RouteResolution {
  const path = normalizePath(pathname);

  if (path === ACCESS_PATH) {
    return user
      ? { area: user.role === 'admin' ? 'admin' : 'participant', redirect: homeFor(user) }
      : { area: 'login', redirect: LOGIN_PATH };
  }

  if (path === LOGIN_PATH) {
    return user
      ? { area: user.role === 'admin' ? 'admin' : 'participant', redirect: homeFor(user) }
      : { area: 'login' };
  }

  if (path === REGISTER_PATH) {
    return user
      ? { area: user.role === 'admin' ? 'admin' : 'participant', redirect: homeFor(user) }
      : { area: 'register' };
  }

  if (!user) {
    return { area: 'login', redirect: LOGIN_PATH };
  }

  if (isAdminPath(path)) {
    return user.role === 'admin'
      ? { area: 'admin' }
      : { area: 'participant', redirect: PARTICIPANT_PATH };
  }

  return user.role === 'participant'
    ? { area: 'participant' }
    : { area: 'admin', redirect: ADMIN_PATH };
}
