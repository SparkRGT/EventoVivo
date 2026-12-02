export type UserRole = 'participant' | 'organizer';

export interface Session {
  id: string;
  title: string;
  description: string;
  speaker: string;
  speakerRole: string;
  room: string;
  startTime: string; // ISO or '09:00'
  endTime: string;   // ISO or '10:30'
  date: string;
  category: string;
  capacity: number;
  reservedCount: number;
  waitlistCount: number;
  status: 'available' | 'full' | 'in_progress' | 'completed';
}

export interface Reservation {
  id: string;
  sessionId: string;
  sessionTitle: string;
  room: string;
  startTime: string;
  endTime: string;
  reservedAt: string;
  status: 'confirmed' | 'waitlist' | 'cancelled';
  waitlistPosition?: number;
  qrCodeToken: string;
}

export interface Enrollment {
  id: string;
  sessionId: string;
  sessionName: string;
  attendeeId?: string;
  date: string;
  startTime: string;
  endTime: string;
  location: string;
  enrolledAt: string;
  qrCredentialToken?: string;
  promotedFromWaitlist?: boolean;
}

export interface WaitlistEntry {
  id: string;
  seq: number;
  position: number;
  priority?: boolean;
  attendeeId?: string;
  sessionId: string;
  sessionName: string;
  date: string;
  startTime: string;
  endTime: string;
  location: string;
  joinedAt: string;
}

export interface AttendeeProfile {
  id: string;
  fullName: string;
  email: string;
  ticketType: 'VIP' | 'General' | 'Speaker' | 'Organizer';
  qrCredentialToken: string;
  registeredAt: string;
}

export interface QRScanResult {
  token: string;
  attendeeName: string;
  sessionTitle: string;
  status: 'valid' | 'already_checked_in' | 'invalid_token' | 'not_registered';
  scannedAt: string;
  gatekeeper: string;
}

export interface MetricsSummary {
  totalCapacity: number;
  totalReservations: number;
  totalCheckIns: number;
  occupancyRate: number;
  activeWaitlist: number;
  sessionsCount: number;
}
