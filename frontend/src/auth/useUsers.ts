import { useEffect, useState } from 'react';
import {
  AUTH_USERS_KEY,
  USERS_CHANGED_EVENT,
  changeUserRole,
  readUsers,
} from './userStorage';
import type { AccountRole, RoleChangeResult, UserAccount } from './types';

export interface UsersController {
  users: UserAccount[];
  setRole: (targetUserId: string, role: AccountRole) => RoleChangeResult;
}

export function useUsers(actorId: string): UsersController {
  const [users, setUsers] = useState<UserAccount[]>(() => readUsers());

  useEffect(() => {
    const sync = () => setUsers(readUsers());
    const handleStorage = (event: StorageEvent) => {
      if (event.key === AUTH_USERS_KEY) sync();
    };

    sync();
    window.addEventListener(USERS_CHANGED_EVENT, sync);
    window.addEventListener('storage', handleStorage);

    return () => {
      window.removeEventListener(USERS_CHANGED_EVENT, sync);
      window.removeEventListener('storage', handleStorage);
    };
  }, []);

  const setRole = (targetUserId: string, role: AccountRole): RoleChangeResult => {
    const result = changeUserRole(targetUserId, role, actorId);
    if (result.success) setUsers(readUsers());
    return result;
  };

  return { users, setRole };
}
