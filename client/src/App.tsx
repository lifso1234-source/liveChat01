import { useAuth } from './hooks/useAuth';
import { AuthScreen } from './components/auth/AuthScreen';
import { AppShell } from './components/layout/AppShell';

export default function App() {
  const { user, socketToken, loading, error, authenticate, logout, clearError } = useAuth();

  if (loading) {
    return (
      <main className="auth-layout">
        <p className="text-muted mono">Initializing liveChat01 session...</p>
      </main>
    );
  }

  if (!user) {
    return <AuthScreen error={error} onClearError={clearError} onSubmit={authenticate} />;
  }

  return <AppShell user={user} socketToken={socketToken} onLogout={logout} />;
}