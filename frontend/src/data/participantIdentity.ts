import type { AttendeeProfile } from '../types';

/**
 * Identidad demo del participante para la simulación local (US-09).
 * Coincide con el primer asistente del panel del organizador y con el token
 * que usa el botón «Escanear Válido» del lector QR, de modo que al validar su
 * credencial en puerta se habilita la encuesta post-asistencia.
 */
export const CURRENT_PARTICIPANT: AttendeeProfile = {
  id: 'att-01',
  fullName: 'Sully Toala',
  email: 'sully.toala@uleam.edu.ec',
  ticketType: 'General',
  qrCredentialToken: 'EV-941A-TDD',
  registeredAt: '2026-11-18',
};
