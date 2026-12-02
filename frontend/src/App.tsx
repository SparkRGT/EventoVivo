import { useEffect } from 'react';
import { OrganizerDashboard } from './components/organizer/OrganizerDashboard';
import { ParticipantPortal } from './components/participant/ParticipantPortal';
import { LoginPage } from './components/auth/LoginPage';
import { RegisterPage } from './components/auth/RegisterPage';
import { useAuth } from './auth/useAuth';
import type { AuthResult } from './auth/types';
import {
  ADMIN_PATH,
  LOGIN_PATH,
  PARTICIPANT_PATH,
  REGISTER_PATH,
  resolveRoute,
} from './app/routing';
import { navigate, usePathname } from './app/navigation';

export function App() {
  const pathname = usePathname();
  const { user, loading, login, register, logout, changePassword } = useAuth();
  const resolution = resolveRoute(pathname, user);

  useEffect(() => {
    if (loading) return;
    if (resolution.redirect && resolution.redirect !== pathname) {
      navigate(resolution.redirect);
    }
  }, [loading, pathname, resolution.redirect]);

  const handleLogin = async (identifier: string, password: string): Promise<AuthResult> => {
    const result = await login(identifier, password);
    if (result.success && result.user) {
      navigate(result.user.role === 'admin' ? ADMIN_PATH : PARTICIPANT_PATH);
    }
    return result;
  };

  const handleRegister = async (input: {
    username: string;
    email: string;
    password: string;
  }): Promise<AuthResult> => {
    const result = await register(input);
    if (result.success) navigate(PARTICIPANT_PATH);
    return result;
  };

  const handleLogout = () => {
    logout();
    navigate(LOGIN_PATH);
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <div className="text-center">
          <div className="mx-auto h-9 w-9 animate-spin rounded-full border-2 border-indigo-200 border-t-indigo-600" />
          <p className="mt-3 text-xs font-medium text-slate-500">Preparando el acceso seguro…</p>
        </div>
      </div>
    );
  }

  if (resolution.area === 'register') {
    return <RegisterPage onRegister={handleRegister} onGoLogin={() => navigate(LOGIN_PATH)} />;
  }

  if (resolution.area === 'login' || !user) {
    return <LoginPage onLogin={handleLogin} onGoRegister={() => navigate(REGISTER_PATH)} />;
  }

  if (resolution.area === 'admin') {
    return (
      <OrganizerDashboard
        currentUser={user}
        onLogout={handleLogout}
        onChangePassword={(currentPassword, newPassword) =>
          changePassword(user.id, currentPassword, newPassword)
        }
      />
    );
  }

  return (
    <ParticipantPortal
      user={user}
      onLogout={handleLogout}
      onChangePassword={(currentPassword, newPassword) =>
        changePassword(user.id, currentPassword, newPassword)
      }
    />
  );
}

export default App;
