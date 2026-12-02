// components/account/AuthDialog.tsx
// Sign up / sign in. A centered dialog on wide screens, a bottom sheet on phones.
import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  AccountExistsError, MIN_PASSWORD_LENGTH, continueWithGoogle, sendPasswordReset, signInWithEmail, signUpWithEmail,
} from '@/lib/supabase';

export type AuthTab = 'signup' | 'signin';
type View = 'form' | 'check-email' | 'forgot' | 'reset-sent';

interface AuthDialogProps {
  initialTab: AuthTab;
  guestChatCount: number;
  onClose: () => void;
  onSignedIn: (movedChats: number) => void;
}

const fieldClass = 'h-11 w-full rounded-lg border border-theme-text/10 bg-theme-background px-3.5 text-sm text-theme-text placeholder-theme-text-muted focus:outline-none focus:ring-2 focus:ring-theme-primary focus:border-transparent';
const primaryClass = 'h-11 w-full rounded-xl bg-theme-primary text-sm font-bold text-theme-background hover:bg-theme-accent transition-colors disabled:opacity-60';

function GoogleMark() {
  return (
    <svg className="h-[18px] w-[18px]" viewBox="0 0 48 48" aria-hidden="true">
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.3-.4-3.5z" />
      <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 38.2 44 33 44 24c0-1.3-.1-2.3-.4-3.5z" />
    </svg>
  );
}

