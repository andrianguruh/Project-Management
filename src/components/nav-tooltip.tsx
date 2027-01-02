import React, { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

interface NavTooltipProps {
  title: string;
  description?: string;
  delayMs?: number;
  inline?: boolean;
  children: React.ReactNode;
}

export function NavTooltip({
  title,
  description,
  delayMs = 200,
  inline = false,
  children,
}: NavTooltipProps) {
  const triggerRef = useRef<HTMLDivElement | null>(null);
  const timerRef = useRef<number | null>(null);
  const [visible, setVisible] = useState(false);
  const [coords, setCoords] = useState<{ left: number; top: number; arrowOffset: number } | null>(
    null
  );

  const clearTimer = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const computePosition = useCallback(() => {
    const el = triggerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const minLeft = 112;
    const maxLeft = Math.max(minLeft, window.innerWidth - 112);
    const clampedLeft = Math.min(maxLeft, Math.max(minLeft, centerX));
    const arrowOffset = Math.max(-72, Math.min(72, centerX - clampedLeft));

    setCoords({
      left: clampedLeft,
      top: rect.top - 10,
      arrowOffset,
    });
  }, []);

  const handleOpen = useCallback(() => {
    clearTimer();
    timerRef.current = window.setTimeout(() => {
      computePosition();
      setVisible(true);
    }, delayMs);
  }, [clearTimer, computePosition, delayMs]);

  const handleClose = useCallback(() => {
    clearTimer();
    setVisible(false);
  }, [clearTimer]);

  useEffect(() => () => clearTimer(), [clearTimer]);

  return (
    <div
      ref={triggerRef}
      onMouseEnter={handleOpen}
      onMouseLeave={handleClose}
      onFocus={handleOpen}
      onBlur={handleClose}
      onMouseDown={handleClose}
      className={inline ? 'inline-flex items-center' : 'w-full'}
    >
      {children}
      {visible &&
        coords &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            role="tooltip"
            style={{
              left: `${coords.left}px`,
              top: `${coords.top}px`,
              transform: 'translate(-50%, -100%)',
              backgroundColor: 'var(--bg-pill-active)',
              color: 'var(--text-pill-active)',
              border: '1px solid var(--border-strong)',
              boxShadow: 'var(--shadow-overlay)',
            }}
            className="fixed z-[90] pointer-events-none px-3 py-2 rounded-xl max-w-[216px] text-left transition-opacity duration-150"
          >
            <div className="text-[12px] font-extrabold leading-tight tracking-tight">
              {title}
            </div>
            {description && (
              <div className="text-[11px] font-medium leading-snug opacity-80 mt-0.5">
                {description}
              </div>
            )}
            <span
              aria-hidden="true"
              style={{
                left: `calc(50% + ${coords.arrowOffset}px)`,
                backgroundColor: 'var(--bg-pill-active)',
                borderRight: '1px solid var(--border-strong)',
                borderBottom: '1px solid var(--border-strong)',
              }}
              className="absolute -bottom-[5px] -translate-x-1/2 w-2.5 h-2.5 rotate-45"
            />
          </div>,
          document.body
        )}
    </div>
  );
}
