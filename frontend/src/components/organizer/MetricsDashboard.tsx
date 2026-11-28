import React from 'react';
import type { Session, QRScanResult } from '../../types';
import { 
  CheckCircle2, 
  Hourglass, 
  TrendingUp, 
  Download, 
  CalendarDays,
  Layers
} from 'lucide-react';

interface MetricsDashboardProps {
  sessions: Session[];
  recentScans: QRScanResult[];
}

export const MetricsDashboard: React.FC<MetricsDashboardProps> = ({
  sessions,
  recentScans,
}) => {
  const totalCapacity = sessions.reduce((acc, s) => acc + s.capacity, 0);
  const totalReserved = sessions.reduce((acc, s) => acc + s.reservedCount, 0);
  const totalWaitlist = sessions.reduce((acc, s) => acc + s.waitlistCount, 0);
  const globalOccupancyRate = totalCapacity > 0 ? Math.round((totalReserved / totalCapacity) * 100) : 0;
  
  const validScans = recentScans.filter((s) => s.status === 'valid').length;

  return (
    <div className="space-y-6">
      {/* Title */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Panel de Métricas & Analítica</h2>
          <p className="text-xs text-slate-500">
            Monitorización en vivo del aforo, asistencias efectivas por QR y listas de espera.
          </p>
        </div>
        <button
          onClick={() => alert('Simulación: Exportando reporte de métricas en formato CSV/JSON')}
          className="flex items-center gap-2 px-3.5 py-2 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-xl text-xs font-semibold shadow-xs transition-colors cursor-pointer"
        >
          <Download className="w-4 h-4" />
          <span>Exportar Informe</span>
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-medium">Tasa de Ocupación</span>
            <div className="p-2 bg-indigo-50 text-indigo-600 rounded-xl">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold text-slate-900">{globalOccupancyRate}%</div>
          <p className="text-[11px] text-slate-500 mt-1">
            {totalReserved} de {totalCapacity} plazas reservadas
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-medium">Asistencia Efectiva (QR)</span>
            <div className="p-2 bg-emerald-50 text-emerald-600 rounded-xl">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold text-slate-900">{validScans}</div>
          <p className="text-[11px] text-emerald-600 font-medium mt-1">
            Validaciones registradas en puerta
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-medium">Lista de Espera Activa</span>
            <div className="p-2 bg-amber-50 text-amber-600 rounded-xl">
              <Hourglass className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold text-slate-900">{totalWaitlist}</div>
          <p className="text-[11px] text-amber-700 font-medium mt-1">
            Participantes pendientes de cupo libre
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-medium">Sesiones Programadas</span>
            <div className="p-2 bg-purple-50 text-purple-600 rounded-xl">
              <CalendarDays className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold text-slate-900">{sessions.length}</div>
          <p className="text-[11px] text-slate-500 mt-1">
            Distribuido en 4 salas de conferencias
          </p>
        </div>
      </div>

      {/* Sessions Demand Breakdown */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2">
            <Layers className="w-4 h-4 text-violet-600" />
            <h3 className="font-bold text-slate-900 text-sm">
              Demanda y Saturación de Aforo por Sesión
            </h3>
          </div>
          <span className="text-xs text-slate-400 font-mono">Control de Cupo en Vivo</span>
        </div>

        <div className="space-y-4">
          {sessions.map((session) => {
            const percent = Math.min(100, Math.round((session.reservedCount / session.capacity) * 100));
            const isCritical = percent >= 100;

            return (
              <div key={session.id} className="space-y-1.5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between text-xs gap-1">
                  <span className="font-semibold text-slate-800 truncate mr-2">
                    {session.title} <span className="text-slate-400 font-normal">({session.room})</span>
                  </span>
                  <div className="flex items-center gap-3 shrink-0 font-mono text-slate-600">
                    <span>
                      {session.reservedCount}/{session.capacity} plazas
                    </span>
                    <span
                      className={`font-bold ${
                        isCritical ? 'text-rose-600' : percent > 80 ? 'text-amber-600' : 'text-slate-700'
                      }`}
                    >
                      {percent}%
                    </span>
                  </div>
                </div>

                <div className="w-full bg-slate-100 h-2.5 rounded-full overflow-hidden flex">
                  <div
                    className={`h-full transition-all duration-300 ${
                      isCritical
                        ? 'bg-rose-500'
                        : percent > 80
                        ? 'bg-amber-500'
                        : 'bg-indigo-600'
                    }`}
                    style={{ width: `${percent}%` }}
                  />
                </div>

                {session.waitlistCount > 0 && (
                  <div className="text-[11px] text-amber-600 flex items-center justify-between">
                    <span>Sobredemanda: {session.waitlistCount} en lista de espera</span>
                    <span className="font-medium underline cursor-pointer hover:text-amber-700">
                      Gestionar ampliación
                    </span>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
