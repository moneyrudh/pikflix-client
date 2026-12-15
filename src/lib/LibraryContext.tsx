'use client';
// lib/LibraryContext.tsx
// The user's saved/seen/rating state, shared by every card, the details panel and the Library page, so
// they always agree. States arrive with search results and library pages (`remember`); changes show
// instantly and roll back if the server says no. A visitor's first save quietly creates a guest (as a
// first chat message does), with a nudge to sign up.
import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { Content, EMPTY_LIBRARY_STATE, LibraryState, Rating, getContentKey } from '@/types/content';
import { accessToken, currentAccessToken, useAccount } from './supabase';

export interface LibraryCounts {
	saved: number;
	seen: number;
}

interface LibraryContextValue {
	stateOf: (item: Content) => LibraryState;
	remember: (entries: Record<string, LibraryState>) => void;
	toggleSaved: (item: Content) => void;
	toggleSeen: (item: Content) => void;
	rate: (item: Content, rating: Rating | null) => void;
	counts: LibraryCounts | null;
	toast: string | null;
	notify: (message: string) => void;
	dismissToast: () => void;
}

const LibraryContext = createContext<LibraryContextValue | null>(null);

export function useLibrary(): LibraryContextValue {
	const value = useContext(LibraryContext);
	if (!value) throw new Error('useLibrary must be used inside LibraryProvider');
	return value;
}

// The same rules the backend applies: rating implies seen; un-seeing clears the rating
function applyPatch(state: LibraryState, patch: Partial<LibraryState>): LibraryState {
	const next = { ...state, ...patch };
	if (patch.seen === false) next.rating = null;
	if (patch.rating !== undefined && patch.rating !== null) next.seen = true;
	return next;
}

export async function authorizedFetch(path: string, init: RequestInit = {}, signIn = false): Promise<Response | null> {
	const token = signIn ? await accessToken() : await currentAccessToken();
	if (!token) return null;
	return fetch(path, { ...init, headers: { ...init.headers, Authorization: `Bearer ${token}` } });
}

export function LibraryProvider({ children }: { children: React.ReactNode }) {
	const account = useAccount();
	const [states, setStates] = useState<Record<string, LibraryState>>({});
	const [counts, setCounts] = useState<LibraryCounts | null>(null);
	const [toast, setToast] = useState<string | null>(null);
	const nudged = useRef(false);

	const accountKey = account ? `${account.isGuest}:${account.email ?? ''}` : 'none';
	const refreshCounts = useCallback(async () => {
		const response = await authorizedFetch('/api/library/summary').catch(() => null);
		setCounts(response?.ok ? await response.json() : null);
	}, []);

	// Someone else's library (sign in, out, or into another account): forget the old states
	useEffect(() => {
		setStates({});
		refreshCounts();
	}, [accountKey, refreshCounts]);

	useEffect(() => {
		if (!toast) return;
		const timer = setTimeout(() => setToast(null), 5000);
		return () => clearTimeout(timer);
	}, [toast]);

	const remember = useCallback((entries: Record<string, LibraryState>) => {
		setStates(prev => ({ ...prev, ...entries }));
	}, []);

	const stateOf = useCallback((item: Content) => states[getContentKey(item)] ?? EMPTY_LIBRARY_STATE, [states]);

	const update = useCallback(async (item: Content, patch: Partial<LibraryState>) => {
		const ref = getContentKey(item);
		const before = states[ref] ?? EMPTY_LIBRARY_STATE;
		const after = applyPatch(before, patch);
		setStates(prev => ({ ...prev, [ref]: after }));
		const wasGuestOrVisitor = !account || account.isGuest;
		try {
			const response = await authorizedFetch(`/api/library/${encodeURIComponent(ref)}`, {
				method: 'PUT',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify(patch),
			}, true);
			if (!response?.ok) {
				const data = await response?.json().catch(() => ({}));
				throw new Error(data?.error || "Couldn't update your list. Please try again.");
			}
			const { library } = await response.json();
			setStates(prev => ({ ...prev, [ref]: library }));
			refreshCounts();
			if (wasGuestOrVisitor && !nudged.current && (after.saved || after.seen)) {
				nudged.current = true;
				setToast(`${after.saved && !before.saved ? 'Saved' : 'Marked'}. Sign up to keep your list.`);
			}
		} catch (err) {
			setStates(prev => ({ ...prev, [ref]: before }));
			setToast(err instanceof Error ? err.message : "Couldn't update your list. Please try again.");
		}
	}, [states, account, refreshCounts]);

	const value = useMemo<LibraryContextValue>(() => ({
		stateOf,
		remember,
		toggleSaved: item => update(item, { saved: !stateOf(item).saved }),
		toggleSeen: item => update(item, { seen: !stateOf(item).seen }),
		rate: (item, rating) => update(item, { rating: stateOf(item).rating === rating ? null : rating }),
		counts,
		toast,
		notify: setToast,
		dismissToast: () => setToast(null),
	}), [stateOf, remember, update, counts, toast]);

	return <LibraryContext.Provider value={value}>{children}</LibraryContext.Provider>;
}
