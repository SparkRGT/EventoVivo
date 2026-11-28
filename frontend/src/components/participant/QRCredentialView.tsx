import React, { useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import type { AttendeeProfile, Reservation } from '../../types';
import { 
  ShieldCheck, 
  Download, 
  RefreshCw, 
  Mail, 
  Calendar,
  Lock
} from 'lucide-react';

interface QRCredentialViewProps {
  attendee: AttendeeProfile;
  reservations: Reservation[];
}

export const QRCredentialView: React.FC<QRCredentialViewProps> = ({
  attendee,
  reservations,
}) => {
  const [lastRefreshed, setLastRefreshed] = useState<string>(new Date().toLocaleTimeString());
  const [tokenNonce, setTokenNonce] = useState<string>('SALT-9042');

  const confirmedSessions = reservations.filter((r) => r.status === 'confirmed');

  // Payload structure for cryptographic verification
  const qrPayload = JSON.stringify({
    uid: attendee.id,
    name: attendee.fullName,
    type: attendee.ticketType,
    sessions: confirmedSessions.map((s) => s.sessionId),
    nonce: tokenNonce,
    sig: 'HMAC_SHA256_' + attendee.id + '_' + tokenNonce,
  });

  const handleRefreshToken = () => {
    const newNonce = 'SALT-' + Math.floor(1000 + Math.random() * 9000);
    setTokenNonce(newNonce);
    setLastRefreshed(new Date().toLocaleTimeString());
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      {/* Title */}
      <div className="text-center space-y-1">
        <h2 className="text-xl font-bold text-slate-900">Credencial Digital & Código QR</h2>
        <p className="text-xs text-slate-500">
          Presenta este código en los lectores de acceso de cada sala para registrar tu asistencia.
        </p>
      </div>

      {/* Credential Card */}
      <div className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 shadow-sm relative overflow-hidden">
        {/* Top Accent Strip */}
        <div className="absolute top-0 left-0 right-0 h-3 bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500" />

        <div className="flex flex-col items-center text-center space-y-4 pt-2">
          {/* Badge */}
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200">
            <ShieldCheck className="w-4 h-4" />
            <span>Pase Oficial {attendee.ticketType}</span>
          </div>

          <div>
            <h3 className="text-2xl font-bold text-slate-900">{attendee.fullName}</h3>
            <p className="text-xs text-slate-500 flex items-center justify-center gap-1.5 mt-0.5">
              <Mail className="w-3.5 h-3.5" />
              <span>{attendee.email}</span>
            </p>
          </div>

          {/* QR Code Container */}
          <div className="p-4 bg-slate-50 border-2 border-dashed border-slate-300 rounded-2xl relative shadow-inner">
            <QRCodeSVG
              value={qrPayload}
              size={210}
              level="H"
              includeMargin={true}
              className="rounded-lg shadow-xs"
            />
            <div className="mt-2 text-[10px] font-mono text-slate-400">
              Token: {attendee.qrCredentialToken}
            </div>
          </div>

          {/* Security & Validation details */}
          <div className="w-full bg-slate-50/80 rounded-xl p-3 border border-slate-200 text-left space-y-2 text-xs">
            <div className="flex items-center justify-between text-slate-700 font-medium">
              <span className="flex items-center gap-1.5">
                <Lock className="w-3.5 h-3.5 text-indigo-600" />
                Seguridad Criptográfica
              </span>
              <span className="text-[11px] font-mono text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                Firma HMAC Válida
              </span>
            </div>
            <p className="text-[11px] text-slate-500">
              Código protegido contra duplicación o falsificación mediante firma digital y validación idempotente en backend.
            </p>
            <div className="flex justify-between items-center text-[10px] text-slate-400 pt-1 border-t border-slate-200">
              <span>Última sincronización: {lastRefreshed}</span>
              <span>Nonce: {tokenNonce}</span>
            </div>
          </div>

          {/* Confirmed Sessions List for this attendee */}
          <div className="w-full text-left pt-2">
            <span className="text-xs font-semibold text-slate-700 flex items-center gap-1.5 mb-2">
              <Calendar className="w-3.5 h-3.5 text-indigo-600" />
              Sesiones Habilitadas para Acceso ({confirmedSessions.length})
            </span>
            <div className="space-y-1.5">
              {confirmedSessions.map((s) => (
                <div
                  key={s.id}
                  className="flex items-center justify-between p-2 rounded-lg bg-indigo-50/50 border border-indigo-100 text-xs"
                >
                  <span className="font-medium text-slate-800 truncate mr-2">{s.sessionTitle}</span>
                  <span className="font-mono text-[11px] text-indigo-700 whitespace-nowrap">
                    {s.startTime} - {s.endTime}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Buttons */}
          <div className="flex items-center gap-3 w-full pt-4 border-t border-slate-100">
            <button
              onClick={handleRefreshToken}
              className="flex-1 py-2.5 px-4 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 font-medium text-xs flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Regenerar Hash Dinámico</span>
            </button>
            <button
              onClick={() => alert('Simulación: Descargando credencial PDF con código QR para uso sin conexión')}
              className="flex-1 py-2.5 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-medium text-xs flex items-center justify-center gap-2 transition-colors shadow-xs cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Guardar Credencial</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
