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
  const [welcome, setWelcome] = useState(initialMode === 'signin');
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

  const month = new Date().getMonth();
  const season = month === 11 || month < 2 ? 'winter' : month < 5 ? 'spring' : month < 8 ? 'summer' : 'autumn';
  const scenery = {winter:['#252643','#74658e','#b8b5d8','#ece8f6','#f1edf8','#ffffff'],spring:['#302b50','#79648c','#73917d','#dceecb','#e7b9d8','#f5b9d5'],summer:['#163c49','#3e7777','#65916b','#d9e9a2','#d8b779','#ffe6a0'],autumn:['#392c46','#825c68','#a47b58','#efd1a0','#d6a06b','#f5bd72']}[season];
  if (welcome) return (
    <main className="auth-welcome min-h-[100dvh] overflow-hidden bg-[#241721] text-[#fff1f7] px-5 pt-[max(2rem,env(safe-area-inset-top))] pb-[max(2rem,env(safe-area-inset-bottom))] flex items-center justify-center">
      <div className="w-full max-w-3xl text-center">
        <img src="/logo.png" alt="" className="mx-auto h-20 w-20 object-contain" />
        <p className="mt-4 text-xs uppercase tracking-[0.3em] text-[#f0b7d0]">Your little world awaits</p>
        <h1 className="font-display mt-3 text-5xl sm:text-7xl">Dear, Life</h1>
        <svg viewBox="0 0 600 220" className="mx-auto my-6 w-full max-w-xl rounded-3xl" aria-hidden="true">
          <defs><linearGradient id="welcome-sky" x2="0" y2="1"><stop stopColor={scenery[0]}/><stop offset="1" stopColor={scenery[1]}/></linearGradient></defs>
          <rect width="600" height="220" fill="url(#welcome-sky)"/>
          <circle cx="470" cy="47" r="24" fill="#f9e9c8"/>
          {Array.from({length:45},(_,i)=><circle key={i} cx={(i*137+19)%600} cy={(i*43+9)%155} r={i%3===0?2:1} fill={scenery[5]} opacity=".65" className="motion-safe:animate-pulse" style={{animationDelay:(i%7)*.3+'s'}}/>)}
          <path d="M0 160 Q130 115 270 170 T600 145 V220 H0Z" fill={scenery[2]}/>
          <path d="M0 195 Q180 150 350 200 T600 180 V220 H0Z" fill={scenery[3]}/>
          {[65,195,325,455].map((x,i)=><g key={x} transform={'translate('+x+' '+(i%2?119:130)+')'}><rect width="75" height="62" rx="4" fill={['#d595af','#9bacc8','#cba7b7','#a9b5a9'][i]}/><path d="M-9 3 L37 -39 L84 3Z" fill={scenery[4]}/><rect x="12" y="17" width="16" height="20" rx="2" fill="#ffe0a0"/><rect x="47" y="17" width="16" height="20" rx="2" fill="#ffe0a0"/><rect x="31" y="40" width="14" height="22" rx="5" fill="#79546a"/></g>)}
          <path d="M0 15 Q150 70 300 15 T600 15" fill="none" stroke="#a69aba" strokeWidth="2"/>
          {Array.from({length:20},(_,i)=><circle key={i} cx={i*31} cy={15+27*Math.sin(Math.PI*(i*31%300)/300)} r="3.5" fill="#ffe0a0"/>)}
        </svg>
        <h2 className="font-display text-2xl sm:text-3xl">A little better, a little brighter, every day.</h2>
        <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-[#dfbccc]">Make space for your habits, wellbeing, dreams, reading and everyday moments — all in one little sanctuary.</p>
        <div className="mx-auto mt-7 grid max-w-md gap-3 sm:grid-cols-2">
          <button type="button" onClick={()=>{setMode('signup');setWelcome(false);}} className="auth-welcome-primary min-h-[48px] rounded-xl bg-[#f0b7d0] px-5 font-semibold text-[#4d263b]">Get started</button>
          <button type="button" onClick={()=>{setMode('signin');setWelcome(false);}} className="auth-welcome-secondary min-h-[48px] rounded-xl border border-[#d994b2] px-5 font-semibold text-[#fff1f7]">Sign in</button>
        </div>
      </div>
    </main>
  );

  return (
    <main className="auth-sanctuary flex min-h-[100dvh] items-center justify-center px-4 py-10">
      <div className="w-full max-w-md rounded-3xl border border-[#EACBD9] bg-white/95 p-7 sm:p-9 shadow-[0_20px_60px_rgba(73,57,81,0.12)]">
        {/* Original Dear, Life diary mark */}
        <div className="flex flex-col items-center text-center">
          <svg viewBox="0 0 48 48" className="h-12 w-12" aria-hidden="true">
            <rect width="48" height="48" rx="12" fill="#A13B63" />
            <path d="M12.5 16c0-1.8 1.5-3.2 3.3-3.2h6c1.2 0 2 .8 2 1.8v19.2c-1.6-1.2-3.7-1.7-6-1.7h-2c-1.8 0-3.3-1.5-3.3-3.3V16z" fill="#FFF4F8" />
            <path d="M35.5 16c0-1.8-1.5-3.2-3.3-3.2h-6c-1.2 0-2 .8-2 1.8v19.2c1.6-1.2 3.7-1.7 6-1.7h2c1.8 0 3.3-1.5 3.3-3.3V16z" fill="#FBE7EF" />
            <path d="M24 14.8c0-2.6 2.2-4.8 4.8-4.8-.2 2.8-2.2 5-4.8 4.8z" fill="#FFFAFD" />
            <path d="M24 14.8c0-2.6-2.2-4.8-4.8-4.8.2 2.8 2.2 5 4.8 4.8z" fill="#E8B3BB" />
            <path d="M24 14.6v19.4" stroke="#A13B63" strokeWidth="1.6" strokeLinecap="round" />
          </svg>
          <p className="mt-3 text-xs font-semibold tracking-[0.2em] text-[#A13B63] uppercase">
            Dear, Life
          </p>
          <h1 className="font-display mt-2 text-2xl font-semibold text-[#4D263B]">{title}</h1>
          <p className="mt-1 text-sm text-[#79546A]">{subtitle}</p>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          {mode === 'signup' && (
            <div>
              <label className="mb-1 block text-xs font-medium text-[#79546A]" htmlFor="auth-name">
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
                className="w-full rounded-lg border border-[#EACBD9] bg-[#FFFAFD] px-3.5 py-2.5 text-sm text-[#4D263B] focus:border-[#A13B63] focus:bg-white focus:outline-none"
              />
            </div>
          )}

          {mode !== 'reset' && (
            <div>
              <label className="mb-1 block text-xs font-medium text-[#79546A]" htmlFor="auth-email">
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
                className="w-full rounded-lg border border-[#EACBD9] bg-[#FFFAFD] px-3.5 py-2.5 text-sm text-[#4D263B] focus:border-[#A13B63] focus:bg-white focus:outline-none"
              />
            </div>
          )}

          {mode !== 'forgot' && (
            <div>
              <label className="mb-1 block text-xs font-medium text-[#79546A]" htmlFor="auth-pw">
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
                  className="w-full rounded-lg border border-[#EACBD9] bg-[#FFFAFD] py-2.5 pl-3.5 pr-11 text-sm text-[#4D263B] focus:border-[#A13B63] focus:bg-white focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPw((v) => !v)}
                  className="absolute right-2 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-md text-[#79546A] hover:text-[#4D263B]"
                  aria-label={showPw ? 'Hide password' : 'Show password'}
                >
                  {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>
          )}

          {(mode === 'signup' || mode === 'reset') && (
            <div>
              <label className="mb-1 block text-xs font-medium text-[#79546A]" htmlFor="auth-confirm">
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
                className="w-full rounded-lg border border-[#EACBD9] bg-[#FFFAFD] px-3.5 py-2.5 text-sm text-[#4D263B] focus:border-[#A13B63] focus:bg-white focus:outline-none"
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
                className="text-xs font-medium text-[#A13B63] hover:underline"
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
                  : 'bg-[#F9ECEB] text-[#7D284D]'
              }`}
            >
              {feedback.text}
            </p>
          )}

          <button
            type="submit"
            disabled={busy}
            className="w-full min-h-[44px] rounded-lg bg-[#A13B63] py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#7D284D] disabled:opacity-55"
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

        <div className="mt-6 text-center text-xs text-[#79546A]">
          {mode === 'signin' ? (
            <>
              New to Dear, Life?{' '}
              <button
                type="button"
                onClick={() => {
                  setFeedback(null);
                  setMode('signup');
                }}
                className="font-semibold text-[#A13B63] hover:underline"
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
                className="font-semibold text-[#A13B63] hover:underline"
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
