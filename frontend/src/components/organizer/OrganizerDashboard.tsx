import React, { useState, useEffect } from 'react';
import type { SessionItem, QRScanAccess, RealtimeMetrics } from '../../types/organizer';
import { CreateSessionModal } from './CreateSessionModal';
import { 
  Calendar, 
  UserCheck, 
  Users, 
  BarChart3, 
  Bell, 
  Plus, 
  MapPin, 
  ThumbsUp, 
  QrCode, 
  CheckCircle2, 
  ChevronLeft, 
  ChevronRight,
  User,
  RotateCcw
} from 'lucide-react';

const STORAGE_KEY_SESSIONS = 'eventovivo_organizer_sessions';
const STORAGE_KEY_SCANS = 'eventovivo_recent_scans';

const DEFAULT_SESSIONS: SessionItem[] = [
  {
    id: 'ses-01',
    name: 'Hackatón 2026-2',
    startTime: '14:00',
    endTime: '15:30',
    date: '2026-11-18',
    location: 'Manabí',
    capacity: 30,
    reserved: 30,
    status: 'lleno',
  },
  {
    id: 'ses-02',
    name: 'Hackatón 2026-2',
    startTime: '16:00',
    endTime: '17:30',
    date: '2026-11-18',
    location: 'Software 2',
    capacity: 30,
    reserved: 30,
    status: 'lleno',
  },
  {
    id: 'ses-03',
    name: 'Hackatón 2026-2',
    startTime: '09:00',
    endTime: '10:30',
    date: '2026-11-18',
    location: 'Manabí',
    capacity: 30,
    reserved: 30,
    status: 'normal',
  },
];

const DEFAULT_SCANS: QRScanAccess[] = [
  {
    id: 'scan-1',
    attendeeName: 'Nombre Sonora',
    timestamp: '08:00 : 23 15:27',
    avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&auto=format&fit=crop&q=80',
    status: 'EXITO',
  },
  {
    id: 'scan-2',
    attendeeName: 'Nombro Sonora',
    timestamp: '08:00 : 23 16:30',
    avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=100&auto=format&fit=crop&q=80',
    status: 'EXITO',
  },
  {
    id: 'scan-3',
    attendeeName: 'Nombre Sonora',
    timestamp: '08:00 : 23 16:30',
    avatar: 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=100&auto=format&fit=crop&q=80',
    status: 'REDUPLICADO',
  },
];

