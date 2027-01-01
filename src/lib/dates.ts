/**
 * Pure local calendar date helpers using YYYY-MM-DD strings
 * so timezone shifts never distort day boundaries.
 */

export function parseISODate(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1, 12, 0, 0, 0);
}

export function toISODate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getTodayISO(): string {
  return toISODate(new Date());
}

export function addDays(iso: string, days: number): string {
  const dt = parseISODate(iso);
  dt.setDate(dt.getDate() + Math.round(days));
  return toISODate(dt);
}

export function diffDays(startIso: string, endIso: string): number {
  const a = parseISODate(startIso);
  const b = parseISODate(endIso);
  return Math.round((b.getTime() - a.getTime()) / 86_400_000);
}

export function getEndDate(startIso: string, durationDays: number): string {
  return addDays(startIso, Math.max(1, durationDays) - 1);
}

export function getDayOfWeek(iso: string): number {
  // 0 = Sun, 1 = Mon ... 6 = Sat
  return parseISODate(iso).getDay();
}

export function isWeekend(iso: string): boolean {
  const day = getDayOfWeek(iso);
  return day === 0 || day === 6;
}

export function getMondayOfWeek(iso: string): string {
  const dt = parseISODate(iso);
  const day = dt.getDay();
  const offset = day === 0 ? -6 : 1 - day;
  dt.setDate(dt.getDate() + offset);
  return toISODate(dt);
}

export function getNextWorkdays(fromIso: string, count: number): string[] {
  const result: string[] = [];
  let cursor = fromIso;
  while (result.length < count) {
    if (!isWeekend(cursor)) {
      result.push(cursor);
    }
    cursor = addDays(cursor, 1);
  }
  return result;
}

export function getCalendarDays(startIso: string, count: number): string[] {
  const days: string[] = [];
  for (let i = 0; i < count; i += 1) {
    days.push(addDays(startIso, i));
  }
  return days;
}

const SHORT_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const SHORT_DAYS_2 = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];
const SHORT_DAYS_3 = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const LONG_DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const LONG_MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

export function formatShortDate(iso: string): string {
  const dt = parseISODate(iso);
  return `${SHORT_MONTHS[dt.getMonth()]} ${dt.getDate()}`;
}

export function formatFullDateWithYear(iso: string): string {
  const dt = parseISODate(iso);
  return `${SHORT_MONTHS[dt.getMonth()]} ${dt.getDate()}, ${dt.getFullYear()}`;
}

export function formatLongHeaderDate(iso: string): string {
  const dt = parseISODate(iso);
  return `${LONG_DAYS[dt.getDay()]}, ${LONG_MONTHS[dt.getMonth()]} ${dt.getDate()}`;
}

export function formatDayNameDate(iso: string): string {
  const dt = parseISODate(iso);
  return `${SHORT_DAYS_3[dt.getDay()]} ${SHORT_MONTHS[dt.getMonth()]} ${dt.getDate()}`;
}

export function formatWeekdayShort2(iso: string): string {
  return SHORT_DAYS_2[parseISODate(iso).getDay()];
}

export function formatWeekdayShort3(iso: string): string {
  return SHORT_DAYS_3[parseISODate(iso).getDay()];
}

export function getDayNumber(iso: string): number {
  return parseISODate(iso).getDate();
}

export function formatDateRange(startIso: string, endIso: string): string {
  const s = parseISODate(startIso);
  const e = parseISODate(endIso);
  if (s.getMonth() === e.getMonth() && s.getFullYear() === e.getFullYear()) {
    return `${SHORT_MONTHS[s.getMonth()]} ${s.getDate()} – ${SHORT_MONTHS[e.getMonth()]} ${e.getDate()}`;
  }
  return `${SHORT_MONTHS[s.getMonth()]} ${s.getDate()} – ${SHORT_MONTHS[e.getMonth()]} ${e.getDate()}`;
}

export function getGreetingForNow(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

export function formatRelativeDueBadge(endIso: string, todayIso: string): {
  label: string;
  shortLabel: string;
  isLate: boolean;
  daysLate: number;
} {
  const delta = diffDays(todayIso, endIso);
  if (delta < 0) {
    const late = Math.abs(delta);
    return {
      label: `${late} ${late === 1 ? 'day' : 'days'} late`,
      shortLabel: `${late}d late`,
      isLate: true,
      daysLate: late,
    };
  }
  if (delta === 0) {
    return { label: 'Due today', shortLabel: 'Today', isLate: false, daysLate: 0 };
  }
  if (delta <= 5) {
    return {
      label: `Due ${formatShortDate(endIso)}`,
      shortLabel: formatWeekdayShort3(endIso),
      isLate: false,
      daysLate: 0,
    };
  }
  return {
    label: `Due ${formatShortDate(endIso)}`,
    shortLabel: formatShortDate(endIso),
    isLate: false,
    daysLate: 0,
  };
}

export function formatTaskStartRelation(startIso: string, endIso: string, todayIso: string): string {
  const toStart = diffDays(todayIso, startIso);
  const toEnd = diffDays(todayIso, endIso);
  if (toEnd < 0) {
    const late = Math.abs(toEnd);
    return `${late} ${late === 1 ? 'day' : 'days'} overdue`;
  }
  if (toStart > 0) {
    return toStart === 1 ? 'Starts tomorrow' : `Starts in ${toStart} days`;
  }
  if (toEnd === 0) {
    return 'Due today';
  }
  return `${toEnd} ${toEnd === 1 ? 'day' : 'days'} left`;
}

/**
 * Formats a notification timestamp in GMT+7 (Asia/Jakarta / WIB)
 * with live relative elapsed time (e.g. "5 mnt lalu · 1 Jan 2027, 11:25 WIB").
 */
export function formatNotificationTimeWib(
  createdAt: string | undefined,
  fallbackLabel: string,
  nowMs: number = Date.now()
): string {
  if (!createdAt) return fallbackLabel;
  const ts = Date.parse(createdAt);
  if (Number.isNaN(ts)) return fallbackLabel;

  const diffSec = Math.max(0, Math.floor((nowMs - ts) / 1000));
  let rel: string;
  if (diffSec < 60) {
    rel = 'Baru saja';
  } else if (diffSec < 3600) {
    rel = `${Math.floor(diffSec / 60)} mnt lalu`;
  } else if (diffSec < 86400) {
    rel = `${Math.floor(diffSec / 3600)} jam lalu`;
  } else {
    rel = `${Math.floor(diffSec / 86400)} hari lalu`;
  }

  const wibText = new Intl.DateTimeFormat('id-ID', {
    timeZone: 'Asia/Jakarta',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  })
    .format(new Date(ts))
    .replace(/\./g, ':');

  return `${rel} · ${wibText} WIB`;
}
