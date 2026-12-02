export interface SessionItem {
  id: string;
  name: string;
  startTime: string; // e.g. "18:00"
  endTime: string;   // e.g. "19:30"
  date: string;      // e.g. "2026-11-18"
  location: string;  // e.g. "Manabí", "Lab de Software 2"
  capacity: number;  // must be > 0 (US-00)
  reserved: number;  // current registrations
  status: 'normal' | 'lleno' | 'alerta';
  waitlistCount?: number;
  speaker?: string;
  category?: string;
}

export interface EnrolledAttendee {
  id: string;
  name: string;
  email: string;
  sessionId: string;
  sessionName: string;
  qrCodeToken: string;
  status: 'confirmado' | 'en_espera' | 'cancelado';
  attendeeId?: string;
  queuedAt?: string;
  cancelledAt?: string;
  promotedAt?: string;
}

export interface QRScanAccess {
  id: string;
  attendeeName: string;
  timestamp: string;
  avatar: string;
  status: 'EXITO' | 'REDUPLICADO' | 'DUPLICADO';
  sessionName?: string;
}

export interface RealtimeMetrics {
  totalOccupancyPercentage: number;
  qrAttendanceCurrent: number;
  qrAttendanceTotal: number;
  waitlistCount: number;
  satisfactionScore: number;
}