export const OrganizerDashboard: React.FC = () => {
  // Navigation active tab
  const [activeNav, setActiveNav] = useState<'agenda' | 'acreditacion' | 'espera' | 'estadisticas'>('agenda');

  // Load sessions from localStorage or fallback to defaults
  const [sessions, setSessions] = useState<SessionItem[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_SESSIONS);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed;
        }
      }
    } catch (err) {
      console.warn('Error reading sessions from localStorage:', err);
    }
    return DEFAULT_SESSIONS;
  });

  // Load recent scans from localStorage or fallback to defaults
  const [recentScans] = useState<QRScanAccess[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_SCANS);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed;
        }
      }
    } catch (err) {
      console.warn('Error reading scans from localStorage:', err);
    }
    return DEFAULT_SCANS;
  });

  // Sync sessions to localStorage whenever they change
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_SESSIONS, JSON.stringify(sessions));
    } catch (err) {
      console.error('Error saving sessions to localStorage:', err);
    }
  }, [sessions]);

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [successBanner, setSuccessBanner] = useState<string | null>(null);

  // All metrics in 0 as requested
  const metrics: RealtimeMetrics = {
    totalOccupancyPercentage: 0,
    qrAttendanceCurrent: 0,
    qrAttendanceTotal: 0,
    waitlistCount: 0,
    satisfactionScore: 0.0,
  };

  // Handler for creating a session (US-00) with local persistence
  const handleSaveSession = (newSessionData: Omit<SessionItem, 'id' | 'reserved' | 'status'>) => {
    const newSession: SessionItem = {
      ...newSessionData,
      id: `ses-${Date.now().toString().slice(-4)}`,
      reserved: 0,
      status: 'normal',
    };

    setSessions((prev) => [newSession, ...prev]);
    setSuccessBanner(`¡Sesión "${newSession.name}" guardada localmente con cupo de ${newSession.capacity} plazas en ${newSession.location}!`);

    setTimeout(() => {
      setSuccessBanner(null);
    }, 6000);
  };

  // Handler to reduce capacity locally
  const handleReduceCapacity = (sessionId: string) => {
    setSessions((prev) =>
      prev.map((s) => {
        if (s.id === sessionId && s.capacity > 1) {
          const newCap = s.capacity - 1;
          return {
            ...s,
            capacity: newCap,
            reserved: Math.min(s.reserved, newCap),
          };
        }
        return s;
      })
    );
  };

  // Reset to initial demo data
  const handleResetData = () => {
    if (window.confirm('¿Deseas restaurar las sesiones por defecto en el almacenamiento local?')) {
      setSessions(DEFAULT_SESSIONS);
      localStorage.setItem(STORAGE_KEY_SESSIONS, JSON.stringify(DEFAULT_SESSIONS));
      setSuccessBanner('Datos restaurados correctamente en almacenamiento local.');
      setTimeout(() => setSuccessBanner(null), 4000);
    }
  };

  return (
    <div className="flex h-screen w-full bg-[#f4f7fb] overflow-hidden text-slate-800 antialiased font-sans">
      {/* 1. LEFT SIDEBAR (Restored original #0c1e38) */}
      <aside className="w-56 shrink-0 bg-[#0c1e38] flex flex-col justify-between text-slate-300 select-none shadow-md">
        <div>
          {/* Logo Brand */}
          <div className="h-16 px-5 flex items-center gap-2.5 border-b border-slate-800/80">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-cyan-400 to-teal-400 flex items-center justify-center text-[#0c1e38] shadow-sm font-bold">
              <svg viewBox="0 0 24 24" className="w-5 h-5 fill-current">
                <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5" />
              </svg>
            </div>
            <span className="font-extrabold text-lg tracking-tight text-white">
              EventoVivo
            </span>
          </div>

          {/* Navigation Links */}
          <nav className="p-3 space-y-1 text-xs font-medium">
            <button
              onClick={() => setActiveNav('agenda')}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all cursor-pointer ${
                activeNav === 'agenda'
                  ? 'bg-[#152e53] text-white font-semibold shadow-inner'
                  : 'text-slate-400 hover:text-white hover:bg-white/5'
              }`}
            >
              <Calendar className="w-4 h-4 text-cyan-400" />
              <span>Agenda</span>
            </button>

            <button
              onClick={() => setActiveNav('acreditacion')}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all cursor-pointer ${
                activeNav === 'acreditacion'
                  ? 'bg-[#152e53] text-white font-semibold shadow-inner'
                  : 'text-slate-400 hover:text-white hover:bg-white/5'
              }`}
            >
              <UserCheck className="w-4 h-4 text-slate-400" />
              <span>Acreditación</span>
            </button>

            <button
              onClick={() => setActiveNav('espera')}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all cursor-pointer ${
                activeNav === 'espera'
                  ? 'bg-[#152e53] text-white font-semibold shadow-inner'
                  : 'text-slate-400 hover:text-white hover:bg-white/5'
              }`}
            >
              <Users className="w-4 h-4 text-slate-400" />
              <span>Lista de Espera</span>
            </button>

            <button
              onClick={() => setActiveNav('estadisticas')}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all cursor-pointer ${
                activeNav === 'estadisticas'
                  ? 'bg-[#152e53] text-white font-semibold shadow-inner'
                  : 'text-slate-400 hover:text-white hover:bg-white/5'
              }`}
            >
              <BarChart3 className="w-4 h-4 text-slate-400" />
              <span>Estadísticas</span>
            </button>
          </nav>
        </div>

        {/* Footer info & LocalStorage Status */}
        <div className="p-3 m-3 bg-[#132744] rounded-2xl border border-cyan-500/20 text-[10px] text-slate-300 flex items-center justify-between">
          <span className="text-cyan-300 font-medium">Local Storage Activo</span>
          <button
            onClick={handleResetData}
            title="Restaurar sesiones iniciales"
            className="p-1 hover:text-white text-slate-400 rounded transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>
      </aside>

      {/* 2. MAIN CONTENT AREA */}
      <main className="flex-1 flex flex-col h-screen overflow-y-auto">
        {/* Top Institution Header */}
        <header className="h-14 px-6 bg-white border-b border-slate-200 flex items-center justify-between shrink-0">
          <div>
            <h1 className="text-xs font-semibold text-slate-700 tracking-wide uppercase">
              Universidad Laica Eloy Alfaro de Manabí
            </h1>
            <p className="text-[10px] text-slate-400">
              Panel de Control - Organizador · Módulo de Gestión de Sesiones
            </p>
          </div>

          {/* Header Actions: Profile Avatar in Neutral Gray */}
          <div className="flex items-center gap-3">
            <button className="relative p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-50 cursor-pointer">
              <Bell className="w-4 h-4" />
              <span className="absolute top-1 right-1 w-2 h-2 bg-rose-500 rounded-full" />
            </button>
            <div className="flex items-center gap-2 pl-2 border-l border-slate-200">
              <div 
                className="w-8 h-8 rounded-full bg-slate-200 text-slate-500 flex items-center justify-center font-medium ring-2 ring-slate-300/80 shadow-xs"
                title="Organizador (Perfil)"
              >
                <User className="w-4 h-4 text-slate-500" />
              </div>
            </div>
          </div>
        </header>

        {/* Dashboard Body */}
        <div className="p-5 space-y-5 max-w-7xl mx-auto w-full">
          {/* Success Banner if session created */}
          {successBanner && (
            <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-2xl text-emerald-800 text-xs flex items-center justify-between shadow-xs animate-in fade-in duration-200">
              <div className="flex items-center gap-2 font-medium">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>{successBanner}</span>
              </div>
              <button
                onClick={() => setSuccessBanner(null)}
                className="text-emerald-600 hover:text-emerald-900 font-bold px-2 cursor-pointer"
              >
                ×
              </button>
            </div>
          )}

          {/* Section: Métricas de tiempo real (todas en 0) */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-sm font-bold text-slate-800">
                Métricas de tiempo real
              </h2>
              <button
                onClick={() => setIsModalOpen(true)}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-[#0c1e38] hover:bg-[#152e53] text-white rounded-xl text-xs font-semibold shadow-xs transition-colors cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Crear Sesión</span>
              </button>
            </div>

            {/* 4 Metric Cards in 0 */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
              {/* 1. Ocupación Total: 0% */}
              <div className="bg-white rounded-2xl p-4 border border-slate-100 shadow-xs flex items-center justify-between">
                <div>
                  <span className="text-[11px] font-medium text-slate-500 block">
                    Ocupación Total
                  </span>
                  <div className="text-2xl font-black text-slate-900 mt-0.5">
                    {metrics.totalOccupancyPercentage}%
                  </div>
                  {/* Empty/Zero Progress bar */}
                  <div className="w-16 h-1 bg-slate-100 rounded-full mt-1.5" />
                </div>
                <div className="w-10 h-10 rounded-xl bg-emerald-50 border border-emerald-100 flex items-center justify-center text-emerald-600">
                  <QrCode className="w-5 h-5" />
                </div>
              </div>

              {/* 2. Asistencias QR: 0/0 */}
              <div className="bg-white rounded-2xl p-4 border border-slate-100 shadow-xs flex items-center justify-between">
                <div>
                  <span className="text-[11px] font-medium text-slate-500 block">
                    Asistencias QR
                  </span>
                  <div className="text-2xl font-black text-slate-900 mt-0.5">
                    {metrics.qrAttendanceCurrent}/{metrics.qrAttendanceTotal}
                  </div>
                </div>
                <div className="w-10 h-10 rounded-xl bg-cyan-50 border border-cyan-100 flex items-center justify-center text-cyan-600">
                  <QrCode className="w-5 h-5" />
                </div>
              </div>

              {/* 3. En Lista de Espera: 0 */}
              <div className="bg-white rounded-2xl p-4 border border-slate-100 shadow-xs flex items-center justify-between">
                <div>
                  <span className="text-[11px] font-medium text-slate-500 block">
                    En Lista de Espera
                  </span>
                  <div className="text-2xl font-black text-slate-900 mt-0.5">
                    {metrics.waitlistCount}
                  </div>
                </div>
                <div className="w-10 h-10 rounded-xl bg-amber-50 border border-amber-100 flex items-center justify-center text-amber-600">
                  <Users className="w-5 h-5" />
                </div>
              </div>

              {/* 4. Satisfacción: 0.0 ★ */}
              <div className="bg-white rounded-2xl p-4 border border-slate-100 shadow-xs flex items-center justify-between">
                <div>
                  <span className="text-[11px] font-medium text-slate-500 block">
                    Satisfacción
                  </span>
                  <div className="text-2xl font-black text-slate-900 mt-0.5 flex items-center gap-1">
                    {metrics.satisfactionScore} <span className="text-amber-400 text-lg">★</span>
                  </div>
                </div>
                <div className="w-10 h-10 rounded-xl bg-sky-50 border border-sky-100 flex items-center justify-center text-sky-600">
                  <ThumbsUp className="w-4 h-4" />
                </div>
              </div>
            </div>
          </div>

          {/* Section: Main Split (Gestión de Sesiones + Últimos Accesos QR) */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            {/* Left Box: Gestión de Sesiones */}
            <div className="lg:col-span-8 bg-white rounded-2xl border border-slate-100 shadow-xs p-5 space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <h3 className="text-sm font-bold text-slate-900">
                    Gestión de Sesiones
                  </h3>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 font-semibold">
                    {sessions.length} sesiones
                  </span>
                </div>
                <button
                  onClick={() => setIsModalOpen(true)}
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-[#0c1e38] hover:bg-[#152e53] text-white rounded-xl text-xs font-semibold shadow-xs transition-colors cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Crear Sesión</span>
                </button>
              </div>

              {/* Table of Sessions */}
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="text-slate-400 font-medium border-b border-slate-100 pb-2">
                      <th className="py-2.5 font-semibold text-slate-500">Taller / Evento</th>
                      <th className="py-2.5 font-semibold text-slate-500">Horario</th>
                      <th className="py-2.5 font-semibold text-slate-500">Ubicación</th>
                      <th className="py-2.5 font-semibold text-slate-500">Cupos</th>
                      <th className="py-2.5 font-semibold text-slate-500 text-right">Estado</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-50">
                    {sessions.map((session, index) => (
                      <tr key={session.id} className="hover:bg-slate-50/60 transition-colors">
                        <td className="py-3 pr-2 font-medium text-slate-800">
                          {session.name}
                        </td>
                        <td className="py-3 px-2 text-slate-500 font-mono text-[11px]">
                          {session.startTime} - {session.endTime}
                        </td>
                        <td className="py-3 px-2 text-slate-600">
                          <span className="flex items-center gap-1">
                            <MapPin className="w-3.5 h-3.5 text-slate-400" />
                            {session.location}
                          </span>
                        </td>
                        <td className="py-3 px-2">
                          <span
                            className={`font-semibold ${
                              session.reserved >= session.capacity
                                ? 'text-rose-600'
                                : 'text-slate-700'
                            }`}
                          >
                            {session.reserved}/{session.capacity}
                            {session.reserved >= session.capacity && (
                              <span className="text-[10px] text-rose-500 font-normal ml-1">
                                (Lleno)
                              </span>
                            )}
                          </span>
                        </td>
                        <td className="py-3 pl-2 text-right">
                          {index === 0 ? (
                            <button 
                              onClick={() => handleReduceCapacity(session.id)}
                              className="px-3 py-1 rounded-lg text-[11px] font-semibold bg-rose-500 hover:bg-rose-600 text-white shadow-xs transition-colors cursor-pointer"
                              title="Reducir 1 plaza de aforo"
                            >
                              Reducir Aforo
                            </button>
                          ) : index === 1 ? (
                            <button 
                              onClick={() => handleReduceCapacity(session.id)}
                              className="px-3 py-1 rounded-lg text-[11px] font-semibold bg-sky-100 hover:bg-sky-200 text-sky-800 transition-colors cursor-pointer"
                              title="Reducir 1 plaza de aforo"
                            >
                              Reducir Aforo
                            </button>
                          ) : (
                            <button className="px-3 py-1 rounded-lg text-[11px] font-medium border border-slate-200 hover:bg-slate-100 text-slate-600 transition-colors cursor-pointer">
                              Editar Sesión
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Table Pagination */}
              <div className="pt-2 flex items-center justify-between text-xs text-slate-400 border-t border-slate-100">
                <span className="text-[11px]">Showing soc: 1 / 10</span>
                <div className="flex items-center gap-1">
                  <button className="p-1 rounded border border-slate-200 hover:bg-slate-50 text-slate-400 cursor-pointer">
                    <ChevronLeft className="w-3.5 h-3.5" />
                  </button>
                  <button className="p-1 rounded border border-slate-200 hover:bg-slate-50 text-slate-400 cursor-pointer">
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>

            {/* Right Box: Últimos Accesos QR (3 accesos) */}
            <div className="lg:col-span-4 bg-white rounded-2xl border border-slate-100 shadow-xs p-5 space-y-3.5">
              <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                <h3 className="text-sm font-bold text-slate-900">
                  Últimos Accesos QR
                </h3>
                <span className="text-[10px] text-slate-400 font-mono">En vivo</span>
              </div>

              {/* Access List: Exactly 3 items */}
              <div className="space-y-3">
                {recentScans.map((scan) => (
                  <div key={scan.id} className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <img
                        src={scan.avatar}
                        alt={scan.attendeeName}
                        className="w-7 h-7 rounded-full object-cover shrink-0 ring-1 ring-slate-100"
                      />
                      <div className="min-w-0">
                        <p className="font-semibold text-slate-800 truncate text-[11px]">
                          {scan.attendeeName}
                        </p>
                        <p className="text-[10px] text-slate-400 font-mono">
                          {scan.timestamp}
                        </p>
                      </div>
                    </div>

                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-bold tracking-wider shrink-0 uppercase ${
                        scan.status === 'EXITO'
                          ? 'bg-emerald-100 text-emerald-700'
                          : 'bg-rose-100 text-rose-700'
                      }`}
                    >
                      {scan.status}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* US-00 Modal */}
      <CreateSessionModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSaveSession={handleSaveSession}
        existingSessions={sessions}
      />
    </div>
  );
};
