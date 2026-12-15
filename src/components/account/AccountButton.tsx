'use client';
// components/account/AccountButton.tsx
// The account entry in the search page header: "Sign in" for visitors and guests, your avatar (with a
// menu: Library, Sign out, Delete account) once signed in. Same dialogs as the chat sidebar.
import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { deleteAccount, signOut, useAccount } from '@/lib/supabase';
import { useLibrary } from '@/lib/LibraryContext';
import AuthDialog, { AuthTab } from './AuthDialog';
import DeleteAccountDialog from './DeleteAccountDialog';
import { Avatar } from './AccountFooter';

const AccountButton: React.FC = () => {
  const account = useAccount();
  const { notify } = useLibrary();
  const [authTab, setAuthTab] = useState<AuthTab | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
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

  const signedIn = account !== null && !account.isGuest;

  return (
    <div ref={rootRef} className="relative">
      {signedIn ? (
        <button
          type="button"
          aria-label={`Account: ${account.email ?? ''}`}
          aria-haspopup="menu"
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen(open => !open)}
          className="flex h-10 w-10 items-center justify-center rounded-full border border-theme-text/10 bg-theme-surface transition-colors hover:border-theme-primary/40"
        >
          <Avatar account={account} />
        </button>
      ) : (
        <button
          type="button"
          aria-label="Sign in"
          onClick={() => setAuthTab('signin')}
          className="flex h-10 w-10 items-center justify-center rounded-full border border-theme-text/10 bg-theme-surface text-[13px] font-semibold text-theme-text transition-colors hover:border-theme-primary/40 hover:text-theme-primary sm:w-auto sm:px-4"
        >
          {/* Phones: just an icon, to fit beside the logo and theme picker */}
          <svg className="h-[18px] w-[18px] sm:hidden" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="8" r="4" /><path d="M4 21a8 8 0 0116 0" /></svg>
          <span className="hidden sm:inline">Sign in</span>
        </button>
      )}

      {menuOpen && signedIn && (
        <div role="menu" aria-label="Account" className="absolute right-0 top-[calc(100%+8px)] z-[60] flex w-56 flex-col gap-0.5 rounded-xl border border-theme-text/10 bg-theme-surface p-1.5 shadow-[0_16px_36px_var(--shadow-color)] animate-message-in">
          <span className="truncate px-2.5 pb-1.5 pt-2 text-xs text-theme-text-muted">{account.email}</span>
          <Link href="/library" role="menuitem" onClick={() => setMenuOpen(false)} className="flex h-[38px] items-center rounded-lg px-2.5 text-sm font-medium text-theme-text hover:bg-theme-text/5">
            Library
          </Link>
          <button type="button" role="menuitem" onClick={async () => { setMenuOpen(false); await signOut(); notify('Signed out.'); }} className="h-[38px] rounded-lg px-2.5 text-left text-sm font-medium text-theme-text hover:bg-theme-text/5">
            Sign out
          </button>
          <span className="mx-1.5 my-1 h-px bg-theme-text/10" />
          <button type="button" role="menuitem" onClick={() => { setMenuOpen(false); setConfirmingDelete(true); }} className="h-[38px] rounded-lg px-2.5 text-left text-sm font-medium text-red-500 hover:bg-red-500/10">
            Delete account…
          </button>
        </div>
      )}

      {authTab && (
        <AuthDialog
          initialTab={authTab}
          guestChatCount={0}
          onClose={() => setAuthTab(null)}
          onSignedIn={moved => {
            setAuthTab(null);
            notify(moved > 0 ? `Signed in. ${moved} ${moved === 1 ? 'chat' : 'chats'} from this browser were added to your account.` : 'Signed in.');
          }}
        />
      )}
      {confirmingDelete && (
        <DeleteAccountDialog
          chatCount={0}
          onCancel={() => setConfirmingDelete(false)}
          onConfirm={async () => { await deleteAccount(); setConfirmingDelete(false); notify('Your account was deleted.'); }}
        />
      )}
    </div>
  );
};

export default AccountButton;
