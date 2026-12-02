// lib/supabase.ts
// Sign-in for chat. Visitors get an anonymous Supabase account (a guest) the first time they send a
// message, behind a Turnstile check; the session lives in localStorage and refreshes itself. A guest can
// then sign up (email or Google) and keep the same account, or sign in to an existing one, whose chats
// the guest's are merged into. Callers only ever ask for an access token.
import { useEffect, useState } from 'react';
import { createClient, Session, SupabaseClient } from '@supabase/supabase-js';

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const SUPABASE_KEY = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
const TURNSTILE_SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;
const TURNSTILE_SCRIPT = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';

let client: SupabaseClient | null = null;

function supabase(): SupabaseClient {
	if (!SUPABASE_URL || !SUPABASE_KEY) throw new Error('Chat is not configured (Supabase URL or key missing)');
	client ??= createClient(SUPABASE_URL, SUPABASE_KEY);
	return client;
}

interface Turnstile {
	render: (el: HTMLElement, options: Record<string, unknown>) => string;
	remove: (widgetId: string) => void;
}

declare global {
	interface Window {
		turnstile?: Turnstile;
	}
}

let scriptLoading: Promise<Turnstile> | null = null;

function loadTurnstile(): Promise<Turnstile> {
	scriptLoading ??= new Promise((resolve, reject) => {
		const script = document.createElement('script');
		script.src = TURNSTILE_SCRIPT;
		script.async = true;
		script.onload = () => (window.turnstile ? resolve(window.turnstile) : reject(new Error('Turnstile failed to load')));
		script.onerror = () => {
			scriptLoading = null;
			reject(new Error('Turnstile failed to load'));
		};
		document.head.appendChild(script);
	});
	return scriptLoading;
}

// A one-time Turnstile token. The widget stays invisible unless Cloudflare wants an interaction,
// in which case it appears in the bottom corner until solved.
async function turnstileToken(): Promise<string> {
	if (!TURNSTILE_SITE_KEY) throw new Error('Chat is not configured (Turnstile site key missing)');
	const turnstile = await loadTurnstile();
	const host = document.createElement('div');
	host.className = 'fixed bottom-4 right-4 z-[60]';
	document.body.appendChild(host);
	return new Promise((resolve, reject) => {
		let widgetId = '';
		const done = () => {
			turnstile.remove(widgetId);
			host.remove();
		};
		widgetId = turnstile.render(host, {
			sitekey: TURNSTILE_SITE_KEY,
			appearance: 'interaction-only',
			callback: (token: string) => {
				done();
				resolve(token);
			},
			// Codes: https://developers.cloudflare.com/turnstile/troubleshooting/client-side-errors/error-codes/
			// (110200: this hostname isn't allowed for the widget)
			'error-callback': (code: string) => {
				console.error('Turnstile error', code);
				done();
				reject(new Error("Couldn't verify you're human. Please try again."));
			},
		});
	});
}

// The current access token, or null when this browser hasn't started chatting yet
export async function currentAccessToken(): Promise<string | null> {
	if (!SUPABASE_URL || !SUPABASE_KEY) return null;
	const { data } = await supabase().auth.getSession();
	return data.session?.access_token ?? null;
}

let signingIn: Promise<string> | null = null;

// An access token, signing in anonymously first if needed (one sign-in even if called concurrently)
export async function accessToken(): Promise<string> {
	const existing = await currentAccessToken();
	if (existing) return existing;
	signingIn ??= (async () => {
		try {
			const captchaToken = await turnstileToken();
			const { data, error } = await supabase().auth.signInAnonymously({ options: { captchaToken } });
			if (error || !data.session) throw new Error("Couldn't start a chat session. Please try again.");
			return data.session.access_token;
		} finally {
			signingIn = null;
		}
	})();
	return signingIn;
}

// Whether the signed-in account is a guest (anonymous); guests' chats expire after 30 days
export async function isGuest(): Promise<boolean> {
	if (!SUPABASE_URL || !SUPABASE_KEY) return true;
	const { data } = await supabase().auth.getSession();
	return data.session?.user.is_anonymous ?? true;
}

// --- Accounts ------------------------------------------------------------------------------------------
// Signing up keeps the guest's account (same id, so its chats stay put): email sign-up adds an email to the
// guest, which becomes a real account once confirmed; Google is linked onto the guest. Signing in to an
// account that already exists switches to it, and the backend moves the guest's chats over ("claim"),
// which needs the guest's token from before the switch.

export const MIN_PASSWORD_LENGTH = 8;

export interface Account {
	isGuest: boolean;
	email: string | null;
	avatarUrl: string | null;
	provider: string | null; // how a signed-up user signs in: "google" or "email"
}

function toAccount(session: Session | null): Account | null {
	if (!session) return null;
	const user = session.user;
	const providers = (user.app_metadata?.providers as string[] | undefined) ?? [];
	return {
		isGuest: user.is_anonymous ?? false,
		email: user.email ?? null,
		avatarUrl: (user.user_metadata?.avatar_url as string | undefined) ?? null,
		provider: providers.includes('google') ? 'google' : providers.includes('email') ? 'email' : null,
	};
}

// The current account, kept up to date; null for a visitor who hasn't chatted yet (no session at all)
export function useAccount(): Account | null {
	const [account, setAccount] = useState<Account | null>(null);
	useEffect(() => {
		if (!SUPABASE_URL || !SUPABASE_KEY) return;
		const auth = supabase().auth;
		auth.getSession().then(({ data }) => setAccount(toAccount(data.session)));
		const { data } = auth.onAuthStateChange((_event, session) => setAccount(toAccount(session)));
		return () => data.subscription.unsubscribe();
	}, []);
	return account;
}

