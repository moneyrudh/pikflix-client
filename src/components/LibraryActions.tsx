// components/LibraryActions.tsx
// The details panel's Saved / Seen buttons, and once seen, "How was it?" with Loved / Liked / Not for me.
import React from 'react';
import { Content, Rating, seenWord } from '@/types/content';
import { useLibrary } from '@/lib/LibraryContext';

const RATINGS: { value: Rating; label: string; icon: React.ReactNode }[] = [
  {
    value: Rating.LOVED,
    label: 'Loved it',
    icon: <path d="M12 20s-7-4.4-9.3-9C1.2 7.8 3.2 4.5 6.5 4.5c2 0 3.6 1.1 4.5 2.6.9-1.5 2.5-2.6 4.5-2.6 3.3 0 5.3 3.3 3.8 6.5C19 15.6 12 20 12 20z" />,
  },
  {
    value: Rating.LIKED,
    label: 'Liked it',
    icon: <path d="M7 10v11H4V10zM7 10l4-7a2 2 0 0 1 3 2l-1 5h6a2 2 0 0 1 2 2.3l-1.4 7A2 2 0 0 1 17.6 21H7" />,
  },
  {
    value: Rating.NOT_FOR_ME,
    label: 'Not for me',
    icon: <path d="M17 14V3h3v11zM17 14l-4 7a2 2 0 0 1-3-2l1-5H5a2 2 0 0 1-2-2.3l1.4-7A2 2 0 0 1 6.4 3H17" />,
  },
];

const pill = (on: boolean) =>
  `inline-flex items-center gap-2 rounded-xl border px-4 h-10 text-sm font-semibold transition-colors ${
    on ? 'border-theme-primary/45 bg-theme-primary/10 text-theme-primary' : 'border-theme-text/15 text-theme-text hover:border-theme-text/30'
  }`;

const LibraryActions: React.FC<{ item: Content }> = ({ item }) => {
  const { stateOf, toggleSaved, toggleSeen, rate } = useLibrary();
  const state = stateOf(item);
  const word = seenWord(item);

  return (
    <div className="mb-6 flex flex-col gap-3">
      <div className="flex flex-wrap gap-2.5">
        <button type="button" aria-pressed={state.saved} onClick={() => toggleSaved(item)} className={pill(state.saved)}>
          <svg className="h-4 w-4" viewBox="0 0 24 24" fill={state.saved ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth={2} strokeLinejoin="round" aria-hidden="true"><path d="M6 3h12v18l-6-4-6 4z" /></svg>
          {state.saved ? 'Saved' : 'Save'}
        </button>
        <button type="button" aria-pressed={state.seen} onClick={() => toggleSeen(item)} className={pill(state.seen)}>
          {state.seen ? (
            <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12l5 5L20 7" /></svg>
          ) : (
            <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" /><circle cx="12" cy="12" r="3" /></svg>
          )}
          {state.seen ? word : `Mark as ${word.toLowerCase()}`}
        </button>
      </div>

      {state.seen && (
        <div role="group" aria-label="How was it?" className="flex flex-wrap items-center gap-2 rounded-xl bg-theme-background/50 px-3.5 py-3 animate-fade-in">
          <span className="mr-1 text-[13px] text-theme-text-muted">How was it?</span>
          {RATINGS.map(r => {
            const on = state.rating === r.value;
            return (
              <button
                key={r.value}
                type="button"
                aria-pressed={on}
                onClick={() => rate(item, r.value)}
                className={`inline-flex h-[34px] items-center gap-1.5 rounded-full border px-3 text-[13px] transition-colors ${
                  on ? 'border-theme-primary/45 bg-theme-primary/10 font-semibold text-theme-primary' : 'border-theme-text/15 font-medium text-theme-text hover:border-theme-text/30'
                }`}
              >
                <svg className="h-[15px] w-[15px]" viewBox="0 0 24 24" fill={on && r.value === Rating.LOVED ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{r.icon}</svg>
                {r.label}
              </button>
            );
          })}
          <span className="ml-auto hidden text-xs text-theme-text-muted sm:inline">Helps tune your picks</span>
        </div>
      )}
    </div>
  );
};

export default LibraryActions;
