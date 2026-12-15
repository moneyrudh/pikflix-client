'use client';
// components/LibraryToast.tsx
// Messages from list changes ("Saved. Sign up to keep your list.", or an error), bottom center.
import React from 'react';
import { useLibrary } from '@/lib/LibraryContext';

const LibraryToast: React.FC = () => {
  const { toast, dismissToast } = useLibrary();
  if (!toast) return null;
  return (
    <div role="status" className="fixed bottom-6 left-1/2 z-[60] flex max-w-[calc(100vw-32px)] -translate-x-1/2 items-center gap-3 rounded-xl border border-theme-primary/30 bg-theme-surface px-4 py-3 text-sm text-theme-text shadow-[0_12px_30px_var(--shadow-color)] animate-message-in">
      <svg className="h-4 w-4 shrink-0 text-theme-primary" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12l5 5L20 7" /></svg>
      <span>{toast}</span>
      <button type="button" onClick={dismissToast} className="ml-1 text-theme-text-muted hover:text-theme-text" aria-label="Dismiss">
        <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" aria-hidden="true"><path d="M6 18L18 6M6 6l12 12" /></svg>
      </button>
    </div>
  );
};

export default LibraryToast;
