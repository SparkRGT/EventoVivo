import type { AttendeeProfile } from '../types';
import type { UserAccount } from './types';

export function toAttendeeProfile(user: UserAccount): AttendeeProfile {
  return {
    id: user.id,
    fullName: user.username,
    email: user.email,
    ticketType: 'General',
    qrCredentialToken: '',
    registeredAt: user.createdAt,
  };
}
