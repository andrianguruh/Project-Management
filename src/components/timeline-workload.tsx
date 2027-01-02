import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  FolderKanban,
  Users,
  X,
} from 'lucide-react';
import {
  formatEffortDuration,
  getMemberWeeklyTimelineMatrix,
  getProjectColorVars,
  getTaskEffortHours,
  getTaskEndDate,
  getWeekProjectsAndTasksBreakdown,
} from '../lib/capacity';
import {
  addDays,
  formatDateRange,
  getMondayOfWeek,
} from '../lib/dates';
import { useStore } from '../lib/store';
import { TASK_STATUS_META } from '../lib/status';
import { NavTooltip } from './nav-tooltip';
import { SlidingPill, useSlidingIndicator } from './sliding-indicator';

const WEEKLY_HEAT_LEGEND: Record<0 | 1 | 2 | 3 | 4, { title: string; desc: string }> = {
  0: { title: 'Free (0%)', desc: 'Kosong — tidak ada beban kerja minggu ini (0 Hr)' },
  1: { title: 'Light Load (1% – 44%)', desc: 'Beban ringan (~0.1 – 17.5 Hr dari 40 Hr/minggu)' },
  2: { title: 'Optimal Load (45% – 75%)', desc: 'Beban sehat & produktif (~18 – 30 Hr dari 40 Hr/minggu)' },
  3: { title: 'Heavy / Full (76% – 100%)', desc: 'Mulai padat / hampir penuh (~30.4 – 40 Hr dari 40 Hr/minggu)' },
  4: { title: 'Overbooked (> 100%)', desc: 'Overload — melebihi kapasitas mingguan (> 40 Hr/minggu)' },
};
import {
  Avatar,
  AvatarStack,
  ClientBadge,
  ModalDialog,
  PriorityBadge,
  ProjectDot,
} from './shared';

function getHeatColors(level: 0 | 1 | 2 | 3 | 4) {
  switch (level) {
    case 0:
      return { bg: 'var(--heat-0-bg)', fg: 'var(--text-muted)' };
    case 1:
      return { bg: 'var(--heat-1-bg)', fg: 'var(--heat-1-text)' };
    case 2:
      return { bg: 'var(--heat-2-bg)', fg: 'var(--heat-2-text)' };
    case 3:
      return { bg: 'var(--heat-3-bg)', fg: 'var(--heat-3-text)' };
    case 4:
      return { bg: 'var(--heat-4-bg)', fg: 'var(--heat-4-text)' };
  }
}

function fmtHours(n: number): string {
  return Number.isInteger(n) ? String(n) : n.toFixed(1);
}

