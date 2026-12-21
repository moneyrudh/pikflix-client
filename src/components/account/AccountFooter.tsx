// components/account/AccountFooter.tsx
// The bottom of the chat sidebar: an invitation to sign up for guests (and visitors), or the signed-in
// account with a small menu.
import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { Account } from '@/lib/supabase';
import { AuthTab } from './AuthDialog';

interface AccountFooterProps {
  account: Account | null;
  onOpenAuth: (tab: AuthTab) => void;
  onSignOut: () => void;
  onDelete: () => void;
}

export function Avatar({ account }: { account: Account }) {
  if (account.avatarUrl) {
    // eslint-disable-next-line @next/next/no-img-element -- Google profile pictures aren't an allowed next/image host
    return <img src={account.avatarUrl} alt="" referrerPolicy="no-referrer" className="h-[30px] w-[30px] shrink-0 rounded-full object-cover" />;
  }
  return (
    <span className="flex h-[30px] w-[30px] shrink-0 items-center justify-center rounded-full bg-theme-primary/15 text-[13px] font-bold text-theme-primary" aria-hidden="true">
      {(account.email ?? '?').charAt(0).toUpperCase()}
    </span>
  );
}

const AccountFooter: React.FC<AccountFooterProps> = ({ account, onOpenAuth, onSignOut, onDelete }) => {
  const [menuOpen, setMenuOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const onPointer = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setMenuOpen(false);
    };
    const onKeyDown = (e: KeyboardEvent) => { if (e.key === 'Escape') setMenuOpen(false); };
    document.addEventListener('pointerdown', onPointer);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointer);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [menuOpen]);

  if (!account || account.isGuest) {
    return (
      <div className="flex flex-col gap-2.5">
        {account?.isGuest && (
          <p className="px-2.5 text-xs leading-relaxed text-theme-text-muted">Guest chats are kept for 30 days after you last use them.</p>
        )}
        <button
          type="button"
          onClick={() => onOpenAuth('signup')}
          className="h-10 rounded-xl border border-theme-primary/40 bg-theme-primary/10 text-[13px] font-semibold text-theme-primary hover:bg-theme-primary/15 transition-colors"
        >
          Sign up to keep your chats
        </button>
        <button type="button" onClick={() => onOpenAuth('signin')} className="h-8 text-xs font-medium text-theme-text-muted hover:text-theme-text">
          Already have an account? <span className="underline underline-offset-2 text-theme-text">Sign in</span>
        </button>
      </div>
    );
  }

  return (
    <div ref={rootRef} className="relative">
      {menuOpen && (
        <div role="menu" aria-label="Account" className="absolute bottom-[calc(100%+8px)] left-0 right-0 z-10 flex flex-col gap-0.5 rounded-xl border border-theme-text/10 bg-theme-surface p-1.5 shadow-[0_16px_36px_var(--shadow-color)] animate-message-in">
          <span className="px-2.5 pb-1.5 pt-2 text-xs text-theme-text-muted">
            Signed in {account.provider === 'google' ? 'with Google' : 'with email'}
          </span>
          <Link href="/library" role="menuitem" onClick={() => setMenuOpen(false)} className="flex h-[38px] items-center rounded-lg px-2.5 text-sm font-medium text-theme-text hover:bg-theme-text/5">
            Library
          </Link>
          <button type="button" role="menuitem" onClick={() => { setMenuOpen(false); onSignOut(); }} className="h-[38px] rounded-lg px-2.5 text-left text-sm font-medium text-theme-text hover:bg-theme-text/5">
            Sign out
          </button>
          <span className="mx-1.5 my-1 h-px bg-theme-text/10" />
          <button type="button" role="menuitem" onClick={() => { setMenuOpen(false); onDelete(); }} className="h-[38px] rounded-lg px-2.5 text-left text-sm font-medium text-red-500 hover:bg-red-500/10">
            Delete account…
          </button>
        </div>
      )}
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={menuOpen}
        onClick={() => setMenuOpen(open => !open)}
        className={`flex h-12 w-full items-center gap-2.5 rounded-xl px-2.5 text-left text-sm font-medium text-theme-text transition-colors ${menuOpen ? 'bg-theme-surface' : 'hover:bg-theme-surface/60'}`}
      >
        <Avatar account={account} />
        <span className="min-w-0 flex-1 truncate">{account.email}</span>
        <svg className="h-4 w-4 shrink-0 text-theme-text-muted" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d={menuOpen ? 'M7 10l5 5 5-5' : 'M7 14l5-5 5 5'} />
        </svg>
      </button>
    </div>
  );
};

export default AccountFooter;
