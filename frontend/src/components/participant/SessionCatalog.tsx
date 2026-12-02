import React, { useEffect, useMemo, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import type { Session } from '../../types';
import { freeSlots, useAgendaSessions } from '../../data/agendaStorage';
import { enrollInSession, useEnrollments } from '../../data/enrollmentStorage';
import { joinWaitlist, useWaitlist } from '../../data/waitlistStorage';
import { findScheduleConflict } from '../../utils/enrollmentValidation';
import {
  Clock,
  MapPin,
  User,
  Users,
  Search,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  CalendarCheck,
  ShieldAlert,
  Hourglass,
  ListOrdered,
} from 'lucide-react';

interface SessionCatalogProps {
  attendeeId: string;
  sessions?: Session[];
  showPersonalPanels?: boolean;
}

type Feedback = { tone: 'success' | 'error'; message: string };

function formatDate(date: string): string {
  const [year, month, day] = date.split('-');
  return year && month && day ? `${day}/${month}/${year}` : date;
}

export const SessionCatalog: React.FC<SessionCatalogProps> = ({
  attendeeId,
  sessions,
  showPersonalPanels = true,
}) => {
  const storedSessions = useAgendaSessions();
  const agenda = sessions ?? storedSessions;
  const enrollments = useEnrollments(attendeeId);
  const waitlist = useWaitlist(attendeeId);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [processingId, setProcessingId] = useState<string | null>(null);
  const [joiningId, setJoiningId] = useState<string | null>(null);

  const categories = ['all', ...Array.from(new Set(agenda.map((s) => s.category)))];

  const enrolledSessionIds = useMemo(
    () => new Set(enrollments.map((enrollment) => enrollment.sessionId)),
    [enrollments]
  );

  const waitlistedSessionIds = useMemo(
    () => new Set(waitlist.map((entry) => entry.sessionId)),
    [waitlist]
  );

  useEffect(() => {
    if (!feedback) return;
    const timer = window.setTimeout(() => setFeedback(null), 8000);
    return () => window.clearTimeout(timer);
  }, [feedback]);

  const filteredSessions = agenda.filter((session) => {
    const matchesSearch =
      session.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      session.speaker.toLowerCase().includes(searchTerm.toLowerCase()) ||
      session.room.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = selectedCategory === 'all' || session.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  // US-02: la inscripción se resuelve en una sección crítica atómica.
  const handleEnroll = (session: Session) => {
    setProcessingId(session.id);
    try {
      const result = enrollInSession(session.id, attendeeId);
      setFeedback({ tone: result.success ? 'success' : 'error', message: result.message });
    } finally {
      setProcessingId(null);
    }
  };

  // US-06: el turno FIFO se asigna dentro de la misma sección crítica.
  const handleJoinWaitlist = (session: Session) => {
    setJoiningId(session.id);
    try {
      const result = joinWaitlist(session.id, attendeeId);
      setFeedback({ tone: result.success ? 'success' : 'error', message: result.message });
    } finally {
      setJoiningId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Banner with Architecture Notes */}
      <div className="bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200/80 rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold bg-blue-100 text-blue-800">
              US-02 · Reglas de Negocio
            </span>
            <h3 className="font-semibold text-slate-800 text-sm">
              Inscripción con aforo límite y control de choques horarios
            </h3>
          </div>
          <p className="text-xs text-slate-600 max-w-2xl">
            Cada inscripción valida el aforo disponible y bloquea cruces con otras sesiones ya
            confirmadas. La última plaza se asigna una sola vez: si otro participante la toma
            primero, el sistema rechaza la inscripción en lugar de sobrevender el cupo.
          </p>
        </div>
        <div className="text-xs font-mono text-slate-500 bg-white/80 px-3 py-1.5 rounded-lg border border-slate-200">
          Estado: Simulación Local SPA
        </div>
      </div>

      {/* US-06 Banner */}
      <div className="bg-gradient-to-r from-amber-50 to-orange-50 border border-amber-200/80 rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold bg-amber-100 text-amber-800">
              US-06 · Lista de espera
            </span>
            <h3 className="font-semibold text-slate-800 text-sm">
              Turno FIFO en sesiones con aforo lleno
            </h3>
          </div>
          <p className="text-xs text-slate-600 max-w-2xl">
            Si la sesión no tiene plazas, puedes tomarte un turno. El número se asigna de forma
            secuencial (#1, #2, …) por orden de llegada y un mismo participante no puede quedar
            registrado dos veces en la misma cola.
          </p>
        </div>
        <div className="text-xs font-mono text-amber-700 bg-white/80 px-3 py-1.5 rounded-lg border border-amber-200">
          En espera: {waitlist.length}
        </div>
      </div>

      {/* Feedback Banner */}
      {feedback && (
        <div
          role="status"
          className={`p-3 rounded-2xl text-xs flex items-start justify-between gap-3 border shadow-xs ${
            feedback.tone === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-rose-50 border-rose-200 text-rose-800'
          }`}
        >
          <div className="flex items-start gap-2 font-medium">
            {feedback.tone === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
            ) : (
              <ShieldAlert className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
            )}
            <span>{feedback.message}</span>
          </div>
          <button
            onClick={() => setFeedback(null)}
            aria-label="Cerrar aviso"
            className="font-bold px-1 cursor-pointer opacity-70 hover:opacity-100"
          >
            ×
          </button>
        </div>
      )}

      {showPersonalPanels && (
        <>
      {/* My Enrollments (US-02) */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold text-slate-800 flex items-center gap-2">
            <CalendarCheck className="w-4 h-4 text-emerald-600" />
            <span>Mis inscripciones ({enrollments.length})</span>
          </h3>
          <span className="text-[11px] font-mono text-slate-400">
            Persistencia local · participantes
          </span>
        </div>

        {enrollments.length === 0 ? (
          <p className="text-xs text-slate-500">
            Todavía no tienes inscripciones. Reserva una plaza en cualquier sesión con cupo
            disponible.
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {enrollments.map((enrollment) => (
              <div
                key={enrollment.id}
                className="border border-emerald-200 bg-emerald-50/50 rounded-xl p-3 text-xs space-y-1"
              >
                <p className="font-semibold text-slate-800 leading-snug">
                  {enrollment.sessionName}
                </p>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-slate-600">
                  <span className="inline-flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5 text-slate-400" />
                    {formatDate(enrollment.date)} · {enrollment.startTime} - {enrollment.endTime}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-slate-400" />
                    {enrollment.location}
                  </span>
                </div>
                {enrollment.qrCredentialToken && (
                  <div className="mt-2 inline-flex items-center gap-2 rounded-lg border border-emerald-200 bg-white p-2">
                    <QRCodeSVG value={enrollment.qrCredentialToken} size={72} />
                    <p className="max-w-40 break-all text-[11px] text-emerald-700">
                      Credencial QR emitida: {enrollment.qrCredentialToken}
                    </p>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* My Waitlist (US-06) */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold text-slate-800 flex items-center gap-2">
            <ListOrdered className="w-4 h-4 text-amber-600" />
            <span>Mis listas de espera ({waitlist.length})</span>
          </h3>
          <span className="text-[11px] font-mono text-slate-400">
            FIFO · turno por orden de llegada
          </span>
        </div>

        {waitlist.length === 0 ? (
          <p className="text-xs text-slate-500">
            No estás en ninguna lista de espera. Cuando una sesión esté llena podrás tomarte un
            turno.
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {[...waitlist]
            .sort(
              (a, b) =>
                Number(Boolean(b.priority)) - Number(Boolean(a.priority)) ||
                a.seq - b.seq
            )
              .map((entry) => (
                <div
                  key={entry.id}
                  className="border border-amber-200 bg-amber-50/50 rounded-xl p-3 text-xs space-y-1"
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="font-semibold text-slate-800 leading-snug">
                      {entry.sessionName}
                    </p>
                    <span className="shrink-0 text-[11px] font-semibold text-amber-700 bg-white border border-amber-200 rounded-full px-2 py-0.5">
                      {entry.priority ? 'Prioritaria' : 'Turno'} · #{entry.position}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-slate-600">
                    <span className="inline-flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5 text-slate-400" />
                      {formatDate(entry.date)} · {entry.startTime} - {entry.endTime}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-slate-400" />
                      {entry.location}
                    </span>
                  </div>
                </div>
              ))}
          </div>
        )}
      </div>
        </>
      )}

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
      {filteredSessions.length === 0 ? (
        <div className="p-10 text-center bg-white border border-dashed border-slate-200 rounded-2xl">
          <p className="text-sm text-slate-500">
            No hay sesiones que coincidan con la búsqueda o el filtro seleccionado.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {filteredSessions.map((session) => {
            const available = freeSlots(session);
            const isFull = available === 0;
            const reservedPercent =
              session.capacity > 0
                ? Math.min(100, Math.round((session.reservedCount / session.capacity) * 100))
                : 100;
            const isEnrolled = enrolledSessionIds.has(session.id);
            const conflict = isEnrolled ? null : findScheduleConflict(session, enrollments);
            const sessionQueue = waitlist
              .filter((entry) => entry.sessionId === session.id)
              .sort(
                (a, b) =>
                  Number(Boolean(b.priority)) - Number(Boolean(a.priority)) ||
                  a.seq - b.seq
              );
            const myWaitEntry = waitlistedSessionIds.has(session.id)
              ? sessionQueue[0]
              : undefined;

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
                    {isEnrolled ? (
                      <span className="text-xs px-2.5 py-0.5 rounded-full font-medium inline-flex items-center gap-1 bg-emerald-50 text-emerald-700 border border-emerald-200">
                        <CheckCircle2 className="w-3 h-3" />
                        Inscrito
                      </span>
                    ) : myWaitEntry ? (
                      <span className="text-xs px-2.5 py-0.5 rounded-full font-medium inline-flex items-center gap-1 bg-amber-50 text-amber-700 border border-amber-200">
                        <Hourglass className="w-3 h-3" />
                        En espera · #{myWaitEntry.position}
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

                  <p className="text-xs text-slate-600 line-clamp-2">{session.description}</p>

                  <div className="space-y-1.5 pt-1 text-xs text-slate-600">
                    <div className="flex items-center gap-2">
                      <User className="w-3.5 h-3.5 text-slate-400" />
                      <span>
                        <strong className="text-slate-700">{session.speaker}</strong> ·{' '}
                        {session.speakerRole}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                      <div className="flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5 text-slate-400" />
                        <span>
                          {formatDate(session.date)} · {session.startTime} - {session.endTime}
                        </span>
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
                        <Users className="w-3.5 h-3.5" /> Aforo: {session.reservedCount} /{' '}
                        {session.capacity}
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
                    {sessionQueue.length > 0 && (
                      <p className="text-[11px] text-amber-600 mt-1 flex items-center gap-1">
                        <AlertTriangle className="w-3 h-3" />
                        {sessionQueue.length}{' '}
                        {sessionQueue.length === 1
                          ? 'persona en lista de espera'
                          : 'personas en lista de espera'}
                      </p>
                    )}
                  </div>
                </div>

                {/* Action Button */}
                <div className="pt-4 mt-3 border-t border-slate-100 space-y-2">
                  {conflict && (
                    <p className="text-[11px] text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-1.5 flex items-start gap-1.5">
                      <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                      <span>
                        Choque horario con «{conflict.sessionName}» ({conflict.startTime} -{' '}
                        {conflict.endTime}).
                      </span>
                    </p>
                  )}

                  {isEnrolled ? (
                    <button
                      disabled
                      className="w-full py-2 px-4 rounded-xl text-xs font-semibold bg-slate-100 text-slate-500 cursor-not-allowed"
                    >
                      Ya estás inscrito en esta sesión
                    </button>
                  ) : isFull ? (
                    myWaitEntry ? (
                      <div className="space-y-1">
                        <button
                          disabled
                          className="w-full py-2 px-4 rounded-xl text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200 cursor-not-allowed flex items-center justify-center gap-1.5"
                        >
                          <Hourglass className="w-3.5 h-3.5" />
                          En lista de espera · turno #{myWaitEntry.position}
                        </button>
                        <p className="text-[11px] text-slate-500 text-center">
                          Turno asignado por orden de llegada (FIFO).
                        </p>
                      </div>
                    ) : (
                      <button
                        onClick={() => handleJoinWaitlist(session)}
                        disabled={joiningId === session.id}
                        className="w-full py-2 px-4 rounded-xl text-xs font-semibold bg-amber-500 hover:bg-amber-600 disabled:bg-amber-300 disabled:cursor-not-allowed text-white transition-colors flex items-center justify-center gap-1.5 shadow-xs cursor-pointer"
                      >
                        <ListOrdered className="w-3.5 h-3.5" />
                        <span>
                          {joiningId === session.id
                            ? 'Asignando turno…'
                            : 'Unirse a la lista de espera (FIFO)'}
                        </span>
                      </button>
                    )
                  ) : (
                    <button
                      onClick={() => handleEnroll(session)}
                      disabled={processingId === session.id}
                      className="w-full py-2 px-4 rounded-xl text-xs font-semibold bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-300 disabled:cursor-not-allowed text-white transition-colors flex items-center justify-center gap-1.5 shadow-xs cursor-pointer"
                    >
                      <span>{processingId === session.id ? 'Validando…' : 'Reservar Mi Cupo'}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
