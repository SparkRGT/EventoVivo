import React from 'react';
import type { UserRole } from '../types';
import { 
  Calendar, 
  Ticket, 
  QrCode, 
  Settings, 
  ScanLine, 
  BarChart3, 
  UserCheck, 
  ShieldCheck,
  Sparkles
} from 'lucide-react';

interface NavbarProps {
  currentRole: UserRole;
  onRoleChange: (role: UserRole) => void;
  activeTab: string;
  onTabChange: (tab: string) => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentRole,
  onRoleChange,
  activeTab,
  onTabChange,
}) => {
  return (
    <header className="sticky top-0 z-50 bg-white/95 backdrop-blur-md border-b border-slate-200 shadow-xs">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Brand */}
          <div className="flex items-center gap-3">
            <div className={`h-10 w-10 rounded-xl flex items-center justify-center border shadow-md ${
              currentRole === 'organizer'
                ? 'bg-violet-50 text-violet-700 border-violet-200 shadow-violet-100'
                : 'bg-indigo-50 text-indigo-700 border-indigo-200 shadow-indigo-100'
            }`}>
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-bold text-xl tracking-tight text-slate-900">EventoVivo</span>
                <span className="text-[10px] font-semibold tracking-wider uppercase px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200">
                  SPA Demo
                </span>
              </div>
              <p className="text-xs text-slate-500 hidden sm:block">
                Gestión de eventos, aforo y control de acceso QR
              </p>
            </div>
          </div>

          {/* Role Switcher */}
          <div className="flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200">
            <button
              onClick={() => {
                onRoleChange('participant');
                onTabChange('catalog');
              }}
              className={`flex items-center gap-2 px-3 py-1.5 text-xs font-medium rounded-lg transition-all ${
                currentRole === 'participant'
                  ? 'bg-white text-indigo-700 shadow-xs font-semibold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <UserCheck className="w-3.5 h-3.5" />
              <span>Participante</span>
            </button>
            <button
              onClick={() => {
                onRoleChange('organizer');
                onTabChange('sessions-admin');
              }}
              className={`flex items-center gap-2 px-3 py-1.5 text-xs font-medium rounded-lg transition-all ${
                currentRole === 'organizer'
                  ? 'bg-white text-violet-700 shadow-xs font-semibold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Organizador</span>
            </button>
          </div>
        </div>

        {/* Navigation Tabs based on Role */}
        <div className="flex overflow-x-auto gap-2 py-2 border-t border-slate-100 text-sm">
          {currentRole === 'participant' ? (
            <>
              <button
                onClick={() => onTabChange('catalog')}
                className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg whitespace-nowrap transition-colors ${
                  activeTab === 'catalog'
                    ? 'bg-indigo-50 text-indigo-700 font-semibold border border-indigo-200'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`}
              >
                <Calendar className="w-4 h-4" />
                <span>Catálogo de Sesiones</span>
              </button>
              <button
                onClick={() => onTabChange('reservations')}
                className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg whitespace-nowrap transition-colors ${
                  activeTab === 'reservations'
                    ? 'bg-indigo-50 text-indigo-700 font-semibold border border-indigo-200'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`}
              >
                <Ticket className="w-4 h-4" />
                <span>Mis Reservas & Lista de Espera</span>
              </button>
              <button
                onClick={() => onTabChange('qr-credential')}
                className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg whitespace-nowrap transition-colors ${
                  activeTab === 'qr-credential'
                    ? 'bg-indigo-50 text-indigo-700 font-semibold border border-indigo-200'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`}
              >
                <QrCode className="w-4 h-4" />
                <span>Mi Credencial QR</span>
              </button>
            </>
          ) : (
            <>
              <button
                onClick={() => onTabChange('sessions-admin')}
                className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg whitespace-nowrap transition-colors ${
                  activeTab === 'sessions-admin'
                    ? 'bg-violet-50 text-violet-700 font-semibold border border-violet-200'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`}
              >
                <Settings className="w-4 h-4" />
                <span>Administración de Sesiones & Aforos</span>
              </button>
              <button
                onClick={() => onTabChange('qr-scanner')}
                className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg whitespace-nowrap transition-colors ${
                  activeTab === 'qr-scanner'
                    ? 'bg-violet-50 text-violet-700 font-semibold border border-violet-200'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`}
              >
                <ScanLine className="w-4 h-4" />
                <span>Lector Web de QR</span>
              </button>
              <button
                onClick={() => onTabChange('metrics')}
                className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg whitespace-nowrap transition-colors ${
                  activeTab === 'metrics'
                    ? 'bg-violet-50 text-violet-700 font-semibold border border-violet-200'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`}
              >
                <BarChart3 className="w-4 h-4" />
                <span>Panel de Métricas</span>
              </button>
            </>
          )}
        </div>
      </div>
    </header>
  );
};
