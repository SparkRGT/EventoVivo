export type AccountRole = 'participant' | 'admin';

export interface UserAccount {
  id: string;
  username: string;
  email: string;
  passwordHash: string;
  passwordSalt: string;
  passwordIterations: number;
  role: AccountRole;
  isPrincipal: boolean;
  createdAt: string;
}

export interface AuthSession {
  userId: string;
  startedAt: string;
}

export type AuthResultCode =
  | 'OK'
  | 'INVALID_INPUT'
  | 'INVALID_EMAIL_DOMAIN'
  | 'WEAK_PASSWORD'
  | 'DUPLICATE_USERNAME'
  | 'DUPLICATE_EMAIL'
  | 'INVALID_CREDENTIALS'
  | 'NOT_FOUND'
  | 'FORBIDDEN'
  | 'PROTECTED'
  | 'ERROR';

export interface AuthResult {
  success: boolean;
  code: AuthResultCode;
  message: string;
  user?: UserAccount;
}

export interface RoleChangeResult {
  success: boolean;
  code: AuthResultCode;
  message: string;
}
