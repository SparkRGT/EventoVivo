import React, { useState } from 'react';
import type { Session } from '../../types';
import { 
  Plus, 
  Users, 
  Clock, 
  MapPin, 
  FileCheck2,
  X
} from 'lucide-react';

interface SessionManagementProps {
  sessions: Session[];
  onAddSession: (newSession: Omit<Session, 'id' | 'reservedCount' | 'waitlistCount' | 'status'>) => void;
  onUpdateCapacity: (sessionId: string, newCapacity: number) => void;
}

export const SessionManagement: React.FC<SessionManagementProps> = ({
  sessions,
  onAddSession,
  onUpdateCapacity,
}) => {
  const [showModal, setShowModal] = useState(false);
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    speaker: '',
    speakerRole: '',
    room: 'Auditorio Principal A',
    date: '2026-12-05',
    startTime: '10:00',
    endTime: '11:30',
    category: 'Arquitectura',
    capacity: 100,
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.title || !formData.speaker) {
      alert('Por favor completa los campos principales');
      return;
    }
    onAddSession(formData);
    setShowModal(false);
    setFormData({
      title: '',
      description: '',
      speaker: '',
      speakerRole: '',
      room: 'Auditorio Principal A',
      date: '2026-12-05',
      startTime: '10:00',
      endTime: '11:30',
      category: 'Arquitectura',
      capacity: 100,
    });
  };

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Administración de Sesiones y Aforos</h2>
          <p className="text-xs text-slate-500">
            Control de capacidad por sala, programación horaria y auditoría de disponibilidad.
          </p>
        </div>
        <button
          onClick={() => setShowModal(true)}
          className="flex items-center gap-2 px-4 py-2 bg-violet-600 hover:bg-violet-700 text-white rounded-xl text-xs font-semibold shadow-xs transition-colors cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Crear Nueva Sesión</span>
        </button>
      </div>

      {/* Info Alert regarding ACID and row locking */}
      <div className="bg-violet-50/70 border border-violet-200 rounded-2xl p-4 flex items-start gap-3 text-xs text-violet-900">
        <FileCheck2 className="w-5 h-5 text-violet-600 shrink-0 mt-0.5" />
        <div>
          <strong className="font-semibold">Control de Concurrencia a Nivel de Base de Datos:</strong>
          <p className="text-violet-800 mt-0.5">
            Las modificaciones de aforo y asignaciones de reservas se respaldan mediante transacciones ACID y bloqueos a nivel de fila (`SELECT ... FOR UPDATE` en PostgreSQL) para prevenir sobreventa o inconsistencias en altas cargas concurrentes.
          </p>
        </div>
      </div>

      {/* Sessions Management Table / Cards */}
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs">
        <div className="p-4 border-b border-slate-100 flex items-center justify-between">
          <span className="text-xs font-semibold text-slate-700">
            Listado de Sesiones Activas ({sessions.length})
          </span>
          <span className="text-[11px] text-slate-400">
            Aforo Total Programado: {sessions.reduce((acc, s) => acc + s.capacity, 0)} plazas
          </span>
        </div>

        <div className="divide-y divide-slate-100">
          {sessions.map((session) => {
            const reservedPercent = Math.min(
              100,
              Math.round((session.reservedCount / session.capacity) * 100)
            );

            return (
              <div
                key={session.id}
                className="p-4 sm:p-5 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4 hover:bg-slate-50/60 transition-colors"
              >
                <div className="space-y-1.5 flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                      {session.category}
                    </span>
                    <span className="text-xs font-mono text-slate-400">
                      ID: {session.id}
                    </span>
                    {session.reservedCount >= session.capacity && (
                      <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-rose-50 text-rose-600 border border-rose-200">
                        Lleno ({session.waitlistCount} en cola)
                      </span>
                    )}
                  </div>

                  <h4 className="font-semibold text-slate-900 text-sm sm:text-base">
                    {session.title}
                  </h4>

                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
                    <span>
                      Ponente: <strong className="text-slate-700">{session.speaker}</strong>
                    </span>
                    <span className="flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5" /> {session.startTime} - {session.endTime}
                    </span>
                    <span className="flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5" /> {session.room}
                    </span>
                  </div>
                </div>

                {/* Capacity Controls & Stats */}
                <div className="w-full lg:w-72 bg-slate-50 rounded-xl p-3 border border-slate-200/80 space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-600 font-medium flex items-center gap-1">
                      <Users className="w-3.5 h-3.5 text-slate-400" />
                      Ocupación
                    </span>
                    <span className="font-mono text-slate-700 font-bold">
                      {session.reservedCount} / {session.capacity} ({reservedPercent}%)
                    </span>
                  </div>

                  <div className="w-full bg-slate-200 h-2 rounded-full overflow-hidden">
                    <div
                      className={`h-full transition-all ${
                        reservedPercent >= 100
                          ? 'bg-rose-500'
                          : reservedPercent > 80
                          ? 'bg-amber-500'
                          : 'bg-violet-600'
                      }`}
                      style={{ width: `${reservedPercent}%` }}
                    />
                  </div>

                  <div className="flex items-center justify-between pt-1 border-t border-slate-200/60 text-xs">
                    <span className="text-[11px] text-slate-500">Ajuste de Aforo:</span>
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => onUpdateCapacity(session.id, Math.max(session.reservedCount, session.capacity - 5))}
                        className="px-2 py-0.5 bg-white border border-slate-200 rounded text-slate-700 hover:bg-slate-100 text-xs font-mono font-bold cursor-pointer"
                        title="Reducir 5 plazas (no menor que ocupación)"
                      >
                        -5
                      </button>
                      <button
                        onClick={() => onUpdateCapacity(session.id, session.capacity + 5)}
                        className="px-2 py-0.5 bg-white border border-slate-200 rounded text-slate-700 hover:bg-slate-100 text-xs font-mono font-bold cursor-pointer"
                        title="Aumentar 5 plazas"
                      >
                        +5
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Modal Nueva Sesión */}
      {showModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-slate-100 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-bold text-slate-900 text-base">Crear Nueva Sesión</h3>
              <button
                onClick={() => setShowModal(false)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-3.5 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Título de la Sesión</label>
                <input
                  type="text"
                  required
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  placeholder="Ej. Seguridad en APIs GraphQL"
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-violet-500 focus:outline-hidden"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Descripción</label>
                <textarea
                  rows={2}
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Resumen temático de la sesión..."
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-violet-500 focus:outline-hidden"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Ponente</label>
                  <input
                    type="text"
                    required
                    value={formData.speaker}
                    onChange={(e) => setFormData({ ...formData, speaker: e.target.value })}
                    placeholder="Dra. Laura Pérez"
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-violet-500 focus:outline-hidden"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Rol / Cargo</label>
                  <input
                    type="text"
                    value={formData.speakerRole}
                    onChange={(e) => setFormData({ ...formData, speakerRole: e.target.value })}
                    placeholder="Security Researcher"
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-violet-500 focus:outline-hidden"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Sala / Auditorio</label>
                  <select
                    value={formData.room}
                    onChange={(e) => setFormData({ ...formData, room: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-violet-500 focus:outline-hidden bg-white"
                  >
                    <option value="Auditorio Principal A">Auditorio Principal A</option>
                    <option value="Sala B (Tech Lab)">Sala B (Tech Lab)</option>
                    <option value="Sala C">Sala C</option>
                    <option value="Sala D (Workshop)">Sala D (Workshop)</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Aforo Máximo</label>
                  <input
                    type="number"
                    min={5}
                    max={500}
                    value={formData.capacity}
                    onChange={(e) => setFormData({ ...formData, capacity: Number(e.target.value) })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-violet-500 focus:outline-hidden"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Hora Inicio</label>
                  <input
                    type="time"
                    value={formData.startTime}
                    onChange={(e) => setFormData({ ...formData, startTime: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-violet-500 focus:outline-hidden"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Hora Fin</label>
                  <input
                    type="time"
                    value={formData.endTime}
                    onChange={(e) => setFormData({ ...formData, endTime: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-violet-500 focus:outline-hidden"
                  />
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 border border-slate-200 rounded-xl text-slate-600 hover:bg-slate-50 font-medium cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-violet-600 hover:bg-violet-700 text-white rounded-xl font-semibold shadow-xs cursor-pointer"
                >
                  Guardar Sesión
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
