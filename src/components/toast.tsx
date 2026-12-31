import { useEffect, useState } from 'react';
import { Check } from 'lucide-react';
import { useStore } from '../lib/store';

export function UndoToastBanner() {
  const { toast, dismissToast, undoLastAction } = useStore();
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (!toast || paused) return;
    const timer = window.setTimeout(() => {
      dismissToast();
    }, 5200);
    return () => window.clearTimeout(timer);
  }, [toast, paused, dismissToast]);

  if (!toast) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      className="fixed bottom-5 left-1/2 -translate-x-1/2 z-50 flex items-center gap-3 pl-3.5 pr-2 py-2 rounded-full shadow-2xl animate-toast max-w-[calc(100vw-24px)]"
      style={{
        backgroundColor: '#1C1D22',
        color: '#F5F5F4',
        border: '1px solid rgba(255, 255, 255, 0.12)',
      }}
    >
      <span className="w-5 h-5 rounded-full inline-flex items-center justify-center bg-white/12 shrink-0">
        <Check className="w-3 h-3 stroke-[2.6]" />
      </span>
      <span className="text-[13px] font-semibold truncate pr-1">{toast.message}</span>
      {toast.snapshot && (
        <button
          type="button"
          onClick={undoLastAction}
          className="px-3 py-1 rounded-full text-[12.5px] font-bold bg-white/14 hover:bg-white/24 transition-colors shrink-0 cursor-pointer"
        >
          Undo
        </button>
      )}
    </div>
  );
}