export function MemberWeeklyLoadMatrix({
  windowStartIso,
  weeksCount,
  ownerFilter,
  allowedPersonIds,
  projectIdFilter,
  heading,
}: {
  windowStartIso: string;
  weeksCount: number;
  ownerFilter: string | 'all';
  allowedPersonIds?: string[];
  projectIdFilter?: string;
  heading?: string;
}) {
  const { today, people, projects, tasks, openTaskPanel } = useStore();

  const visiblePeople = useMemo(() => {
    const base =
      allowedPersonIds && allowedPersonIds.length > 0
        ? people.filter((p) => allowedPersonIds.includes(p.id))
        : people;
    if (ownerFilter === 'all') return base;
    return base.filter((p) => p.id === ownerFilter);
  }, [people, ownerFilter, allowedPersonIds]);

  const scopedProjects = useMemo(
    () => (projectIdFilter ? projects.filter((p) => p.id === projectIdFilter) : projects),
    [projects, projectIdFilter]
  );

  const scopedTasks = useMemo(
    () => (projectIdFilter ? tasks.filter((t) => t.projectId === projectIdFilter) : tasks),
    [tasks, projectIdFilter]
  );

  const matrix = useMemo(
    () =>
      getMemberWeeklyTimelineMatrix(
        visiblePeople,
        scopedProjects,
        scopedTasks,
        windowStartIso,
        weeksCount,
        today
      ),
    [visiblePeople, scopedProjects, scopedTasks, windowStartIso, weeksCount, today]
  );

  const [selectedCell, setSelectedCell] = useState<{
    personId: string;
    weekIndex: number;
  } | null>(null);

  const activeInspection = useMemo(() => {
    if (!selectedCell) return null;
    const row = matrix.rows.find((r) => r.person.id === selectedCell.personId);
    const week = matrix.weeks[selectedCell.weekIndex];
    const cell = row?.cells[selectedCell.weekIndex];
    if (!row || !week || !cell) return null;
    return { person: row.person, week, cell };
  }, [matrix, selectedCell]);

  return (
    <div className="space-y-3 pt-3 border-t" style={{ borderColor: 'var(--border-subtle)' }}>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h3 className="text-[15.5px] font-extrabold tracking-tight">
            {heading ?? 'All Member Workload per week (Mon–Fri)'}
          </h3>
          <p className="text-[12px] font-medium" style={{ color: 'var(--text-secondary)' }}>
            Total booked hours vs weekly capacity for each member across the timeline. Click any cell to inspect its tasks.
          </p>
        </div>

        <div
          className="flex items-center gap-1.5 text-[11px] font-semibold shrink-0"
          style={{ color: 'var(--text-secondary)' }}
        >
          <span>Free</span>
          {([0, 1, 2, 3, 4] as const).map((lvl) => (
            <div key={lvl} className="inline-flex">
              <NavTooltip
                title={WEEKLY_HEAT_LEGEND[lvl].title}
                description={WEEKLY_HEAT_LEGEND[lvl].desc}
              >
                <span
                  tabIndex={0}
                  aria-label={`${WEEKLY_HEAT_LEGEND[lvl].title}: ${WEEKLY_HEAT_LEGEND[lvl].desc}`}
                  className="w-3 h-3 rounded-full inline-block cursor-help"
                  style={{
                    backgroundColor: getHeatColors(lvl).bg,
                    border: lvl === 0 ? '1px solid var(--border-subtle)' : undefined,
                  }}
                />
              </NavTooltip>
            </div>
          ))}
          <span>Overbooked</span>
        </div>
      </div>

      <div
        tabIndex={0}
        role="region"
        aria-label="Member weekly workload matrix"
        className="overflow-x-auto pb-1 outline-none"
      >
        <table className="w-full min-w-[680px] border-separate border-spacing-y-1.5 border-spacing-x-1.5 text-left">
          <thead>
            <tr>
              <th
                scope="col"
                className="w-[196px] sm:w-[214px] sticky left-0 z-10 py-1.5 pr-2 text-[11.5px] font-bold"
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  color: 'var(--text-secondary)',
                }}
              >
                Member
              </th>
              {matrix.weeks.map((wk) => (
                <th
                  key={wk.weekIndex}
                  scope="col"
                  className="py-1.5 px-2 text-center align-bottom"
                >
                  <div className="inline-flex flex-col items-center gap-0.5">
                    {wk.isCurrentWeek && (
                      <span
                        className="px-2 py-0.2 rounded-full text-[9.5px] font-extrabold uppercase tracking-wider"
                        style={{
                          backgroundColor: 'var(--bg-pill-active)',
                          color: 'var(--text-pill-active)',
                        }}
                      >
                        This week
                      </span>
                    )}
                    <span className="text-[12px] font-extrabold tabular-nums">
                      {wk.rangeLabel}
                    </span>
                  </div>
                </th>
              ))}
            </tr>
          </thead>

          <tbody>
            {/* Team Weekly Totals Summary Row (Top) */}
            {visiblePeople.length > 1 && (
              <tr>
                <th
                  scope="row"
                  className="sticky left-0 z-10 pr-3 py-2.5 text-left rounded-l-2xl border-b-2"
                  style={{
                    backgroundColor: 'var(--bg-surface-subtle)',
                    borderColor: 'var(--border-subtle)',
                  }}
                >
                  <div className="flex items-center gap-2.5 pl-1.5">
                    <div
                      className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0"
                      style={{
                        backgroundColor: 'var(--text-primary)',
                        color: 'var(--text-pill-active)',
                      }}
                    >
                      <Users size={15} strokeWidth={2.2} />
                    </div>
                    <div className="min-w-0">
                      <div className="text-[12.5px] font-extrabold leading-tight truncate">
                        Total team / week
                      </div>
                      <div
                        className="text-[10.5px] font-semibold truncate tabular-nums"
                        style={{ color: 'var(--text-secondary)' }}
                      >
                        {visiblePeople.length} members · {matrix.weekTotals[0]?.capacityHours ?? 0} Hr/wk
                      </div>
                    </div>
                  </div>
                </th>
                {matrix.weekTotals.map((tot, idx) => {
                  const colors = getHeatColors(tot.heatLevel);
                  const isLast = idx === matrix.weekTotals.length - 1;
                  const barPct = Math.min(100, Math.max(0, tot.utilizationPct));
                  return (
                    <td
                      key={tot.weekIndex}
                      className={`py-2.5 px-1 text-center border-b-2 ${isLast ? 'rounded-r-2xl pr-2' : ''}`}
                      style={{
                        backgroundColor: 'var(--bg-surface-subtle)',
                        borderColor: 'var(--border-subtle)',
                      }}
                    >
                      <div
                        className="py-1.5 px-2.5 rounded-xl tabular-nums shadow-xs"
                        style={{
                          backgroundColor: colors.bg,
                          color: colors.fg,
                          border:
                            tot.heatLevel === 0
                              ? '1.5px solid var(--border-subtle)'
                              : '1.5px solid color-mix(in srgb, currentColor 22%, transparent)',
                        }}
                      >
                        <div className="text-[13px] font-extrabold leading-tight">
                          {tot.bookedHours}
                          <span className="text-[11px] font-semibold opacity-75">
                            /{tot.capacityHours} Hr
                          </span>
                        </div>
                        <div className="text-[10px] font-bold opacity-85 mt-0.5">
                          {tot.utilizationPct}% team load
                        </div>
                        <div
                          className="w-full h-1 rounded-full overflow-hidden mt-1.5"
                          style={{
                            backgroundColor: 'color-mix(in srgb, currentColor 14%, transparent)',
                          }}
                        >
                          <div
                            className="h-full rounded-full transition-all duration-300"
                            style={{
                              width: `${barPct}%`,
                              backgroundColor: 'currentColor',
                              opacity: tot.heatLevel === 0 ? 0.35 : 0.75,
                            }}
                          />
                        </div>
                      </div>
                    </td>
                  );
                })}
              </tr>
            )}

            {matrix.rows.map(({ person, cells }) => (
              <tr key={person.id}>
                <th
                  scope="row"
                  className="sticky left-0 z-10 pr-2 py-1 font-normal"
                  style={{ backgroundColor: 'var(--bg-surface)' }}
                >
                  <div className="flex items-center gap-2.5">
                    <Avatar person={person} size="sm" />
                    <div className="min-w-0">
                      <div className="text-[13px] font-extrabold truncate leading-tight">
                        {person.name}
                      </div>
                      <div
                        className="text-[11px] truncate tabular-nums"
                        style={{ color: 'var(--text-secondary)' }}
                      >
                        {person.role} · {Math.round(person.hoursPerDay * 5)} Hr/wk
                      </div>
                    </div>
                  </div>
                </th>

                {cells.map((cell) => {
                  const colors = getHeatColors(cell.heatLevel);
                  const isSelected =
                    selectedCell?.personId === person.id &&
                    selectedCell?.weekIndex === cell.weekIndex;

                  return (
                    <td key={cell.weekIndex} className="p-0">
                      <button
                        type="button"
                        onClick={() =>
                          setSelectedCell(
                            isSelected
                              ? null
                              : { personId: person.id, weekIndex: cell.weekIndex }
                          )
                        }
                        style={{
                          backgroundColor: colors.bg,
                          color: colors.fg,
                          border:
                            cell.heatLevel === 0
                              ? '1px solid var(--border-subtle)'
                              : '1px solid transparent',
                          boxShadow: isSelected
                            ? '0 0 0 2px var(--bg-surface), 0 0 0 4px var(--text-primary)'
                            : undefined,
                        }}
                        className="w-full h-12 px-2 rounded-xl flex flex-col items-center justify-center tabular-nums transition-transform hover:scale-[1.015] cursor-pointer"
                      >
                        <span className="text-[13px] font-extrabold leading-tight">
                          {fmtHours(cell.bookedHours)}
                          <span className="text-[11px] font-semibold opacity-75">
                            /{fmtHours(cell.capacityHours)} Hr
                          </span>
                        </span>
                        <span className="text-[10px] font-bold opacity-80 leading-tight">
                          {cell.bookedHours === 0
                            ? 'Free'
                            : `${cell.slices.length} ${cell.slices.length === 1 ? 'task' : 'tasks'} · ${cell.utilizationPct}%`}
                        </span>
                      </button>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Modal Drill-Down for Clicked Member + Week */}
      <ModalDialog
        open={Boolean(activeInspection)}
        onClose={() => setSelectedCell(null)}
        labelledBy="weekly-workload-modal-title"
        maxWidthClass="max-w-[540px]"
      >
        {activeInspection && (
          <div className="p-6 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <Avatar person={activeInspection.person} size="lg" />
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3
                      id="weekly-workload-modal-title"
                      className="text-[18px] font-extrabold tracking-tight"
                    >
                      {activeInspection.person.name}
                    </h3>
                    <span
                      className="px-2.5 py-0.5 rounded-full text-[11px] font-bold tabular-nums"
                      style={{
                        backgroundColor: 'var(--bg-surface-subtle)',
                        color: 'var(--text-secondary)',
                      }}
                    >
                      {activeInspection.cell.slices.length}{' '}
                      {activeInspection.cell.slices.length === 1 ? 'task' : 'tasks'}
                    </span>
                  </div>
                  <div
                    className="text-[12.5px] font-semibold mt-0.5"
                    style={{ color: 'var(--text-secondary)' }}
                  >
                    Week of {activeInspection.week.rangeLabel}
                  </div>
                  <div
                    className="text-[12px] font-bold tabular-nums mt-0.5"
                    style={{
                      color: activeInspection.cell.isOverbooked
                        ? 'var(--danger-solid)'
                        : 'var(--text-secondary)',
                    }}
                  >
                    {formatEffortDuration(activeInspection.cell.bookedHours)} of{' '}
                    {fmtHours(activeInspection.cell.capacityHours)} Hr booked
                    {activeInspection.cell.overHours > 0
                      ? ` · ${formatEffortDuration(activeInspection.cell.overHours)} over weekly limit`
                      : ` · ${formatEffortDuration(activeInspection.cell.freeHours)} free`}
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setSelectedCell(null)}
                aria-label="Close weekly breakdown"
                className="w-8 h-8 rounded-full inline-flex items-center justify-center hover:bg-[var(--bg-surface-subtle)] shrink-0 cursor-pointer"
                style={{ color: 'var(--text-secondary)' }}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {activeInspection.cell.slices.length === 0 ? (
              <div
                className="p-5 rounded-2xl text-center text-[13px] font-medium"
                style={{
                  backgroundColor: 'var(--bg-surface-subtle)',
                  color: 'var(--text-secondary)',
                }}
              >
                Tidak ada task aktif yang terjadwal pada minggu ini.
              </div>
            ) : (
              <div className="space-y-2 max-h-[55dvh] overflow-y-auto pr-1">
                {activeInspection.cell.slices.map((sl) => {
                  const pVars = getProjectColorVars(sl.project.color);
                  const pct = Math.min(
                    100,
                    Math.round(
                      (sl.weekHours / Math.max(1, activeInspection.cell.capacityHours)) * 100
                    )
                  );
                  return (
                    <button
                      key={sl.task.id}
                      type="button"
                      onClick={() => {
                        setSelectedCell(null);
                        openTaskPanel(sl.task.id);
                      }}
                      style={{
                        backgroundColor: 'var(--bg-surface-subtle)',
                        border: '1px solid var(--border-subtle)',
                      }}
                      className="w-full p-3.5 rounded-2xl flex items-center justify-between gap-3 text-left hover:border-[var(--border-strong)] transition-colors cursor-pointer"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <ProjectDot color={sl.project.color} size={9} />
                        <div className="min-w-0">
                          <div className="text-[13.5px] font-extrabold truncate">
                            {sl.task.title}
                          </div>
                          <div
                            className="text-[11.5px] truncate tabular-nums mt-0.5"
                            style={{ color: 'var(--text-secondary)' }}
                          >
                            {sl.project.client} · {sl.project.name} · {sl.activeDays} workday
                            {sl.activeDays === 1 ? '' : 's'} ({formatEffortDuration(getTaskEffortHours(sl.task))})
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-3 shrink-0 tabular-nums">
                        <span className="text-[13.5px] font-extrabold">
                          {formatEffortDuration(sl.weekHours)}
                        </span>
                        <span
                          className="w-16 h-1.5 rounded-full overflow-hidden hidden sm:inline-block"
                          style={{ backgroundColor: 'var(--bg-surface-muted)' }}
                        >
                          <span
                            style={{ width: `${pct}%`, backgroundColor: pVars.solid }}
                            className="block h-full rounded-full"
                          />
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}

            <div className="flex justify-end pt-1">
              <button
                type="button"
                onClick={() => setSelectedCell(null)}
                style={{
                  backgroundColor: 'var(--bg-pill-active)',
                  color: 'var(--text-pill-active)',
                }}
                className="h-9 px-5 rounded-full text-[13px] font-bold hover:opacity-90 cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        )}
      </ModalDialog>
    </div>
  );
}

export function WeeklyFocusBreakdownSection() {
  const { today, projects, people, tasks, navigate, openTaskPanel } = useStore();

  const currentMonday = useMemo(() => getMondayOfWeek(today), [today]);
  const [selectedMonday, setSelectedMonday] = useState<string>(currentMonday);
  const [groupBy, setGroupBy] = useState<'project' | 'member'>('project');
  const groupIndicator = useSlidingIndicator([groupBy]);

  const breakdown = useMemo(
    () =>
      getWeekProjectsAndTasksBreakdown(
        projects,
        people,
        tasks,
        selectedMonday,
        today
      ),
    [projects, people, tasks, selectedMonday, today]
  );

  return (
    <section
      id="weekly-focus-section"
      style={{
        backgroundColor: 'var(--bg-surface)',
        border: '1px solid var(--border-subtle)',
        boxShadow: 'var(--shadow-card)',
      }}
      className="p-5 sm:p-6 rounded-[24px] space-y-5"
    >
      {/* Section Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-[19px] font-extrabold tracking-tight">
              {breakdown.isCurrentWeek
                ? 'This week: Projects, tasks & workload'
                : `Week of ${breakdown.rangeLabel}: Projects, tasks & workload`}
            </h2>
            <span
              className="px-2.5 py-0.5 rounded-full text-[11.5px] font-extrabold tabular-nums"
              style={{
                backgroundColor: 'var(--bg-surface-subtle)',
                color: 'var(--text-primary)',
                border: '1px solid var(--border-subtle)',
              }}
            >
              {breakdown.totalBookedHours} / {breakdown.totalCapacityHours} Hr ({breakdown.utilizationPct}%)
            </span>
          </div>
          <p
            className="text-[12.5px] font-medium mt-0.5 tabular-nums"
            style={{ color: 'var(--text-secondary)' }}
          >
            {breakdown.rangeLabel} (Mon–Fri) · {breakdown.activeProjectsCount} active{' '}
            {breakdown.activeProjectsCount === 1 ? 'project' : 'projects'} ·{' '}
            {breakdown.activeTasksCount} running{' '}
            {breakdown.activeTasksCount === 1 ? 'task' : 'tasks'}
          </p>
        </div>

        {/* Week Navigation & Group Switcher */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Week Stepper */}
          <div
            className="h-9 p-1 rounded-full inline-flex items-center gap-0.5"
            style={{
              backgroundColor: 'var(--bg-surface-subtle)',
              border: '1px solid var(--border-subtle)',
            }}
          >
            <button
              type="button"
              onClick={() => setSelectedMonday((m) => addDays(m, -7))}
              aria-label="Previous week"
              className="w-7 h-7 rounded-full inline-flex items-center justify-center hover:bg-[var(--bg-surface)] cursor-pointer"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setSelectedMonday(currentMonday)}
              style={
                breakdown.isCurrentWeek
                  ? {
                      backgroundColor: 'var(--bg-pill-active)',
                      color: 'var(--text-pill-active)',
                    }
                  : { color: 'var(--text-secondary)' }
              }
              className="h-7 px-3 rounded-full text-[12px] font-bold cursor-pointer"
            >
              This week
            </button>
            <button
              type="button"
              onClick={() => setSelectedMonday((m) => addDays(m, 7))}
              aria-label="Next week"
              className="w-7 h-7 rounded-full inline-flex items-center justify-center hover:bg-[var(--bg-surface)] cursor-pointer"
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Group By Project vs By Member */}
          <div
            ref={groupIndicator.containerRef}
            role="group"
            aria-label="Weekly breakdown grouping"
            className="relative h-9 p-1 rounded-full inline-flex items-center gap-1"
            style={{
              backgroundColor: 'var(--bg-surface-subtle)',
              border: '1px solid var(--border-subtle)',
            }}
          >
            <SlidingPill rect={groupIndicator.rect} ready={groupIndicator.ready} />
            <button
              type="button"
              data-sliding-active={groupBy === 'project' ? 'true' : undefined}
              onClick={() => setGroupBy('project')}
              style={
                groupBy === 'project'
                  ? { color: 'var(--text-pill-active)' }
                  : { color: 'var(--text-secondary)' }
              }
              className="relative z-10 h-7 px-3 rounded-full inline-flex items-center gap-1.5 text-[12px] font-bold transition-colors cursor-pointer"
            >
              <FolderKanban className="w-3.5 h-3.5" />
              <span>By project</span>
            </button>
            <button
              type="button"
              data-sliding-active={groupBy === 'member' ? 'true' : undefined}
              onClick={() => setGroupBy('member')}
              style={
                groupBy === 'member'
                  ? { color: 'var(--text-pill-active)' }
                  : { color: 'var(--text-secondary)' }
              }
              className="relative z-10 h-7 px-3 rounded-full inline-flex items-center gap-1.5 text-[12px] font-bold transition-colors cursor-pointer"
            >
              <Users className="w-3.5 h-3.5" />
              <span>By member</span>
            </button>
          </div>
        </div>
      </div>

      {/* MODE 1: GROUPED BY PROJECT */}
      {groupBy === 'project' ? (
        breakdown.byProject.length === 0 ? (
          <div
            className="py-10 rounded-2xl text-center text-[13.5px] font-medium"
            style={{
              backgroundColor: 'var(--bg-surface-subtle)',
              color: 'var(--text-muted)',
            }}
          >
            No scheduled tasks in this week.
          </div>
        ) : (
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
            {breakdown.byProject.map((group) => {
              const pVars = getProjectColorVars(group.project.color);
              const involvedPeople = group.members.map((m) => m.person);

              return (
                <article
                  key={group.project.id}
                  style={{
                    backgroundColor: 'var(--bg-surface-subtle)',
                    border: '1px solid var(--border-subtle)',
                  }}
                  className="p-4 sm:p-5 rounded-[20px] flex flex-col justify-between gap-3.5"
                >
                  {/* Project Group Header */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <ClientBadge
                        client={group.project.client}
                        color={group.project.color}
                      />
                      <span
                        className="px-3 py-1 rounded-full text-[12.5px] font-extrabold tabular-nums"
                        style={{
                          backgroundColor: pVars.soft,
                          color: pVars.text,
                        }}
                      >
                        {formatEffortDuration(group.weekHours)} this week
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => navigate('project', group.project.id)}
                        className="text-[16.5px] font-extrabold tracking-tight hover:underline text-left cursor-pointer"
                      >
                        {group.project.name}
                      </button>
                      <div className="flex items-center gap-2 shrink-0">
                        <AvatarStack people={involvedPeople} size="xs" max={5} />
                        <span
                          className="text-[11.5px] font-bold tabular-nums"
                          style={{ color: 'var(--text-secondary)' }}
                        >
                          {group.tasks.length} {group.tasks.length === 1 ? 'task' : 'tasks'}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Tasks Running This Week in This Project */}
                  <div className="space-y-2">
                    {group.tasks.map((item) => {
                      const endIso = getTaskEndDate(item.task);
                      return (
                        <button
                          key={item.task.id}
                          type="button"
                          onClick={() => openTaskPanel(item.task.id)}
                          style={{
                            backgroundColor: 'var(--bg-surface)',
                            border: '1px solid var(--border-subtle)',
                          }}
                          className="w-full p-3 rounded-2xl flex items-center justify-between gap-3 text-left hover:border-[var(--border-strong)] transition-colors cursor-pointer"
                        >
                          <div className="min-w-0 flex-1 space-y-1">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="text-[13.5px] font-extrabold truncate">
                                {item.task.title}
                              </span>
                              <PriorityBadge priority={item.task.priority} />
                              {item.isLate && (
                                <span
                                  className="px-2 py-0.5 rounded-full inline-flex items-center gap-1 text-[10.5px] font-extrabold"
                                  style={{
                                    backgroundColor: 'var(--danger-bg)',
                                    color: 'var(--danger-text)',
                                  }}
                                >
                                  <AlertTriangle className="w-3 h-3" />
                                  <span>Late</span>
                                </span>
                              )}
                            </div>

                            <div
                              className="flex flex-wrap items-center gap-2 text-[11.5px] font-medium tabular-nums"
                              style={{ color: 'var(--text-secondary)' }}
                            >
                              <span className="inline-flex items-center gap-1.5 font-bold" style={{ color: 'var(--text-primary)' }}>
                                <AvatarStack people={item.participants} size="xs" max={4} />
                                <span>
                                  {item.participants.map((p) => p.firstName).join(', ')}
                                </span>
                              </span>
                              <span>·</span>
                              <span>{formatDateRange(item.task.startDate, endIso)}</span>
                              <span>·</span>
                              <span>
                                {item.isCarryOver
                                  ? 'Overdue carry-over'
                                  : `${item.workdaysActive} workday${item.workdaysActive === 1 ? '' : 's'} (${formatEffortDuration(getTaskEffortHours(item.task))})`}
                              </span>
                            </div>
                          </div>

                          <div className="text-right shrink-0 tabular-nums">
                            <div className="text-[15px] font-extrabold">
                              {item.isCarryOver
                                ? formatEffortDuration(getTaskEffortHours(item.task))
                                : formatEffortDuration(item.weekHours)}
                            </div>
                            <div
                              className="text-[10.5px] font-semibold"
                              style={{ color: 'var(--text-muted)' }}
                            >
                              {TASK_STATUS_META[item.task.status].label}
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  {/* Per-Member Sub-Totals on This Project This Week */}
                  <div
                    className="pt-2.5 border-t flex flex-wrap items-center gap-2 text-[11.5px]"
                    style={{ borderColor: 'var(--border-subtle)' }}
                  >
                    <span className="font-bold" style={{ color: 'var(--text-muted)' }}>
                      Member load:
                    </span>
                    {group.members.map((m) => (
                      <span
                        key={m.person.id}
                        className="px-2 py-0.5 rounded-full inline-flex items-center gap-1.5 font-bold tabular-nums"
                        style={{
                          backgroundColor: 'var(--bg-surface)',
                          border: '1px solid var(--border-subtle)',
                        }}
                      >
                        <Avatar person={m.person} size="xs" />
                        <span>{m.person.firstName}</span>
                        <span style={{ color: 'var(--text-secondary)' }}>
                          {formatEffortDuration(m.hours)}
                        </span>
                      </span>
                    ))}
                  </div>
                </article>
              );
            })}
          </div>
        )
      ) : (
        /* MODE 2: GROUPED BY MEMBER FOR THE SELECTED WEEK */
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5">
          {breakdown.byMember.map((m) => (
            <article
              key={m.person.id}
              style={{
                backgroundColor: 'var(--bg-surface-subtle)',
                border: m.isOverbooked
                  ? '1.5px solid var(--danger-solid)'
                  : '1px solid var(--border-subtle)',
              }}
              className="p-4 rounded-[20px] space-y-3"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <Avatar person={m.person} size="md" />
                  <div className="min-w-0">
                    <div className="text-[14px] font-extrabold truncate">{m.person.name}</div>
                    <div className="text-[11.5px] truncate" style={{ color: 'var(--text-secondary)' }}>
                      {m.person.role}
                    </div>
                  </div>
                </div>

                <div className="text-right tabular-nums shrink-0">
                  <span
                    className="text-[16px] font-extrabold"
                    style={{
                      color: m.isOverbooked ? 'var(--danger-solid)' : 'var(--text-primary)',
                    }}
                  >
                    {fmtHours(m.bookedHours)}
                  </span>
                  <span className="text-[12px] font-semibold" style={{ color: 'var(--text-secondary)' }}>
                    /{fmtHours(m.capacityHours)} Hr
                  </span>
                </div>
              </div>

              {m.tasks.length === 0 ? (
                <div className="text-[12px] py-2" style={{ color: 'var(--text-muted)' }}>
                  0 Hr booked this week
                </div>
              ) : (
                <div className="space-y-1.5">
                  {m.tasks.map((item) => (
                    <button
                      key={item.task.id}
                      type="button"
                      onClick={() => openTaskPanel(item.task.id)}
                      style={{
                        backgroundColor: 'var(--bg-surface)',
                        border: '1px solid var(--border-subtle)',
                      }}
                      className="w-full px-3 py-2 rounded-xl flex items-center justify-between gap-2 text-left hover:border-[var(--border-strong)] cursor-pointer"
                    >
                      <span className="flex items-center gap-2 min-w-0">
                        <ProjectDot color={item.project.color} size={8} />
                        <span className="min-w-0">
                          <span className="block text-[12.5px] font-bold truncate">
                            {item.task.title}
                          </span>
                          <span
                            className="block text-[11px] truncate"
                            style={{ color: 'var(--text-secondary)' }}
                          >
                            {item.project.client}
                          </span>
                        </span>
                      </span>
                      <span className="text-[12.5px] font-extrabold tabular-nums shrink-0">
                        {item.isCarryOver
                          ? formatEffortDuration(getTaskEffortHours(item.task))
                          : formatEffortDuration(item.weekHours)}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