const AuthDialog: React.FC<AuthDialogProps> = ({ initialTab, guestChatCount, onClose, onSignedIn }) => {
  const [tab, setTab] = useState<AuthTab>(initialTab);
  const [view, setView] = useState<View>('form');
  const [email, setEmail] = useState('');
  const [password, setPasswordValue] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const emailRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    emailRef.current?.focus();
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [onClose]);

  const run = async (action: () => Promise<void>) => {
    setBusy(true);
    setError(null);
    try {
      await action();
    } catch (err) {
      if (err instanceof AccountExistsError) setTab('signin');
      setError(err instanceof Error ? err.message : 'Something went wrong. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (tab === 'signup') {
      run(async () => {
        await signUpWithEmail(email.trim());
        setView('check-email');
      });
    } else {
      run(async () => onSignedIn(await signInWithEmail(email.trim(), password)));
    }
  };

  const title = view === 'check-email' ? 'Check your email'
    : view === 'forgot' || view === 'reset-sent' ? 'Reset your password'
    : tab === 'signup' ? 'Keep your chats' : 'Welcome back';

  return createPortal(
    <div className="fixed inset-0 z-[70] flex items-end justify-center md:items-center md:p-4">
      <div className="absolute inset-0 bg-black/50 backdrop-blur-panel animate-fade-in" onClick={onClose} aria-hidden="true" />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="auth-title"
        className="relative flex w-full max-h-[92dvh] flex-col gap-4 overflow-y-auto rounded-t-2xl border border-theme-text/10 bg-theme-surface p-6 pb-8 shadow-[0_24px_60px_var(--shadow-color)] animate-message-in md:max-w-[400px] md:rounded-2xl md:p-7"
      >
        <span aria-hidden="true" className="mx-auto -mt-2 h-1 w-10 rounded-full bg-theme-text/20 md:hidden" />
        <button type="button" onClick={onClose} className="absolute right-3.5 top-3.5 hidden h-9 w-9 items-center justify-center rounded-lg text-theme-text-muted hover:text-theme-text md:flex" aria-label="Close">
          <svg className="h-[18px] w-[18px]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" aria-hidden="true"><path d="M6 18L18 6M6 6l12 12" /></svg>
        </button>

        <h2 id="auth-title" className="text-[22px] font-bold tracking-tight text-theme-text">{title}</h2>

        {view === 'check-email' && (
          <div className="flex flex-col gap-3 text-sm leading-relaxed text-theme-text-muted">
            <p>We sent a link to <strong className="text-theme-text">{email}</strong>. Open it to confirm your email and choose a password. Your chats are safe in the meantime.</p>
            <div className="flex gap-4">
              <button type="button" className="text-theme-primary hover:text-theme-accent" disabled={busy} onClick={() => run(() => signUpWithEmail(email.trim()))}>Resend email</button>
              <button type="button" className="hover:text-theme-text" onClick={() => setView('form')}>Use a different email</button>
            </div>
          </div>
        )}

        {view === 'reset-sent' && (
          <p className="text-sm leading-relaxed text-theme-text-muted">If there&apos;s an account for <strong className="text-theme-text">{email}</strong>, a link to set a new password is on its way.</p>
        )}

        {view === 'forgot' && (
          <form className="flex flex-col gap-3.5" onSubmit={e => { e.preventDefault(); run(async () => { await sendPasswordReset(email.trim()); setView('reset-sent'); }); }}>
            <p className="text-sm leading-relaxed text-theme-text-muted">Enter your email and we&apos;ll send you a link to set a new one.</p>
            <label className="flex flex-col gap-1.5 text-xs font-semibold text-theme-text">Email
              <input ref={emailRef} type="email" required autoComplete="email" value={email} onChange={e => setEmail(e.target.value)} className={fieldClass} />
            </label>
            <button type="submit" disabled={busy} className={primaryClass}>Send reset link</button>
            <button type="button" className="text-sm text-theme-text-muted hover:text-theme-text" onClick={() => setView('form')}>Back to sign in</button>
          </form>
        )}

        {view === 'form' && (
          <>
            {tab === 'signup' && (
              <p className="-mt-2 text-sm leading-relaxed text-theme-text-muted">Sign up and your chats stay yours: they never expire, and they follow you to any device.</p>
            )}
            <button
              type="button"
              disabled={busy}
              onClick={() => run(continueWithGoogle)}
              className="flex h-11 items-center justify-center gap-2.5 rounded-xl border border-theme-text/15 bg-theme-background text-sm font-semibold text-theme-text hover:border-theme-text/30 transition-colors disabled:opacity-60"
            >
              <GoogleMark /> Continue with Google
            </button>
            <div className="flex items-center gap-3 text-xs text-theme-text-muted">
              <span className="h-px flex-1 bg-theme-text/10" />or with email<span className="h-px flex-1 bg-theme-text/10" />
            </div>
            <div role="tablist" aria-label="Account" className="grid grid-cols-2 rounded-xl bg-theme-background p-[3px]">
              {(['signup', 'signin'] as const).map(t => (
                <button
                  key={t}
                  type="button"
                  role="tab"
                  aria-selected={tab === t}
                  onClick={() => { setTab(t); setError(null); }}
                  className={`h-[34px] rounded-lg text-[13px] transition-colors ${tab === t ? 'bg-theme-surface font-semibold text-theme-primary' : 'font-medium text-theme-text-muted hover:text-theme-text'}`}
                >
                  {t === 'signup' ? 'Sign up' : 'Sign in'}
                </button>
              ))}
            </div>
            <form className="flex flex-col gap-3" onSubmit={submit}>
              <label className="flex flex-col gap-1.5 text-xs font-semibold text-theme-text">Email
                <input ref={emailRef} type="email" required autoComplete="email" value={email} onChange={e => setEmail(e.target.value)} className={fieldClass} />
              </label>
              {tab === 'signin' && (
                <label className="flex flex-col gap-1.5 text-xs font-semibold text-theme-text">
                  <span className="flex justify-between">Password
                    <button type="button" className="font-medium text-theme-primary hover:text-theme-accent" onClick={() => { setView('forgot'); setError(null); }}>Forgot password?</button>
                  </span>
                  <input type="password" required autoComplete="current-password" value={password} onChange={e => setPasswordValue(e.target.value)} className={fieldClass} />
                </label>
              )}
              {error && <p role="alert" className="text-[13px] text-red-500">{error}</p>}
              <button type="submit" disabled={busy} className={`mt-1 ${primaryClass}`}>{tab === 'signup' ? 'Continue' : 'Sign in'}</button>
            </form>
            {tab === 'signup' && (
              <p className="text-center text-xs leading-relaxed text-theme-text-muted">
                We&apos;ll email you a link to confirm; you&apos;ll choose a password ({MIN_PASSWORD_LENGTH}+ characters) there.
                {guestChatCount > 0 && <> Your {guestChatCount === 1 ? 'chat' : `${guestChatCount} chats`} from this browser come with you.</>}
              </p>
            )}
          </>
        )}

        {view !== 'form' && error && <p role="alert" className="text-[13px] text-red-500">{error}</p>}
      </div>
    </div>,
    document.body,
  );
};

export default AuthDialog;
