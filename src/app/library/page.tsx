'use client';
// app/library/page.tsx
// The user's library: Saved and Seen, filterable by rating and type, newest first, in pages.
import React, { useCallback, useEffect, useState } from 'react';
import ContentDetailsPanel from '@/components/ContentDetailsPanel';
import SearchResults from '@/components/SearchResults';
import ThemeSelector from '@/components/ThemeSelector';
import ModeLink from '@/components/ModeLink';
import AccountButton from '@/components/account/AccountButton';
import { authorizedFetch, useLibrary } from '@/lib/LibraryContext';
import { useAccount } from '@/lib/supabase';
import { Content, LibraryState, MediaType, getContentKey } from '@/types/content';

type Tab = 'saved' | 'seen';
type RatingFilter = 'loved' | 'liked' | 'not_for_me' | 'unrated' | null;
const PAGE_SIZE = 24;

const RATING_FILTERS: { value: RatingFilter; label: string }[] = [
  { value: null, label: 'All' },
  { value: 'loved', label: 'Loved' },
  { value: 'liked', label: 'Liked' },
  { value: 'not_for_me', label: 'Not for me' },
  { value: 'unrated', label: 'Not rated' },
];

const TYPE_FILTERS: { value: MediaType | null; label: string }[] = [
  { value: null, label: 'Everything' },
  { value: MediaType.MOVIE, label: 'Movies' },
  { value: MediaType.SHOW, label: 'Shows' },
  { value: MediaType.BOOK, label: 'Books' },
  { value: MediaType.PAPER, label: 'Papers' },
];

interface LibraryEntry {
  ref: string;
  media_type: MediaType;
  data: Omit<Content, 'content_type'>;
  library: LibraryState;
}

export default function LibraryPage() {
  const account = useAccount();
  const library = useLibrary();
  const [tab, setTab] = useState<Tab>('saved');
  const [rating, setRating] = useState<RatingFilter>(null);
  const [type, setType] = useState<MediaType | null>(null);
  const [items, setItems] = useState<Content[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selected, setSelected] = useState<Content | null>(null);

  const load = useCallback(async (offset: number) => {
    setLoading(true);
    setError(null);
    const params = new URLSearchParams({ list: tab, offset: String(offset), limit: String(PAGE_SIZE) });
    if (type) params.set('media_types', type);
    if (rating && tab === 'seen') params.set('rating', rating);
    const response = await authorizedFetch(`/api/library?${params}`).catch(() => null);
    if (!response) {
      setItems([]);
      setTotal(0);
      setLoading(false);
      return; // no session: nothing to show
    }
    if (!response.ok) {
      setError("Couldn't load your library. Please try again.");
      setLoading(false);
      return;
    }
    const page: { total: number; items: LibraryEntry[] } = await response.json();
    const loaded = page.items.map(entry => ({ ...entry.data, content_type: entry.media_type }) as Content);
    library.remember(Object.fromEntries(page.items.map(entry => [entry.ref, entry.library])));
    setItems(prev => (offset === 0 ? loaded : [...prev, ...loaded]));
    setTotal(page.total);
    setLoading(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `remember` is stable; the rest of `library` isn't needed
  }, [tab, type, rating]);

  const accountKey = account ? `${account.isGuest}:${account.email ?? ''}` : 'none';
  useEffect(() => { load(0); }, [load, accountKey]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => { if (e.key === 'Escape') setSelected(null); };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const counts = library.counts;
  const empty = !loading && items.length === 0 && !error;

  return (
    <div className="min-h-[100dvh] bg-theme-background text-theme-text">
      <header className="flex h-16 items-center justify-between px-6">
        {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- a full load resets the search page */}
        <a href="/" className="text-2xl font-bold tracking-tighter text-theme-primary hover:text-theme-accent transition-colors">pikflix</a>
        <div className="flex items-center gap-2">
          <ThemeSelector leading={<ModeLink />} />
          <AccountButton />
        </div>
      </header>

      <main className={`mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 pb-16 pt-6 transition-[padding] duration-300 sm:px-6 ${selected ? 'xl:pr-[52%]' : ''}`}>
        <h1 className="text-3xl font-extrabold tracking-tight">Your library</h1>

        <div role="tablist" aria-label="Library" className="flex gap-7 border-b border-theme-text/10">
          {(['saved', 'seen'] as const).map(t => (
            <button
              key={t}
              type="button"
              role="tab"
              aria-selected={tab === t}
              onClick={() => { setTab(t); setRating(null); }}
              className={`-mb-px border-b-2 py-3 text-[15px] transition-colors ${tab === t ? 'border-theme-primary font-semibold text-theme-text' : 'border-transparent font-medium text-theme-text-muted hover:text-theme-text'}`}
            >
              {t === 'saved' ? 'Saved' : 'Seen'}
              {counts && <span className="ml-1.5 text-theme-text-muted">{counts[t]}</span>}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          {tab === 'seen' ? (
            <div className="flex flex-wrap gap-2">
              {RATING_FILTERS.map(f => (
                <button
                  key={f.label}
                  type="button"
                  aria-pressed={rating === f.value}
                  onClick={() => setRating(f.value)}
                  className={`h-[34px] rounded-full px-3.5 text-[13px] transition-colors ${rating === f.value ? 'bg-theme-primary font-semibold text-theme-background' : 'border border-theme-text/15 font-medium text-theme-text hover:border-theme-text/30'}`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          ) : <span />}
          <div className="flex flex-wrap gap-1 text-[13px]">
            {TYPE_FILTERS.map(f => (
              <button
                key={f.label}
                type="button"
                aria-pressed={type === f.value}
                onClick={() => setType(f.value)}
                className={`rounded-lg px-3 py-1.5 transition-colors ${type === f.value ? 'bg-theme-surface text-theme-text' : 'text-theme-text-muted hover:text-theme-text'}`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        {error && <p role="alert" className="rounded-lg border border-red-500/30 bg-red-500/10 p-4 text-red-500">{error}</p>}

        {empty && (
          <div className="flex flex-col items-center gap-2 py-20 text-center">
            <p className="text-lg font-semibold">{tab === 'saved' ? 'Nothing saved yet' : 'Nothing marked as seen yet'}</p>
            <p className="max-w-sm text-sm leading-relaxed text-theme-text-muted">
              {tab === 'saved'
                ? 'Tap the bookmark on any result to keep it here for later.'
                : 'Mark what you’ve watched or read, and searches will skip it and lean toward what you loved.'}
            </p>
          </div>
        )}

        <SearchResults
          items={items}
          isLoading={loading && items.length === 0}
          selectedItemKey={selected ? getContentKey(selected) : null}
          onItemClick={key => setSelected(items.find(item => getContentKey(item) === key) ?? null)}
          showContentType
          gridClassName="grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-5"
        />

        {items.length < total && (
          <button
            type="button"
            disabled={loading}
            onClick={() => load(items.length)}
            className="mx-auto h-11 rounded-xl border border-theme-text/15 px-6 text-sm font-semibold text-theme-text transition-colors hover:border-theme-primary/40 disabled:opacity-60"
          >
            {loading ? 'Loading…' : `Load more (${total - items.length})`}
          </button>
        )}
      </main>

      <ContentDetailsPanel item={selected} isOpen={selected !== null} onClose={() => setSelected(null)} />
      {selected && <div className="md:hidden fixed inset-0 z-40 bg-black/50 backdrop-blur-panel" onClick={() => setSelected(null)} aria-hidden="true" />}
    </div>
  );
}
