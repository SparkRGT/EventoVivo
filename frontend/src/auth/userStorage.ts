import { hashPassword, verifyPassword } from './password';
import {
  normalizeEmail,
  normalizeUsername,
  validateEmail,
  validatePassword,
  validateUsername,
} from './validation';
import type {
  AccountRole,
  AuthResult,
  AuthSession,
  RoleChangeResult,
  UserAccount,
} from './types';

export interface AuthStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export const AUTH_USERS_KEY = 'eventovivo_auth_users';
export const AUTH_SESSION_KEY = 'eventovivo_auth_session';
export const AUTH_CHANGED_EVENT = 'eventovivo:auth-changed';
export const USERS_CHANGED_EVENT = 'eventovivo:users-changed';

export const PRINCIPAL_ADMIN_EMAIL = 'sully.toala@uleam.edu.ec';
export const PRINCIPAL_ADMIN_USERNAME = 'sully.toala';
export const PRINCIPAL_ADMIN_PASSWORD = 'Sully#2026*';

export interface RegisterInput {
  username: string;
  email: string;
  password: string;
}

function createId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `usr-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function dispatch(name: string): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event(name));
  }
}

function isUserAccount(value: unknown): value is UserAccount {
  if (typeof value !== 'object' || value === null) return false;
  const item = value as Partial<UserAccount>;
  return (
    typeof item.id === 'string' &&
    typeof item.username === 'string' &&
    typeof item.email === 'string' &&
    typeof item.passwordHash === 'string' &&
    typeof item.passwordSalt === 'string' &&
    typeof item.passwordIterations === 'number' &&
    (item.role === 'participant' || item.role === 'admin') &&
    typeof item.createdAt === 'string'
  );
}

export function readUsers(storage: AuthStorage = localStorage): UserAccount[] {
  try {
    const raw = storage.getItem(AUTH_USERS_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter(isUserAccount) : [];
  } catch {
    return [];
  }
}

function persistUsers(users: UserAccount[], storage: AuthStorage): void {
  storage.setItem(AUTH_USERS_KEY, JSON.stringify(users));
}

export function readSession(storage: AuthStorage = localStorage): AuthSession | null {
  try {
    const raw = storage.getItem(AUTH_SESSION_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== 'object' || parsed === null) return null;
    const session = parsed as Partial<AuthSession>;
    if (typeof session.userId !== 'string' || typeof session.startedAt !== 'string') return null;
    return { userId: session.userId, startedAt: session.startedAt };
  } catch {
    return null;
  }
}

function persistSession(userId: string, storage: AuthStorage): void {
  const session: AuthSession = { userId, startedAt: new Date().toISOString() };
  storage.setItem(AUTH_SESSION_KEY, JSON.stringify(session));
  dispatch(AUTH_CHANGED_EVENT);
}

export function clearSession(storage: AuthStorage = localStorage): void {
  storage.removeItem(AUTH_SESSION_KEY);
  dispatch(AUTH_CHANGED_EVENT);
}

export function readCurrentUser(storage: AuthStorage = localStorage): UserAccount | null {
  const session = readSession(storage);
  if (!session) return null;
  const user = readUsers(storage).find((item) => item.id === session.userId) ?? null;
  if (!user) {
    storage.removeItem(AUTH_SESSION_KEY);
    return null;
  }
  return user;
}

export async function ensurePrincipalAdmin(storage: AuthStorage = localStorage): Promise<boolean> {
  const users = readUsers(storage);
  const index = users.findIndex(
    (user) => normalizeEmail(user.email) === normalizeEmail(PRINCIPAL_ADMIN_EMAIL)
  );

  if (index === -1) {
    const record = await hashPassword(PRINCIPAL_ADMIN_PASSWORD);
    const principal: UserAccount = {
      id: createId(),
      username: PRINCIPAL_ADMIN_USERNAME,
      email: normalizeEmail(PRINCIPAL_ADMIN_EMAIL),
      passwordHash: record.hash,
      passwordSalt: record.salt,
      passwordIterations: record.iterations,
      role: 'admin',
      isPrincipal: true,
      createdAt: new Date().toISOString(),
    };
    persistUsers([...users, principal], storage);
    dispatch(USERS_CHANGED_EVENT);
    return true;
  }

  const principal = users[index];
  if (principal.role === 'admin' && principal.isPrincipal) return true;

  users[index] = { ...principal, role: 'admin', isPrincipal: true };
  persistUsers(users, storage);
  dispatch(USERS_CHANGED_EVENT);
  dispatch(AUTH_CHANGED_EVENT);
  return true;
}

export async function registerUser(
  input: RegisterInput,
  storage: AuthStorage = localStorage
): Promise<AuthResult> {
  const usernameCheck = validateUsername(input.username);
  if (!usernameCheck.ok) return { success: false, code: usernameCheck.code, message: usernameCheck.message };

  const emailCheck = validateEmail(input.email);
  if (!emailCheck.ok) return { success: false, code: emailCheck.code, message: emailCheck.message };

  const passwordCheck = validatePassword(input.password);
  if (!passwordCheck.ok) {
    return { success: false, code: passwordCheck.code, message: passwordCheck.message };
  }

  const username = normalizeUsername(input.username);
  const email = normalizeEmail(input.email);
  const users = readUsers(storage);

  if (users.some((user) => normalizeUsername(user.username) === username)) {
    return {
      success: false,
      code: 'DUPLICATE_USERNAME',
      message: 'Ese usuario ya está registrado.',
    };
  }

  if (users.some((user) => normalizeEmail(user.email) === email)) {
    return {
      success: false,
      code: 'DUPLICATE_EMAIL',
      message: 'Ese correo ya está registrado.',
    };
  }

  const record = await hashPassword(input.password);
  const user: UserAccount = {
    id: createId(),
    username: input.username.trim(),
    email,
    passwordHash: record.hash,
    passwordSalt: record.salt,
    passwordIterations: record.iterations,
    role: 'participant',
    isPrincipal: false,
    createdAt: new Date().toISOString(),
  };

  persistUsers([...users, user], storage);
  persistSession(user.id, storage);
  dispatch(USERS_CHANGED_EVENT);

  return {
    success: true,
    code: 'OK',
    message: 'Cuenta creada. Ya puedes usar el portal del participante.',
    user,
  };
}

export async function loginUser(
  identifier: string,
  password: string,
  storage: AuthStorage = localStorage
): Promise<AuthResult> {
  const normalized = identifier.trim().toLowerCase();
  const user = readUsers(storage).find(
    (item) =>
      normalizeUsername(item.username) === normalized || normalizeEmail(item.email) === normalized
  );

  if (!user || !(await verifyPassword(password, user))) {
    return {
      success: false,
      code: 'INVALID_CREDENTIALS',
      message: 'Usuario o contraseña incorrectos.',
    };
  }

  persistSession(user.id, storage);
  return {
    success: true,
    code: 'OK',
    message: `Bienvenido, ${user.username}.`,
    user,
  };
}

export function logoutUser(storage: AuthStorage = localStorage): void {
  clearSession(storage);
}

export async function changePassword(
  userId: string,
  currentPassword: string,
  newPassword: string,
  storage: AuthStorage = localStorage
): Promise<AuthResult> {
  const users = readUsers(storage);
  const index = users.findIndex((user) => user.id === userId);
  if (index === -1) {
    return { success: false, code: 'NOT_FOUND', message: 'No se encontró la cuenta.' };
  }

  const user = users[index];
  if (!(await verifyPassword(currentPassword, user))) {
    return {
      success: false,
      code: 'INVALID_CREDENTIALS',
      message: 'La contraseña actual no es correcta.',
    };
  }

  const passwordCheck = validatePassword(newPassword);
  if (!passwordCheck.ok) {
    return { success: false, code: passwordCheck.code, message: passwordCheck.message };
  }

  const record = await hashPassword(newPassword);
  users[index] = {
    ...user,
    passwordHash: record.hash,
    passwordSalt: record.salt,
    passwordIterations: record.iterations,
  };
  persistUsers(users, storage);
  dispatch(USERS_CHANGED_EVENT);

  return { success: true, code: 'OK', message: 'Contraseña actualizada.' };
}

export function changeUserRole(
  targetUserId: string,
  role: AccountRole,
  actorUserId: string,
  storage: AuthStorage = localStorage
): RoleChangeResult {
  const users = readUsers(storage);
  const actor = users.find((user) => user.id === actorUserId);
  if (!actor || actor.role !== 'admin') {
    return { success: false, code: 'FORBIDDEN', message: 'Solo un administrador puede cambiar roles.' };
  }

  const index = users.findIndex((user) => user.id === targetUserId);
  if (index === -1) {
    return { success: false, code: 'NOT_FOUND', message: 'No se encontró el usuario.' };
  }

  const target = users[index];
  if (target.isPrincipal && role !== 'admin') {
    return {
      success: false,
      code: 'PROTECTED',
      message: 'El administrador principal no puede perder el rol.',
    };
  }

  if (target.id === actor.id) {
    return { success: false, code: 'FORBIDDEN', message: 'No puedes cambiar tu propio rol.' };
  }

  if (target.role === role) {
    return { success: true, code: 'OK', message: 'El usuario ya tenía ese rol.' };
  }

  users[index] = { ...target, role };
  persistUsers(users, storage);
  dispatch(USERS_CHANGED_EVENT);
  if (readSession(storage)?.userId === target.id) dispatch(AUTH_CHANGED_EVENT);

  return {
    success: true,
    code: 'OK',
    message:
      role === 'admin'
        ? `${target.username} ahora es administrador.`
        : `${target.username} ahora es participante.`,
  };
}
