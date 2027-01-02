import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  ArrowUp,
  Calendar,
  Check,
  CheckSquare,
  ChevronLeft,
  ChevronRight,
  Columns3,
  HelpCircle,
  List,
  MessageSquare,
  PencilLine,
  Plus,
  RotateCcw,
  ShieldCheck,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import {
  formatEffortDuration,
  getProjectColorVars,
  getTaskEffortHours,
  getTaskEndDate,
  getTaskParticipantIds,
  isPersonAssignedToTask,
  isTaskLate,
} from '../lib/capacity';
import {
  addDays,
  diffDays,
  formatRelativeDueBadge,
  formatShortDate,
} from '../lib/dates';
import { useStore } from '../lib/store';
import { SlidingPill, useSlidingIndicator } from '../components/sliding-indicator';
import { TASK_STATUS_LIST, TASK_STATUS_META } from '../lib/status';
import type { Task, TaskStatus } from '../lib/types';
import { NavTooltip } from '../components/nav-tooltip';
import {
  Avatar,
  AvatarStack,
  PriorityBadge,
  ProjectDot,
} from '../components/shared';

function StatusGlyph({ status }: { status: TaskStatus }) {
  const meta = TASK_STATUS_META[status];
  const Icon = meta.icon;
  return (
    <span
      className="w-5 h-5 rounded-full inline-flex items-center justify-center shrink-0"
      style={{ backgroundColor: meta.solid, color: meta.fg }}
    >
      <Icon className="w-3 h-3" />
    </span>
  );
}

const TASKS_PER_PAGE = 10;

