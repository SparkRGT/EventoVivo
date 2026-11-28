import React, { useState } from 'react';
import type { QRScanResult, AttendeeProfile } from '../../types';
import { 
  ScanLine, 
  CheckCircle2, 
  XCircle, 
  AlertCircle, 
  ShieldCheck, 
  Camera, 
  Repeat,
  History
} from 'lucide-react';

interface QRScannerViewProps {
  attendee: AttendeeProfile;
  recentScans: QRScanResult[];
  onRecordScan: (scan: QRScanResult) => void;
}

export const QRScannerView: React.FC<QRScannerViewProps> = ({
  attendee,
  recentScans,
  onRecordScan,
}) => {
  const [manualToken, setManualToken] = useState('');
  const [lastFeedback, setLastFeedback] = useState<QRScanResult | null>(null);

  const simulateScan = (type: 'valid' | 'duplicate' | 'invalid') => {
    const now = new Date().toLocaleTimeString();
    let result: QRScanResult;

    if (type === 'valid') {
      result = {
        token: attendee.qrCredentialToken,
        attendeeName: attendee.fullName,
        sessionTitle: 'Acceso General · Check-in Puerta Principal',
        status: 'valid',
        scannedAt: now,
        gatekeeper: 'Lector Móvil #01 (Staff)',
      };
    } else if (type === 'duplicate') {
      result = {
        token: attendee.qrCredentialToken,
        attendeeName: attendee.fullName,
        sessionTitle: 'Acceso General · Check-in Puerta Principal',
        status: 'already_checked_in',
        scannedAt: now,
        gatekeeper: 'Lector Móvil #01 (Staff)',
      };
    } else {
      result = {
        token: 'INVALID-FORGED-TOKEN-ERR403',
        attendeeName: 'Desconocido / Token No Encontrado',
        sessionTitle: 'Acceso Denegado',
        status: 'invalid_token',
        scannedAt: now,
        gatekeeper: 'Lector Móvil #01 (Staff)',
      };
    }

    setLastFeedback(result);
    onRecordScan(result);
  };

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualToken.trim()) return;

    const now = new Date().toLocaleTimeString();
    const isKnown = manualToken.includes('EV-2026') || manualToken.includes(attendee.id);

    const result: QRScanResult = {
      token: manualToken,
      attendeeName: isKnown ? attendee.fullName : 'Asistente Invitado',
      sessionTitle: 'Control de Aforo Sala',
      status: isKnown ? 'valid' : 'invalid_token',
      scannedAt: now,
      gatekeeper: 'Terminal Web QR',
    };

    setLastFeedback(result);
    onRecordScan(result);
    setManualToken('');
  };

  return (
    <div className="space-y-6">
      {/* Title */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Lector Web de Códigos QR</h2>
          <p className="text-xs text-slate-500">
            Validación criptográfica e idempotente para el control de accesos a salas y ponencias.
          </p>
        </div>
        <div className="flex items-center gap-2 text-xs font-mono text-emerald-700 bg-emerald-50 px-3 py-1.5 rounded-xl border border-emerald-200">
          <ShieldCheck className="w-4 h-4 text-emerald-600" />
          <span>Idempotencia Activada</span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Scanner Viewport & Simulator */}
        <div className="lg:col-span-6 space-y-4">
          <div className="bg-slate-900 rounded-3xl p-6 text-white text-center relative overflow-hidden shadow-lg min-h-[300px] flex flex-col justify-between items-center">
            {/* Viewfinder simulation */}
            <div className="w-full flex justify-between items-center text-xs text-slate-400">
              <span className="flex items-center gap-1.5">
                <Camera className="w-4 h-4 text-indigo-400 animate-pulse" />
                <span>Cámara Activa (Simulador Web)</span>
              </span>
              <span className="font-mono text-[10px] bg-slate-800 px-2 py-0.5 rounded">60 FPS</span>
            </div>

            <div className="relative my-6 w-48 h-48 border-2 border-indigo-400/80 rounded-2xl flex items-center justify-center p-2">
              <div className="absolute inset-0 bg-indigo-500/10 rounded-xl" />
              {/* Scan laser line animation */}
              <div className="w-full h-0.5 bg-indigo-400 shadow-[0_0_12px_#818cf8] animate-bounce" />
              <ScanLine className="w-12 h-12 text-indigo-400/30" />
            </div>

            <p className="text-xs text-slate-400">
              Apunta la credencial del asistente al visor óptico
            </p>
          </div>

          {/* Test Buttons to simulate scans */}
          <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3">
            <span className="text-xs font-semibold text-slate-700 block">
              Simular Lectura de Credencial (Test de Reglas de Negocio):
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <button
                onClick={() => simulateScan('valid')}
                className="px-3 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors shadow-xs cursor-pointer"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Escanear Válido</span>
              </button>
              <button
                onClick={() => simulateScan('duplicate')}
                className="px-3 py-2 bg-amber-500 hover:bg-amber-600 text-white rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors shadow-xs cursor-pointer"
              >
                <Repeat className="w-3.5 h-3.5" />
                <span>Simular Duplicado</span>
              </button>
              <button
                onClick={() => simulateScan('invalid')}
                className="px-3 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors shadow-xs cursor-pointer"
              >
                <XCircle className="w-3.5 h-3.5" />
                <span>Simular Inválido</span>
              </button>
            </div>

            {/* Manual Code Input Form */}
            <form onSubmit={handleManualSubmit} className="pt-2 flex gap-2">
              <input
                type="text"
                placeholder="O escribe un token manual (ej. EV-2026-AUTH...)"
                value={manualToken}
                onChange={(e) => setManualToken(e.target.value)}
                className="flex-1 px-3 py-1.5 text-xs border border-slate-200 rounded-xl focus:ring-2 focus:ring-violet-500 focus:outline-hidden"
              />
              <button
                type="submit"
                className="px-3 py-1.5 bg-slate-900 text-white rounded-xl text-xs font-medium hover:bg-slate-800 transition-colors cursor-pointer"
              >
                Validar
              </button>
            </form>
          </div>
        </div>

        {/* Right Column: Scan Result Feedback & Audit Log */}
        <div className="lg:col-span-6 space-y-4">
          {/* Last Result Box */}
          {lastFeedback ? (
            <div
              className={`p-5 rounded-2xl border transition-all ${
                lastFeedback.status === 'valid'
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-950'
                  : lastFeedback.status === 'already_checked_in'
                  ? 'bg-amber-50 border-amber-200 text-amber-950'
                  : 'bg-rose-50 border-rose-200 text-rose-950'
              }`}
            >
              <div className="flex items-start gap-3">
                {lastFeedback.status === 'valid' && (
                  <CheckCircle2 className="w-6 h-6 text-emerald-600 shrink-0 mt-0.5" />
                )}
                {lastFeedback.status === 'already_checked_in' && (
                  <AlertCircle className="w-6 h-6 text-amber-600 shrink-0 mt-0.5" />
                )}
                {lastFeedback.status === 'invalid_token' && (
                  <XCircle className="w-6 h-6 text-rose-600 shrink-0 mt-0.5" />
                )}

                <div className="space-y-1">
                  <h4 className="font-bold text-sm">
                    {lastFeedback.status === 'valid' && 'Acceso Permitido · Check-in Exitoso'}
                    {lastFeedback.status === 'already_checked_in' && 'Alerta: Credencial Ya Utilizada (Prevención Idempotente)'}
                    {lastFeedback.status === 'invalid_token' && 'Acceso Denegado · Token Criptográfico Inválido'}
                  </h4>
                  <p className="text-xs">
                    Asistente: <strong>{lastFeedback.attendeeName}</strong>
                  </p>
                  <p className="text-[11px] opacity-80 font-mono">
                    Token: {lastFeedback.token} · Hora: {lastFeedback.scannedAt}
                  </p>
                </div>
              </div>
            </div>
          ) : (
            <div className="p-5 rounded-2xl border border-dashed border-slate-200 bg-white text-center text-xs text-slate-400">
              Presiona uno de los botones para ver el resultado de la validación en tiempo real.
            </div>
          )}

          {/* Scan Audit Log */}
          <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs">
            <div className="p-3.5 border-b border-slate-100 flex items-center justify-between text-xs font-semibold text-slate-700">
              <span className="flex items-center gap-1.5">
                <History className="w-4 h-4 text-violet-600" />
                Registro Reciente de Validaciones QR
              </span>
              <span className="text-[11px] text-slate-400">{recentScans.length} registros</span>
            </div>

            <div className="divide-y divide-slate-100 max-h-72 overflow-y-auto">
              {recentScans.map((scan, idx) => (
                <div key={idx} className="p-3 text-xs flex items-center justify-between gap-3">
                  <div className="space-y-0.5">
                    <p className="font-semibold text-slate-900">{scan.attendeeName}</p>
                    <p className="text-[11px] text-slate-500 font-mono truncate max-w-xs">
                      {scan.token}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <span
                      className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold ${
                        scan.status === 'valid'
                          ? 'bg-emerald-100 text-emerald-800'
                          : scan.status === 'already_checked_in'
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-rose-100 text-rose-800'
                      }`}
                    >
                      {scan.status === 'valid'
                        ? 'Acceso OK'
                        : scan.status === 'already_checked_in'
                        ? 'Doble Entrada'
                        : 'Rechazado'}
                    </span>
                    <p className="text-[10px] text-slate-400 mt-0.5">{scan.scannedAt}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
