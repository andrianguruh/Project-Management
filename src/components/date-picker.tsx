import { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import {
  addDays,
  formatDayNameDate,
  formatShortDate,
  getEndDate,
  getMondayOfWeek,
  parseISODate,
  toISODate,
} from '../lib/dates';

export function DatePickerPopover({
  startDate,
  durationDays,
  todayIso,
  onSelectDate,
  onClose,
}: {
  startDate: string;
  durationDays: number;
  todayIso: string;
  onSelectDate: (newStartIso: string) => void;
  onClose: () => void;
}) {
  const [anchorIso, setAnchorIso] = useState<string>(() => getMondayOfWeek(startDate));

  const endDate = getEndDate(startDate, durationDays);

  // Build 6 weeks (42 days) starting from the Monday of anchorIso's week
  const weeks = useMemo(() => {
    const firstMon = getMondayOfWeek(anchorIso);
    const grid: string[][] = [];
    for (let w = 0; w < 6; w += 1) {
      const row: string[] = [];
      for (let d = 0; d < 7; d += 1) {
        row.push(addDays(firstMon, w * 7 + d));
      }
      grid.push(row);
    }
    return grid;
  }, [anchorIso]);

  const firstVisible = weeks[0][0];
  const lastVisible = weeks[5][6];
  const firstYear = parseISODate(firstVisible).getFullYear();
  const lastYear = parseISODate(lastVisible).getFullYear();
  const headerRange = `${formatShortDate(firstVisible)}, ${firstYear} – ${formatShortDate(lastVisible)}, ${lastYear}`;

  return (
    <div
      className="p-4 rounded-[22px] w-[312px] select-none animate-modal"
      style={{
        backgroundColor: 'var(--bg-surface-elevated)',
        border: '1px solid var(--border-subtle)',
        boxShadow: 'var(--shadow-overlay)',
      }}
    >
      <div className="flex items-center justify-between mb-2.5">
        <span className="text-[14px] font-extrabold">Start date</span>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close calendar"
          className="w-7 h-7 rounded-full inline-flex items-center justify-center hover:bg-[var(--bg-surface-subtle)]"
          style={{ color: 'var(--text-secondary)' }}
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="flex items-center justify-between mb-3">
        <span className="text-[12px] font-bold tabular-nums" style={{ color: 'var(--text-secondary)' }}>
          {headerRange}
        </span>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setAnchorIso((cur) => addDays(cur, -28))}
            aria-label="Previous 4 weeks"
            className="w-6 h-6 rounded-full inline-flex items-center justify-center hover:bg-[var(--bg-surface-subtle)]"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setAnchorIso((cur) => addDays(cur, 28))}
            aria-label="Next 4 weeks"
            className="w-6 h-6 rounded-full inline-flex items-center justify-center hover:bg-[var(--bg-surface-subtle)]"
          >
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Day headers */}
      <div className="grid grid-cols-7 gap-1 mb-1.5 text-center">
        {['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'].map((lbl) => (
          <span
            key={lbl}
            className="text-[11px] font-bold"
            style={{ color: 'var(--text-muted)' }}
          >
            {lbl}
          </span>
        ))}
      </div>

      {/* 6-week continuous span calendar */}
      <div className="space-y-1">
        {weeks.map((week, wIdx) => (
          <div key={wIdx} className="grid grid-cols-7 gap-1">
            {week.map((iso, dIdx) => {
              const dt = parseISODate(iso);
              const dayNum = dt.getDate();
              const isStart = iso === startDate;
              const inSpan = iso > startDate && iso <= endDate;
              const isToday = iso === todayIso;
              const isWknd = dIdx >= 5;
              const showMonthTag = dayNum === 1 || (wIdx === 0 && dIdx === 0);

              let bg = isWknd ? 'var(--bg-surface-subtle)' : 'transparent';
              let fg = isWknd ? 'var(--text-muted)' : 'var(--text-primary)';
              if (inSpan) {
                bg = 'var(--proj-blue-soft)';
                fg = 'var(--proj-blue-text)';
              }
              if (isStart) {
                bg = '#639EFF';
                fg = '#FFFFFF';
              }

              return (
                <button
                  key={iso}
                  type="button"
                  onClick={() => {
                    onSelectDate(toISODate(dt));
                    onClose();
                  }}
                  style={{
                    backgroundColor: bg,
                    color: fg,
                    boxShadow:
                      isToday && !isStart
                        ? 'inset 0 0 0 1.75px #639EFF'
                        : undefined,
                  }}
                  className="h-9 rounded-[10px] flex flex-col items-center justify-center text-[12.5px] font-bold tabular-nums transition-colors hover:opacity-90 cursor-pointer"
                >
                  {showMonthTag && (
                    <span className="text-[8.5px] font-extrabold uppercase leading-none opacity-75">
                      {formatShortDate(iso).split(' ')[0]}
                    </span>
                  )}
                  <span className="leading-tight">{dayNum}</span>
                </button>
              );
            })}
          </div>
        ))}
      </div>

      <div
        className="mt-3 pt-2.5 border-t flex items-center justify-between"
        style={{ borderColor: 'var(--border-subtle)' }}
      >
        <span className="text-[12px] font-bold" style={{ color: 'var(--text-secondary)' }}>
          {formatDayNameDate(startDate)}
        </span>
        <button
          type="button"
          onClick={() => {
            onSelectDate(todayIso);
            onClose();
          }}
          style={{
            backgroundColor: 'var(--bg-surface-subtle)',
            color: 'var(--text-primary)',
          }}
          className="px-3 py-1 rounded-full text-[12px] font-bold hover:opacity-85 cursor-pointer"
        >
          Today
        </button>
      </div>
    </div>
  );
}
