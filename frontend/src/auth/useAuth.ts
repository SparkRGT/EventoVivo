import { useEffect, useState } from 'react';
import {
  AUTH_CHANGED_EVENT,
  AUTH_SESSION_KEY,
  AUTH_USERS_KEY,
  changePassword as changePasswordInStorage,
  ensurePrincipalAdmin,
  loginUser,
  logoutUser,
  readCurrentUser,
  registerUser,
  type RegisterInput,
} from './userStorage';
import type { AuthResult, UserAccount } from './types';

export interface AuthController {
  user: UserAccount | null;
  loading: boolean;
  login: (identifier: string, password: string) => Promise<AuthResult>;
  register: (input: RegisterInput) => Promise<AuthResult>;
  logout: () => void;
  changePassword: (
    userId: string,
    currentPassword: string,
    newPassword: string
  ) => Promise<AuthResult>;
}

export function useAuth(): AuthController {
  const [user, setUser] = useState<UserAccount | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const sync = () => {
      if (active) setUser(readCurrentUser());
    };

    ensurePrincipalAdmin()
      .catch(() => undefined)
      .finally(() => {
        if (!active) return;
        sync();
        setLoading(false);
      });

    window.addEventListener(AUTH_CHANGED_EVENT, sync);
    const handleStorage = (event: StorageEvent) => {
      if (event.key === AUTH_SESSION_KEY || event.key === AUTH_USERS_KEY) sync();
    };
    window.addEventListener('storage', handleStorage);

    return () => {
      active = false;
      window.removeEventListener(AUTH_CHANGED_EVENT, sync);
      window.removeEventListener('storage', handleStorage);
    };
  }, []);

  const login = async (identifier: string, password: string): Promise<AuthResult> => {
    const result = await loginUser(identifier, password);
    if (result.success && result.user) setUser(result.user);
    return result;
  };

  const register = async (input: RegisterInput): Promise<AuthResult> => {
    const result = await registerUser(input);
    if (result.success && result.user) setUser(result.user);
    return result;
  };

  const logout = () => {
    logoutUser();
    setUser(null);
  };

  const changePassword = async (
    userId: string,
    currentPassword: string,
    newPassword: string
  ): Promise<AuthResult> =>
    changePasswordInStorage(userId, currentPassword, newPassword);

  return { user, loading, login, register, logout, changePassword };
}
