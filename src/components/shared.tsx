import React, { useEffect, useRef } from 'react';
import { getProjectColorVars } from '../lib/capacity';
import type { Person, ProjectColor, TaskPriority } from '../lib/types';

export function BrandLogo({
  size = 34,
  logoUrl,
}: {
  size?: number;
  logoUrl?: string;
}) {
  if (logoUrl) {
    return (
      <img
        src={logoUrl}
        alt="Workspace logo"
        width={size}
        height={size}
        style={{ width: size, height: size, borderRadius: Math.round(size * 0.28) }}
        className="shrink-0 object-cover"
      />
    );
  }
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 36 36"
      fill="none"
      aria-hidden="true"
      className="shrink-0"
    >
      <rect width="36" height="36" rx="10" fill="#F3C144" />
      <rect x="8" y="9.75" width="12" height="3.5" rx="1.75" fill="#151411" />
      <rect x="13" y="16.25" width="15" height="3.5" rx="1.75" fill="#151411" />
      <rect x="9" y="22.75" width="11" height="3.5" rx="1.75" fill="#151411" />
    </svg>
  );
}

export function Avatar({
  person,
  size = 'md',
  className = '',
}: {
  person: Pick<Person, 'initials' | 'name' | 'avatarBg' | 'avatarText' | 'avatarUrl'>;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}) {
  const dims =
    size === 'xs'
      ? 'w-5 h-5 text-[10px]'
      : size === 'sm'
        ? 'w-[23px] h-[23px] text-[10.5px]'
        : size === 'md'
          ? 'w-7 h-7 text-[11px]'
          : size === 'lg'
            ? 'w-9 h-9 text-[12.5px]'
            : 'w-11 h-11 text-[14px]';

  if (person.avatarUrl) {
    return (
      <span
        title={person.name}
        style={{ backgroundColor: person.avatarBg }}
        className={`inline-flex items-center justify-center rounded-full overflow-hidden shrink-0 select-none ${dims} ${className}`}
      >
        <img
          src={person.avatarUrl}
          alt={person.name}
          className="w-full h-full object-cover"
        />
      </span>
    );
  }

  return (
    <span
      title={person.name}
      style={{ backgroundColor: person.avatarBg, color: person.avatarText }}
      className={`inline-flex items-center justify-center rounded-full font-bold tracking-tight shrink-0 select-none ${dims} ${className}`}
    >
      {person.initials}
    </span>
  );
}

export function AvatarStack({
  people,
  size = 'sm',
  max = 6,
}: {
  people: Person[];
  size?: 'xs' | 'sm' | 'md';
  max?: number;
}) {
  const visible = people.slice(0, max);
  const extra = people.length - visible.length;
  return (
    <span className="inline-flex items-center">
      {visible.map((p, idx) => (
        <span
          key={p.id}
          className={idx === 0 ? '' : '-ml-1.5'}
          style={{
            borderRadius: '9999px',
            boxShadow: '0 0 0 2px var(--bg-surface)',
          }}
        >
          <Avatar person={p} size={size} />
        </span>
      ))}
      {extra > 0 && (
        <span
          className="-ml-1.5 inline-flex items-center justify-center w-6 h-6 rounded-full text-[10px] font-bold"
          style={{
            backgroundColor: 'var(--bg-surface-muted)',
            color: 'var(--text-secondary)',
            boxShadow: '0 0 0 2px var(--bg-surface)',
          }}
        >
          +{extra}
        </span>
      )}
    </span>
  );
}

export function ProjectDot({
  color,
  size = 8,
}: {
  color: ProjectColor;
  size?: number;
}) {
  const vars = getProjectColorVars(color);
  return (
    <span
      aria-hidden="true"
      className="inline-block rounded-full shrink-0"
      style={{
        width: size,
        height: size,
        backgroundColor: vars.solid,
      }}
    />
  );
}

export function ClientBadge({
  client,
  color,
}: {
  client: string;
  color: ProjectColor;
}) {
  const vars = getProjectColorVars(color);
  return (
    <span
      className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[12px] font-bold tracking-tight"
      style={{
        backgroundColor: vars.solid,
        color: vars.barText,
      }}
    >
      {client}
    </span>
  );
}

