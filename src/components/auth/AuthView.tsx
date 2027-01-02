import React, { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { useAuth } from '../../store/AuthContext';

type AuthMode = 'signin' | 'signup' | 'forgot' | 'reset';

interface AuthViewProps {
  initialMode?: AuthMode;
}

export const AuthView: React.FC<AuthViewProps> = ({ initialMode = 'signin' }) => {
  const { signIn, signUp, sendPasswordReset, updatePassword, clearPasswordRecovery } = useAuth();
  const [mode, setMode] = useState<AuthMode>(initialMode);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    setBusy(true);
    try {
      if (mode === 'signin') {
        const res = await signIn(email, password);
        if (!res.ok) setFeedback({ ok: false, text: res.message });
      } else if (mode === 'signup') {
        if (password !== confirm) {
          setFeedback({ ok: false, text: 'Passwords do not match.' });
          return;
        }
        const res = await signUp(name, email, password);
        setFeedback({ ok: res.ok, text: res.message });
      } else if (mode === 'forgot') {
        const res = await sendPasswordReset(email);
        setFeedback({ ok: res.ok, text: res.message });
      } else if (mode === 'reset') {
        if (password !== confirm) {
          setFeedback({ ok: false, text: 'Passwords do not match.' });
          return;
        }
        const res = await updatePassword(password);
        setFeedback({ ok: res.ok, text: res.message });
        if (res.ok) setMode('signin');
      }
    } finally {
      setBusy(false);
    }
  };

  const title =
    mode === 'signup'
      ? 'A beautiful beginning'
      : mode === 'forgot'
        ? 'A fresh start'
        : mode === 'reset'
          ? 'Choose a new password'
          : 'Welcome back, darling';

  const subtitle =
    mode === 'signup'
      ? 'Your story starts here.'
      : mode === 'forgot'
        ? 'Let’s find your way back to your journal.'
        : mode === 'reset'
          ? 'Set a strong password for your private journal.'
          : 'Your little world awaits.';

  return (
    <main className="auth-sanctuary flex min-h-[100dvh] items-center justify-center px-4 py-10">
      <div className="w-full max-w-md rounded-3xl border border-[#D8CBEA] bg-white/95 p-7 sm:p-9 shadow-[0_20px_60px_rgba(73,57,81,0.12)]">
        {/* Original Dear, Life diary mark */}
        <div className="flex flex-col items-center text-center">
          <svg viewBox="0 0 48 48" className="h-12 w-12" aria-hidden="true">
            <rect width="48" height="48" rx="12" fill="#493951" />
            <path d="M12.5 16c0-1.8 1.5-3.2 3.3-3.2h6c1.2 0 2 .8 2 1.8v19.2c-1.6-1.2-3.7-1.7-6-1.7h-2c-1.8 0-3.3-1.5-3.3-3.3V16z" fill="#FFF8EF" />
            <path d="M35.5 16c0-1.8-1.5-3.2-3.3-3.2h-6c-1.2 0-2 .8-2 1.8v19.2c1.6-1.2 3.7-1.7 6-1.7h2c1.8 0 3.3-1.5 3.3-3.3V16z" fill="#E7DCF6" />
            <path d="M24 14.8c0-2.6 2.2-4.8 4.8-4.8-.2 2.8-2.2 5-4.8 4.8z" fill="#FDFBF9" />
            <path d="M24 14.8c0-2.6-2.2-4.8-4.8-4.8.2 2.8 2.2 5 4.8 4.8z" fill="#E8B3BB" />
            <path d="M24 14.6v19.4" stroke="#9E1B24" strokeWidth="1.6" strokeLinecap="round" />
          </svg>
          <p className="mt-3 text-xs font-semibold tracking-[0.2em] text-[#9E1B24] uppercase">
            Dear, Life
          </p>
          <h1 className="font-display mt-2 text-2xl font-semibold text-[#3A1518]">{title}</h1>
          <p className="mt-1 text-sm text-[#8C6A6D]">{subtitle}</p>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          {mode === 'signup' && (
            <div>
              <label className="mb-1 block text-xs font-medium text-[#6C4B4F]" htmlFor="auth-name">
                Your name
              </label>
              <input
                id="auth-name"
                type="text"
                autoComplete="name"
                required
                maxLength={100}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Your name"
                className="w-full rounded-lg border border-[#DFB8BA] bg-[#FDFBF9] px-3.5 py-2.5 text-sm text-[#3A1518] focus:border-[#9E1B24] focus:bg-white focus:outline-none"
              />
            </div>
          )}

          {mode !== 'reset' && (
            <div>
              <label className="mb-1 block text-xs font-medium text-[#6C4B4F]" htmlFor="auth-email">
                Email address
              </label>
              <input
                id="auth-email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full rounded-lg border border-[#DFB8BA] bg-[#FDFBF9] px-3.5 py-2.5 text-sm text-[#3A1518] focus:border-[#9E1B24] focus:bg-white focus:outline-none"
              />
            </div>
          )}

          {mode !== 'forgot' && (
            <div>
              <label className="mb-1 block text-xs font-medium text-[#6C4B4F]" htmlFor="auth-pw">
                {mode === 'reset' ? 'New password' : 'Password'}
              </label>
              <div className="relative">
                <input
                  id="auth-pw"
                  type={showPw ? 'text' : 'password'}
                  autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
                  required
                  minLength={mode === 'signin' ? undefined : 8}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={mode === 'signin' ? 'Your password' : 'At least 8 characters'}
                  className="w-full rounded-lg border border-[#DFB8BA] bg-[#FDFBF9] py-2.5 pl-3.5 pr-11 text-sm text-[#3A1518] focus:border-[#9E1B24] focus:bg-white focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPw((v) => !v)}
                  className="absolute right-2 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-md text-[#8C6A6D] hover:text-[#3A1518]"
                  aria-label={showPw ? 'Hide password' : 'Show password'}
                >
                  {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>
          )}

          {(mode === 'signup' || mode === 'reset') && (
            <div>
              <label className="mb-1 block text-xs font-medium text-[#6C4B4F]" htmlFor="auth-confirm">
                Confirm password
              </label>
              <input
                id="auth-confirm"
                type={showPw ? 'text' : 'password'}
                autoComplete="new-password"
                required
                minLength={8}
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                placeholder="Re-enter password"
                className="w-full rounded-lg border border-[#DFB8BA] bg-[#FDFBF9] px-3.5 py-2.5 text-sm text-[#3A1518] focus:border-[#9E1B24] focus:bg-white focus:outline-none"
              />
            </div>
          )}

          {mode === 'signin' && (
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => {
                  setFeedback(null);
                  setMode('forgot');
                }}
                className="text-xs font-medium text-[#9E1B24] hover:underline"
              >
                Forgot password?
              </button>
            </div>
          )}

          {feedback && (
            <p
              role="status"
              className={`rounded-lg px-3 py-2 text-xs ${
                feedback.ok
                  ? 'bg-[#EEF3E7] text-[#3F5321]'
                  : 'bg-[#F9ECEB] text-[#7A1219]'
              }`}
            >
              {feedback.text}
            </p>
          )}

          <button
            type="submit"
            disabled={busy}
            className="w-full min-h-[44px] rounded-lg bg-[#9E1B24] py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#7A1219] disabled:opacity-55"
          >
            {busy
              ? 'Please wait…'
              : mode === 'signup'
                ? 'Begin My Story'
                : mode === 'forgot'
                  ? 'Send Reset Link'
                  : mode === 'reset'
                    ? 'Save Password'
                    : 'Open My Journal'}
          </button>
        </form>

        <div className="mt-6 text-center text-xs text-[#8C6A6D]">
          {mode === 'signin' ? (
            <>
              New to Dear, Life?{' '}
              <button
                type="button"
                onClick={() => {
                  setFeedback(null);
                  setMode('signup');
                }}
                className="font-semibold text-[#9E1B24] hover:underline"
              >
                Create an account
              </button>
            </>
          ) : (
            <>
              {mode === 'signup' ? 'Already have an account?' : 'Ready to sign in?'}{' '}
              <button
                type="button"
                onClick={() => {
                  setFeedback(null);
                  clearPasswordRecovery();
                  setMode('signin');
                }}
                className="font-semibold text-[#9E1B24] hover:underline"
              >
                Sign in
              </button>
            </>
          )}
        </div>
      </div>
    </main>
  );
};
