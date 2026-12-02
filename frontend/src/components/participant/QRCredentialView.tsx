import React from 'react';
import { QRCodeSVG } from 'qrcode.react';
import type { AttendeeProfile, Reservation } from '../../types';
import {
  AlertCircle,
  Calendar,
  Download,
  Mail,
  MapPin,
  QrCode,
  ShieldCheck,
} from 'lucide-react';

interface QRCredentialViewProps {
  attendee: AttendeeProfile;
  reservations: Reservation[];
}

function downloadQrCredential(svg: SVGSVGElement, sessionTitle: string): void {
  const serialized = new XMLSerializer().serializeToString(svg);
  const sourceUrl = URL.createObjectURL(
    new Blob([serialized], { type: 'image/svg+xml;charset=utf-8' })
  );
  const image = new Image();

  image.onload = () => {
    const scale = 4;
    const size = 190 * scale;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const context = canvas.getContext('2d');
    if (!context) {
      URL.revokeObjectURL(sourceUrl);
      return;
    }

    context.fillStyle = '#ffffff';
    context.fillRect(0, 0, size, size);
    context.drawImage(image, 0, 0, size, size);
    URL.revokeObjectURL(sourceUrl);

    canvas.toBlob((blob) => {
      if (!blob) return;
      const downloadUrl = URL.createObjectURL(blob);
      const link = document.createElement('a');
      const safeTitle =
        sessionTitle
          .normalize('NFD')
          .replace(/[\u0300-\u036f]/g, '')
          .replace(/[^a-z0-9]+/gi, '-')
          .replace(/^-+|-+$/g, '')
          .toLowerCase() || 'credencial';
      link.href = downloadUrl;
      link.download = `credencial-${safeTitle}.png`;
      link.click();
      URL.revokeObjectURL(downloadUrl);
    }, 'image/png');
  };

  image.onerror = () => URL.revokeObjectURL(sourceUrl);
  image.src = sourceUrl;
}

export const QRCredentialView: React.FC<QRCredentialViewProps> = ({
  attendee,
  reservations,
}) => {
  const confirmedSessions = reservations.filter((reservation) => reservation.status === 'confirmed');

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="text-center space-y-1">
        <h2 className="text-xl font-bold text-slate-900">Credencial Digital & Código QR</h2>
        <p className="text-xs text-slate-500">
          Cada sesión confirmada tiene su propio token. Preséntalo en el lector de acceso de la
          sala para registrar tu asistencia.
        </p>
      </div>

      <div className="relative overflow-hidden rounded-3xl border border-slate-200 bg-white p-5 sm:p-6 shadow-sm">
        <div className="absolute left-0 right-0 top-0 h-2 bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500" />

        <div className="flex flex-col gap-2 pt-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full border border-indigo-200 bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
              <ShieldCheck className="h-4 w-4" />
              <span>Pase Oficial {attendee.ticketType}</span>
            </div>
            <h3 className="mt-2 text-2xl font-bold text-slate-900">{attendee.fullName}</h3>
            <p className="mt-0.5 flex items-center gap-1.5 text-xs text-slate-500">
              <Mail className="h-3.5 w-3.5" />
              <span>{attendee.email}</span>
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-[11px] text-slate-500">
            Tokens emitidos por inscripción · validación idempotente en puerta.
          </div>
        </div>
      </div>

      {confirmedSessions.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-200 bg-white p-10 text-center">
          <QrCode className="mx-auto h-9 w-9 text-slate-300" />
          <p className="mt-2 text-sm font-semibold text-slate-700">Sin credenciales activas</p>
          <p className="mx-auto mt-1 max-w-md text-xs text-slate-500">
            Reserva una plaza en el catálogo. Al confirmarse la inscripción se emitirá un código QR
            único para esa sesión.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {confirmedSessions.map((reservation) => (
            <div
              key={reservation.id}
              className="flex flex-col items-center gap-3 rounded-2xl border border-slate-200 bg-white p-5 text-center shadow-xs"
            >
              <div className="w-full">
                <h4 className="truncate text-sm font-semibold text-slate-900">
                  {reservation.sessionTitle}
                </h4>
                <div className="mt-1 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-[11px] text-slate-500">
                  <span className="inline-flex items-center gap-1">
                    <Calendar className="h-3.5 w-3.5 text-slate-400" />
                    {reservation.startTime} - {reservation.endTime}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5 text-slate-400" />
                    {reservation.room}
                  </span>
                </div>
              </div>

              {reservation.qrCodeToken ? (
                <div
                  id={`qr-credential-${reservation.id}`}
                  className="rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50 p-3 shadow-inner"
                >
                  <QRCodeSVG
                    value={reservation.qrCodeToken}
                    size={190}
                    level="H"
                    includeMargin
                    className="rounded-lg shadow-xs"
                  />
                </div>
              ) : (
                <div className="flex min-h-[190px] w-full flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-amber-200 bg-amber-50 p-4 text-amber-700">
                  <AlertCircle className="h-6 w-6" />
                  <p className="text-xs font-semibold">Credencial pendiente</p>
                  <p className="text-[11px]">Vuelve a inscribirte o pide soporte al organizador.</p>
                </div>
              )}

              <p className="w-full break-all rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 font-mono text-[10px] text-slate-500">
                Token: {reservation.qrCodeToken || 'No emitido'}
              </p>

              <button
                type="button"
                onClick={() => {
                  const container = document.getElementById(`qr-credential-${reservation.id}`);
                  const svg = container?.querySelector('svg');
                  if (svg) downloadQrCredential(svg, reservation.sessionTitle);
                }}
                disabled={!reservation.qrCodeToken}
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-3 py-2 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-indigo-700 disabled:cursor-not-allowed disabled:bg-indigo-300"
              >
                <Download className="h-3.5 w-3.5" />
                Guardar credencial
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