export class AccountExistsError extends Error {
	constructor() {
		super('You already have an account with that email. Sign in instead.');
	}
}

const RETURN_KEY = 'pikflix-auth-return';
const GUEST_TOKEN_KEY = 'pikflix-guest-token';
export const TOAST_KEY = 'pikflix-toast';

// Where the sign-in/confirmation links come back to; `then` says what to finish there
function callbackUrl(then?: string): string {
	return `${window.location.origin}/auth/callback${then ? `?then=${then}` : ''}`;
}

function rememberReturn(): void {
	try {
		localStorage.setItem(RETURN_KEY, window.location.pathname + window.location.search);
	} catch {
		// storage unavailable: the callback sends people to /chat
	}
}

export function takeReturnPath(): string {
	try {
		const path = localStorage.getItem(RETURN_KEY);
		localStorage.removeItem(RETURN_KEY);
		return path?.startsWith('/') && !path.startsWith('//') ? path : '/chat';
	} catch {
		return '/chat';
	}
}

async function guestAccessToken(): Promise<string | null> {
	const { data } = await supabase().auth.getSession();
	return data.session?.user.is_anonymous ? data.session.access_token : null;
}

// Move a guest's chats into the account now signed in. Returns how many moved.
export async function claimGuestChats(guestToken: string | null): Promise<number> {
	if (!guestToken) return 0;
	const token = await currentAccessToken();
	if (!token) return 0;
	const response = await fetch('/api/account/claim', {
		method: 'POST',
		headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
		body: JSON.stringify({ guest_token: guestToken }),
	});
	if (!response.ok) return 0; // the account works either way; the guest's chats just stay behind
	return (await response.json()).moved ?? 0;
}

// Sign up with email: the guest (created now if this browser hasn't chatted yet) gets the email, and
// becomes a real account once the link in the confirmation email is opened. The password is chosen there.
export async function signUpWithEmail(email: string): Promise<void> {
	await accessToken();
	rememberReturn();
	const { error } = await supabase().auth.updateUser({ email }, { emailRedirectTo: callbackUrl('set-password') });
	if (error) {
		if (error.code === 'email_exists' || /already (been )?registered/i.test(error.message)) throw new AccountExistsError();
		throw new Error(error.message);
	}
}

// Sign in to an existing account; a guest's chats are merged into it. Returns how many chats moved.
export async function signInWithEmail(email: string, password: string): Promise<number> {
	const guestToken = await guestAccessToken();
	const captchaToken = await turnstileToken();
	const { error } = await supabase().auth.signInWithPassword({ email, password, options: { captchaToken } });
	if (error) {
		if (error.code === 'invalid_credentials') throw new Error("That email and password don't match.");
		if (error.code === 'email_not_confirmed') throw new Error('Confirm your email first: check your inbox for the link.');
		throw new Error(error.message);
	}
	return claimGuestChats(guestToken);
}

// Google: linked onto the guest when there is one (it keeps its chats); otherwise a normal sign-in. If that
// Google account already belongs to someone, the callback signs in to it instead and merges the guest.
export async function continueWithGoogle(): Promise<void> {
	rememberReturn();
	const auth = supabase().auth;
	const isGuest = (await guestAccessToken()) !== null;
	const { error } = isGuest
		? await auth.linkIdentity({ provider: 'google', options: { redirectTo: callbackUrl('google-link') } })
		: await auth.signInWithOAuth({ provider: 'google', options: { redirectTo: callbackUrl() } });
	if (error) throw new Error(error.message);
}

// Called by the callback page when linking failed because the Google account already exists
export async function signInToExistingGoogleAccount(): Promise<void> {
	const guestToken = await guestAccessToken();
	try {
		if (guestToken) sessionStorage.setItem(GUEST_TOKEN_KEY, guestToken);
	} catch {
		// storage unavailable: signs in without merging
	}
	const { error } = await supabase().auth.signInWithOAuth({ provider: 'google', options: { redirectTo: callbackUrl('claim') } });
	if (error) throw new Error(error.message);
}

export function takeStashedGuestToken(): string | null {
	try {
		const token = sessionStorage.getItem(GUEST_TOKEN_KEY);
		sessionStorage.removeItem(GUEST_TOKEN_KEY);
		return token;
	} catch {
		return null;
	}
}

export async function sendPasswordReset(email: string): Promise<void> {
	rememberReturn();
	const captchaToken = await turnstileToken();
	const { error } = await supabase().auth.resetPasswordForEmail(email, { redirectTo: callbackUrl('reset-password'), captchaToken });
	if (error) throw new Error(error.message);
}

export async function setPassword(password: string): Promise<void> {
	const { error } = await supabase().auth.updateUser({ password });
	if (error) throw new Error(error.code === 'same_password' ? 'Choose a password you haven\'t used before.' : error.message);
}

// Waits for the session the callback URL carries (the client reads it from the URL on start)
export async function sessionFromCallback(): Promise<Account | null> {
	const { data } = await supabase().auth.getSession();
	return toAccount(data.session);
}

export async function signOut(): Promise<void> {
	await supabase().auth.signOut();
}

export async function deleteAccount(): Promise<void> {
	const token = await currentAccessToken();
	if (!token) return;
	const response = await fetch('/api/account', { method: 'DELETE', headers: { Authorization: `Bearer ${token}` } });
	if (!response.ok) throw new Error("Couldn't delete your account. Please try again.");
	await supabase().auth.signOut({ scope: 'local' }); // the account is gone; just forget it here
}
