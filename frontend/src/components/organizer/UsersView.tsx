import React, { useMemo, useState } from 'react';
import type { UserAccount } from '../../auth/types';
import { useUsers } from '../../auth/useUsers';
import { CheckCircle2, Search, ShieldCheck, ShieldOff, Users } from 'lucide-react';

interface UsersViewProps {
  currentUser: UserAccount;
}

type Feedback = { tone: 'success' | 'error'; message: string };

function formatDate(iso: string): string {
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? iso : date.toLocaleDateString();
}

export const UsersView: React.FC<UsersViewProps> = ({ currentUser }) => {
  const { users, setRole } = useUsers(currentUser.id);
  const [search, setSearch] = useState('');
  const [feedback, setFeedback] = useState<Feedback | null>(null);

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return users;
    return users.filter(
      (user) =>
        user.username.toLowerCase().includes(term) || user.email.toLowerCase().includes(term)
    );
  }, [search, users]);

  const handleRole = (user: UserAccount, role: 'participant' | 'admin') => {
    const action = role === 'admin' ? 'conceder el rol de administrador a' : 'quitar el rol de administrador a';
    if (!window.confirm(`¿Seguro que quieres ${action} ${user.username}?`)) return;

    const result = setRole(user.id, role);
    setFeedback({ tone: result.success ? 'success' : 'error', message: result.message });
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Usuarios y roles</h2>
          <p className="text-xs text-slate-500">
            Concede o revoca permisos de administración. El administrador principal está protegido.
          </p>
        </div>
        <div className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600">
          <Users className="h-4 w-4 text-indigo-600" />
          <span>{users.length} cuentas</span>
        </div>
      </div>

      {feedback && (
        <p
          role={feedback.tone === 'error' ? 'alert' : 'status'}
          className={`flex items-center gap-2 rounded-2xl border px-4 py-3 text-xs font-medium ${
            feedback.tone === 'success'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
              : 'border-rose-200 bg-rose-50 text-rose-800'
          }`}
        >
          {feedback.tone === 'success' && <CheckCircle2 className="h-4 w-4 shrink-0" />}
          <span>{feedback.message}</span>
        </p>
      )}

      <div className="rounded-2xl border border-slate-200 bg-white shadow-xs">
        <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center sm:justify-between">
          <h3 className="text-sm font-bold text-slate-900">Cuentas registradas</h3>
          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Buscar por usuario o correo"
              className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-3 text-xs text-slate-900 outline-hidden focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100"
            />
          </div>
        </div>

        {filtered.length === 0 ? (
          <p className="p-8 text-center text-xs text-slate-500">No se encontraron usuarios.</p>
        ) : (
          <div className="divide-y divide-slate-100">
            {filtered.map((user) => {
              const isSelf = user.id === currentUser.id;
              const canGrant = user.role === 'participant';
              const canRevoke = user.role === 'admin' && !user.isPrincipal && !isSelf;

              return (
                <div
                  key={user.id}
                  className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="truncate text-sm font-semibold text-slate-900">{user.username}</p>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${
                          user.role === 'admin'
                            ? 'bg-violet-100 text-violet-800'
                            : 'bg-emerald-100 text-emerald-800'
                        }`}
                      >
                        {user.role === 'admin' ? 'Administrador' : 'Participante'}
                      </span>
                      {user.isPrincipal && (
                        <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-amber-800">
                          Principal
                        </span>
                      )}
                      {isSelf && (
                        <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600">
                          Tú
                        </span>
                      )}
                    </div>
                    <p className="truncate text-[11px] text-slate-500">{user.email}</p>
                    <p className="text-[10px] text-slate-400">Registrado: {formatDate(user.createdAt)}</p>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    {canGrant && (
                      <button
                        type="button"
                        onClick={() => handleRole(user, 'admin')}
                        className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-violet-600 px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-violet-700"
                      >
                        <ShieldCheck className="h-3.5 w-3.5" />
                        Conceder admin
                      </button>
                    )}
                    {canRevoke && (
                      <button
                        type="button"
                        onClick={() => handleRole(user, 'participant')}
                        className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3 py-1.5 text-[11px] font-semibold text-rose-700 hover:bg-rose-100"
                      >
                        <ShieldOff className="h-3.5 w-3.5" />
                        Quitar admin
                      </button>
                    )}
                    {user.isPrincipal && (
                      <span className="text-[11px] text-slate-400">Rol protegido</span>
                    )}
                    {isSelf && user.role === 'admin' && !user.isPrincipal && (
                      <span className="text-[11px] text-slate-400">No puedes cambiarte a ti mismo</span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
