import React, { useEffect, useRef, useState } from 'react';
import type { QRScanResult } from '../../types';
import { BrowserQRCodeReader, type IScannerControls } from '@zxing/browser';
import {
  ScanLine,
  CheckCircle2,
  XCircle,
  AlertCircle,
  ShieldCheck,
  Camera,
  CameraOff,
  Repeat,
  History,
} from 'lucide-react';

interface QRScannerViewProps {
  recentScans: QRScanResult[];
  onScan: (token: string) => void;
  demoToken?: string;
  lastFeedback: QRScanResult | null;
}

type CameraState = 'idle' | 'starting' | 'scanning' | 'scanned' | 'error';

function describeCameraError(error: unknown): string {
  const name = error instanceof DOMException ? error.name : '';
  switch (name) {
    case 'NotAllowedError':
      return 'Permiso de cámara denegado. Habilítalo en el navegador o usa el token manual.';
    case 'NotFoundError':
      return 'No se encontró una cámara disponible en este dispositivo.';
    case 'NotReadableError':
      return 'La cámara está ocupada por otra aplicación. Ciérrala e inténtalo de nuevo.';
    case 'OverconstrainedError':
      return 'La cámara no admite la configuración solicitada. Prueba con otra cámara.';
    case 'SecurityError':
      return 'La cámara requiere HTTPS o ejecutarse en localhost.';
    default:
      return 'No se pudo activar la cámara. Revisa los permisos del navegador o usa el token manual.';
  }
}

