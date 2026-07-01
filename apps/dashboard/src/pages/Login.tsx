import { useState, type FormEvent } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../lib/auth';
import { t } from '../lib/i18n';
import { supabase, supabaseConfigured } from '../lib/supabase';
import { btnPrimary, inputClass } from '../components/ui';

export function Login(): JSX.Element {
  const location = useLocation();
  const navigate = useNavigate();
  const { refreshTenant } = useAuth();
  const [mode, setMode] = useState<'signin' | 'signup'>(
    location.pathname.endsWith('/signup') ? 'signup' : 'signin',
  );
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (!supabaseConfigured) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-iris-navy px-6">
        <div className="max-w-md rounded-2xl bg-white p-8 text-center">
          <h1 className="font-display text-2xl font-semibold text-iris-navy">IRIS Dashboard</h1>
          <p className="mt-4 text-sm leading-relaxed text-slate-600">
            Supabase is not configured. Copy <code>.env.final.example</code> to{' '}
            <code>.env.final</code> and set <code>VITE_SUPABASE_URL</code> and{' '}
            <code>VITE_SUPABASE_ANON_KEY</code>, then restart <code>pnpm dev</code>.
          </p>
        </div>
      </div>
    );
  }

  const submit = async (e: FormEvent): Promise<void> => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      if (mode === 'signup') {
        const { error: err } = await supabase!.auth.signUp({ email, password });
        if (err) throw err;
        navigate('/onboarding');
      } else {
        const { error: err } = await supabase!.auth.signInWithPassword({ email, password });
        if (err) throw err;
        await refreshTenant();
        navigate('/');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : t('auth.error'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-iris-navy px-6">
      <div className="w-full max-w-md rounded-2xl bg-white p-8 shadow-2xl">
        <h1 className="font-display text-3xl font-semibold text-iris-navy">IRIS</h1>
        <p className="mt-1 text-sm text-slate-500">
          {mode === 'signin' ? t('auth.signin') : t('auth.signup')}
        </p>
        <form onSubmit={(e) => void submit(e)} className="mt-8 space-y-4">
          <div>
            <label htmlFor="email" className="mb-1 block text-sm font-medium text-slate-700">
              {t('auth.email')}
            </label>
            <input
              id="email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className={inputClass}
              autoComplete="email"
            />
          </div>
          <div>
            <label htmlFor="password" className="mb-1 block text-sm font-medium text-slate-700">
              {t('auth.password')}
            </label>
            <input
              id="password"
              type="password"
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className={inputClass}
              autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
            />
          </div>
          {error && <p className="text-sm text-red-600">{error}</p>}
          <button type="submit" disabled={busy} className={`${btnPrimary} w-full`}>
            {busy ? t('generic.loading') : mode === 'signin' ? t('auth.signin') : t('auth.signup')}
          </button>
        </form>
        <button
          type="button"
          onClick={() => setMode(mode === 'signin' ? 'signup' : 'signin')}
          className="mt-5 text-sm text-iris-electric hover:underline"
        >
          {mode === 'signin' ? t('auth.toSignup') : t('auth.toSignin')}
        </button>
      </div>
    </div>
  );
}