export function TasksPage() {
  const {
    today,
    people,
    projects,
    tasks,
    taskFilters,
    setTaskFilters,
    openTaskPanel,
    openNewTaskModal,
    setTaskStatus,
    deleteTasks,
    requestConfirm,
  } = useStore();

  const [draggedTaskId, setDraggedTaskId] = useState<string | null>(null);
  const [dropTargetCol, setDropTargetCol] = useState<TaskStatus | null>(null);
  const [groupPages, setGroupPages] = useState<Record<string, number>>({});
  const [selectedTaskIds, setSelectedTaskIds] = useState<string[]>([]);
  const clientFilterIndicator = useSlidingIndicator([taskFilters.projectId, projects.length]);

  const selectedSet = useMemo(() => new Set(selectedTaskIds), [selectedTaskIds]);

  const toggleSelectTask = (taskId: string) => {
    setSelectedTaskIds((prev) =>
      prev.includes(taskId) ? prev.filter((id) => id !== taskId) : [...prev, taskId]
    );
  };

  // Keep selection valid if tasks are deleted
  useEffect(() => {
    const validIds = new Set(tasks.map((t) => t.id));
    setSelectedTaskIds((prev) => {
      const next = prev.filter((id) => validIds.has(id));
      return next.length === prev.length ? prev : next;
    });
  }, [tasks]);

  // Reset pagination when filters or view mode change
  useEffect(() => {
    setGroupPages({});
  }, [
    taskFilters.projectId,
    taskFilters.ownerId,
    taskFilters.lateOnly,
    taskFilters.dateFrom,
    taskFilters.dateTo,
    taskFilters.groupBy,
    taskFilters.sortDirection,
  ]);

  const getPage = (key: string, totalItems: number) => {
    const totalPages = Math.max(1, Math.ceil(totalItems / TASKS_PER_PAGE));
    const current = groupPages[key] ?? 1;
    return {
      page: Math.min(current, totalPages),
      totalPages,
    };
  };

  const setPage = (key: string, nextPage: number) => {
    setGroupPages((prev) => ({ ...prev, [key]: Math.max(1, nextPage) }));
  };

  const peopleMap = useMemo(() => new Map(people.map((p) => [p.id, p])), [people]);
  const projectMap = useMemo(() => new Map(projects.map((p) => [p.id, p])), [projects]);

  const totalLateCount = useMemo(
    () => tasks.filter((t) => isTaskLate(t, today)).length,
    [tasks, today]
  );

  // Apply project, owner/member, late, and From/To date range filters
  const filteredTasks = useMemo(() => {
    return tasks
      .filter((t) => {
        if (taskFilters.projectId !== 'all' && t.projectId !== taskFilters.projectId) {
          return false;
        }
        if (
          taskFilters.ownerId !== 'all' &&
          !isPersonAssignedToTask(t, taskFilters.ownerId)
        ) {
          return false;
        }
        if (taskFilters.lateOnly && !isTaskLate(t, today)) {
          return false;
        }
        const endIso = getTaskEndDate(t);
        if (taskFilters.dateFrom && endIso < taskFilters.dateFrom) {
          return false;
        }
        if (taskFilters.dateTo && t.startDate > taskFilters.dateTo) {
          return false;
        }
        return true;
      })
      .sort((a, b) => {
        const cmp = getTaskEndDate(a).localeCompare(getTaskEndDate(b));
        return taskFilters.sortDirection === 'asc' ? cmp : -cmp;
      });
  }, [tasks, taskFilters, today]);

  const openFilteredCount = filteredTasks.filter((t) => t.status !== 'done').length;
  const lateFilteredCount = filteredTasks.filter((t) => isTaskLate(t, today)).length;

  const hasActiveFilter =
    taskFilters.projectId !== 'all' ||
    taskFilters.ownerId !== 'all' ||
    taskFilters.lateOnly ||
    Boolean(taskFilters.dateFrom) ||
    Boolean(taskFilters.dateTo);

  // Group rows for List View
  const listGroups = useMemo(() => {
    if (taskFilters.groupBy === 'project') {
      return projects
        .map((p) => ({
          id: p.id,
          label: p.name,
          color: p.color,
          items: filteredTasks.filter((t) => t.projectId === p.id),
        }))
        .filter((g) => g.items.length > 0);
    }
    if (taskFilters.groupBy === 'owner') {
      return people
        .map((person) => ({
          id: person.id,
          label: person.name,
          person,
          items: filteredTasks.filter((t) => isPersonAssignedToTask(t, person.id)),
        }))
        .filter((g) => g.items.length > 0);
    }

    return TASK_STATUS_LIST.map((st) => ({
      id: st.id,
      label: st.label,
      status: st.id,
      items: filteredTasks.filter((t) => t.status === st.id),
    })).filter((g) => g.items.length > 0);
  }, [filteredTasks, people, projects, taskFilters.groupBy]);

  // Mini plan sparkline range (-10 days .. +25 days around today)
  const sparkStart = addDays(today, -10);
  const sparkSpan = 36;
  const sparkTodayPct = ((10 + 0.5) / sparkSpan) * 100;

  const renderQuickTransitionButton = (task: Task) => {
    const quickBtn = (
      label: string,
      target: TaskStatus,
      Icon: React.ComponentType<{ className?: string }>,
      bg: string,
      fg: string
    ) => (
      <button
        key={label}
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          setTaskStatus(task.id, target);
        }}
        style={{ backgroundColor: bg, color: fg }}
        className="h-7 px-3 rounded-full inline-flex items-center gap-1 text-[12px] font-bold hover:opacity-90 shrink-0 cursor-pointer"
      >
        <Icon className="w-3 h-3" />
        <span>{label}</span>
      </button>
    );

    switch (task.status) {
      case 'todo':
        return quickBtn('Start', 'in_progress', ArrowRight, 'var(--proj-blue-soft)', 'var(--proj-blue-text)');
      case 'in_progress':
        return quickBtn('Submit', 'approval', ShieldCheck, 'var(--proj-purple-soft)', 'var(--proj-purple-text)');
      case 'approval':
        return (
          <span className="inline-flex items-center gap-1 shrink-0">
            {quickBtn('Revise', 'revision', PencilLine, 'var(--proj-orange-soft)', 'var(--proj-orange-text)')}
            {quickBtn('Approve', 'done', Check, 'var(--success-bg)', 'var(--success-text)')}
          </span>
        );
      case 'revision':
        return quickBtn('Resubmit', 'approval', ShieldCheck, 'var(--proj-purple-soft)', 'var(--proj-purple-text)');
      default:
        return quickBtn('Reopen', 'todo', RotateCcw, 'var(--bg-surface-muted)', 'var(--text-secondary)');
    }
  };

  return (
    <div className="space-y-4">
      {/* Page Header & View Switcher */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="text-[30px] font-extrabold tracking-tight leading-tight">Tasks</h1>
          <p className="text-[13.5px] font-medium mt-1 tabular-nums" style={{ color: 'var(--text-secondary)' }}>
            {openFilteredCount} open of {filteredTasks.length}
            {lateFilteredCount > 0 && (
              <>
                {' · '}
                <span className="font-bold" style={{ color: 'var(--danger-solid)' }}>
                  {lateFilteredCount} late
                </span>
              </>
            )}
          </p>
        </div>

        {/* List / Board Switcher */}
        <div
          data-tour="tasks-view-switcher"
          role="group"
          aria-label="Tasks view mode"
          style={{
            backgroundColor: 'var(--bg-surface)',
            border: '1px solid var(--border-subtle)',
          }}
          className="h-10 p-1 rounded-full inline-flex items-center gap-1 self-start sm:self-auto"
        >
          {(
            [
              { id: 'list', label: 'List', icon: List },
              { id: 'board', label: 'Board', icon: Columns3 },
            ] as const
          ).map((mode) => {
            const Icon = mode.icon;
            const active = taskFilters.viewMode === mode.id;
            return (
              <button
                key={mode.id}
                type="button"
                onClick={() =>
                  setTaskFilters((prev) => ({ ...prev, viewMode: mode.id }))
                }
                style={
                  active
                    ? {
                        backgroundColor: 'var(--bg-pill-active)',
                        color: 'var(--text-pill-active)',
                      }
                    : { color: 'var(--text-secondary)' }
                }
                className="h-8 px-3.5 rounded-full inline-flex items-center gap-1.5 text-[12.5px] font-bold transition-colors cursor-pointer"
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{mode.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Multi-Filter Toolbar */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3">
        {/* Project Filter Pills */}
        <div
          ref={clientFilterIndicator.containerRef}
          data-tour="tasks-client-filters"
          className="relative flex flex-wrap items-center gap-1.5"
        >
          <SlidingPill rect={clientFilterIndicator.rect} ready={clientFilterIndicator.ready} />
          <button
            type="button"
            data-sliding-active={taskFilters.projectId === 'all' ? 'true' : undefined}
            onClick={() =>
              setTaskFilters((prev) => ({ ...prev, projectId: 'all' }))
            }
            style={
              taskFilters.projectId === 'all'
                ? {
                    backgroundColor: 'transparent',
                    border: '1px solid transparent',
                    color: 'var(--text-pill-active)',
                  }
                : {
                    backgroundColor: 'var(--bg-surface)',
                    border: '1px solid var(--border-subtle)',
                    color: 'var(--text-primary)',
                  }
            }
            className="relative z-10 h-8 px-3.5 rounded-full text-[12.5px] font-bold transition-colors cursor-pointer"
          >
            All clients
          </button>

          {projects.map((p) => {
            const active = taskFilters.projectId === p.id;
            return (
              <button
                key={p.id}
                type="button"
                data-sliding-active={active ? 'true' : undefined}
                title={p.name}
                onClick={() =>
                  setTaskFilters((prev) => ({
                    ...prev,
                    projectId: active ? 'all' : p.id,
                  }))
                }
                style={
                  active
                    ? {
                        backgroundColor: 'transparent',
                        border: '1px solid transparent',
                        color: 'var(--text-pill-active)',
                      }
                    : {
                        backgroundColor: 'var(--bg-surface)',
                        border: '1px solid var(--border-subtle)',
                        color: 'var(--text-primary)',
                      }
                }
                className="relative z-10 h-8 px-3.5 rounded-full inline-flex items-center gap-2 text-[12.5px] font-bold transition-colors cursor-pointer"
              >
                <ProjectDot color={p.color} size={8} />
                <span>{p.client}</span>
              </button>
            );
          })}
        </div>

        {/* Right Filter Controls */}
        <div data-tour="tasks-advanced-filters" className="flex flex-wrap items-center gap-2">
          {/* From / To Date Range Filter */}
          <div
            style={{
              backgroundColor: 'var(--bg-surface)',
              border:
                taskFilters.dateFrom || taskFilters.dateTo
                  ? '1.5px solid #639EFF'
                  : '1px solid var(--border-subtle)',
            }}
            className="h-8 px-3 rounded-full inline-flex items-center gap-1.5 text-[12px] font-bold tabular-nums"
          >
            <Calendar className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--text-secondary)' }} />
            <span style={{ color: 'var(--text-secondary)' }}>From</span>
            <input
              type="date"
              aria-label="Filter tasks from date"
              value={taskFilters.dateFrom}
              onChange={(e) =>
                setTaskFilters((prev) => ({ ...prev, dateFrom: e.target.value }))
              }
              className="bg-transparent outline-none text-[12px] font-bold cursor-pointer"
            />
            <span style={{ color: 'var(--text-muted)' }}>→</span>
            <span style={{ color: 'var(--text-secondary)' }}>To</span>
            <input
              type="date"
              aria-label="Filter tasks to date"
              min={taskFilters.dateFrom || undefined}
              value={taskFilters.dateTo}
              onChange={(e) =>
                setTaskFilters((prev) => ({ ...prev, dateTo: e.target.value }))
              }
              className="bg-transparent outline-none text-[12px] font-bold cursor-pointer"
            />
            {(taskFilters.dateFrom || taskFilters.dateTo) && (
              <button
                type="button"
                onClick={() =>
                  setTaskFilters((prev) => ({ ...prev, dateFrom: '', dateTo: '' }))
                }
                aria-label="Clear task date filter"
                title="Clear date filter"
                className="w-4.5 h-4.5 rounded-full inline-flex items-center justify-center hover:bg-[var(--bg-surface-subtle)] cursor-pointer"
                style={{ color: 'var(--text-secondary)' }}
              >
                <X className="w-3 h-3" />
              </button>
            )}
          </div>

          {/* Owner / Member Select */}
          <div className="relative inline-flex items-center">
            <Users
              className="w-3.5 h-3.5 absolute left-3 pointer-events-none"
              style={{ color: 'var(--text-secondary)' }}
            />
            <select
              aria-label="Filter by task owner"
              value={taskFilters.ownerId}
              onChange={(e) =>
                setTaskFilters((prev) => ({ ...prev, ownerId: e.target.value }))
              }
              style={{
                backgroundColor: 'var(--bg-surface)',
                border: '1px solid var(--border-subtle)',
                color: 'var(--text-primary)',
              }}
              className="h-8 pl-8 pr-7 rounded-full text-[12.5px] font-bold outline-none cursor-pointer"
            >
              <option value="all">Everyone</option>
              {people.map((person) => (
                <option key={person.id} value={person.id}>
                  {person.name}
                </option>
              ))}
            </select>
          </div>

          {/* Late Only Pill */}
          <button
            type="button"
            onClick={() =>
              setTaskFilters((prev) => ({ ...prev, lateOnly: !prev.lateOnly }))
            }
            style={
              taskFilters.lateOnly
                ? {
                    backgroundColor: 'var(--danger-bg)',
                    color: 'var(--danger-text)',
                    border: '1px solid var(--danger-solid)',
                  }
                : {
                    backgroundColor: 'var(--bg-surface)',
                    border: '1px solid var(--border-subtle)',
                    color: 'var(--text-primary)',
                  }
            }
            className="h-8 px-3.5 rounded-full inline-flex items-center gap-1.5 text-[12.5px] font-bold tabular-nums cursor-pointer"
          >
            <AlertTriangle className="w-3.5 h-3.5" />
            <span>Late only · {totalLateCount}</span>
          </button>

          {/* Group By (List View only) */}
          {taskFilters.viewMode === 'list' && (
            <select
              aria-label="Group tasks by"
              value={taskFilters.groupBy}
              onChange={(e) =>
                setTaskFilters((prev) => ({
                  ...prev,
                  groupBy: e.target.value as 'status' | 'project' | 'owner',
                }))
              }
              style={{
                backgroundColor: 'var(--bg-surface)',
                border: '1px solid var(--border-subtle)',
                color: 'var(--text-primary)',
              }}
              className="h-8 px-3 rounded-full text-[12.5px] font-bold outline-none cursor-pointer"
            >
              <option value="status">Group: Status</option>
              <option value="project">Group: Project</option>
              <option value="owner">Group: Owner</option>
            </select>
          )}

          {hasActiveFilter && (
            <button
              type="button"
              onClick={() =>
                setTaskFilters((prev) => ({
                  ...prev,
                  projectId: 'all',
                  ownerId: 'all',
                  lateOnly: false,
                  dateFrom: '',
                  dateTo: '',
                }))
              }
              style={{ color: 'var(--text-secondary)' }}
              className="h-8 px-2.5 rounded-full inline-flex items-center gap-1 text-[12px] font-bold hover:text-[var(--text-primary)] cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
              <span>Clear filters</span>
            </button>
          )}
        </div>
      </div>

      {/* Bulk Selection Action Bar */}
      {selectedTaskIds.length > 0 && (
        <div
          style={{
            backgroundColor: 'var(--bg-surface)',
            border: '1.5px solid var(--danger-solid)',
            boxShadow: 'var(--shadow-card)',
          }}
          className="px-4 py-2.5 rounded-2xl flex flex-wrap items-center justify-between gap-3"
        >
          <div className="flex items-center gap-3 text-[13px] font-extrabold">
            <span>{selectedTaskIds.length} task dipilih</span>
            {selectedTaskIds.length < filteredTasks.length && (
              <button
                type="button"
                onClick={() => setSelectedTaskIds(filteredTasks.map((t) => t.id))}
                className="text-[12px] font-bold underline cursor-pointer"
                style={{ color: 'var(--text-secondary)' }}
              >
                Pilih semua ({filteredTasks.length})
              </button>
            )}
            <button
              type="button"
              onClick={() => setSelectedTaskIds([])}
              className="text-[12px] font-bold hover:underline cursor-pointer"
              style={{ color: 'var(--text-muted)' }}
            >
              Batal pilih
            </button>
          </div>

          <button
            type="button"
            onClick={async () => {
              const count = selectedTaskIds.length;
              const ok = await requestConfirm({
                title: `Hapus ${count} task terpilih?`,
                message: `Sebanyak ${count} task yang dipilih akan dihapus secara permanen dari proyek terkait.`,
                confirmLabel: `Hapus ${count} task`,
                tone: 'danger',
              });
              if (ok) {
                deleteTasks(selectedTaskIds);
                setSelectedTaskIds([]);
              }
            }}
            style={{
              backgroundColor: 'var(--danger-solid)',
              color: '#FFFFFF',
            }}
            className="h-9 px-4 rounded-full inline-flex items-center gap-1.5 text-[12.5px] font-extrabold hover:opacity-90 cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Delete selected ({selectedTaskIds.length})</span>
          </button>
        </div>
      )}

      {/* VIEW 1: GROUPED & SORTABLE TASK LIST */}
      {taskFilters.viewMode === 'list' ? (
        <section
          data-tour="tasks-content"
          style={{
            backgroundColor: 'var(--bg-surface)',
            border: '1px solid var(--border-subtle)',
            boxShadow: 'var(--shadow-card)',
          }}
          className="rounded-[24px] p-4 sm:p-5"
        >
          <div
            tabIndex={0}
            role="region"
            aria-label="Tasks table"
            className="overflow-x-auto outline-none"
          >
            <table className="w-full min-w-[760px] border-collapse text-left">
              <caption className="sr-only">Workspace tasks grouped and sorted by due date</caption>
              <thead>
                <tr
                  className="border-b text-[12px] font-bold"
                  style={{
                    borderColor: 'var(--border-subtle)',
                    color: 'var(--text-secondary)',
                  }}
                >
                  <th scope="col" className="pb-3 pl-2 font-bold w-[36%]">
                    <div className="inline-flex items-center gap-2.5">
                      <input
                        type="checkbox"
                        aria-label="Select all visible tasks"
                        checked={
                          filteredTasks.length > 0 &&
                          filteredTasks.every((t) => selectedSet.has(t.id))
                        }
                        onChange={(e) => {
                          if (e.target.checked) {
                            setSelectedTaskIds(filteredTasks.map((t) => t.id));
                          } else {
                            setSelectedTaskIds([]);
                          }
                        }}
                        className="w-4 h-4 accent-[#E24A4A] rounded cursor-pointer"
                      />
                      <span>Task</span>
                    </div>
                  </th>
                  <th scope="col" className="pb-3 font-bold w-[17%]">
                    Assignees
                  </th>
                  <th scope="col" className="pb-3 font-bold w-[20%]">
                    <div className="inline-flex items-center gap-1">
                      <span>Plan</span>
                      <NavTooltip
                        inline
                        title="Mini Timeline (Plan)"
                        description="Garis hitam = Hari ini. Kiri garis = lewat / terlambat (merah). Kanan garis = akan datang."
                      >
                        <span
                          tabIndex={0}
                          aria-label="Info Plan"
                          className="inline-flex items-center justify-center opacity-60 hover:opacity-100 cursor-help"
                        >
                          <HelpCircle className="w-3.5 h-3.5" />
                        </span>
                      </NavTooltip>
                    </div>
                  </th>
                  <th
                    scope="col"
                    aria-sort={
                      taskFilters.sortDirection === 'asc'
                        ? 'ascending'
                        : 'descending'
                    }
                    className="pb-3 font-bold w-[14%]"
                  >
                    <button
                      type="button"
                      aria-description="Sortable"
                      onClick={() =>
                        setTaskFilters((prev) => ({
                          ...prev,
                          sortDirection:
                            prev.sortDirection === 'asc' ? 'desc' : 'asc',
                        }))
                      }
                      className="inline-flex items-center gap-1 font-bold hover:text-[var(--text-primary)] cursor-pointer"
                    >
                      <span>Due</span>
                      <ArrowUp
                        aria-hidden="true"
                        className={`w-3.5 h-3.5 transition-transform ${
                          taskFilters.sortDirection === 'desc' ? 'rotate-180' : ''
                        }`}
                      />
                    </button>
                  </th>
                  <th scope="col" className="pb-3 font-bold w-[10%]">
                    Effort
                  </th>
                  <th scope="col" className="pb-3 pr-2 text-right font-bold w-[110px]">
                    <span className="sr-only">Quick status</span>
                  </th>
                </tr>
              </thead>

              {listGroups.length === 0 ? (
                <tbody>
                  <tr>
                    <td
                      colSpan={6}
                      className="py-12 text-center text-[13.5px] font-medium"
                      style={{ color: 'var(--text-muted)' }}
                    >
                      No tasks match your active filters.
                    </td>
                  </tr>
                </tbody>
              ) : (
                listGroups.map((group) => {
                  const { page, totalPages } = getPage(`list-${group.id}`, group.items.length);
                  const startIdx = (page - 1) * TASKS_PER_PAGE;
                  const pagedItems = group.items.slice(startIdx, startIdx + TASKS_PER_PAGE);

                  return (
                  <tbody key={group.id}>
                    {/* Group Header Row */}
                    <tr>
                      <td colSpan={6} className="pt-4 pb-2 pl-2">
                        <div className="inline-flex items-center gap-2 text-[13px] font-extrabold">
                          {'color' in group && group.color ? (
                            <ProjectDot color={group.color} size={9} />
                          ) : 'person' in group && group.person ? (
                            <Avatar person={group.person} size="xs" />
                          ) : 'status' in group ? (
                            <StatusGlyph status={group.status} />
                          ) : null}
                          <span>{group.label}</span>
                          <span
                            className="px-2 py-0.5 rounded-full text-[11px] font-bold tabular-nums"
                            style={{
                              backgroundColor: 'var(--bg-surface-subtle)',
                              color: 'var(--text-secondary)',
                            }}
                          >
                            {group.items.length}
                          </span>
                        </div>
                      </td>
                    </tr>

                    {/* Tasks in Group (Paginated max 10) */}
                    {pagedItems.map((task) => {
                      const proj = projectMap.get(task.projectId) ?? projects[0];
                      const pVars = getProjectColorVars(proj.color);
                      const owner = peopleMap.get(task.ownerId) ?? people[0];
                      const participants = getTaskParticipantIds(task)
                        .map((id) => peopleMap.get(id))
                        .filter((p): p is NonNullable<typeof p> => Boolean(p));
                      const endIso = getTaskEndDate(task);
                      const due = formatRelativeDueBadge(endIso, today);
                      const isDone = task.status === 'done';
                      const doneChecks = task.checklist.filter((c) => c.done).length;

                      // Sparkline coordinates
                      const sOff = diffDays(sparkStart, task.startDate);
                      const clampedLeft = Math.max(0, Math.min(88, (sOff / sparkSpan) * 100));
                      const clampedWidth = Math.max(
                        8,
                        Math.min(100 - clampedLeft, (task.durationDays / sparkSpan) * 100)
                      );

                      return (
                        <tr
                          key={task.id}
                          onClick={() => openTaskPanel(task.id)}
                          className="group border-b last:border-b-0 transition-colors hover:bg-[var(--bg-surface-subtle)] cursor-pointer"
                          style={{ borderColor: 'var(--border-subtle)' }}
                        >
                          {/* Task column */}
                          <td className="py-3 pl-2 pr-3">
                            <div className="flex items-start gap-2.5">
                              <input
                                type="checkbox"
                                aria-label={`Select ${task.title}`}
                                checked={selectedSet.has(task.id)}
                                onClick={(e) => e.stopPropagation()}
                                onChange={() => toggleSelectTask(task.id)}
                                className="mt-1 w-4 h-4 accent-[#E24A4A] rounded shrink-0 cursor-pointer"
                              />

                              <div className="min-w-0">
                                <div className="flex items-center gap-2 flex-wrap">
                                  <span
                                    className={`text-[14px] font-extrabold ${
                                      isDone ? 'line-through opacity-60' : ''
                                    }`}
                                  >
                                    {task.title}
                                  </span>
                                  <PriorityBadge priority={task.priority} />
                                </div>
                                <div
                                  className="flex items-center gap-2.5 text-[12px] font-medium mt-0.5 tabular-nums"
                                  style={{ color: 'var(--text-secondary)' }}
                                >
                                  <span className="inline-flex items-center gap-1.5">
                                    <ProjectDot color={proj.color} size={7} />
                                    <span>{proj.name}</span>
                                  </span>
                                  {task.checklist.length > 0 && (
                                    <span className="inline-flex items-center gap-1">
                                      <CheckSquare className="w-3 h-3" />
                                      {doneChecks}/{task.checklist.length}
                                    </span>
                                  )}
                                  {task.comments.length > 0 && (
                                    <span className="inline-flex items-center gap-1">
                                      <MessageSquare className="w-3 h-3" />
                                      {task.comments.length}
                                    </span>
                                  )}
                                </div>
                              </div>
                            </div>
                          </td>

                          {/* Assignees column */}
                          <td className="py-3 pr-3">
                            <span className="inline-flex items-center gap-2">
                              <AvatarStack
                                people={participants.length > 0 ? participants : [owner]}
                                size="sm"
                                max={4}
                              />
                              <span className="text-[13px] font-bold truncate">
                                {owner.firstName}
                                {participants.length > 1
                                  ? ` +${participants.length - 1}`
                                  : ''}
                              </span>
                            </span>
                          </td>

                          {/* Plan Sparkline column */}
                          <td className="py-3 pr-4">
                            <NavTooltip
                              title={
                                isDone
                                  ? 'Selesai (Done)'
                                  : due.isLate
                                    ? 'Lewat jadwal (kiri garis Hari Ini)'
                                    : task.startDate === today
                                      ? 'Berlangsung hari ini (tepat di garis)'
                                      : 'Akan datang (kanan garis Hari Ini)'
                              }
                              description={`${formatShortDate(task.startDate)}${endIso !== task.startDate ? ` – ${formatShortDate(endIso)}` : ''} · Garis hitam = Hari Ini`}
                            >
                              <div
                                className="relative h-2 w-full max-w-[140px] rounded-full cursor-help"
                                style={{ backgroundColor: 'var(--bg-surface-muted)' }}
                              >
                                <span
                                  aria-hidden="true"
                                  style={{
                                    left: `${sparkTodayPct}%`,
                                    backgroundColor: 'var(--timeline-today-line)',
                                  }}
                                  className="absolute -top-1.5 -bottom-1.5 w-[1.5px] z-10"
                                />
                                <span
                                  style={{
                                    left: `${clampedLeft}%`,
                                    width: `${clampedWidth}%`,
                                    backgroundColor:
                                      due.isLate && !isDone
                                        ? 'var(--danger-solid)'
                                        : pVars.solid,
                                  }}
                                  className="absolute top-0 bottom-0 rounded-full"
                                />
                              </div>
                            </NavTooltip>
                          </td>

                          {/* Due column */}
                          <td className="py-3 pr-3 tabular-nums">
                            {isDone ? (
                              <span className="text-[12.5px] font-medium" style={{ color: 'var(--text-secondary)' }}>
                                Done · {formatShortDate(task.completedAt ?? endIso)}
                              </span>
                            ) : due.isLate ? (
                              <time
                                dateTime={endIso}
                                className="inline-flex items-center gap-1 text-[12.5px] font-extrabold"
                                style={{ color: 'var(--danger-solid)' }}
                              >
                                <AlertTriangle className="w-3.5 h-3.5" />
                                <span>{due.label}</span>
                              </time>
                            ) : (
                              <time
                                dateTime={endIso}
                                className="text-[12.5px] font-semibold"
                                style={{ color: 'var(--text-secondary)' }}
                              >
                                {due.label}
                              </time>
                            )}
                          </td>

                          {/* Effort column */}
                          <td
                            className="py-3 pr-3 text-[12.5px] font-semibold tabular-nums"
                            style={{ color: 'var(--text-secondary)' }}
                          >
                            {formatEffortDuration(getTaskEffortHours(task))}
                          </td>

                          {/* Action column */}
                          <td className="py-3 pr-2 text-right">
                            {renderQuickTransitionButton(task)}
                          </td>
                        </tr>
                      );
                    })}

                    {/* Per-Status Pagination Row */}
                    {totalPages > 1 && (
                      <tr>
                        <td colSpan={6} className="pt-2 pb-3 px-2">
                          <div className="flex items-center justify-between gap-2 text-[12px] font-semibold tabular-nums">
                            <span style={{ color: 'var(--text-secondary)' }}>
                              Showing {startIdx + 1}–{Math.min(startIdx + TASKS_PER_PAGE, group.items.length)} of {group.items.length}
                            </span>
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                disabled={page <= 1}
                                onClick={() => setPage(`list-${group.id}`, page - 1)}
                                style={{
                                  backgroundColor: 'var(--bg-surface-subtle)',
                                  border: '1px solid var(--border-subtle)',
                                }}
                                className="h-7 px-2.5 rounded-full inline-flex items-center gap-1 font-bold disabled:opacity-40 cursor-pointer disabled:cursor-default"
                              >
                                <ChevronLeft className="w-3.5 h-3.5" />
                                <span>Prev</span>
                              </button>
                              <span className="px-2 font-bold">
                                {page} / {totalPages}
                              </span>
                              <button
                                type="button"
                                disabled={page >= totalPages}
                                onClick={() => setPage(`list-${group.id}`, page + 1)}
                                style={{
                                  backgroundColor: 'var(--bg-surface-subtle)',
                                  border: '1px solid var(--border-subtle)',
                                }}
                                className="h-7 px-2.5 rounded-full inline-flex items-center gap-1 font-bold disabled:opacity-40 cursor-pointer disabled:cursor-default"
                              >
                                <span>Next</span>
                                <ChevronRight className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        </td>
                      </tr>
                    )}
                  </tbody>
                  );
                })
              )}
            </table>
          </div>
        </section>
      ) : (
        /* VIEW 2: 5-COLUMN KANBAN BOARD (To do's, In progress, Approval, Revision, Done) */
        <div
          data-tour="tasks-content"
          tabIndex={0}
          role="region"
          aria-label="Task board"
          className="flex gap-4 items-start overflow-x-auto pb-3 outline-none"
        >
          {TASK_STATUS_LIST.map((col) => {
            const colTasks = filteredTasks.filter((t) => t.status === col.id);
            const { page: colPage, totalPages: colTotalPages } = getPage(
              `board-${col.id}`,
              colTasks.length
            );
            const colStartIdx = (colPage - 1) * TASKS_PER_PAGE;
            const pagedColTasks = colTasks.slice(
              colStartIdx,
              colStartIdx + TASKS_PER_PAGE
            );
            const isDropActive = dropTargetCol === col.id;

            return (
              <section
                key={col.id}
                onDragOver={(e: React.DragEvent) => {
                  e.preventDefault();
                  setDropTargetCol(col.id);
                }}
                onDragLeave={() => setDropTargetCol(null)}
                onDrop={(e: React.DragEvent) => {
                  e.preventDefault();
                  setDropTargetCol(null);
                  if (draggedTaskId) {
                    setTaskStatus(draggedTaskId, col.id);
                    setDraggedTaskId(null);
                  }
                }}
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  border: isDropActive
                    ? '1.5px dashed var(--text-primary)'
                    : '1px solid var(--border-subtle)',
                  boxShadow: 'var(--shadow-card)',
                }}
                className="w-[308px] shrink-0 p-4 rounded-[24px] space-y-3 transition-colors"
              >
                {/* Column Header */}
                <div className="flex items-center justify-between px-1">
                  <div className="flex items-center gap-2 text-[14.5px] font-extrabold">
                    <StatusGlyph status={col.id} />
                    <span>{col.label}</span>
                    <span
                      className="px-2 py-0.5 rounded-full text-[11.5px] font-bold tabular-nums"
                      style={{
                        backgroundColor: 'var(--bg-surface-subtle)',
                        color: 'var(--text-secondary)',
                      }}
                    >
                      {colTasks.length}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      openNewTaskModal({
                        projectId:
                          taskFilters.projectId !== 'all'
                            ? taskFilters.projectId
                            : undefined,
                        status: col.id,
                      })
                    }
                    aria-label={`Add ${col.label} task`}
                    className="w-7 h-7 rounded-full inline-flex items-center justify-center hover:bg-[var(--bg-surface-subtle)] cursor-pointer"
                    style={{ color: 'var(--text-secondary)' }}
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>

                {/* Cards */}
                {colTasks.length === 0 ? (
                  <div
                    className="py-10 rounded-2xl text-center text-[13px] font-medium"
                    style={{
                      backgroundColor: 'var(--bg-surface-subtle)',
                      color: 'var(--text-muted)',
                    }}
                  >
                    Nothing here
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {pagedColTasks.map((task) => {
                      const proj = projectMap.get(task.projectId) ?? projects[0];
                      const pVars = getProjectColorVars(proj.color);
                      const owner = peopleMap.get(task.ownerId) ?? people[0];
                      const boardParticipants = getTaskParticipantIds(task)
                        .map((id) => peopleMap.get(id))
                        .filter((p): p is NonNullable<typeof p> => Boolean(p));
                      const endIso = getTaskEndDate(task);
                      const due = formatRelativeDueBadge(endIso, today);
                      const isDone = task.status === 'done';
                      const doneChecks = task.checklist.filter((c) => c.done).length;
                      const checkRatio =
                        task.checklist.length > 0
                          ? (doneChecks / task.checklist.length) * 100
                          : 0;

                      return (
                        <article
                          key={task.id}
                          draggable
                          onDragStart={() => setDraggedTaskId(task.id)}
                          onDragEnd={() => {
                            setDraggedTaskId(null);
                            setDropTargetCol(null);
                          }}
                          onClick={() => openTaskPanel(task.id)}
                          style={{
                            backgroundColor: 'var(--bg-surface-subtle)',
                            border: '1px solid var(--border-subtle)',
                          }}
                          className="p-4 rounded-[18px] space-y-3 transition-transform hover:-translate-y-0.5 cursor-pointer"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span
                              className="inline-flex items-center gap-2 text-[12px] font-semibold truncate"
                              style={{ color: 'var(--text-secondary)' }}
                            >
                              <ProjectDot color={proj.color} size={8} />
                              <span className="truncate">{proj.name}</span>
                            </span>
                            <PriorityBadge priority={task.priority} />
                          </div>

                          <h3
                            className={`text-[16px] font-extrabold leading-snug ${
                              isDone ? 'line-through opacity-65' : ''
                            }`}
                          >
                            {task.title}
                          </h3>

                          {/* Checklist & Comment Strip */}
                          {(task.checklist.length > 0 || task.comments.length > 0) && (
                            <div
                              className="flex items-center justify-between gap-2 text-[12px] font-semibold tabular-nums"
                              style={{ color: 'var(--text-secondary)' }}
                            >
                              {task.checklist.length > 0 ? (
                                <span className="inline-flex items-center gap-2">
                                  <span className="inline-flex items-center gap-1">
                                    <CheckSquare className="w-3.5 h-3.5" />
                                    <span>
                                      {doneChecks}/{task.checklist.length}
                                    </span>
                                  </span>
                                  <span
                                    className="w-10 h-1 rounded-full overflow-hidden"
                                    style={{ backgroundColor: 'var(--bg-surface-muted)' }}
                                  >
                                    <span
                                      style={{
                                        width: `${checkRatio}%`,
                                        backgroundColor: pVars.solid,
                                      }}
                                      className="block h-full rounded-full"
                                    />
                                  </span>
                                </span>
                              ) : (
                                <span />
                              )}

                              {task.comments.length > 0 && (
                                <span className="inline-flex items-center gap-1">
                                  <MessageSquare className="w-3.5 h-3.5" />
                                  <span>{task.comments.length}</span>
                                </span>
                              )}
                            </div>
                          )}

                          {/* Bottom Row: Assignees + Due + Quick Action */}
                          <div className="pt-1 flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2 min-w-0 tabular-nums">
                              <AvatarStack
                                people={
                                  boardParticipants.length > 0
                                    ? boardParticipants
                                    : [owner]
                                }
                                size="sm"
                                max={4}
                              />
                              {isDone ? (
                                <span
                                  className="text-[12px] font-medium truncate"
                                  style={{ color: 'var(--text-secondary)' }}
                                >
                                  Done · {formatShortDate(task.completedAt ?? endIso)}
                                </span>
                              ) : due.isLate ? (
                                <span
                                  className="inline-flex items-center gap-1 text-[12px] font-extrabold truncate"
                                  style={{ color: 'var(--danger-solid)' }}
                                >
                                  <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                                  <span>{due.label}</span>
                                </span>
                              ) : (
                                <span
                                  className="text-[12px] font-medium truncate"
                                  style={{ color: 'var(--text-secondary)' }}
                                >
                                  {due.label}
                                </span>
                              )}
                            </div>

                            {renderQuickTransitionButton(task)}
                          </div>
                        </article>
                      );
                    })}

                    {/* Per-Column Board Pagination */}
                    {colTotalPages > 1 && (
                      <div
                        className="pt-2 flex items-center justify-between gap-2 text-[11.5px] font-bold tabular-nums"
                        style={{ color: 'var(--text-secondary)' }}
                      >
                        <span>
                          {colStartIdx + 1}–{Math.min(colStartIdx + TASKS_PER_PAGE, colTasks.length)} of {colTasks.length}
                        </span>
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            disabled={colPage <= 1}
                            onClick={() => setPage(`board-${col.id}`, colPage - 1)}
                            aria-label={`Previous page in ${col.label}`}
                            style={{
                              backgroundColor: 'var(--bg-surface-subtle)',
                              border: '1px solid var(--border-subtle)',
                            }}
                            className="w-7 h-7 rounded-full inline-flex items-center justify-center disabled:opacity-40 cursor-pointer disabled:cursor-default"
                          >
                            <ChevronLeft className="w-3.5 h-3.5" />
                          </button>
                          <span className="px-1.5" style={{ color: 'var(--text-primary)' }}>
                            {colPage}/{colTotalPages}
                          </span>
                          <button
                            type="button"
                            disabled={colPage >= colTotalPages}
                            onClick={() => setPage(`board-${col.id}`, colPage + 1)}
                            aria-label={`Next page in ${col.label}`}
                            style={{
                              backgroundColor: 'var(--bg-surface-subtle)',
                              border: '1px solid var(--border-subtle)',
                            }}
                            className="w-7 h-7 rounded-full inline-flex items-center justify-center disabled:opacity-40 cursor-pointer disabled:cursor-default"
                          >
                            <ChevronRight className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
