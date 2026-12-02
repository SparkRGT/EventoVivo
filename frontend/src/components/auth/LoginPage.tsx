import React, { useState } from 'react';
import { ArrowRight, AtSign, Lock } from 'lucide-react';
import type { AuthResult } from '../../auth/types';
import { AuthLayout } from './AuthLayout';
import { PasswordInput } from './PasswordInput';

interface LoginPageProps {
  onLogin: (identifier: string, password: string) => Promise<AuthResult>;
  onGoRegister: () => void;
}

export const LoginPage: React.FC<LoginPageProps> = ({ onLogin, onGoRegister }) => {
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!identifier.trim() || !password) {
      setError('Escribe tu usuario o correo y tu contraseña.');
      return;
    }

    setBusy(true);
    setError(null);

    try {
      const result = await onLogin(identifier, password);
      if (!result.success) setError(result.message);
    } catch {
      setError('No se pudo validar el acceso. Revisa que el navegador permita WebCrypto.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthLayout
      title="Inicia sesión"
      subtitle="Accede con tu usuario o correo registrado para entrar a EventoVivo."
      footer={
        <span>
          ¿No tienes cuenta?{' '}
          <button
            type="button"
            onClick={onGoRegister}
            className="cursor-pointer font-semibold text-indigo-700 hover:underline"
          >
            Crear una cuenta
          </button>
        </span>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-1.5">
          <label htmlFor="login-identifier" className="text-xs font-semibold text-slate-700">
            Usuario o correo
          </label>
          <div className="relative">
            <AtSign className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              id="login-identifier"
              type="text"
              value={identifier}
              onChange={(event) => setIdentifier(event.target.value)}
              placeholder="example o example@uleam.edu.ec"
              autoComplete="username"
              disabled={busy}
              className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-3 text-sm text-slate-900 outline-hidden transition focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100 disabled:bg-slate-50"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label htmlFor="login-password" className="text-xs font-semibold text-slate-700">
            Contraseña
          </label>
          <PasswordInput
            id="login-password"
            value={password}
            onChange={setPassword}
            placeholder="Tu contraseña"
            autoComplete="current-password"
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
          {busy ? 'Validando…' : 'Entrar'}
          {!busy && <ArrowRight className="h-4 w-4" />}
        </button>

        

        <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
          <Lock className="h-3.5 w-3.5" />
          <span>La sesión se guarda en este navegador.</span>
        </div>
      </form>
    </AuthLayout>
  );
};
