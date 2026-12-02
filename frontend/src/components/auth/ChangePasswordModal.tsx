import React, { useState } from 'react';
import { CheckCircle2, KeyRound, X } from 'lucide-react';
import type { AuthResult } from '../../auth/types';
import { PasswordInput } from './PasswordInput';

interface ChangePasswordModalProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (currentPassword: string, newPassword: string) => Promise<AuthResult>;
}

export const ChangePasswordModal: React.FC<ChangePasswordModalProps> = ({
  open,
  onClose,
  onSubmit,
}) => {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [message, setMessage] = useState<AuthResult | null>(null);
  const [busy, setBusy] = useState(false);

  if (!open) return null;

  const resetAndClose = () => {
    setCurrentPassword('');
    setNewPassword('');
    setConfirmPassword('');
    setMessage(null);
    onClose();
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (newPassword !== confirmPassword) {
      setMessage({ success: false, code: 'INVALID_INPUT', message: 'Las contraseñas nuevas no coinciden.' });
      return;
    }

    setBusy(true);
    try {
      const result = await onSubmit(currentPassword, newPassword);
      setMessage(result);
      if (result.success) {
        setCurrentPassword('');
        setNewPassword('');
        setConfirmPassword('');
      }
    } catch {
      setMessage({
        success: false,
        code: 'ERROR',
        message: 'No se pudo actualizar la contraseña. Revisa que el navegador permita WebCrypto.',
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
      <div className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-5 shadow-xl">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 text-indigo-700">
              <KeyRound className="h-4 w-4" />
            </span>
            <div>
              <h2 className="text-sm font-bold text-slate-900">Cambiar contraseña</h2>
              <p className="text-[11px] text-slate-500">Se guardará hasheada en este navegador.</p>
            </div>
          </div>
          <button
            type="button"
            onClick={resetAndClose}
            aria-label="Cerrar"
            className="cursor-pointer rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-3">
          <div className="space-y-1">
            <label htmlFor="current-password" className="text-[11px] font-semibold text-slate-700">
              Contraseña actual
            </label>
            <PasswordInput
              id="current-password"
              value={currentPassword}
              onChange={setCurrentPassword}
              placeholder="Tu contraseña actual"
              autoComplete="current-password"
              disabled={busy}
            />
          </div>

          <div className="space-y-1">
            <label htmlFor="new-password" className="text-[11px] font-semibold text-slate-700">
              Nueva contraseña
            </label>
            <PasswordInput
              id="new-password"
              value={newPassword}
              onChange={setNewPassword}
              placeholder="Mínimo 8 caracteres, letra y número"
              autoComplete="new-password"
              disabled={busy}
            />
          </div>

          <div className="space-y-1">
            <label htmlFor="confirm-new-password" className="text-[11px] font-semibold text-slate-700">
              Confirmar nueva contraseña
            </label>
            <PasswordInput
              id="confirm-new-password"
              value={confirmPassword}
              onChange={setConfirmPassword}
              placeholder="Repite la nueva contraseña"
              autoComplete="new-password"
              disabled={busy}
            />
          </div>

          {message && (
            <p
              role={message.success ? 'status' : 'alert'}
              className={`flex items-start gap-1.5 rounded-xl border px-3 py-2 text-[11px] ${
                message.success
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                  : 'border-rose-200 bg-rose-50 text-rose-700'
              }`}
            >
              {message.success && <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0" />}
              <span>{message.message}</span>
            </p>
          )}

          <div className="flex gap-2 pt-1">
            <button
              type="button"
              onClick={resetAndClose}
              className="flex-1 cursor-pointer rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
            >
              {message?.success ? 'Cerrar' : 'Cancelar'}
            </button>
            <button
              type="submit"
              disabled={busy}
              className="flex-1 cursor-pointer rounded-xl bg-indigo-600 px-3 py-2 text-xs font-semibold text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:bg-indigo-300"
            >
              {busy ? 'Guardando…' : 'Actualizar'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
