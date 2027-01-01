import { useEffect, useRef } from 'react';
import { AlertTriangle, CheckCircle2, X } from 'lucide-react';
import { useStore } from '../lib/store';

export function ConfirmDialog() {
  const { confirmDialog, resolveConfirm } = useStore();
  const dialogRef = useRef<HTMLDialogElement | null>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (confirmDialog) {
      if (!dialog.open) {
        dialog.showModal();
      }
    } else if (dialog.open) {
      dialog.close();
    }
  }, [confirmDialog]);

  const isDanger = confirmDialog?.tone === 'danger';

  return (
    <dialog
      ref={dialogRef}
      onCancel={(e) => {
        e.preventDefault();
        resolveConfirm(false);
      }}
      onClick={(e) => {
        if (e.target === dialogRef.current) {
          resolveConfirm(false);
        }
      }}
      aria-labelledby="confirm-dialog-title"
      aria-describedby="confirm-dialog-desc"
      style={{
        backgroundColor: 'var(--bg-surface-elevated)',
        border: '1px solid var(--border-subtle)',
        boxShadow: 'var(--shadow-overlay)',
        color: 'var(--text-primary)',
      }}
      className="m-auto w-[calc(100%-2rem)] max-w-[420px] rounded-[24px] p-0 overflow-visible backdrop:bg-black/55 backdrop:backdrop-blur-[3px]"
    >
      {confirmDialog && (
        <div className="p-6 space-y-5">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-3 min-w-0">
              <span
                className="w-10 h-10 rounded-full inline-flex items-center justify-center shrink-0 mt-0.5"
                style={
                  isDanger
                    ? { backgroundColor: 'var(--danger-bg)', color: 'var(--danger-text)' }
                    : { backgroundColor: 'var(--bg-surface-subtle)', color: 'var(--text-primary)' }
                }
              >
                {isDanger ? (
                  <AlertTriangle className="w-5 h-5" />
                ) : (
                  <CheckCircle2 className="w-5 h-5" />
                )}
              </span>
              <div className="min-w-0">
                <h2
                  id="confirm-dialog-title"
                  className="text-[17px] font-extrabold tracking-tight leading-snug"
                >
                  {confirmDialog.title}
                </h2>
                <p
                  id="confirm-dialog-desc"
                  className="text-[13.5px] font-medium leading-relaxed mt-1"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  {confirmDialog.message}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => resolveConfirm(false)}
              aria-label="Close confirmation dialog"
              className="w-8 h-8 rounded-full inline-flex items-center justify-center shrink-0 hover:bg-[var(--bg-surface-subtle)] cursor-pointer"
              style={{ color: 'var(--text-secondary)' }}
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-1">
            <button
              type="button"
              onClick={() => resolveConfirm(false)}
              style={{
                backgroundColor: 'var(--bg-surface-subtle)',
                border: '1px solid var(--border-subtle)',
                color: 'var(--text-primary)',
              }}
              className="h-10 px-4 rounded-full text-[13px] font-bold hover:opacity-90 cursor-pointer"
            >
              {confirmDialog.cancelLabel ?? 'Batal'}
            </button>
            <button
              type="button"
              onClick={() => resolveConfirm(true)}
              style={
                isDanger
                  ? {
                      backgroundColor: 'var(--danger-solid)',
                      color: '#FFFFFF',
                    }
                  : {
                      backgroundColor: 'var(--bg-pill-active)',
                      color: 'var(--text-pill-active)',
                    }
              }
              className="h-10 px-5 rounded-full text-[13px] font-extrabold hover:opacity-90 cursor-pointer"
            >
              {confirmDialog.confirmLabel ?? 'Ya, lanjutkan'}
            </button>
          </div>
        </div>
      )}
    </dialog>
  );
}
