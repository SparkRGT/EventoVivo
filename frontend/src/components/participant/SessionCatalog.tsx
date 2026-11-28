import React, { useState } from 'react';
import type { Session, Reservation } from '../../types';
import { freeSlots, useAgendaSessions } from '../../data/agendaStorage';
import { 
  Clock, 
  MapPin, 
  User, 
  Users, 
  Search, 
  CheckCircle2, 
  AlertTriangle,
  ArrowRight
} from 'lucide-react';

interface SessionCatalogProps {
  sessions?: Session[];
  reservations?: Reservation[];
  onReserve?: (session: Session) => void;
  onJoinWaitlist?: (session: Session) => void;
}

export const SessionCatalog: React.FC<SessionCatalogProps> = ({
  sessions,
  reservations = [],
  onReserve,
  onJoinWaitlist,
}) => {
  const storedSessions = useAgendaSessions();
  const agenda = sessions ?? storedSessions;
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');

  const categories = ['all', ...Array.from(new Set(agenda.map((s) => s.category)))];

  const filteredSessions = agenda.filter((session) => {
    const matchesSearch =
      session.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      session.speaker.toLowerCase().includes(searchTerm.toLowerCase()) ||
      session.room.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = selectedCategory === 'all' || session.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  return (
    <div className="space-y-6">
      {/* Top Banner with Architecture Notes */}
      <div className="bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200/80 rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold bg-blue-100 text-blue-800">
              Reglas de Negocio
            </span>
            <h3 className="font-semibold text-slate-800 text-sm">
              Control de Concurrencia y Choques Horarios
            </h3>
          </div>
          <p className="text-xs text-slate-600 max-w-2xl">
            El sistema previene reservas simultáneas en el mismo bloque horario y gestiona el aforo con bloqueos a nivel de fila y cola de espera FIFO.
          </p>
        </div>
        <div className="text-xs font-mono text-slate-500 bg-white/80 px-3 py-1.5 rounded-lg border border-slate-200">
          Estado: Simulación Local SPA
        </div>
      </div>

      {/* Search and Filters */}
      <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Buscar por título, ponente o sala..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-4 py-2 bg-white border border-slate-200 rounded-xl text-sm focus:outline-hidden focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all"
          />
        </div>

        <div className="flex items-center gap-2 overflow-x-auto pb-1 sm:pb-0">
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors capitalize ${
                selectedCategory === cat
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
              }`}
            >
              {cat === 'all' ? 'Todas' : cat}
            </button>
          ))}
        </div>
      </div>

      {/* Sessions Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {filteredSessions.map((session) => {
          const available = freeSlots(session);
          const isFull = available === 0;
          const reservedPercent =
            session.capacity > 0
              ? Math.min(100, Math.round((session.reservedCount / session.capacity) * 100))
              : 100;
          const userReservation = reservations.find((r) => r.sessionId === session.id);

          return (
            <div
              key={session.id}
              className="bg-white border border-slate-200 rounded-2xl p-5 hover:shadow-md transition-shadow flex flex-col justify-between"
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-indigo-600 bg-indigo-50 px-2.5 py-1 rounded-md border border-indigo-100">
                    {session.category}
                  </span>
                  {userReservation ? (
                    <span
                      className={`text-xs px-2.5 py-0.5 rounded-full font-medium inline-flex items-center gap-1 ${
                        userReservation.status === 'confirmed'
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : 'bg-amber-50 text-amber-700 border border-amber-200'
                      }`}
                    >
                      <CheckCircle2 className="w-3 h-3" />
                      {userReservation.status === 'confirmed'
                        ? 'Confirmado'
                        : `En Cola #${userReservation.waitlistPosition}`}
                    </span>
                  ) : isFull ? (
                    <span className="text-xs px-2.5 py-0.5 rounded-full font-medium bg-red-50 text-red-600 border border-red-200">
                      Cupo lleno
                    </span>
                  ) : (
                    <span className="text-xs px-2.5 py-0.5 rounded-full font-medium bg-emerald-50 text-emerald-700 border border-emerald-200">
                      Cupos Disponibles
                    </span>
                  )}
                </div>

                <h4 className="font-semibold text-slate-900 text-base leading-snug">
                  {session.title}
                </h4>

                <p className="text-xs text-slate-600 line-clamp-2">
                  {session.description}
                </p>

                <div className="space-y-1.5 pt-1 text-xs text-slate-600">
                  <div className="flex items-center gap-2">
                    <User className="w-3.5 h-3.5 text-slate-400" />
                    <span>
                      <strong className="text-slate-700">{session.speaker}</strong> · {session.speakerRole}
                    </span>
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-slate-400" />
                      <span>{session.startTime} - {session.endTime}</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-slate-400" />
                      <span>{session.room}</span>
                    </div>
                  </div>
                </div>

                {/* Capacity Bar */}
                <div className="pt-2">
                  <div className="flex justify-between items-center text-xs text-slate-500 mb-1">
                    <span className="flex items-center gap-1">
                      <Users className="w-3.5 h-3.5" /> Aforo: {session.reservedCount} / {session.capacity}
                    </span>
                    <span className="font-mono">{reservedPercent}%</span>
                  </div>
                  <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                    <div
                      className={`h-full transition-all duration-300 ${
                        isFull
                          ? 'bg-rose-500'
                          : reservedPercent > 80
                          ? 'bg-amber-500'
                          : 'bg-indigo-600'
                      }`}
                      style={{ width: `${reservedPercent}%` }}
                    />
                  </div>
                  <p
                    className={`text-[11px] mt-1.5 font-semibold ${
                      isFull ? 'text-rose-600' : 'text-indigo-600'
                    }`}
                  >
                    {isFull ? 'Cupo lleno' : `Plazas libres: ${available}`}
                  </p>
                  {session.waitlistCount > 0 && (
                    <p className="text-[11px] text-amber-600 mt-1 flex items-center gap-1">
                      <AlertTriangle className="w-3 h-3" />
                      {session.waitlistCount} personas en lista de espera
                    </p>
                  )}
                </div>
              </div>

              {/* Action Button */}
              {(onReserve || onJoinWaitlist) && (
                <div className="pt-4 mt-3 border-t border-slate-100 flex items-center justify-end">
                  {userReservation ? (
                    <button
                      disabled
                      className="w-full py-2 px-4 rounded-xl text-xs font-semibold bg-slate-100 text-slate-500 cursor-not-allowed"
                    >
                      Ya estás inscrito en esta sesión
                    </button>
                  ) : isFull ? (
                    <button
                      onClick={() => onJoinWaitlist?.(session)}
                      className="w-full py-2 px-4 rounded-xl text-xs font-semibold bg-amber-500 hover:bg-amber-600 text-white transition-colors flex items-center justify-center gap-1.5 shadow-xs cursor-pointer"
                    >
                      <span>Unirme a Lista de Espera</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  ) : (
                    <button
                      onClick={() => onReserve?.(session)}
                      className="w-full py-2 px-4 rounded-xl text-xs font-semibold bg-indigo-600 hover:bg-indigo-700 text-white transition-colors flex items-center justify-center gap-1.5 shadow-xs cursor-pointer"
                    >
                      <span>Reservar Mi Cupo</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
