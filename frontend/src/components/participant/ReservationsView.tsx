import React from 'react';
import type { Reservation } from '../../types';
import { 
  CalendarCheck, 
  Clock, 
  MapPin, 
  AlertCircle, 
  Trash2, 
  QrCode,
  ListOrdered
} from 'lucide-react';

interface ReservationsViewProps {
  reservations: Reservation[];
  onCancelReservation: (reservationId: string) => void;
  onViewQR: () => void;
}

export const ReservationsView: React.FC<ReservationsViewProps> = ({
  reservations,
  onCancelReservation,
  onViewQR,
}) => {
  const confirmed = reservations.filter((r) => r.status === 'confirmed');
  const waitlisted = reservations.filter((r) => r.status === 'waitlist');

  return (
    <div className="space-y-6">
      {/* Information Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Mis Reservas y Cola de Espera</h2>
          <p className="text-xs text-slate-500">
            Gestiona tus inscripciones a sesiones y consulta tu turno de promoción en lista de espera.
          </p>
        </div>
        <button
          onClick={onViewQR}
          className="flex items-center gap-2 px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-semibold shadow-xs transition-colors cursor-pointer"
        >
          <QrCode className="w-4 h-4" />
          <span>Ver Mi Credencial QR</span>
        </button>
      </div>

      {/* Confirmed Sessions Section */}
      <div className="space-y-3">
        <h3 className="text-sm font-semibold text-slate-800 flex items-center gap-2">
          <CalendarCheck className="w-4 h-4 text-emerald-600" />
          <span>Sesiones Confirmadas ({confirmed.length})</span>
        </h3>

        {confirmed.length === 0 ? (
          <div className="p-8 text-center bg-white border border-dashed border-slate-200 rounded-2xl">
            <p className="text-sm text-slate-500">No tienes sesiones confirmadas todavía.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {confirmed.map((res) => (
              <div
                key={res.id}
                className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 flex flex-col justify-between hover:border-slate-300 transition-colors shadow-xs"
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                      Cupo Asegurado
                    </span>
                    <span className="text-[11px] font-mono text-slate-400">
                      ID: {res.id}
                    </span>
                  </div>

                  <h4 className="font-semibold text-slate-900 text-sm sm:text-base leading-snug">
                    {res.sessionTitle}
                  </h4>

                  <div className="space-y-1 text-xs text-slate-600">
                    <div className="flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-slate-400" />
                      <span>{res.startTime} - {res.endTime}</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-slate-400" />
                      <span>{res.room}</span>
                    </div>
                  </div>
                </div>

                <div className="pt-4 mt-3 border-t border-slate-100 flex items-center justify-between">
                  <span className="text-[11px] text-slate-400">
                    Reservado: {res.reservedAt}
                  </span>
                  <button
                    onClick={() => onCancelReservation(res.id)}
                    className="flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-medium text-rose-600 hover:bg-rose-50 border border-rose-200 transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Liberar Cupo</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Waitlist Section */}
      <div className="space-y-3 pt-4">
        <h3 className="text-sm font-semibold text-slate-800 flex items-center gap-2">
          <ListOrdered className="w-4 h-4 text-amber-600" />
          <span>Lista de Espera Activa ({waitlisted.length})</span>
        </h3>

        {waitlisted.length === 0 ? (
          <div className="p-6 text-center bg-white border border-dashed border-slate-200 rounded-2xl">
            <p className="text-sm text-slate-500">No estás en lista de espera de ninguna sesión.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {waitlisted.map((res) => (
              <div
                key={res.id}
                className="bg-amber-50/40 border border-amber-200 rounded-2xl p-4 sm:p-5 flex flex-col justify-between"
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 border border-amber-300">
                      Posición en Cola: #{res.waitlistPosition}
                    </span>
                    <span className="text-[11px] font-mono text-slate-500">
                      Promoción Secuencial
                    </span>
                  </div>

                  <h4 className="font-semibold text-slate-900 text-sm sm:text-base leading-snug">
                    {res.sessionTitle}
                  </h4>

                  <div className="space-y-1 text-xs text-slate-600">
                    <div className="flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-slate-400" />
                      <span>{res.startTime} - {res.endTime}</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-slate-400" />
                      <span>{res.room}</span>
                    </div>
                  </div>

                  <div className="p-2.5 bg-white/80 rounded-xl border border-amber-200/80 text-[11px] text-amber-800 flex items-start gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-amber-600" />
                    <span>
                      Si un participante cancela su reserva, el sistema promociona automáticamente al siguiente en la cola (FIFO) asignándole un código QR válido.
                    </span>
                  </div>
                </div>

                <div className="pt-4 mt-3 border-t border-amber-200/60 flex items-center justify-between">
                  <span className="text-[11px] text-slate-400">
                    Registrado: {res.reservedAt}
                  </span>
                  <button
                    onClick={() => onCancelReservation(res.id)}
                    className="flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-medium text-slate-600 hover:bg-slate-100 border border-slate-300 transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Salir de la Cola</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
