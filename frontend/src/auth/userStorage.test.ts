import { beforeEach, describe, expect, it } from 'vitest';
import type { AuthStorage } from './userStorage';
import {
  AUTH_SESSION_KEY,
  PRINCIPAL_ADMIN_EMAIL,
  PRINCIPAL_ADMIN_PASSWORD,
  PRINCIPAL_ADMIN_USERNAME,
  changePassword,
  changeUserRole,
  ensurePrincipalAdmin,
  loginUser,
  logoutUser,
  readCurrentUser,
  readUsers,
  registerUser,
} from './userStorage';

class MemoryStorage implements AuthStorage {
  private values = new Map<string, string>();

  getItem(key: string): string | null {
    return this.values.get(key) ?? null;
  }

  setItem(key: string, value: string): void {
    this.values.set(key, value);
  }

  removeItem(key: string): void {
    this.values.delete(key);
  }
}

let storage: MemoryStorage;

beforeEach(() => {
  storage = new MemoryStorage();
});

async function seedPrincipal() {
  await ensurePrincipalAdmin(storage);
  return readUsers(storage).find((user) => user.email === PRINCIPAL_ADMIN_EMAIL)!;
}

describe('auth user storage', () => {
  it('seeds the principal administrator idempotently', async () => {
    await ensurePrincipalAdmin(storage);
    await ensurePrincipalAdmin(storage);

    const users = readUsers(storage);
    expect(users).toHaveLength(1);
    expect(users[0]).toMatchObject({
      username: PRINCIPAL_ADMIN_USERNAME,
      email: PRINCIPAL_ADMIN_EMAIL,
      role: 'admin',
      isPrincipal: true,
    });
    expect(readCurrentUser(storage)).toBeNull();
  });

  it('logs in the principal by username or email', async () => {
    await seedPrincipal();

    const byUsername = await loginUser(PRINCIPAL_ADMIN_USERNAME, PRINCIPAL_ADMIN_PASSWORD, storage);
    expect(byUsername.success).toBe(true);
    expect(readCurrentUser(storage)?.email).toBe(PRINCIPAL_ADMIN_EMAIL);

    logoutUser(storage);
    expect(storage.getItem(AUTH_SESSION_KEY)).toBeNull();

    const byEmail = await loginUser(PRINCIPAL_ADMIN_EMAIL.toUpperCase(), PRINCIPAL_ADMIN_PASSWORD, storage);
    expect(byEmail.success).toBe(true);
  });

  it('rejects incorrect credentials', async () => {
    await seedPrincipal();
    const result = await loginUser(PRINCIPAL_ADMIN_USERNAME, 'Incorrecta2026', storage);
    expect(result).toMatchObject({ success: false, code: 'INVALID_CREDENTIALS' });
  });

  it('registers a participant and starts a session automatically', async () => {
    const result = await registerUser(
      { username: 'Ana.Perez', email: 'ana@gmail.com', password: 'Segura2026' },
      storage
    );

    expect(result.success).toBe(true);
    expect(result.user?.role).toBe('participant');
    expect(readCurrentUser(storage)?.username).toBe('Ana.Perez');
    expect(readCurrentUser(storage)?.email).toBe('ana@gmail.com');
  });

  it('rejects duplicate accounts and invalid domains', async () => {
    await registerUser(
      { username: 'ana', email: 'ana@gmail.com', password: 'Segura2026' },
      storage
    );

    const duplicateUsername = await registerUser(
      { username: 'ANA', email: 'otra@gmail.com', password: 'Segura2026' },
      storage
    );
    expect(duplicateUsername.code).toBe('DUPLICATE_USERNAME');

    const duplicateEmail = await registerUser(
      { username: 'otra', email: 'ANA@GMAIL.COM', password: 'Segura2026' },
      storage
    );
    expect(duplicateEmail.code).toBe('DUPLICATE_EMAIL');

    const invalidDomain = await registerUser(
      { username: 'otra', email: 'otra@example.com', password: 'Segura2026' },
      storage
    );
    expect(invalidDomain.code).toBe('INVALID_EMAIL_DOMAIN');
  });

  it('changes a password only when the current one is correct', async () => {
    const result = await registerUser(
      { username: 'ana', email: 'ana@gmail.com', password: 'Segura2026' },
      storage
    );
    const userId = result.user!.id;

    const wrongCurrent = await changePassword(userId, 'Incorrecta2026', 'Nueva2026', storage);
    expect(wrongCurrent.code).toBe('INVALID_CREDENTIALS');

    const weak = await changePassword(userId, 'Segura2026', 'sololetras', storage);
    expect(weak.code).toBe('WEAK_PASSWORD');

    const changed = await changePassword(userId, 'Segura2026', 'Nueva2026', storage);
    expect(changed.success).toBe(true);

    expect((await loginUser('ana', 'Segura2026', storage)).success).toBe(false);
    expect((await loginUser('ana', 'Nueva2026', storage)).success).toBe(true);
  });

  it('lets an admin grant and revoke roles with principal protections', async () => {
    const principal = await seedPrincipal();
    const target = await registerUser(
      { username: 'gestor', email: 'gestor@uleam.edu.ec', password: 'Segura2026' },
      storage
    );
    const targetId = target.user!.id;

    const granted = changeUserRole(targetId, 'admin', principal.id, storage);
    expect(granted.success).toBe(true);
    expect(readUsers(storage).find((user) => user.id === targetId)?.role).toBe('admin');

    const selfAdminChange = changeUserRole(targetId, 'participant', targetId, storage);
    expect(selfAdminChange.code).toBe('FORBIDDEN');

    const selfChange = changeUserRole(principal.id, 'participant', principal.id, storage);
    expect(selfChange.code).toBe('PROTECTED');

    const protectedPrincipal = changeUserRole(principal.id, 'participant', targetId, storage);
    expect(protectedPrincipal.code).toBe('PROTECTED');

    const another = await registerUser(
      { username: 'otro', email: 'otro@outlook.com', password: 'Segura2026' },
      storage
    );
    const revoked = changeUserRole(another.user!.id, 'participant', targetId, storage);
    expect(revoked.success).toBe(true);

    const forbiddenActor = changeUserRole(another.user!.id, 'admin', another.user!.id, storage);
    expect(forbiddenActor.code).toBe('FORBIDDEN');
  });
});
