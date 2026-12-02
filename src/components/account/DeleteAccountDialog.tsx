// components/account/DeleteAccountDialog.tsx
import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

interface DeleteAccountDialogProps {
  chatCount: number;
  onCancel: () => void;
  onConfirm: () => Promise<void>;
}

const DeleteAccountDialog: React.FC<DeleteAccountDialogProps> = ({ chatCount, onCancel, onConfirm }) => {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    cancelRef.current?.focus(); // the safe choice has focus
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onCancel();
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [onCancel]);

  const confirm = async () => {
    setBusy(true);
    setError(null);
    try {
      await onConfirm();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong. Please try again.');
      setBusy(false);
    }
  };

  return createPortal(
    <div className="fixed inset-0 z-[70] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/50 backdrop-blur-panel animate-fade-in" onClick={onCancel} aria-hidden="true" />
      <div role="alertdialog" aria-modal="true" aria-labelledby="delete-title" aria-describedby="delete-body" className="relative w-full max-w-sm rounded-2xl border border-theme-text/10 bg-theme-surface p-6 shadow-[0_24px_60px_var(--shadow-color)] animate-message-in">
        <h2 id="delete-title" className="text-xl font-bold text-theme-text">Delete your account?</h2>
        <p id="delete-body" className="mt-3 text-sm leading-relaxed text-theme-text-muted">
          This permanently deletes your account{chatCount > 0 ? ` and all ${chatCount === 1 ? 'of your chats' : `${chatCount} of your chats`}` : ''}. It can&apos;t be undone.
        </p>
        {error && <p role="alert" className="mt-3 text-[13px] text-red-500">{error}</p>}
        <div className="mt-5 flex justify-end gap-2">
          <button ref={cancelRef} type="button" onClick={onCancel} className="h-10 rounded-lg px-4 text-sm font-medium text-theme-text hover:bg-theme-text/5">Cancel</button>
          <button type="button" disabled={busy} onClick={confirm} className="h-10 rounded-lg bg-red-600 px-4 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-60">Delete account</button>
        </div>
      </div>
    </div>,
    document.body,
  );
};

export default DeleteAccountDialog;
