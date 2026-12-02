import type { SessionItem } from '../types/organizer';

export interface ValidationResult {
  isValid: boolean;
  errors: {
    date?: string;
    name?: string;
    capacity?: string;
    time?: string;
    location?: string;
    general?: string;
  };
}

/**
 * Convierte formato "HH:MM" a minutos desde las 00:00 para comparaciones numéricas exactas
 */
export function timeToMinutes(timeStr: string): number {
  if (!timeStr) return 0;
  const [hours, minutes] = timeStr.split(':').map(Number);
  return (hours || 0) * 60 + (minutes || 0);
}

/**
 * Validador estricto para US-00:
 * 1. Guarda sesión con cupo > 0
 * 2. Rechaza franjas horarias inválidas (inicio >= fin, o duración < 15 min)
 * 3. Valida choque / solapamiento horario en la misma ubicación física
 */
export function validarFecha(date: string): string | undefined {
  if (!date || date.trim().length === 0) {
    return 'La fecha de la sesión es obligatoria.';
  }
  return undefined;
}
export function validateSessionUS00(
  data: {
    name: string;
    capacity: number | string;
    location: string;
    date: string;
    startTime: string;
    endTime: string;
  },
  existingSessions: SessionItem[],
  currentSessionId?: string
): ValidationResult {
  const errors: ValidationResult['errors'] = {};

  // 1. Validación de Nombre / Taller
  if (!data.name || data.name.trim().length === 0) {
    errors.name = 'El nombre del taller o evento es obligatorio.';
  }

  // 2. Validación de Cupo > 0 (Regla obligatoria US-00)
  const numCapacity = Number(data.capacity);
  if (data.capacity === '' || isNaN(numCapacity)) {
    errors.capacity = 'El cupo es obligatorio y debe ser un valor numérico.';
  } else if (!Number.isInteger(numCapacity) || numCapacity <= 0) {
    errors.capacity = 'El cupo debe ser un número entero estrictamente mayor a 0 (cupo > 0).';
  }

  // 3. Validación de Ubicación
  if (!data.location || data.location.trim().length === 0) {
    errors.location = 'La ubicación o sala es obligatoria.';
  }

  // 4. Validación de Franja Horaria (Regla obligatoria US-00)
  const errorFecha = validarFecha(data.date);
if (errorFecha) errors.date = errorFecha;
  if (!data.startTime || !data.endTime) {
    errors.time = 'Debes especificar tanto la hora de inicio como la de finalización.';
  } else {
    const startMins = timeToMinutes(data.startTime);
    const endMins = timeToMinutes(data.endTime);

    if (startMins >= endMins) {
      errors.time = `Franja horaria inválida: La hora de inicio (${data.startTime}) no puede ser igual o posterior a la hora de fin (${data.endTime}).`;
    } else if (endMins - startMins < 15) {
      errors.time = 'Franja horaria inválida: La sesión debe durar al menos 15 minutos.';
    } else {
      // 5. Detección de choque horario en la misma ubicación
      const normalizedLocation = data.location.trim().toLowerCase();
      const hasConflict = existingSessions.some((session) => {
        if (currentSessionId && session.id === currentSessionId) return false;
        if (session.location.trim().toLowerCase() !== normalizedLocation) return false;
        if (data.date && session.date && session.date !== data.date) return false;

        const existingStart = timeToMinutes(session.startTime);
        const existingEnd = timeToMinutes(session.endTime);

        // Verificación de solapamiento de intervalos [start, end)
        return Math.max(startMins, existingStart) < Math.min(endMins, existingEnd);
      });

      if (hasConflict) {
        errors.location = `Conflicto de ubicación: Ya existe otra sesión programada en "${data.location}" en ese rango horario.`;
      }
    }
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  };
}
