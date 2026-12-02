import React from 'react';
import type { CheckIn } from '../../data/checkIn';
import type { WaitlistEntry } from '../../types';
import type { SessionItem } from '../../types/organizer';
import { Activity, CheckCircle2, Clock3, Hourglass, Users } from 'lucide-react';

interface MetricsDashboardProps {
  sessions: SessionItem[];
  waitlist: WaitlistEntry[];
  checkIns: CheckIn[];
  attendees: ReadonlyArray<{
    id: string;
    name: string;
    sessionId: string;
  }>;
}

export const MetricsDashboard: React.FC<MetricsDashboardProps> = ({
  sessions,
  waitlist,
  checkIns,
  attendees,
}) => {
  const [showAllCheckIns, setShowAllCheckIns] = React.useState(false);
  const totalCapacity = sessions.reduce((acc, s) => acc + s.capacity, 0);
  const totalReserved = sessions.reduce((acc, session) => acc + session.reserved, 0);
  const occupancyRate =
    totalCapacity > 0 ? Math.round((totalReserved / totalCapacity) * 100) : 0;
  const attendeeNames = new Map(attendees.map((attendee) => [attendee.id, attendee.name]));
  const sessionNames = new Map(sessions.map((session) => [session.id, session.name]));
  const orderedCheckIns = [...checkIns].sort((a, b) =>
    b.checkedInAt.localeCompare(a.checkedInAt)
  );
  const visibleCheckIns = showAllCheckIns
    ? orderedCheckIns
    : orderedCheckIns.slice(0, 5);

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="mb-1">
            <h2 className="text-xl font-bold text-slate-900">
              Panel operativo de ocupación y asistencia
            </h2>
          </div>
          <p className="text-xs text-slate-500">
            Aforo, confirmados, lista de espera y asistentes en tiempo real.
          </p>
        </div>
        <p className="text-[11px] text-slate-400">
          Actualizado automáticamente desde las inscripciones y accesos QR
        </p>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Aforo total</span>
            <div className="rounded-xl bg-indigo-50 p-2 text-indigo-600">
              <Users className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-2 text-2xl font-bold text-slate-900">{totalCapacity}</div>
          <p className="mt-1 text-[11px] text-slate-500">
            plazas disponibles entre {sessions.length} sesiones
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Confirmados</span>
            <div className="rounded-xl bg-cyan-50 p-2 text-cyan-600">
              <CheckCircle2 className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-2 text-2xl font-bold text-slate-900">{totalReserved}</div>
          <p className="mt-1 text-[11px] text-slate-500">
            {occupancyRate}% de ocupación del aforo total
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Lista de espera</span>
            <div className="rounded-xl bg-amber-50 p-2 text-amber-600">
              <Hourglass className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-2 text-2xl font-bold text-slate-900">{waitlist.length}</div>
          <p className="mt-1 text-[11px] text-slate-500">
            participantes pendientes de una plaza
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Asistentes presentes</span>
            <div className="rounded-xl bg-emerald-50 p-2 text-emerald-600">
              <Activity className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-2 text-2xl font-bold text-slate-900">{checkIns.length}</div>
          <p className="mt-1 text-[11px] text-slate-500">
            accesos validados mediante QR
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_320px]">
        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Ocupación por sesión</h3>
              <p className="mt-0.5 text-[11px] text-slate-500">
                Reservas confirmadas, espera y accesos registrados
              </p>
            </div>
            <span className="text-[10px] font-medium text-slate-400">Datos en vivo</span>
          </div>
          {sessions.length === 0 ? (
            <p className="px-5 py-10 text-center text-xs text-slate-500">
              Aún no hay sesiones para mostrar.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[690px] text-left text-xs">
                <thead className="bg-slate-50 text-slate-500">
                  <tr>
                    <th className="px-5 py-3 font-semibold">Sesión</th>
                    <th className="px-3 py-3 font-semibold">Aforo</th>
                    <th className="px-3 py-3 font-semibold">Confirmados</th>
                    <th className="px-3 py-3 font-semibold">En espera</th>
                    <th className="px-5 py-3 text-right font-semibold">Asistentes</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {sessions.map((session) => {
                    const occupancy = session.capacity > 0
                      ? Math.min(100, Math.round((session.reserved / session.capacity) * 100))
                      : 0;
                    const sessionWaitlist = waitlist.filter(
                      (entry) => entry.sessionId === session.id
                    ).length;
                    const sessionAttendance = checkIns.filter(
                      (checkIn) => checkIn.sessionId === session.id
                    ).length;

                    return (
                      <tr key={session.id} className="hover:bg-slate-50/70">
                        <td className="px-5 py-3">
                          <p className="font-semibold text-slate-800">{session.name}</p>
                          <p className="mt-1 text-[10px] text-slate-400">
                            {session.date} · {session.startTime} · {session.location}
                          </p>
                          <div className="mt-2 h-1.5 w-full max-w-36 overflow-hidden rounded-full bg-slate-100">
                            <div
                              className={`h-full rounded-full ${
                                occupancy >= 100
                                  ? 'bg-rose-500'
                                  : occupancy >= 80
                                    ? 'bg-amber-500'
                                    : 'bg-indigo-500'
                              }`}
                              style={{ width: `${occupancy}%` }}
                            />
                          </div>
                        </td>
                        <td className="px-3 py-3 font-mono text-slate-600">
                          {session.capacity}
                        </td>
                        <td className="px-3 py-3 font-semibold text-slate-700">
                          {session.reserved}
                          <span className="font-normal text-slate-400"> / {session.capacity}</span>
                        </td>
                        <td className="px-3 py-3">
                          <span className={sessionWaitlist > 0 ? 'font-semibold text-amber-700' : 'text-slate-500'}>
                            {sessionWaitlist}
                          </span>
                        </td>
                        <td className="px-5 py-3 text-right font-semibold text-emerald-700">
                          {sessionAttendance}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-3">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Últimos asistentes</h3>
              <p className="mt-0.5 text-[11px] text-slate-500">Check-ins QR recientes</p>
            </div>
            <button
              type="button"
              onClick={() => setShowAllCheckIns((showAll) => !showAll)}
              className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-[11px] font-medium text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-800"
              aria-expanded={showAllCheckIns}
              aria-label={showAllCheckIns ? 'Mostrar menos asistentes' : 'Mostrar todos los asistentes'}
              title={showAllCheckIns ? 'Mostrar menos asistentes' : 'Mostrar todos los asistentes'}
            >
              <Clock3 className="h-4 w-4" />
              <span>{showAllCheckIns ? 'Ver menos' : 'Ver todos'}</span>
            </button>
          </div>
          {visibleCheckIns.length === 0 ? (
            <p className="py-6 text-center text-xs text-slate-500">
              Todavía no hay accesos validados.
            </p>
          ) : (
            <ul className={`space-y-3 ${showAllCheckIns ? 'max-h-96 overflow-y-auto pr-1' : ''}`}>
              {visibleCheckIns.map((checkIn) => (
                <li key={checkIn.id} className="flex items-start gap-3">
                  <span className="mt-0.5 rounded-lg bg-emerald-50 p-1.5 text-emerald-600">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-semibold text-slate-800">
                      {attendeeNames.get(checkIn.attendeeId) ?? checkIn.attendeeId}
                    </p>
                    <p className="truncate text-[10px] text-slate-500">
                      {sessionNames.get(checkIn.sessionId) ?? 'Sesión'}
                    </p>
                    <time className="text-[10px] text-slate-400">
                      {new Date(checkIn.checkedInAt).toLocaleTimeString()}
                    </time>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
};
