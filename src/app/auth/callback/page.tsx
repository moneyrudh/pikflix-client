'use client';
// app/auth/callback/page.tsx
// Where Google sign-in and the links in account emails come back to. `?then=` says what to finish:
// google-link   Google was linked onto the guest (same account); if that Google account already exists,
//               sign in to it instead and merge the guest's chats (`claim`)
// claim         signed in to an existing account from a guest: move the guest's chats over
// set-password  the guest's email is confirmed: it's a real account now; choose a password
// reset-password  from a "forgot password" email: choose a new one
// Then it returns to the page the person started from, with a short message for the toast.
import React, { Suspense, useEffect, useRef, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import Spinner from '@/components/Spinner';
import {
  MIN_PASSWORD_LENGTH, TOAST_KEY, claimGuestChats, sessionFromCallback, setPassword, signInToExistingGoogleAccount,
  takeReturnPath, takeStashedGuestToken,
} from '@/lib/supabase';

type State = { kind: 'working' } | { kind: 'password'; reset: boolean } | { kind: 'error'; message: string };

export default function AuthCallbackPage() {
  return (
    <Suspense fallback={<div className="min-h-[100dvh] bg-theme-background" />}>
      <AuthCallback />
    </Suspense>
  );
}

function movedMessage(moved: number, signedIn: string): string {
  return moved > 0 ? `${signedIn} ${moved} ${moved === 1 ? 'chat' : 'chats'} from this browser were added to your account.` : signedIn;
}

function AuthCallback() {
  const router = useRouter();
  const then = useSearchParams().get('then');
  const [state, setState] = useState<State>({ kind: 'working' });
  const [password, setPasswordValue] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const started = useRef(false);

  const finish = (message: string) => {
    try {
      sessionStorage.setItem(TOAST_KEY, message);
    } catch {
      // storage unavailable: no toast
    }
    router.replace(takeReturnPath());
  };

  useEffect(() => {
    if (started.current) return; // React's dev double-run would otherwise claim twice
    started.current = true;
    (async () => {
      // Errors come back in the query or the fragment, depending on the step that failed
      const params = new URLSearchParams(`${window.location.search.slice(1)}&${window.location.hash.slice(1)}`);
      const errorCode = params.get('error_code');
      if (then === 'google-link' && errorCode === 'identity_already_exists') {
        await signInToExistingGoogleAccount(); // leaves for Google; comes back with then=claim
        return;
      }
      if (errorCode || params.get('error')) {
        setState({ kind: 'error', message: params.get('error_description')?.replace(/\+/g, ' ') || 'That link has expired or was already used.' });
        return;
      }

      const account = await sessionFromCallback();
      if (!account || account.isGuest) {
        setState({ kind: 'error', message: 'That link has expired or was already used.' });
        return;
      }
      if (then === 'claim') finish(movedMessage(await claimGuestChats(takeStashedGuestToken()), 'Signed in.'));
      else if (then === 'set-password') setState({ kind: 'password', reset: false });
      else if (then === 'reset-password') setState({ kind: 'password', reset: true });
      else finish(then === 'google-link' ? 'Signed in with Google. Your chats are saved to your account.' : 'Signed in.');
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- runs once, for the URL the page opened with
  }, []);

  const savePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password.length < MIN_PASSWORD_LENGTH) {
      setError(`Use at least ${MIN_PASSWORD_LENGTH} characters.`);
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await setPassword(password);
      finish(state.kind === 'password' && state.reset ? 'Password updated.' : 'Account created. Your chats are saved.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong. Please try again.');
      setBusy(false);
    }
  };

  return (
    <main className="flex min-h-[100dvh] items-center justify-center bg-theme-background p-4 text-theme-text">
      {state.kind === 'working' && (
        <div className="flex items-center gap-3 text-sm text-theme-text-muted" role="status"><Spinner /> Signing you in…</div>
      )}

      {state.kind === 'error' && (
        <div className="flex w-full max-w-[400px] flex-col gap-4 rounded-2xl border border-theme-text/10 bg-theme-surface p-7">
          <h1 className="text-[22px] font-bold tracking-tight">That didn&apos;t work</h1>
          <p className="text-sm leading-relaxed text-theme-text-muted">{state.message}</p>
          <Link href="/chat" className="text-sm font-semibold text-theme-primary hover:text-theme-accent">Back to chat</Link>
        </div>
      )}

      {state.kind === 'password' && (
        <form onSubmit={savePassword} className="flex w-full max-w-[400px] flex-col gap-4 rounded-2xl border border-theme-text/10 bg-theme-surface p-7 animate-message-in">
          <h1 className="text-[22px] font-bold tracking-tight">{state.reset ? 'Set a new password' : 'Choose a password'}</h1>
          {!state.reset && <p className="-mt-2 text-sm leading-relaxed text-theme-text-muted">Your email is confirmed and your chats are saved. Pick a password to sign in with.</p>}
          <label className="flex flex-col gap-1.5 text-xs font-semibold">{state.reset ? 'New password' : 'Password'}
            <input
              type="password"
              required
              autoFocus
              autoComplete="new-password"
              value={password}
              onChange={e => setPasswordValue(e.target.value)}
              className="h-11 w-full rounded-lg border border-theme-text/10 bg-theme-background px-3.5 text-sm text-theme-text focus:outline-none focus:ring-2 focus:ring-theme-primary focus:border-transparent"
            />
            <span className="font-normal text-theme-text-muted">At least {MIN_PASSWORD_LENGTH} characters</span>
          </label>
          {error && <p role="alert" className="text-[13px] text-red-500">{error}</p>}
          <button type="submit" disabled={busy} className="h-11 rounded-xl bg-theme-primary text-sm font-bold text-theme-background hover:bg-theme-accent transition-colors disabled:opacity-60">
            {state.reset ? 'Save and sign in' : 'Save password'}
          </button>
          {!state.reset && (
            <button type="button" onClick={() => finish('Account created. Your chats are saved.')} className="text-sm text-theme-text-muted hover:text-theme-text">
              Skip for now
            </button>
          )}
        </form>
      )}
    </main>
  );
}
