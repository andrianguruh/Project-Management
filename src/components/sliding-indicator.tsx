import { useCallback, useLayoutEffect, useRef, useState } from 'react';

export interface IndicatorRect {
  x: number;
  y: number;
  width: number;
  height: number;
  visible: boolean;
}

/**
 * Tracks the currently active element (`[data-sliding-active="true"]`) inside a
 * relatively-positioned container and returns its exact coordinates for a smooth
 * sliding highlight pill. Works for horizontal segmented controls, wrapped pill
 * groups, and vertical sidebar menus.
 */
export function useSlidingIndicator(deps: readonly unknown[]) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const hasMeasuredRef = useRef(false);
  const [rect, setRect] = useState<IndicatorRect>({
    x: 0,
    y: 0,
    width: 0,
    height: 0,
    visible: false,
  });
  const [ready, setReady] = useState(false);

  const measure = useCallback(() => {
    const container = containerRef.current;
    if (!container) return;
    const activeEl = container.querySelector<HTMLElement>('[data-sliding-active="true"]');
    if (!activeEl) {
      setRect((prev) => (prev.visible ? { ...prev, visible: false } : prev));
      return;
    }

    const cRect = container.getBoundingClientRect();
    const aRect = activeEl.getBoundingClientRect();

    const next: IndicatorRect = {
      x: aRect.left - cRect.left + container.scrollLeft,
      y: aRect.top - cRect.top + container.scrollTop,
      width: aRect.width,
      height: aRect.height,
      visible: aRect.width > 0 && aRect.height > 0,
    };

    setRect((prev) => {
      if (
        Math.abs(prev.x - next.x) < 0.5 &&
        Math.abs(prev.y - next.y) < 0.5 &&
        Math.abs(prev.width - next.width) < 0.5 &&
        Math.abs(prev.height - next.height) < 0.5 &&
        prev.visible === next.visible
      ) {
        return prev;
      }
      return next;
    });

    if (!hasMeasuredRef.current && next.visible) {
      hasMeasuredRef.current = true;
      requestAnimationFrame(() => setReady(true));
    }
  }, []);

  useLayoutEffect(() => {
    measure();
    // Re-measure after layout/fonts/CSS transitions settle (e.g. sidebar expand or dropdown)
    const raf = requestAnimationFrame(measure);
    const t1 = window.setTimeout(measure, 120);
    const t2 = window.setTimeout(measure, 280);
    return () => {
      cancelAnimationFrame(raf);
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [measure, ...deps]);

  useLayoutEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const ro = new ResizeObserver(() => measure());
    ro.observe(container);
    const activeEl = container.querySelector<HTMLElement>('[data-sliding-active="true"]');
    if (activeEl) ro.observe(activeEl);
    window.addEventListener('resize', measure);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', measure);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [measure, ...deps]);

  return { containerRef, rect, ready };
}

interface SlidingPillProps {
  rect: IndicatorRect;
  ready: boolean;
  className?: string;
  style?: React.CSSProperties;
}

export function SlidingPill({
  rect,
  ready,
  className = 'rounded-full',
  style,
}: SlidingPillProps) {
  return (
    <span
      aria-hidden="true"
      className={`pointer-events-none absolute top-0 left-0 z-0 ${className}`}
      style={{
        width: rect.width,
        height: rect.height,
        transform: `translate3d(${rect.x}px, ${rect.y}px, 0)`,
        opacity: rect.visible ? 1 : 0,
        backgroundColor: 'var(--bg-pill-active)',
        transition: ready
          ? 'transform 520ms cubic-bezier(0.25, 1, 0.3, 1), width 520ms cubic-bezier(0.25, 1, 0.3, 1), height 520ms cubic-bezier(0.25, 1, 0.3, 1), opacity 220ms ease'
          : 'none',
        ...style,
      }}
    />
  );
}
