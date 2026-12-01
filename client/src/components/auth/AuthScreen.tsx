import React, { useState } from 'react';

interface AuthScreenProps {
  error: string | null;
  onClearError: () => void;
  onSubmit: (mode: 'login' | 'register', payload: { username: string; password: string; avatarColor?: string }) => Promise<void>;
}

const AVATAR_COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ec4899', '#8b5cf6', '#06b6d4'];

export function AuthScreen({ error, onClearError, onSubmit }: AuthScreenProps) {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [avatarColor, setAvatarColor] = useState(AVATAR_COLORS[0]);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await onSubmit(mode, {
        username,
        password,
        ...(mode === 'register' ? { avatarColor } : {}),
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="auth-layout">
      <section className="auth-card" aria-labelledby="auth-heading">
        <header className="auth-header">
          <span className="brand-pill">liveChat01</span>
          <h1 id="auth-heading">{mode === 'login' ? 'Sign in to workspace' : 'Create your account'}</h1>
          <p className="text-muted">Real-time rooms with instant presence and zero-lag delivery.</p>
        </header>

        <div className="tab-row" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'login'}
            className={mode === 'login' ? 'tab active' : 'tab'}
            onClick={() => {
              setMode('login');
              onClearError();
            }}
          >
            Sign In
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'register'}
            className={mode === 'register' ? 'tab active' : 'tab'}
            onClick={() => {
              setMode('register');
              onClearError();
            }}
          >
            Register
          </button>
        </div>

        <form onSubmit={handleSubmit} className="auth-form">
          <label className="field">
            <span>Username</span>
            <input
              type="text"
              required
              minLength={3}
              maxLength={32}
              pattern="[a-zA-Z0-9_]+"
              autoComplete="username"
              placeholder="ori_dev"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
            />
          </label>

          <label className="field">
            <span>Password</span>
            <input
              type="password"
              required
              minLength={8}
              maxLength={72}
              autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
              placeholder="Minimum 8 characters"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </label>

          {mode === 'register' && (
            <div className="field">
              <span>Avatar Accent</span>
              <div className="swatch-row">
                {AVATAR_COLORS.map((color) => (
                  <button
                    key={color}
                    type="button"
                    aria-label={`Select color ${color}`}
                    className={avatarColor === color ? 'swatch selected' : 'swatch'}
                    style={{ backgroundColor: color }}
                    onClick={() => setAvatarColor(color)}
                  />
                ))}
              </div>
            </div>
          )}

          {error && (
            <p role="alert" className="form-error">
              {error}
            </p>
          )}

          <button type="submit" className="btn-primary" disabled={submitting}>
            {submitting ? 'Connecting...' : mode === 'login' ? 'Enter Chat' : 'Create Account'}
          </button>
        </form>
      </section>
    </main>
  );
}