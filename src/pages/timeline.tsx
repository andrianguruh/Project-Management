import { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { AlertTriangle, ArrowUpRight, Calendar, X } from 'lucide-react';
import {
  getPerson5WorkdayHours,
  getProjectColorVars,
  getProjectStats,
  getTaskEndDate,
  getTeamNext5WorkdaysSummary,
  isPersonAssignedToTask,
  isTaskLate,
} from '../lib/capacity';
import {
  addDays,
  diffDays,
  formatDateRange,
  formatLongHeaderDate,
  formatRelativeDueBadge,
  getGreetingForNow,
  getMondayOfWeek,
} from '../lib/dates';
import { useStore } from '../lib/store';
import { SlidingPill, useSlidingIndicator } from '../components/sliding-indicator';
import { useOrderedIds } from '../lib/use-ordered-ids';
import { isActiveStatus } from '../lib/status';
import { GanttTimeline } from '../components/gantt-timeline';
import {
  MemberWeeklyLoadMatrix,
  WeeklyFocusBreakdownSection,
} from '../components/timeline-workload';
import {
  Avatar,
  AvatarStack,
  ProjectDot,
  SegmentedProgressBar,
} from '../components/shared';

export function TimelinePage() {
  const {
    today,
    people,
    projects,
    tasks,
    currentUser,
    navigate,
    openTaskPanel,
    openTasksWithFilter,
    timelineSpanWeeks,
    setTimelineSpanWeeks,
    timelineCustomRange,
    setTimelineCustomRange,
    timelineOwnerFilter,
    setTimelineOwnerFilter,
  } = useStore();

  const [timelineMode, setTimelineMode] = useState<'both' | 'gantt' | 'load'>('both');
  const kpiOrder = useOrderedIds('dashboard_kpis', ['open', 'workdays', 'ontrack']);

  const personWeeklyHoursMap = useMemo(() => {
    const m = new Map<string, { booked: number; capacity: number; isOver: boolean }>();
    for (const p of people) {
      m.set(p.id, getPerson5WorkdayHours(p, tasks, today));
    }
    return m;
  }, [people, tasks, today]);

  // Stats for Card 1: Open tasks
  const openTasks = useMemo(
    () =>
      tasks
        .filter((t) => t.status !== 'done')
        .sort((a, b) => getTaskEndDate(a).localeCompare(getTaskEndDate(b))),
    [tasks]
  );
  const doneCount = tasks.filter((t) => t.status === 'done').length;
  const inProgressCount = tasks.filter((t) => isActiveStatus(t.status)).length;
  const todoCount = tasks.filter((t) => t.status === 'todo').length;
  const lateTasks = openTasks.filter((t) => isTaskLate(t, today));

  const totalTasks = Math.max(1, tasks.length);
  const donePct = (doneCount / totalTasks) * 100;
  const inProgressPct = (inProgressCount / totalTasks) * 100;

  // Top 3 urgent tasks for Hero Card
  const heroTasks = useMemo(() => {
    const sorted = [...openTasks].sort((a, b) => {
      const aLate = isTaskLate(a, today) ? 0 : 1;
      const bLate = isTaskLate(b, today) ? 0 : 1;
      if (aLate !== bLate) return aLate - bLate;
      return getTaskEndDate(a).localeCompare(getTaskEndDate(b));
    });
    return sorted.slice(0, 3);
  }, [openTasks, today]);

  // Stats for Card 2: Booked this week / Next 5 workdays
  const teamWeek = useMemo(
    () => getTeamNext5WorkdaysSummary(people, tasks, today),
    [people, tasks, today]
  );

  // Stats for Card 3: Projects on track
  const projectStatsList = useMemo(
    () => projects.map((p) => getProjectStats(p, tasks, today)),
    [projects, tasks, today]
  );
  const onTrackCount = projectStatsList.filter((s) => s.isOnTrack).length;
  const lateProjects = projectStatsList.filter((s) => !s.isOnTrack);

  // Timeline window calculation (Preset 2w/6w OR Custom From/To Date Filter)
  const defaultTotalDays = timelineSpanWeeks === 2 ? 14 : 42;
  const defaultStartIso = useMemo(() => {
    const mon = getMondayOfWeek(today);
    return timelineSpanWeeks === 6 ? addDays(mon, -7) : mon;
  }, [today, timelineSpanWeeks]);
  const defaultEndIso = addDays(defaultStartIso, defaultTotalDays - 1);

  const hasCustomRange = Boolean(timelineCustomRange.from || timelineCustomRange.to);
  const windowStartIso = timelineCustomRange.from || defaultStartIso;
  const rawEndIso = timelineCustomRange.to || (timelineCustomRange.from ? addDays(timelineCustomRange.from, defaultTotalDays - 1) : defaultEndIso);
  const safeEndIso = rawEndIso >= windowStartIso ? rawEndIso : windowStartIso;
  const totalDays = Math.max(1, Math.min(120, diffDays(windowStartIso, safeEndIso) + 1));
  const windowEndIso = addDays(windowStartIso, totalDays - 1);
  const matrixWeeksCount = Math.max(1, Math.min(16, Math.ceil(totalDays / 7)));

  const filteredTasks = useMemo(() => {
    return tasks.filter((t) => {
      if (
        timelineOwnerFilter !== 'all' &&
        !isPersonAssignedToTask(t, timelineOwnerFilter)
      ) {
        return false;
      }
      if (hasCustomRange) {
        const endIso = getTaskEndDate(t);
        if (endIso < windowStartIso || t.startDate > windowEndIso) {
          return false;
        }
      }
      return true;
    });
  }, [tasks, timelineOwnerFilter, hasCustomRange, windowStartIso, windowEndIso]);

  const visibleProjects = useMemo(() => {
    if (timelineOwnerFilter === 'all') return projects;
    return projects.filter((p) =>
      filteredTasks.some((t) => t.projectId === p.id)
    );
  }, [projects, filteredTasks, timelineOwnerFilter]);

  const projectMap = useMemo(() => new Map(projects.map((p) => [p.id, p])), [projects]);
  const spanIndicator = useSlidingIndicator([timelineSpanWeeks, hasCustomRange]);
  const modeIndicator = useSlidingIndicator([timelineMode]);

  return (
    <div className="space-y-5">
      {/* Greeting Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-[28px] sm:text-[32px] font-extrabold tracking-tight leading-tight">
            {getGreetingForNow()}, {currentUser.firstName}
          </h1>
          <p className="text-[13.5px] font-medium mt-1 tabular-nums" style={{ color: 'var(--text-secondary)' }}>
            {formatLongHeaderDate(today)} · {openTasks.length} open tasks
            {lateTasks.length > 0 && (
              <>
                {' · '}
                <button
                  type="button"
                  onClick={() => openTasksWithFilter({ lateOnly: true })}
                  style={{ color: 'var(--danger-solid)' }}
                  className="font-bold hover:underline cursor-pointer"
                >
                  {lateTasks.length} late
                </button>
              </>
            )}
          </p>
        </div>

        {/* Right Header Controls */}
        <div data-tour="dashboard-span" className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => navigate('team')}
            style={{
              backgroundColor: 'var(--bg-surface)',
              border: '1px solid var(--border-subtle)',
            }}
            className="h-10 pl-2 pr-3.5 rounded-full inline-flex items-center gap-2.5 transition-colors hover:border-[var(--border-strong)] cursor-pointer"
          >
            <AvatarStack people={people} size="sm" />
            <span className="text-[12.5px] font-bold tabular-nums">{people.length} people</span>
          </button>

          <div
            ref={spanIndicator.containerRef}
            role="group"
            aria-label="Timeline duration"
            style={{
              backgroundColor: 'var(--bg-surface)',
              border: '1px solid var(--border-subtle)',
            }}
            className="relative h-10 p-1 rounded-full inline-flex items-center gap-1"
          >
            <SlidingPill rect={spanIndicator.rect} ready={spanIndicator.ready} />
            {([2, 6] as const).map((w) => {
              const active = !hasCustomRange && timelineSpanWeeks === w;
              return (
                <button
                  key={w}
                  type="button"
                  data-sliding-active={active ? 'true' : undefined}
                  onClick={() => {
                    setTimelineCustomRange({ from: '', to: '' });
                    setTimelineSpanWeeks(w);
                  }}
                  style={
                    active
                      ? { color: 'var(--text-pill-active)' }
                      : { color: 'var(--text-secondary)' }
                  }
                  className="relative z-10 h-8 px-3.5 rounded-full text-[12.5px] font-bold transition-colors cursor-pointer"
                >
                  {w} weeks
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* 3 Week Summary KPI Cards */}
      <div data-tour="dashboard-kpis" className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* KPI 1: Open Tasks Hero Card */}
        <div
          {...kpiOrder.getDragProps('open')}
          style={{ order: kpiOrder.orderedIds.indexOf('open') }}
          className={`lg:col-span-5 rounded-[22px] transition-all cursor-grab active:cursor-grabbing ${
            kpiOrder.draggingId === 'open' ? 'opacity-55 scale-[0.98]' : ''
          } ${kpiOrder.overId === 'open' && kpiOrder.draggingId !== 'open' ? 'ring-2 ring-[#639EFF] ring-offset-2' : ''}`}
        >
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, delay: 0, ease: [0.22, 1, 0.36, 1] }}
          whileHover={{ y: -3, transition: { type: 'spring', stiffness: 420, damping: 28 } }}
          style={{
            backgroundColor: 'var(--bg-hero-card)',
            color: 'var(--text-hero-card)',
            boxShadow: 'var(--shadow-card)',
          }}
          className="h-full p-5 rounded-[22px] flex flex-col justify-between gap-4"
        >
          <div className="flex items-center justify-between">
            <span className="text-[13.5px] font-bold opacity-80">Open tasks</span>
            {lateTasks.length > 0 && (
              <button
                type="button"
                onClick={() => openTasksWithFilter({ lateOnly: true })}
                className="px-2.5 py-1 rounded-full inline-flex items-center gap-1.5 text-[11.5px] font-extrabold cursor-pointer"
                style={{
                  backgroundColor: '#161512',
                  color: '#FDB05E',
                }}
              >
                <AlertTriangle className="w-3.5 h-3.5 text-[#F06464]" />
                <span className="text-white">{lateTasks.length} late</span>
              </button>
            )}
          </div>

          <div className="flex items-center gap-4">
            <div className="text-[44px] font-extrabold leading-none tracking-tight tabular-nums shrink-0 pr-1">
              {openTasks.length}
            </div>
            <div className="flex-1 min-w-0 space-y-1.5">
              {heroTasks.map((t) => {
                const proj = projectMap.get(t.projectId);
                const due = formatRelativeDueBadge(getTaskEndDate(t), today);
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => openTaskPanel(t.id)}
                    style={{ backgroundColor: 'var(--bg-hero-row)' }}
                    className="w-full h-8 px-3 rounded-full flex items-center justify-between gap-2 text-left transition-colors hover:opacity-90 cursor-pointer"
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <ProjectDot color={proj?.color ?? 'amber'} size={7} />
                      <span className="text-[12.5px] font-bold truncate">{t.title}</span>
                    </span>
                    <span
                      className="text-[11.5px] font-extrabold tabular-nums shrink-0"
                      style={{
                        color: due.isLate ? '#F05252' : 'var(--text-hero-muted)',
                      }}
                    >
                      {due.shortLabel}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-2">
            <SegmentedProgressBar
              donePct={donePct}
              inProgressPct={inProgressPct}
              onHero
              height={8}
            />
            <div
              className="flex flex-wrap items-center gap-4 text-[12px] font-semibold tabular-nums"
              style={{ color: 'var(--text-hero-muted)' }}
            >
              <span>○ {doneCount} done</span>
              <span>● {inProgressCount} in progress</span>
              <span>• {todoCount} to do</span>
            </div>
          </div>
        </motion.div>
        </div>

        {/* KPI 2: Booked This Week / Next 5 Workdays */}
        <div
          {...kpiOrder.getDragProps('workdays')}
          style={{ order: kpiOrder.orderedIds.indexOf('workdays') }}
          className={`lg:col-span-4 rounded-[22px] transition-all cursor-grab active:cursor-grabbing ${
            kpiOrder.draggingId === 'workdays' ? 'opacity-55 scale-[0.98]' : ''
          } ${kpiOrder.overId === 'workdays' && kpiOrder.draggingId !== 'workdays' ? 'ring-2 ring-[#639EFF] ring-offset-2' : ''}`}
        >
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, delay: 0.06, ease: [0.22, 1, 0.36, 1] }}
          whileHover={{ y: -3, transition: { type: 'spring', stiffness: 420, damping: 28 } }}
          style={{
            backgroundColor: 'var(--bg-surface)',
            border: '1px solid var(--border-subtle)',
            boxShadow: 'var(--shadow-card)',
          }}
          className="h-full p-5 rounded-[22px] flex flex-col justify-between gap-3"
        >
          <div className="flex items-center justify-between">
            <span className="text-[13.5px] font-bold" style={{ color: 'var(--text-secondary)' }}>
              Next 5 workdays
            </span>
            <button
              type="button"
              onClick={() => navigate('team')}
              aria-label="Open team capacity"
              style={{ backgroundColor: 'var(--bg-surface-subtle)' }}
              className="w-7 h-7 rounded-full inline-flex items-center justify-center hover:opacity-80 cursor-pointer"
            >
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="flex items-baseline gap-1.5 tabular-nums">
            <span className="text-[42px] font-extrabold leading-none tracking-tight">
              {teamWeek.totalBooked}
            </span>
            <span className="text-[17px] font-semibold" style={{ color: 'var(--text-secondary)' }}>
              /{teamWeek.weeklyCapacity} Hr
            </span>
          </div>

          {/* 5-Workday Bar Chart with Capacity Threshold Line */}
          <div className="relative pt-4">
            <div
              className="flex items-center justify-end border-b border-dashed pb-0.5 mb-2"
              style={{ borderColor: 'var(--border-strong)' }}
            >
              <span className="text-[10.5px] font-bold tabular-nums" style={{ color: 'var(--text-muted)' }}>
                {Math.round(teamWeek.dailyCapacity)} Hr / day
              </span>
            </div>

            <div className="grid grid-cols-5 gap-2 items-end h-[64px]">
              {(() => {
                const maxBooked = Math.max(0, ...teamWeek.bars.map((b) => b.bookedHours));
                return teamWeek.bars.map((bar) => {
                  const ratio = bar.capacityHours > 0 ? bar.bookedHours / bar.capacityHours : 0;
                  // Scale bar height visually so differences (e.g. 2 Hr vs 4 Hr vs 15 Hr) are clearly visible
                  const visualScaleMax =
                    maxBooked > 0 ? Math.min(bar.capacityHours, Math.max(maxBooked, 8)) : bar.capacityHours;
                  const heightPx =
                    bar.bookedHours <= 0.01
                      ? 6
                      : Math.min(
                          50,
                          Math.max(11, Math.round((bar.bookedHours / Math.max(1, visualScaleMax)) * 50))
                        );
                  const barBg =
                    bar.bookedHours <= 0.01
                      ? 'var(--heat-0-bg)'
                      : ratio > 1.001
                        ? 'var(--heat-4-bg)'
                        : ratio >= 0.76
                          ? 'var(--heat-3-bg)'
                          : ratio >= 0.45
                            ? 'var(--heat-2-bg)'
                            : 'var(--heat-1-bg)';
                  return (
                    <div key={bar.date} className="flex flex-col items-center justify-end h-full gap-1">
                      <span
                        className="text-[11px] font-bold tabular-nums leading-none"
                        style={{ color: 'var(--text-secondary)' }}
                      >
                        {bar.bookedHours}
                      </span>
                      <div
                        style={{
                          height: `${heightPx}px`,
                          backgroundColor: barBg,
                          border: bar.isToday ? '1.5px solid var(--text-primary)' : undefined,
                        }}
                        className="w-full rounded-[7px] transition-all duration-200"
                      />
                    </div>
                  );
                });
              })()}
            </div>

            <div className="grid grid-cols-5 gap-2 mt-1.5 text-center">
              {teamWeek.bars.map((bar) => (
                <span
                  key={bar.date}
                  className="text-[11px] font-bold"
                  style={{
                    color: bar.isToday ? 'var(--text-primary)' : 'var(--text-muted)',
                  }}
                >
                  {bar.dayShort}
                </span>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between gap-2 text-[12px] font-medium tabular-nums" style={{ color: 'var(--text-secondary)' }}>
            <span>{teamWeek.utilizationPct}% of the team’s week</span>
            <a
              href="#weekly-focus-section"
              className="font-bold hover:underline"
              style={{ color: 'var(--text-primary)' }}
            >
              This week details ↓
            </a>
          </div>
        </motion.div>
        </div>

        {/* KPI 3: Projects On Track */}
        <div
          {...kpiOrder.getDragProps('ontrack')}
          style={{ order: kpiOrder.orderedIds.indexOf('ontrack') }}
          className={`lg:col-span-3 rounded-[22px] transition-all cursor-grab active:cursor-grabbing ${
            kpiOrder.draggingId === 'ontrack' ? 'opacity-55 scale-[0.98]' : ''
          } ${kpiOrder.overId === 'ontrack' && kpiOrder.draggingId !== 'ontrack' ? 'ring-2 ring-[#639EFF] ring-offset-2' : ''}`}
        >
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, delay: 0.12, ease: [0.22, 1, 0.36, 1] }}
          whileHover={{ y: -3, transition: { type: 'spring', stiffness: 420, damping: 28 } }}
          style={{
            backgroundColor: 'var(--bg-surface)',
            border: '1px solid var(--border-subtle)',
            boxShadow: 'var(--shadow-card)',
          }}
          className="h-full p-5 rounded-[22px] flex flex-col justify-between gap-3"
        >
          <div className="flex items-center justify-between">
            <span className="text-[13.5px] font-bold" style={{ color: 'var(--text-secondary)' }}>
              Projects on track
            </span>
            <button
              type="button"
              onClick={() => navigate('projects')}
              aria-label="Open all projects"
              style={{ backgroundColor: 'var(--bg-surface-subtle)' }}
              className="w-7 h-7 rounded-full inline-flex items-center justify-center hover:opacity-80 cursor-pointer"
            >
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="flex items-baseline gap-1 tabular-nums">
            <span className="text-[42px] font-extrabold leading-none tracking-tight">
              {onTrackCount}
            </span>
            <span className="text-[18px] font-semibold" style={{ color: 'var(--text-secondary)' }}>
              /{projects.length}
            </span>
          </div>

          <div className="space-y-2">
            {projectStatsList.map((stat) => {
              const pVars = getProjectColorVars(stat.project.color);
              const barColor = stat.isOnTrack ? pVars.solid : 'var(--danger-solid)';
              return (
                <button
                  key={stat.project.id}
                  type="button"
                  onClick={() => navigate('project', stat.project.id)}
                  className="w-full flex items-center justify-between gap-2.5 text-left group cursor-pointer"
                >
                  <span
                    style={{
                      color: stat.isOnTrack ? 'var(--text-secondary)' : 'var(--danger-solid)',
                    }}
                    className="text-[12px] font-bold truncate w-28 shrink-0 group-hover:underline"
                  >
                    {stat.project.name}
                  </span>
                  <span
                    className="flex-1 h-1.5 rounded-full overflow-hidden"
                    style={{ backgroundColor: 'var(--bg-surface-muted)' }}
                  >
                    <span
                      style={{
                        width: `${Math.max(6, stat.progressPct)}%`,
                        backgroundColor: barColor,
                      }}
                      className="block h-full rounded-full transition-all duration-200"
                    />
                  </span>
                  <span className="text-[11.5px] font-extrabold tabular-nums w-8 text-right">
                    {stat.progressPct}%
                  </span>
                </button>
              );
            })}
          </div>

          <div className="text-[12px] font-medium truncate" style={{ color: 'var(--text-secondary)' }}>
            {lateProjects.length > 0
              ? `${lateProjects[0].project.name} has late work`
              : 'Every active project is on schedule'}
          </div>
        </motion.div>
        </div>
      </div>

      {/* Main Interactive Gantt Timeline + Per-Member Weekly Load Card */}
      <section
        data-tour="dashboard-timeline"
        style={{
          backgroundColor: 'var(--bg-surface)',
          border: '1px solid var(--border-subtle)',
          boxShadow: 'var(--shadow-card)',
        }}
        className="p-5 sm:p-6 rounded-[24px] space-y-4"
      >
        <div className="flex flex-col gap-3">
          <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3">
            <div>
              <h2 className="text-[19px] font-extrabold tracking-tight">All Project Timeline</h2>
              <p className="text-[12.5px] font-medium tabular-nums" style={{ color: 'var(--text-secondary)' }}>
                {formatDateRange(windowStartIso, windowEndIso)} ·{' '}
                {hasCustomRange
                  ? `${totalDays} days (custom filter)`
                  : timelineSpanWeeks === 2
                    ? 'two weeks'
                    : 'six weeks'}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {/* From / To Date Range Filter */}
              <div
                style={{
                  backgroundColor: 'var(--bg-surface-subtle)',
                  border: hasCustomRange
                    ? '1.5px solid #639EFF'
                    : '1px solid var(--border-subtle)',
                }}
                className="h-9 px-3 rounded-full inline-flex items-center gap-1.5 text-[12px] font-bold tabular-nums"
              >
                <Calendar className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--text-secondary)' }} />
                <span style={{ color: 'var(--text-secondary)' }}>From</span>
                <input
                  type="date"
                  aria-label="Timeline from date"
                  value={timelineCustomRange.from || windowStartIso}
                  onChange={(e) => {
                    const nextFrom = e.target.value;
                    setTimelineCustomRange((prev) => ({
                      from: nextFrom,
                      to:
                        prev.to && prev.to >= nextFrom
                          ? prev.to
                          : nextFrom
                            ? windowEndIso >= nextFrom
                              ? windowEndIso
                              : addDays(nextFrom, 13)
                            : prev.to,
                    }));
                  }}
                  className="bg-transparent outline-none text-[12px] font-bold cursor-pointer"
                />
                <span style={{ color: 'var(--text-muted)' }}>→</span>
                <span style={{ color: 'var(--text-secondary)' }}>To</span>
                <input
                  type="date"
                  aria-label="Timeline to date"
                  min={timelineCustomRange.from || windowStartIso}
                  value={timelineCustomRange.to || windowEndIso}
                  onChange={(e) => {
                    const nextTo = e.target.value;
                    setTimelineCustomRange((prev) => ({
                      from: prev.from || windowStartIso,
                      to: nextTo,
                    }));
                  }}
                  className="bg-transparent outline-none text-[12px] font-bold cursor-pointer"
                />
                {hasCustomRange && (
                  <button
                    type="button"
                    onClick={() => setTimelineCustomRange({ from: '', to: '' })}
                    aria-label="Reset timeline date filter"
                    title="Reset date filter"
                    className="w-5 h-5 rounded-full inline-flex items-center justify-center hover:bg-[var(--bg-surface-muted)] cursor-pointer"
                    style={{ color: 'var(--text-secondary)' }}
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              {/* Timeline Display Switcher: Schedule + Member Weekly Load */}
              <div
                ref={modeIndicator.containerRef}
                role="group"
                aria-label="Timeline display mode"
                className="relative h-9 p-1 rounded-full inline-flex items-center gap-1"
                style={{
                  backgroundColor: 'var(--bg-surface-subtle)',
                  border: '1px solid var(--border-subtle)',
                }}
              >
                <SlidingPill rect={modeIndicator.rect} ready={modeIndicator.ready} />
                {(
                  [
                    { id: 'both', label: 'Schedule + Member Hr/wk' },
                    { id: 'gantt', label: 'Schedule only' },
                    { id: 'load', label: 'Member Hr/wk only' },
                  ] as const
                ).map((m) => {
                  const active = timelineMode === m.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      data-sliding-active={active ? 'true' : undefined}
                      onClick={() => setTimelineMode(m.id)}
                      style={
                        active
                          ? { color: 'var(--text-pill-active)' }
                          : { color: 'var(--text-secondary)' }
                      }
                      className="relative z-10 h-7 px-3 rounded-full text-[12px] font-bold transition-colors cursor-pointer"
                    >
                      {m.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Person Filter Pills with Weekly Load Hours Badge */}
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setTimelineOwnerFilter('all')}
              style={
                timelineOwnerFilter === 'all'
                  ? {
                      backgroundColor: 'var(--bg-pill-active)',
                      color: 'var(--text-pill-active)',
                    }
                  : {
                      backgroundColor: 'var(--bg-surface-subtle)',
                      color: 'var(--text-secondary)',
                    }
              }
              className="h-8 px-3.5 rounded-full text-[12.5px] font-bold transition-colors cursor-pointer"
            >
              Everyone
            </button>

            {people.map((person) => {
              const active = timelineOwnerFilter === person.id;
              const pHours = personWeeklyHoursMap.get(person.id);
              return (
                <button
                  key={person.id}
                  type="button"
                  onClick={() =>
                    setTimelineOwnerFilter(active ? 'all' : person.id)
                  }
                  style={
                    active
                      ? {
                          backgroundColor: 'var(--bg-pill-active)',
                          color: 'var(--text-pill-active)',
                        }
                      : {
                          backgroundColor: 'transparent',
                          border: pHours?.isOver
                            ? '1px solid var(--danger-solid)'
                            : '1px solid var(--border-subtle)',
                          color: 'var(--text-primary)',
                        }
                  }
                  className="h-8 pl-1.5 pr-3 rounded-full inline-flex items-center gap-1.5 text-[12.5px] font-bold transition-colors hover:border-[var(--border-strong)] cursor-pointer"
                >
                  <Avatar person={person} size="xs" />
                  <span>{person.firstName}</span>
                  {pHours && (
                    <span
                      className="text-[11px] font-extrabold tabular-nums ml-0.5"
                      style={{
                        color: active
                          ? 'inherit'
                          : pHours.isOver
                            ? 'var(--danger-solid)'
                            : 'var(--text-muted)',
                      }}
                    >
                      {pHours.booked} Hr
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {(timelineMode === 'both' || timelineMode === 'gantt') && (
          <GanttTimeline
            projectsToRender={visibleProjects}
            tasksToRender={filteredTasks}
            windowStartIso={windowStartIso}
            totalDays={totalDays}
          />
        )}

        {(timelineMode === 'both' || timelineMode === 'load') && (
          <MemberWeeklyLoadMatrix
            windowStartIso={windowStartIso}
            weeksCount={matrixWeeksCount}
            ownerFilter={timelineOwnerFilter}
          />
        )}
      </section>

      {/* Weekly Projects, Tasks & Workload Breakdown Section */}
      <div data-tour="dashboard-weekly-focus">
        <WeeklyFocusBreakdownSection />
      </div>
    </div>
  );
}
