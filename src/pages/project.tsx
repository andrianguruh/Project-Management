import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Calendar,
  Check,
  CheckSquare,
  FileText,
  Flag,
  MessageSquare,
  Pencil,
  Plus,
  UserPlus,
  X,
} from 'lucide-react';
import {
  getPerson5WorkdayHours,
  getProjectColorVars,
  getProjectStats,
  getTaskDailyHoursForPerson,
  getTaskEndDate,
  getTaskParticipantIds,
  isPersonAssignedToTask,
  isTaskActiveOnDate,
} from '../lib/capacity';
import {
  addDays,
  diffDays,
  formatDateRange,
  formatShortDate,
  getMondayOfWeek,
  getNextWorkdays,
} from '../lib/dates';
import { useStore } from '../lib/store';
import { SlidingPill, useSlidingIndicator } from '../components/sliding-indicator';
import { useOrderedIds } from '../lib/use-ordered-ids';
import { TASK_STATUS_META } from '../lib/status';
import { GanttTimeline } from '../components/gantt-timeline';
import { MemberWeeklyLoadMatrix } from '../components/timeline-workload';
import {
  Avatar,
  AvatarStack,
  ClientBadge,
  SegmentedProgressBar,
} from '../components/shared';

export function ProjectDetailPage() {
  const {
    today,
    people,
    projects,
    tasks,
    route,
    navigate,
    openTaskPanel,
    openEditProjectModal,
    openNewTaskModal,
    setTaskStatus,
    toggleProjectMember,
    setTeamModalOpen,
    timelineSpanWeeks,
    timelineCustomRange,
    setTimelineCustomRange,
    timelineOwnerFilter,
    setTimelineOwnerFilter,
  } = useStore();

  const [rosterOpen, setRosterOpen] = useState(false);
  const [timelineMode, setTimelineMode] = useState<'both' | 'gantt' | 'load'>('both');
  const modeIndicator = useSlidingIndicator([timelineMode]);
  const kpiOrder = useOrderedIds('project_detail_kpis', ['progress', 'booked', 'ships']);

  const project =
    projects.find((p) => p.id === route.projectId) ?? projects[0];
  const stat = useMemo(
    () => getProjectStats(project, tasks, today),
    [project, tasks, today]
  );

  const pVars = getProjectColorVars(project.color);
  const peopleMap = useMemo(() => new Map(people.map((p) => [p.id, p])), [people]);
  const lead = peopleMap.get(project.leadId) ?? people[0];

  const assignedPeople = stat.assignedPeopleIds
    .map((id) => peopleMap.get(id))
    .filter((p): p is NonNullable<typeof p> => Boolean(p));

  // Connected timeline window (same state as Timeline page)
  const defaultTotalDays = timelineSpanWeeks === 2 ? 14 : 42;
  const defaultStartIso = useMemo(() => {
    const mon = getMondayOfWeek(today);
    return timelineSpanWeeks === 6 ? addDays(mon, -7) : mon;
  }, [today, timelineSpanWeeks]);
  const defaultEndIso = addDays(defaultStartIso, defaultTotalDays - 1);

  const hasCustomRange = Boolean(timelineCustomRange.from || timelineCustomRange.to);
  const windowStartIso = timelineCustomRange.from || defaultStartIso;
  const rawEndIso =
    timelineCustomRange.to ||
    (timelineCustomRange.from
      ? addDays(timelineCustomRange.from, defaultTotalDays - 1)
      : defaultEndIso);
  const safeEndIso = rawEndIso >= windowStartIso ? rawEndIso : windowStartIso;
  const totalDays = Math.max(1, Math.min(120, diffDays(windowStartIso, safeEndIso) + 1));
  const windowEndIso = addDays(windowStartIso, totalDays - 1);
  const matrixWeeksCount = Math.max(1, Math.min(16, Math.ceil(totalDays / 7)));

  const personWeeklyHoursMap = useMemo(() => {
    const m = new Map<string, { booked: number; capacity: number; isOver: boolean }>();
    for (const p of people) {
      m.set(p.id, getPerson5WorkdayHours(p, tasks, today));
    }
    return m;
  }, [people, tasks, today]);

  const filteredProjectTasks = useMemo(() => {
    return stat.tasks.filter((t) => {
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
  }, [stat.tasks, timelineOwnerFilter, hasCustomRange, windowStartIso, windowEndIso]);

  // Weekly hours per person on this specific project (including co-assigned members)
  const peopleAllocations = useMemo(() => {
    const workdays = getNextWorkdays(today, 5);
    return assignedPeople.map((person) => {
      const personTasks = stat.tasks.filter((t) =>
        isPersonAssignedToTask(t, person.id)
      );
      let hours = 0;
      for (const t of personTasks) {
        for (const d of workdays) {
          if (isTaskActiveOnDate(t, d)) {
            hours += getTaskDailyHoursForPerson(t, person.id);
          }
        }
      }
      return {
        person,
        isLead: person.id === project.leadId,
        taskCount: personTasks.length,
        weeklyHours: Math.round(hours),
      };
    });
  }, [assignedPeople, project.leadId, stat.tasks, today]);

  return (
    <div className="space-y-5">
      {/* Back link */}
      <button
        type="button"
        onClick={() => navigate('projects')}
        style={{ color: 'var(--text-secondary)' }}
        className="inline-flex items-center gap-1.5 text-[13px] font-bold hover:text-[var(--text-primary)] cursor-pointer"
      >
        <ArrowLeft className="w-3.5 h-3.5" />
        <span>All projects</span>
      </button>

      {/* Project Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-1.5">
          <ClientBadge client={project.client} color={project.color} />
          <h1 className="text-[30px] sm:text-[34px] font-extrabold tracking-tight leading-tight">
            {project.name}
          </h1>
          <p className="text-[13.5px] font-medium tabular-nums" style={{ color: 'var(--text-secondary)' }}>
            Lead: {lead.name} · {formatDateRange(project.startDate, project.shipDate)}
          </p>
        </div>

        <div data-tour="project-header-actions" className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setRosterOpen((v) => !v)}
            title="Manage members on this project"
            style={{
              backgroundColor: 'var(--bg-surface)',
              border: '1px solid var(--border-subtle)',
            }}
            className="h-10 pl-2 pr-3.5 rounded-full inline-flex items-center gap-2.5 hover:border-[var(--border-strong)] transition-colors cursor-pointer"
          >
            <AvatarStack people={assignedPeople} size="sm" />
            <span className="text-[12.5px] font-bold tabular-nums">
              {assignedPeople.length} on it
            </span>
          </button>

          <button
            type="button"
            onClick={() => navigate('docs', project.id)}
            style={{
              backgroundColor: 'var(--bg-surface)',
              border: '1px solid var(--border-subtle)',
            }}
            className="h-10 px-4 rounded-full inline-flex items-center gap-1.5 text-[13px] font-bold hover:border-[var(--border-strong)] cursor-pointer"
          >
            <FileText className="w-3.5 h-3.5" />
            <span>Docs</span>
          </button>

          <button
            type="button"
            onClick={() => openEditProjectModal(project)}
            style={{
              backgroundColor: 'var(--bg-surface)',
              border: '1px solid var(--border-subtle)',
            }}
            className="h-10 px-4 rounded-full inline-flex items-center gap-1.5 text-[13px] font-bold hover:border-[var(--border-strong)] cursor-pointer"
          >
            <Pencil className="w-3.5 h-3.5" />
            <span>Edit</span>
          </button>

          <button
            type="button"
            onClick={() => openNewTaskModal({ projectId: project.id })}
            style={{
              backgroundColor: 'var(--bg-pill-active)',
              color: 'var(--text-pill-active)',
            }}
            className="h-10 px-4 rounded-full inline-flex items-center gap-1.5 text-[13px] font-bold hover:opacity-90 cursor-pointer"
          >
            <Plus className="w-4 h-4 stroke-[2.5]" />
            <span>Add task</span>
          </button>
        </div>
      </div>

      {/* 3 Project KPI Cards */}
      <div data-tour="project-kpis" className="grid grid-cols-1 md:grid-cols-12 gap-4">
        {/* Card 1: Project Progress Hero */}
        <div
          {...kpiOrder.getDragProps('progress')}
          style={{
            order: kpiOrder.orderedIds.indexOf('progress'),
            backgroundColor: pVars.solid,
            color: pVars.barText,
            boxShadow: 'var(--shadow-card)',
          }}
          className={`md:col-span-5 p-5 rounded-[22px] flex flex-col justify-between gap-4 cursor-grab active:cursor-grabbing transition-all ${
            kpiOrder.draggingId === 'progress' ? 'opacity-55 scale-[0.98]' : ''
          } ${kpiOrder.overId === 'progress' && kpiOrder.draggingId !== 'progress' ? 'ring-2 ring-[#639EFF] ring-offset-2' : ''}`}
        >
          <div className="flex items-center justify-between">
            <span className="text-[13.5px] font-bold opacity-80">Progress</span>
            <span
              className="px-2.5 py-0.5 rounded-full text-[11.5px] font-extrabold"
              style={{
                backgroundColor: 'rgba(18, 19, 22, 0.85)',
                color: stat.isOnTrack ? '#6EE7B0' : '#FF8787',
              }}
            >
              {stat.isOnTrack ? 'On track' : `${stat.lateCount} late`}
            </span>
          </div>

          <div className="text-[44px] font-extrabold leading-none tracking-tight tabular-nums">
            {stat.progressPct}
            <span className="text-[22px] opacity-65">%</span>
          </div>

          <div className="space-y-2">
            <SegmentedProgressBar
              donePct={stat.donePct}
              inProgressPct={stat.inProgressPct}
              accentColor={pVars.barText}
              height={8}
            />
            <div className="flex flex-wrap items-center gap-3.5 text-[12px] font-bold opacity-80 tabular-nums">
              <span>○ {stat.doneCount} done</span>
              <span>● {stat.inProgressCount} in progress</span>
              <span>• {stat.todoCount} to do</span>
            </div>
          </div>
        </div>

        {/* Card 2: Booked this week */}
        <div
          {...kpiOrder.getDragProps('booked')}
          style={{
            order: kpiOrder.orderedIds.indexOf('booked'),
            backgroundColor: 'var(--bg-surface)',
            border: '1px solid var(--border-subtle)',
            boxShadow: 'var(--shadow-card)',
          }}
          className={`md:col-span-4 p-5 rounded-[22px] flex flex-col justify-between gap-3 cursor-grab active:cursor-grabbing transition-all ${
            kpiOrder.draggingId === 'booked' ? 'opacity-55 scale-[0.98]' : ''
          } ${kpiOrder.overId === 'booked' && kpiOrder.draggingId !== 'booked' ? 'ring-2 ring-[#639EFF] ring-offset-2' : ''}`}
        >
          <span className="text-[13.5px] font-bold" style={{ color: 'var(--text-secondary)' }}>
            Booked this week
          </span>
          <div className="flex items-baseline gap-1 tabular-nums">
            <span className="text-[42px] font-extrabold leading-none tracking-tight">
              {stat.bookedNext5DaysHours}
            </span>
            <span className="text-[18px] font-semibold" style={{ color: 'var(--text-secondary)' }}>
              h
            </span>
          </div>
          <span className="text-[12.5px] font-medium" style={{ color: 'var(--text-secondary)' }}>
            Next five working days, across {assignedPeople.length}{' '}
            {assignedPeople.length === 1 ? 'person' : 'people'}
          </span>
        </div>

        {/* Card 3: Ships */}
        <div
          {...kpiOrder.getDragProps('ships')}
          style={{
            order: kpiOrder.orderedIds.indexOf('ships'),
            backgroundColor: 'var(--bg-surface)',
            border: '1px solid var(--border-subtle)',
            boxShadow: 'var(--shadow-card)',
          }}
          className={`md:col-span-3 p-5 rounded-[22px] flex flex-col justify-between gap-3 cursor-grab active:cursor-grabbing transition-all ${
            kpiOrder.draggingId === 'ships' ? 'opacity-55 scale-[0.98]' : ''
          } ${kpiOrder.overId === 'ships' && kpiOrder.draggingId !== 'ships' ? 'ring-2 ring-[#639EFF] ring-offset-2' : ''}`}
        >
          <div className="flex items-center justify-between">
            <span className="text-[13.5px] font-bold" style={{ color: 'var(--text-secondary)' }}>
              Ships
            </span>
            <span
              className="w-7 h-7 rounded-full inline-flex items-center justify-center"
              style={{
                backgroundColor: 'var(--bg-surface-subtle)',
                color: 'var(--text-secondary)',
              }}
            >
              <Flag className="w-3.5 h-3.5" />
            </span>
          </div>
          <div className="text-[38px] font-extrabold leading-none tracking-tight tabular-nums">
            {formatShortDate(project.shipDate)}
          </div>
          <span className="text-[12.5px] font-medium tabular-nums" style={{ color: 'var(--text-secondary)' }}>
            {stat.daysUntilShip >= 0
              ? `${stat.daysUntilShip} days left`
              : `${Math.abs(stat.daysUntilShip)} days overdue`}
          </span>
        </div>
      </div>

      {/* Plan (Exact match to Timeline, scoped to this project) */}
      <section
        data-tour="project-timeline"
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
              <h2 className="text-[19px] font-extrabold tracking-tight">Timeline</h2>
              <p
                className="text-[12.5px] font-medium tabular-nums"
                style={{ color: 'var(--text-secondary)' }}
              >
                {formatDateRange(windowStartIso, windowEndIso)} ·{' '}
                {hasCustomRange
                  ? `${totalDays} days (custom filter)`
                  : timelineSpanWeeks === 2
                    ? 'two weeks'
                    : 'six weeks'}
              </p>
            </div>

            <div data-tour="project-timeline-controls" className="flex flex-wrap items-center gap-2">
              {/* From / To Date Range Filter (synced with Timeline page) */}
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
                  aria-label="Project timeline from date"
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
                  aria-label="Project timeline to date"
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

              {/* Display Mode Switcher */}
              <div
                ref={modeIndicator.containerRef}
                role="group"
                aria-label="Project timeline display mode"
                className="relative h-9 p-1 rounded-full inline-flex items-center gap-1"
                style={{
                  backgroundColor: 'var(--bg-surface-subtle)',
                  border: '1px solid var(--border-subtle)',
                }}
              >
                <SlidingPill rect={modeIndicator.rect} ready={modeIndicator.ready} />
                {(
                  [
                    { id: 'both', label: 'Schedule + Member h/wk' },
                    { id: 'gantt', label: 'Schedule only' },
                    { id: 'load', label: 'Member h/wk only' },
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

            {assignedPeople.map((person) => {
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
                      {pHours.booked}h
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {(timelineMode === 'both' || timelineMode === 'gantt') && (
          <GanttTimeline
            projectsToRender={[project]}
            tasksToRender={filteredProjectTasks}
            windowStartIso={windowStartIso}
            totalDays={totalDays}
          />
        )}

        {(timelineMode === 'both' || timelineMode === 'load') && (
          <MemberWeeklyLoadMatrix
            windowStartIso={windowStartIso}
            weeksCount={matrixWeeksCount}
            ownerFilter={timelineOwnerFilter}
            allowedPersonIds={assignedPeople.map((p) => p.id)}
            projectIdFilter={project.id}
            heading="Member workload per week (Mon–Fri)"
          />
        )}
      </section>

      {/* Bottom 2-Column Split: Tasks & People */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Project Tasks */}
        <section
          data-tour="project-tasks-list"
          style={{
            backgroundColor: 'var(--bg-surface)',
            border: '1px solid var(--border-subtle)',
            boxShadow: 'var(--shadow-card)',
          }}
          className="lg:col-span-7 p-5 sm:p-6 rounded-[24px] space-y-3"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-[18px] font-extrabold tracking-tight">Tasks</h2>
            <button
              type="button"
              onClick={() => openNewTaskModal({ projectId: project.id })}
              className="inline-flex items-center gap-1 text-[13px] font-bold hover:underline cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add</span>
            </button>
          </div>

          <div className="divide-y" style={{ borderColor: 'var(--border-subtle)' }}>
            {stat.tasks.map((t) => {
              const owner = peopleMap.get(t.ownerId) ?? people[0];
              const participants = getTaskParticipantIds(t)
                .map((id) => peopleMap.get(id))
                .filter((p): p is NonNullable<typeof p> => Boolean(p));
              const isDone = t.status === 'done';
              const statusText = TASK_STATUS_META[t.status].label;
              const doneCheck = t.checklist.filter((c) => c.done).length;

              return (
                <div
                  key={t.id}
                  className="py-3 flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <button
                      type="button"
                      onClick={() =>
                        setTaskStatus(t.id, isDone ? 'todo' : 'done')
                      }
                      aria-label={isDone ? `Reopen ${t.title}` : `Complete ${t.title}`}
                      style={{
                        border: '1.5px solid var(--border-strong)',
                        backgroundColor: isDone
                          ? 'var(--success-solid)'
                          : 'transparent',
                        color: '#FFFFFF',
                      }}
                      className="w-5 h-5 rounded-full inline-flex items-center justify-center shrink-0 cursor-pointer"
                    >
                      {isDone && <Check className="w-3 h-3 stroke-[3]" />}
                    </button>

                    <button
                      type="button"
                      onClick={() => openTaskPanel(t.id)}
                      className="min-w-0 text-left cursor-pointer group"
                    >
                      <div
                        className={`text-[14px] font-extrabold truncate group-hover:underline ${
                          isDone ? 'line-through opacity-60' : ''
                        }`}
                      >
                        {t.title}
                      </div>
                      <div
                        className="flex flex-wrap items-center gap-2 text-[12px] font-medium tabular-nums mt-0.5"
                        style={{ color: 'var(--text-secondary)' }}
                      >
                        <span>
                          {statusText} · {formatDateRange(t.startDate, getTaskEndDate(t))}
                        </span>
                        {t.checklist.length > 0 && (
                          <span className="inline-flex items-center gap-1">
                            <CheckSquare className="w-3 h-3" />
                            {doneCheck}/{t.checklist.length}
                          </span>
                        )}
                        {t.comments.length > 0 && (
                          <span className="inline-flex items-center gap-1">
                            <MessageSquare className="w-3 h-3" />
                            {t.comments.length}
                          </span>
                        )}
                      </div>
                    </button>
                  </div>

                  <AvatarStack
                    people={participants.length > 0 ? participants : [owner]}
                    size="sm"
                    max={4}
                  />
                </div>
              );
            })}
          </div>
        </section>

        {/* Project People */}
        <section
          data-tour="project-people-list"
          style={{
            backgroundColor: 'var(--bg-surface)',
            border: '1px solid var(--border-subtle)',
            boxShadow: 'var(--shadow-card)',
          }}
          className="lg:col-span-5 p-5 sm:p-6 rounded-[24px] space-y-3"
        >
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-[18px] font-extrabold tracking-tight">People</h2>
              <span className="text-[11.5px] font-semibold" style={{ color: 'var(--text-muted)' }}>
                Hours this week
              </span>
            </div>

            <button
              type="button"
              onClick={() => setRosterOpen((v) => !v)}
              style={{
                backgroundColor: rosterOpen
                  ? 'var(--bg-pill-active)'
                  : 'var(--bg-surface-subtle)',
                color: rosterOpen
                  ? 'var(--text-pill-active)'
                  : 'var(--text-primary)',
                border: '1px solid var(--border-subtle)',
              }}
              className="h-8 px-3 rounded-full inline-flex items-center gap-1.5 text-[12px] font-bold hover:border-[var(--border-strong)] cursor-pointer"
            >
              <UserPlus className="w-3.5 h-3.5" />
              <span>{rosterOpen ? 'Done' : 'Add / remove'}</span>
            </button>
          </div>

          {/* Inline Project Member Picker */}
          {rosterOpen && (
            <div
              className="p-3 rounded-2xl space-y-2 animate-modal"
              style={{
                backgroundColor: 'var(--bg-surface-subtle)',
                border: '1px solid var(--border-subtle)',
              }}
            >
              <div className="flex items-center justify-between">
                <span className="text-[11.5px] font-bold" style={{ color: 'var(--text-secondary)' }}>
                  Assign studio members to {project.name}
                </span>
                <button
                  type="button"
                  onClick={() => setTeamModalOpen(true)}
                  className="text-[11.5px] font-bold hover:underline cursor-pointer"
                  style={{ color: '#639EFF' }}
                >
                  + New studio member
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                {people.map((person) => {
                  const isLead = person.id === project.leadId;
                  const onProject = stat.assignedPeopleIds.includes(person.id);
                  return (
                    <button
                      key={person.id}
                      type="button"
                      onClick={() => toggleProjectMember(project.id, person.id)}
                      style={{
                        backgroundColor: onProject
                          ? 'var(--proj-blue-soft)'
                          : 'var(--bg-surface)',
                        border: onProject
                          ? '1.5px solid #639EFF'
                          : '1px solid var(--border-subtle)',
                      }}
                      className={`p-2 rounded-xl flex items-center justify-between gap-2 text-left ${
                        isLead ? 'cursor-default' : 'cursor-pointer'
                      }`}
                    >
                      <span className="flex items-center gap-2 min-w-0">
                        <Avatar person={person} size="xs" />
                        <span className="text-[12.5px] font-bold truncate">
                          {person.firstName}
                        </span>
                      </span>
                      {isLead ? (
                        <span className="text-[10px] font-extrabold opacity-70">Lead</span>
                      ) : onProject ? (
                        <Check className="w-3.5 h-3.5 text-[#3B82F6] shrink-0" />
                      ) : null}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div className="space-y-2.5">
            {peopleAllocations.map((row) => (
              <div
                key={row.person.id}
                className="group flex items-center justify-between gap-3 py-1"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <Avatar person={row.person} size="lg" />
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-[14px] font-extrabold truncate">
                        {row.person.name}
                      </span>
                      {row.isLead && (
                        <span
                          className="px-2 py-0.5 rounded-full text-[10.5px] font-bold"
                          style={{
                            backgroundColor: 'var(--bg-surface-muted)',
                            color: 'var(--text-secondary)',
                          }}
                        >
                          Lead
                        </span>
                      )}
                    </div>
                    <div className="text-[12px]" style={{ color: 'var(--text-secondary)' }}>
                      {row.taskCount} {row.taskCount === 1 ? 'task' : 'tasks'} · {row.person.role}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <span className="text-[14px] font-extrabold tabular-nums">
                    {row.weeklyHours} h
                  </span>
                  {!row.isLead && (
                    <button
                      type="button"
                      onClick={() => toggleProjectMember(project.id, row.person.id)}
                      aria-label={`Remove ${row.person.name} from ${project.name}`}
                      title={`Remove from ${project.name}`}
                      className="opacity-0 group-hover:opacity-100 w-6 h-6 rounded-full inline-flex items-center justify-center hover:bg-[var(--danger-bg)] transition-opacity cursor-pointer"
                      style={{ color: 'var(--danger-text)' }}
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