export const QRScannerView: React.FC<QRScannerViewProps> = ({
  recentScans,
  onScan,
  demoToken,
  lastFeedback,
}) => {
  const [manualToken, setManualToken] = useState('');
  const [cameraState, setCameraState] = useState<CameraState>('idle');
  const [cameraError, setCameraError] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const controlsRef = useRef<IScannerControls | null>(null);
  const onScanRef = useRef(onScan);
  const mountedRef = useRef(true);
  const runIdRef = useRef(0);
  const scannedRef = useRef(false);
  const feedback = lastFeedback;

  useEffect(() => {
    onScanRef.current = onScan;
  }, [onScan]);

  const releaseTracks = () => {
    const video = videoRef.current;
    const stream = video?.srcObject;
    if (stream instanceof MediaStream) {
      stream.getTracks().forEach((track) => track.stop());
    }
    if (video) video.srcObject = null;
  };

  const stopCamera = () => {
    controlsRef.current?.stop();
    controlsRef.current = null;
    releaseTracks();
  };

  useEffect(
    () => () => {
      mountedRef.current = false;
      runIdRef.current += 1;
      stopCamera();
    },
    []
  );

  const startCamera = async () => {
    setCameraError(null);

    if (!window.isSecureContext) {
      setCameraState('error');
      setCameraError('La cámara requiere HTTPS o ejecutarse en localhost.');
      return;
    }

    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraState('error');
      setCameraError('Este navegador no permite acceder a la cámara. Usa el token manual.');
      return;
    }

    if (!videoRef.current) return;

    const runId = runIdRef.current + 1;
    runIdRef.current = runId;
    scannedRef.current = false;
    setCameraState('starting');
    stopCamera();

    try {
      const reader = new BrowserQRCodeReader();
      const controls = await reader.decodeFromConstraints(
        { video: { facingMode: { ideal: 'environment' } } },
        videoRef.current,
        (result, _error, scannerControls) => {
          if (!result || runId !== runIdRef.current) return;
          scannedRef.current = true;
          scannerControls.stop();
          controlsRef.current = null;
          releaseTracks();
          onScanRef.current(result.getText());
          if (mountedRef.current) setCameraState('scanned');
        }
      );

      if (!mountedRef.current || runId !== runIdRef.current || scannedRef.current) {
        controls.stop();
        releaseTracks();
        return;
      }

      controlsRef.current = controls;
      setCameraState((current) => (current === 'starting' ? 'scanning' : current));
    } catch (error) {
      if (!mountedRef.current || runId !== runIdRef.current) return;
      stopCamera();
      setCameraState('error');
      setCameraError(describeCameraError(error));
    }
  };

  const handleStop = () => {
    runIdRef.current += 1;
    stopCamera();
    setCameraState('idle');
  };

  const lastCredentialToken = recentScans.find(
    (scan) => scan.status === 'valid' || scan.status === 'already_checked_in'
  )?.token;
  const duplicateToken = lastCredentialToken ?? demoToken ?? '';

  const handleManualSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!manualToken.trim()) return;
    onScan(manualToken.trim());
    setManualToken('');
  };

  const cameraLabel =
    cameraState === 'scanning'
      ? 'Cámara activa · buscando QR'
      : cameraState === 'starting'
        ? 'Activando cámara…'
        : cameraState === 'scanned'
          ? 'Lectura completada'
          : cameraState === 'error'
            ? 'Cámara no disponible'
            : 'Cámara desactivada';

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Lector Web de Códigos QR</h2>
          <p className="text-xs text-slate-500">
            Escanea con la cámara del móvil o del computador y valida el acceso de forma
            idempotente.
          </p>
        </div>
        <div className="flex items-center gap-2 text-xs font-mono text-emerald-700 bg-emerald-50 px-3 py-1.5 rounded-xl border border-emerald-200">
          <ShieldCheck className="w-4 h-4 text-emerald-600" />
          <span>Idempotencia Activada</span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6 space-y-4">
          <div className="relative overflow-hidden rounded-3xl border border-slate-800 bg-slate-950 shadow-lg">
            <video
              ref={videoRef}
              className={`h-[340px] w-full object-cover transition-opacity sm:h-[380px] ${
                cameraState === 'scanning' || cameraState === 'starting' || cameraState === 'scanned'
                  ? 'opacity-100'
                  : 'opacity-0'
              }`}
              playsInline
              muted
              autoPlay
            />

            <div className="pointer-events-none absolute inset-0 flex flex-col justify-between p-4 text-white">
              <div className="flex items-center justify-between text-xs text-slate-300">
                <span className="flex items-center gap-1.5 rounded-full bg-slate-900/70 px-2.5 py-1 backdrop-blur">
                  {cameraState === 'scanning' ? (
                    <Camera className="h-4 w-4 text-emerald-400" />
                  ) : (
                    <CameraOff className="h-4 w-4 text-slate-400" />
                  )}
                  <span>{cameraLabel}</span>
                </span>
                {cameraState === 'scanning' && (
                  <span className="rounded bg-slate-900/70 px-2 py-0.5 font-mono text-[10px] text-emerald-300 backdrop-blur">
                    ESCANEANDO
                  </span>
                )}
              </div>

              <div className="flex flex-1 items-center justify-center">
                <div className="relative flex h-48 w-48 items-center justify-center rounded-2xl border-2 border-indigo-400/80 bg-indigo-500/5 p-2 sm:h-56 sm:w-56">
                  <div className="absolute left-0 top-0 h-6 w-6 rounded-tl-xl border-l-4 border-t-4 border-cyan-300" />
                  <div className="absolute right-0 top-0 h-6 w-6 rounded-tr-xl border-r-4 border-t-4 border-cyan-300" />
                  <div className="absolute bottom-0 left-0 h-6 w-6 rounded-bl-xl border-b-4 border-l-4 border-cyan-300" />
                  <div className="absolute bottom-0 right-0 h-6 w-6 rounded-br-xl border-b-4 border-r-4 border-cyan-300" />
                  {cameraState === 'scanning' && (
                    <div className="h-0.5 w-full animate-bounce bg-indigo-400 shadow-[0_0_12px_#818cf8]" />
                  )}
                  <ScanLine className="h-12 w-12 text-indigo-300/30" />
                </div>
              </div>

              <p className="pb-1 text-center text-xs text-slate-300">
                {cameraState === 'scanning'
                  ? 'Apunta el QR de la credencial dentro del recuadro.'
                  : cameraState === 'scanned'
                    ? 'Código leído. Revisa el resultado y escanea el siguiente.'
                    : 'Activa la cámara para comenzar la validación.'}
              </p>
            </div>

            <div className="absolute inset-x-0 bottom-0 flex justify-center gap-2 p-4">
              {cameraState === 'idle' || cameraState === 'error' ? (
                <button
                  type="button"
                  onClick={startCamera}
                  className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white shadow-md hover:bg-emerald-700"
                >
                  <Camera className="h-4 w-4" />
                  Activar cámara
                </button>
              ) : cameraState === 'starting' ? (
                <span className="rounded-xl bg-slate-800 px-4 py-2 text-xs font-semibold text-slate-300">
                  Activando…
                </span>
              ) : cameraState === 'scanning' ? (
                <button
                  type="button"
                  onClick={handleStop}
                  className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-slate-800 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-700"
                >
                  <CameraOff className="h-4 w-4" />
                  Detener cámara
                </button>
              ) : (
                <button
                  type="button"
                  onClick={startCamera}
                  className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-md hover:bg-indigo-700"
                >
                  <Repeat className="h-4 w-4" />
                  Escanear otro QR
                </button>
              )}
            </div>
          </div>

          {cameraError && (
            <p role="alert" className="flex items-start gap-2 rounded-2xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{cameraError}</span>
            </p>
          )}

          <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-3">
            <form onSubmit={handleManualSubmit} className="flex flex-col gap-2 sm:flex-row">
              <input
                type="text"
                placeholder="Token manual de respaldo (ej. EV-2026-AUTH…)"
                value={manualToken}
                onChange={(event) => setManualToken(event.target.value)}
                className="flex-1 rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-indigo-400 focus:outline-hidden focus:ring-2 focus:ring-indigo-100"
              />
              <button
                type="submit"
                className="cursor-pointer rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
              >
                Validar token
              </button>
            </form>

            <details className="rounded-xl border border-slate-200 bg-slate-50 p-3">
              <summary className="cursor-pointer text-xs font-semibold text-slate-600">
                Modo de prueba sin cámara
              </summary>
              <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-3">
                <button
                  type="button"
                  onClick={() => onScan(demoToken ?? '')}
                  className="flex cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  QR válido
                </button>
                <button
                  type="button"
                  onClick={() => onScan(duplicateToken)}
                  className="flex cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-amber-500 px-3 py-2 text-xs font-semibold text-white hover:bg-amber-600"
                >
                  <Repeat className="h-3.5 w-3.5" />
                  Duplicado
                </button>
                <button
                  type="button"
                  onClick={() => onScan('FORGED-TOKEN-ERR403')}
                  className="flex cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-rose-600 px-3 py-2 text-xs font-semibold text-white hover:bg-rose-700"
                >
                  <XCircle className="h-3.5 w-3.5" />
                  Inválido
                </button>
              </div>
            </details>
          </div>
        </div>

        <div className="lg:col-span-6 space-y-4">
          {feedback ? (
            <div
              className={`rounded-2xl border p-5 transition-all ${
                feedback.status === 'valid'
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-950'
                  : feedback.status === 'already_checked_in'
                    ? 'border-amber-200 bg-amber-50 text-amber-950'
                    : 'border-rose-200 bg-rose-50 text-rose-950'
              }`}
            >
              <div className="flex items-start gap-3">
                {feedback.status === 'valid' && (
                  <CheckCircle2 className="mt-0.5 h-6 w-6 shrink-0 text-emerald-600" />
                )}
                {feedback.status === 'already_checked_in' && (
                  <AlertCircle className="mt-0.5 h-6 w-6 shrink-0 text-amber-600" />
                )}
                {feedback.status === 'invalid_token' && (
                  <XCircle className="mt-0.5 h-6 w-6 shrink-0 text-rose-600" />
                )}

                <div className="space-y-1">
                  <h4 className="text-sm font-bold">
                    {feedback.status === 'valid' && 'Acceso Permitido · Check-in Exitoso'}
                    {feedback.status === 'already_checked_in' &&
                      'Alerta: Credencial Ya Utilizada (Prevención Idempotente)'}
                    {feedback.status === 'invalid_token' &&
                      'Acceso Denegado · Token Criptográfico Inválido'}
                  </h4>
                  <p className="text-xs">
                    Asistente: <strong>{feedback.attendeeName}</strong>
                  </p>
                  <p className="font-mono text-[11px] opacity-80">
                    Token: {feedback.token} · Hora: {feedback.scannedAt}
                  </p>
                </div>
              </div>
            </div>
          ) : (
            <div className="rounded-2xl border border-dashed border-slate-200 bg-white p-5 text-center text-xs text-slate-400">
              Activa la cámara o usa el token manual para ver el resultado de la validación en
              tiempo real.
            </div>
          )}

          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
            <div className="flex items-center justify-between border-b border-slate-100 p-3.5 text-xs font-semibold text-slate-700">
              <span className="flex items-center gap-1.5">
                <History className="h-4 w-4 text-violet-600" />
                Registro Reciente de Validaciones QR
              </span>
              <span className="text-[11px] text-slate-400">{recentScans.length} registros</span>
            </div>

            <div className="max-h-72 divide-y divide-slate-100 overflow-y-auto">
              {recentScans.map((scan, index) => (
                <div key={`${scan.token}-${index}`} className="flex items-center justify-between gap-3 p-3 text-xs">
                  <div className="min-w-0 space-y-0.5">
                    <p className="font-semibold text-slate-900">{scan.attendeeName}</p>
                    <p className="max-w-xs truncate font-mono text-[11px] text-slate-500">
                      {scan.token}
                    </p>
                  </div>
                  <div className="shrink-0 text-right">
                    <span
                      className={`inline-block rounded px-2 py-0.5 text-[10px] font-bold ${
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
                    <p className="mt-0.5 text-[10px] text-slate-400">{scan.scannedAt}</p>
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
