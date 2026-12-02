import React from 'react';
import { ShieldCheck, Sparkles } from 'lucide-react';

interface AuthLayoutProps {
  title: string;
  subtitle: string;
  children: React.ReactNode;
  footer: React.ReactNode;
}

export const AuthLayout: React.FC<AuthLayoutProps> = ({
  title,
  subtitle,
  children,
  footer,
}) => {
  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-slate-50 via-indigo-50/50 to-sky-50 p-4 sm:p-6">
      <div className="w-full max-w-md space-y-5">
        <div className="text-center">
          <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl border border-indigo-200 bg-white text-indigo-700 shadow-sm">
            <Sparkles className="h-7 w-7" />
          </div>
          <div className="inline-flex items-center gap-1.5 rounded-full border border-indigo-200 bg-white/80 px-3 py-1 text-[11px] font-semibold text-indigo-700 shadow-xs">
            <ShieldCheck className="h-3.5 w-3.5" />
            <span>EventoVivo · Acceso local</span>
          </div>
          <h1 className="mt-3 text-2xl font-black tracking-tight text-slate-900">{title}</h1>
          <p className="mx-auto mt-1 max-w-sm text-sm text-slate-600">{subtitle}</p>
        </div>

        <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-md sm:p-6">
          {children}
        </div>

        <div className="text-center text-xs text-slate-500">{footer}</div>
      </div>
    </div>
  );
};