export function PriorityBadge({ priority }: { priority: TaskPriority }) {
  if (priority === 'normal') return null;
  const isHigh = priority === 'high';
  return (
    <span
      className="inline-flex items-center px-2 py-0.5 rounded-full text-[10.5px] font-extrabold uppercase tracking-wider shrink-0"
      style={{
        backgroundColor: isHigh ? 'var(--prio-high-bg)' : 'var(--prio-low-bg)',
        color: isHigh ? 'var(--prio-high-text)' : 'var(--prio-low-text)',
      }}
    >
      {isHigh ? 'HIGH' : 'LOW'}
    </span>
  );
}

export function SegmentedProgressBar({
  donePct,
  inProgressPct,
  accentColor,
  onHero = false,
  height = 8,
}: {
  donePct: number;
  inProgressPct: number;
  accentColor?: string;
  onHero?: boolean;
  height?: number;
}) {
  const clampedDone = Math.max(0, Math.min(100, donePct));
  const clampedInProg = Math.max(0, Math.min(100 - clampedDone, inProgressPct));

  const trackBg = onHero ? 'rgba(128, 128, 128, 0.24)' : 'var(--bg-surface-muted)';
  const solidBg = onHero
    ? 'var(--text-hero-card)'
    : accentColor ?? 'var(--text-primary)';
  const hatchColor = onHero
    ? 'var(--text-hero-card)'
    : accentColor ?? 'var(--text-secondary)';

  return (
    <div
      className="w-full rounded-full overflow-hidden flex items-center gap-0.5"
      style={{ height, backgroundColor: trackBg }}
      role="progressbar"
      aria-valuenow={Math.round(clampedDone + clampedInProg)}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      {clampedDone > 0 && (
        <div
          className="h-full rounded-l-full pattern-hatched transition-all duration-200"
          style={{ width: `${clampedDone}%`, color: hatchColor }}
        />
      )}
      {clampedInProg > 0 && (
        <div
          className="h-full rounded-full transition-all duration-200"
          style={{ width: `${clampedInProg}%`, backgroundColor: solidBg }}
        />
      )}
    </div>
  );
}

/**
 * Accessible Native <dialog> Modal Wrapper following Modern Web Guidance:
 * - Uses native showModal() / close() without role="dialog" or aria-modal duplication
 * - Implements pointer-coordinate light dismiss fallback where closedby="any" is unsupported
 */
export function ModalDialog({
  open,
  onClose,
  labelledBy,
  ariaLabel,
  maxWidthClass = 'max-w-[520px]',
  children,
}: {
  open: boolean;
  onClose: () => void;
  labelledBy?: string;
  ariaLabel?: string;
  maxWidthClass?: string;
  children: React.ReactNode;
}) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const pressedOutsideRef = useRef(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open) {
      if (!dialog.open) {
        dialog.showModal();
      }
    } else if (dialog.open) {
      dialog.close();
    }
  }, [open]);

  const isOutside = (e: React.PointerEvent<HTMLDialogElement>) => {
    const dialog = dialogRef.current;
    if (!dialog) return false;
    const r = dialog.getBoundingClientRect();
    return (
      e.clientX < r.left ||
      e.clientX > r.right ||
      e.clientY < r.top ||
      e.clientY > r.bottom
    );
  };

  return (
    <dialog
      ref={dialogRef}
      {...({ closedby: 'any' } as React.DialogHTMLAttributes<HTMLDialogElement>)}
      aria-labelledby={labelledBy}
      aria-label={ariaLabel}
      onClose={() => {
        if (dialogRef.current) {
          dialogRef.current.returnValue = '';
        }
        onClose();
      }}
      onPointerDown={(e) => {
        pressedOutsideRef.current = isOutside(e);
      }}
      onPointerUp={(e) => {
        if (pressedOutsideRef.current && isOutside(e)) {
          dialogRef.current?.close();
        }
        pressedOutsideRef.current = false;
      }}
      style={{
        backgroundColor: 'var(--bg-surface-elevated)',
        color: 'var(--text-primary)',
        border: '1px solid var(--border-subtle)',
        boxShadow: 'var(--shadow-overlay)',
      }}
      className={`w-[calc(100%-24px)] ${maxWidthClass} m-auto p-0 rounded-[24px] open:block animate-modal outline-none`}
    >
      {open ? children : null}
    </dialog>
  );
}
