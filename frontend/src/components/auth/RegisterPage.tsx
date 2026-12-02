import React, { useState } from 'react';
import { ArrowRight, AtSign, Mail, ShieldCheck } from 'lucide-react';
import type { AuthResult } from '../../auth/types';
import { ALLOWED_EMAIL_DOMAINS } from '../../auth/validation';
import { AuthLayout } from './AuthLayout';
import { PasswordInput } from './PasswordInput';

interface RegisterPageProps {
  onRegister: (input: { username: string; email: string; password: string }) => Promise<AuthResult>;
  onGoLogin: () => void;
}

export const RegisterPage: React.FC<RegisterPageProps> = ({ onRegister, onGoLogin }) => {
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();

    if (password !== confirmPassword) {
      setError('Las contraseñas no coinciden.');
      return;
    }

    setBusy(true);
    setError(null);

    try {
      const result = await onRegister({ username, email, password });
      if (!result.success) setError(result.message);
    } catch {
      setError('No se pudo crear la cuenta. Revisa que el navegador permita WebCrypto.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthLayout
      title="Crea tu cuenta"
      subtitle="Registra un usuario, un correo permitido y una contraseña segura para reservar sesiones."
      footer={
        <span>
          ¿Ya tienes cuenta?{' '}
          <button
            type="button"
            onClick={onGoLogin}
            className="cursor-pointer font-semibold text-indigo-700 hover:underline"
          >
            Iniciar sesión
          </button>
        </span>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-1.5">
          <label htmlFor="register-username" className="text-xs font-semibold text-slate-700">
            Usuario
          </label>
          <div className="relative">
            <AtSign className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              id="register-username"
              type="text"
              value={username}
              onChange={(event) => setUsername(event.target.value)}
              placeholder="ej. sully"
              autoComplete="username"
              disabled={busy}
              className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-3 text-sm text-slate-900 outline-hidden transition focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100 disabled:bg-slate-50"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label htmlFor="register-email" className="text-xs font-semibold text-slate-700">
            Correo
          </label>
          <div className="relative">
            <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              id="register-email"
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="example@uleam.edu.ec"
              autoComplete="email"
              disabled={busy}
              className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-3 text-sm text-slate-900 outline-hidden transition focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100 disabled:bg-slate-50"
            />
          </div>
          <p className="text-[11px] text-slate-400">
            Dominios permitidos: {ALLOWED_EMAIL_DOMAINS.join(', ')}.
          </p>
        </div>

        <div className="space-y-1.5">
          <label htmlFor="register-password" className="text-xs font-semibold text-slate-700">
            Contraseña
          </label>
          <PasswordInput
            id="register-password"
            value={password}
            onChange={setPassword}
            placeholder="Mínimo 8 caracteres, letra y número"
            autoComplete="new-password"
            disabled={busy}
          />
        </div>

        <div className="space-y-1.5">
          <label htmlFor="register-confirm" className="text-xs font-semibold text-slate-700">
            Confirmar contraseña
          </label>
          <PasswordInput
            id="register-confirm"
            value={confirmPassword}
            onChange={setConfirmPassword}
            placeholder="Repite la contraseña"
            autoComplete="new-password"
            disabled={busy}
          />
        </div>

        {error && (
          <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={busy}
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-indigo-700 disabled:cursor-not-allowed disabled:bg-indigo-300"
        >
          {busy ? 'Creando cuenta…' : 'Registrarme'}
          {!busy && <ArrowRight className="h-4 w-4" />}
        </button>

        <div className="flex items-start gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-[11px] text-slate-500">
          <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          <span>La contraseña se guarda hasheada en el almacenamiento local de este navegador.</span>
        </div>
      </form>
    </AuthLayout>
  );
};
