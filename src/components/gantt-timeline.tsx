import { useMemo, useState } from 'react';
import { Calendar, Clock, Plus, X } from 'lucide-react';
import {
  formatEffortDuration,
  getProjectColorVars,
  getProjectStats,
  getTaskEffortHours,
  getTaskEndDate,
  getTaskParticipantIds,
} from '../lib/capacity';
import {
  diffDays,
  formatDateRange,
  formatDayNameDate,
  formatShortDate,
  getCalendarDays,
  getDayNumber,
  getDayOfWeek,
  isWeekend,
} from '../lib/dates';
import { isActiveStatus, TASK_STATUS_META } from '../lib/status';
import { useStore } from '../lib/store';
import type { Project, Task } from '../lib/types';
import {
  AvatarStack,
  ClientBadge,
  ModalDialog,
  PriorityBadge,
  ProjectDot,
} from './shared';

interface DayGroupModalState {
  projectId: string;
  dateIso: string;
}

export function GanttTimeline({
  projectsToRender,
  tasksToRender,
  windowStartIso,
  totalDays,
  singleProjectMode = false,
}: {
  projectsToRender: Project[];
  tasksToRender: Task[];
  windowStartIso: string;
  totalDays: number;
  singleProjectMode?: boolean;
}) {
  const {
    today,
    people,
    tasks: allTasks,
    navigate,
    openTaskPanel,
    openNewTaskModal,
  } = useStore();

  const [dayModal, setDayModal] = useState<DayGroupModalState | null>(null);

  const days = useMemo(
    () => getCalendarDays(windowStartIso, totalDays),
    [windowStartIso, totalDays]
  );

  const peopleMap = useMemo(() => new Map(people.map((p) => [p.id, p])), [people]);

  // Adaptive axis marker labels so dates never overlap even on multi-month / 1-year plans
  const weekMarkers = useMemo(() => {
    const markers: { index: number; label: string }[] = [];

    if (totalDays > 120) {
      let prevMonthKey = '';
      days.forEach((iso, idx) => {
        const monthKey = iso.slice(0, 7);
        if (idx === 0 || monthKey !== prevMonthKey) {
          const [y, m] = iso.split('-').map(Number);
          const monthNames = [
            'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
            'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
          ];
          const shortMonth = monthNames[(m || 1) - 1];
          const label =
            idx === 0 || m === 1 ? `${shortMonth} '${String(y).slice(-2)}` : shortMonth;
          if (markers.length === 0 || idx - markers[markers.length - 1].index >= 14) {
            markers.push({ index: idx, label });
          }
          prevMonthKey = monthKey;
        }
      });
      return markers;
    }

    const minGapDays = totalDays > 65 ? 14 : 7;
    days.forEach((iso, idx) => {
      const isStart = idx === 0;
      const isMon = getDayOfWeek(iso) === 1;
      if (isStart || isMon) {
        if (markers.length === 0 || idx - markers[markers.length - 1].index >= minGapDays) {
          markers.push({ index: idx, label: formatShortDate(iso) });
        }
      }
    });
    return markers;
  }, [days, totalDays]);

  const todayIndex = diffDays(windowStartIso, today);
  const showTodayLine = todayIndex >= 0 && todayIndex < totalDays;
  const todayLeftPct = ((todayIndex + 0.5) / totalDays) * 100;

  const minTrackWidth =
    totalDays > 120
      ? Math.max(920, Math.min(2400, totalDays * 4))
      : totalDays > 21
        ? 820
        : 560;

  // Modal data for clicked project + day
  const modalData = useMemo(() => {
    if (!dayModal) return null;
    const project = projectsToRender.find((p) => p.id === dayModal.projectId);
    if (!project) return null;
    const dayTasks = tasksToRender
      .filter(
        (t) =>
          t.projectId === project.id &&
          t.startDate <= dayModal.dateIso &&
          getTaskEndDate(t) >= dayModal.dateIso
      )
      .sort((a, b) => a.title.localeCompare(b.title));
    return { project, dateIso: dayModal.dateIso, tasks: dayTasks };
  }, [dayModal, projectsToRender, tasksToRender]);

  return (
    <>
      <div
        tabIndex={0}
        role="region"
        aria-label="Interactive project timeline"
        className="overflow-x-auto pb-2 outline-none"
      >
        <div style={{ minWidth: singleProjectMode ? minTrackWidth : minTrackWidth + 214 }}>
          {/* Calendar Axis Header */}
          <div
            className="flex items-end pb-2.5 border-b"
            style={{ borderColor: 'var(--border-subtle)' }}
          >
            {!singleProjectMode && (
              <div
                className="w-[196px] sm:w-[214px] shrink-0 sticky left-0 z-20 pr-3 text-[12px] font-bold"
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  color: 'var(--text-secondary)',
                }}
              >
                Project
              </div>
            )}

            <div className="relative flex-1 min-w-0">
              {/* Week / Month Start Labels */}
              <div className="relative h-5 mb-1">
                {weekMarkers.map((wm) => (
                  <span
                    key={wm.index}
                    style={{
                      left: `${(wm.index / totalDays) * 100}%`,
                      color: 'var(--text-primary)',
                    }}
                    className="absolute top-0 text-[11.5px] font-extrabold whitespace-nowrap tabular-nums"
                  >
                    {wm.label}
                  </span>
                ))}
              </div>

              {/* Individual Day Numbers */}
              {!singleProjectMode && totalDays <= 65 && (
                <div
                  className="grid"
                  style={{ gridTemplateColumns: `repeat(${totalDays}, minmax(0, 1fr))` }}
                >
                  {days.map((iso) => {
                    const isToday = iso === today;
                    const wknd = isWeekend(iso);
                    return (
                      <div key={iso} className="flex items-center justify-center h-6">
                        <span
                          style={
                            isToday
                              ? {
                                  backgroundColor: 'var(--timeline-today-pill-bg)',
                                  color: 'var(--timeline-today-pill-text)',
                                }
                              : {
                                  color: wknd ? 'var(--text-muted)' : 'var(--text-secondary)',
                                }
                          }
                          className={`inline-flex items-center justify-center text-[11px] tabular-nums ${
                            isToday
                              ? 'min-w-[22px] h-[22px] px-1 rounded-full font-extrabold'
                              : 'font-semibold'
                          }`}
                        >
                          {getDayNumber(iso)}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Compact Grouped Project Rows */}
          <div className="relative pt-2.5 space-y-4">
            {projectsToRender.map((project) => {
              const pStats = getProjectStats(project, allTasks, today);
              const pVars = getProjectColorVars(project.color);
              const projectTasks = tasksToRender.filter((t) => t.projectId === project.id);

              // Group tasks by each day in the visible window
              const dayTaskCounts = days.map((iso) => {
                const matching = projectTasks.filter(
                  (t) => t.startDate <= iso && getTaskEndDate(t) >= iso
                );
                return { iso, tasks: matching };
              });

              // Project summary bar coordinates
              const pStartOffset = diffDays(windowStartIso, project.startDate);
              const pEndOffset = diffDays(windowStartIso, project.shipDate);
              const pVisibleStart = Math.max(0, pStartOffset);
              const pVisibleEnd = Math.min(totalDays - 1, pEndOffset);
              const hasVisibleProjectSpan = pVisibleEnd >= 0 && pVisibleStart < totalDays;
              const pLeftPct = (pVisibleStart / totalDays) * 100;
              const pWidthPct = Math.max(
                100 / totalDays,
                ((pVisibleEnd - pVisibleStart + 1) / totalDays) * 100
              );
              const showShipDiamond = pEndOffset >= 0 && pEndOffset < totalDays;

              return (
                <div
                  key={project.id}
                  className="space-y-1.5 pb-2 border-b last:border-b-0"
                  style={{ borderColor: 'var(--border-subtle)' }}
                >
                  {/* Row 1: Project Header & Span Summary */}
                  {!singleProjectMode && (
                    <div className="flex items-center min-h-[38px]">
                      <div
                        className="w-[196px] sm:w-[214px] shrink-0 sticky left-0 z-10 pr-3 py-0.5"
                        style={{ backgroundColor: 'var(--bg-surface)' }}
                      >
                        <button
                          type="button"
                          onClick={() => navigate('project', project.id)}
                          className="flex items-start gap-2.5 text-left group cursor-pointer"
                        >
                          <span className="mt-1.5">
                            <ProjectDot color={project.color} size={10} />
                          </span>
                          <span className="min-w-0">
                            <span
                              title={project.name}
                              className="block text-[13.5px] font-extrabold leading-snug group-hover:underline break-words"
                            >
                              {project.name}
                            </span>
                            <span
                              className="block text-[12px] font-medium truncate"
                              style={{ color: 'var(--text-secondary)' }}
                            >
                              {project.client}
                            </span>
                          </span>
                        </button>
                      </div>

                      <div className="relative flex-1 h-8">
                        <div
                          aria-hidden="true"
                          className="absolute inset-0 grid pointer-events-none"
                          style={{ gridTemplateColumns: `repeat(${totalDays}, minmax(0, 1fr))` }}
                        >
                          {days.map((iso) => (
                            <div
                              key={iso}
                              style={{
                                backgroundColor: isWeekend(iso)
                                  ? 'var(--timeline-weekend)'
                                  : 'transparent',
                              }}
                            />
                          ))}
                        </div>

                        {showTodayLine && (
                          <div
                            aria-hidden="true"
                            style={{
                              left: `${todayLeftPct}%`,
                              backgroundColor: 'var(--timeline-today-line)',
                            }}
                            className="absolute -top-3 -bottom-3 w-[1.5px] z-10 pointer-events-none opacity-80"
                          />
                        )}

                        {hasVisibleProjectSpan && (
                          <div
                            onClick={() => navigate('project', project.id)}
                            style={{
                              left: `${pLeftPct}%`,
                              width: `${pWidthPct}%`,
                              backgroundColor: pVars.soft,
                              color: pVars.text,
                            }}
                            className="absolute top-1 h-6 rounded-full px-3 flex items-center justify-between text-[11.5px] font-bold tabular-nums cursor-pointer hover:opacity-90"
                          >
                            <span className="truncate">
                              {pStats.doneCount}/{pStats.totalCount} done · {pStats.totalSpanDays} days
                            </span>
                            {showShipDiamond && (
                              <span
                                title={`Ships ${formatShortDate(project.shipDate)}`}
                                style={{ backgroundColor: pVars.solid }}
                                className="w-2.5 h-2.5 rotate-45 rounded-[2px] shrink-0 -mr-1.5"
                              />
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Row 2: Compact Daily Grouped Task Count Buttons */}
                  <div className="flex items-center min-h-[42px]">
                    {!singleProjectMode && (
                      <div
                        className="w-[196px] sm:w-[214px] shrink-0 sticky left-0 z-10 pr-3 pl-5"
                        style={{ backgroundColor: 'var(--bg-surface)' }}
                      >
                        <span
                          className="text-[12px] font-semibold tabular-nums"
                          style={{ color: 'var(--text-muted)' }}
                        >
                          {projectTasks.length} {projectTasks.length === 1 ? 'task' : 'tasks'} · click day
                        </span>
                      </div>
                    )}

                    <div className="relative flex-1 h-10">
                      {/* Today Vertical Line */}
                      {showTodayLine && (
                        <div
                          aria-hidden="true"
                          style={{
                            left: `${todayLeftPct}%`,
                            backgroundColor: 'var(--timeline-today-line)',
                          }}
                          className="absolute -top-2 -bottom-2 w-[1.5px] z-10 pointer-events-none opacity-80"
                        />
                      )}

                      {/* Day Cells Grid */}
                      <div
                        className="grid h-full items-center"
                        style={{ gridTemplateColumns: `repeat(${totalDays}, minmax(0, 1fr))` }}
                      >
                        {dayTaskCounts.map(({ iso, tasks: dTasks }) => {
                          const wknd = isWeekend(iso);
                          const count = dTasks.length;

                          if (count === 0) {
                            return (
                              <div
                                key={iso}
                                className="h-full"
                                style={{
                                  backgroundColor: wknd
                                    ? 'var(--timeline-weekend)'
                                    : 'transparent',
                                }}
                              />
                            );
                          }

                          const allDone = dTasks.every((t) => t.status === 'done');
                          const anyActive = dTasks.some((t) => isActiveStatus(t.status));

                          let btnStyle: React.CSSProperties;
                          if (allDone) {
                            btnStyle = {
                              color: 'var(--text-primary)',
                              border: '1px solid var(--border-strong)',
                            };
                          } else if (anyActive) {
                            btnStyle = {
                              backgroundColor: pVars.solid,
                              color: pVars.barText,
                            };
                          } else {
                            btnStyle = {
                              backgroundColor: pVars.soft,
                              color: pVars.text,
                              border: `1.5px solid ${pVars.solid}`,
                            };
                          }

                          return (
                            <div
                              key={iso}
                              className="h-full flex items-center justify-center px-0.5 relative z-20"
                              style={{
                                backgroundColor: wknd
                                  ? 'var(--timeline-weekend)'
                                  : 'transparent',
                              }}
                            >
                              <button
                                type="button"
                                onClick={() =>
                                  setDayModal({ projectId: project.id, dateIso: iso })
                                }
                                title={`${formatDayNameDate(iso)} · ${count} ${count === 1 ? 'task' : 'tasks'} (${project.name}) — klik untuk lihat`}
                                aria-label={`${project.name}, ${formatDayNameDate(iso)}: ${count} tasks`}
                                style={btnStyle}
                                className={`min-w-[24px] h-7 px-1.5 rounded-full inline-flex items-center justify-center text-[11.5px] font-extrabold tabular-nums transition-transform hover:scale-110 cursor-pointer shadow-xs ${
                                  allDone ? 'pattern-hatched-bar' : ''
                                }`}
                              >
                                {count}
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Modal: Tasks for Selected Project & Day */}
      <ModalDialog
        open={Boolean(modalData)}
        onClose={() => setDayModal(null)}
        labelledBy="day-tasks-modal-title"
        maxWidthClass="max-w-[540px]"
      >
        {modalData && (
          <div className="p-5 sm:p-6 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="space-y-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <ClientBadge
                    client={modalData.project.client}
                    color={modalData.project.color}
                  />
                  <span
                    className="px-2.5 py-0.5 rounded-full text-[11.5px] font-bold tabular-nums"
                    style={{
                      backgroundColor: 'var(--bg-surface-subtle)',
                      color: 'var(--text-secondary)',
                    }}
                  >
                    {modalData.tasks.length}{' '}
                    {modalData.tasks.length === 1 ? 'task' : 'tasks'}
                  </span>
                </div>
                <h1
                  id="day-tasks-modal-title"
                  className="text-[18px] font-extrabold tracking-tight leading-snug"
                >
                  {modalData.project.name}
                </h1>
                <p
                  className="inline-flex items-center gap-1.5 text-[12.5px] font-medium tabular-nums"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  <Calendar className="w-3.5 h-3.5" />
                  <span>{formatDayNameDate(modalData.dateIso)}</span>
                </p>
              </div>

              <button
                type="button"
                onClick={() => setDayModal(null)}
                aria-label="Close modal"
                className="w-8 h-8 rounded-full inline-flex items-center justify-center hover:bg-[var(--bg-surface-subtle)] shrink-0 cursor-pointer"
                style={{ color: 'var(--text-secondary)' }}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Task List in Modal */}
            <div className="space-y-2 max-h-[55dvh] overflow-y-auto pr-0.5">
              {modalData.tasks.map((task) => {
                const statusMeta = TASK_STATUS_META[task.status];
                const participants = getTaskParticipantIds(task)
                  .map((id) => peopleMap.get(id))
                  .filter((p): p is NonNullable<typeof p> => Boolean(p));
                const effortStr = formatEffortDuration(getTaskEffortHours(task));

                return (
                  <button
                    key={task.id}
                    type="button"
                    onClick={() => {
                      setDayModal(null);
                      openTaskPanel(task.id);
                    }}
                    style={{
                      backgroundColor: 'var(--bg-surface-subtle)',
                      border: '1px solid var(--border-subtle)',
                    }}
                    className="w-full p-3.5 rounded-2xl flex items-center justify-between gap-3 text-left transition-colors hover:border-[var(--border-strong)] cursor-pointer"
                  >
                    <div className="min-w-0 flex-1 space-y-1.5">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span
                          className={`text-[14px] font-extrabold ${
                            task.status === 'done' ? 'line-through opacity-60' : ''
                          }`}
                        >
                          {task.title}
                        </span>
                        <PriorityBadge priority={task.priority} />
                      </div>

                      <div className="flex flex-wrap items-center gap-2 text-[12px]">
                        <span
                          className="px-2 py-0.5 rounded-full text-[11px] font-bold"
                          style={{
                            backgroundColor: statusMeta.solid,
                            color: statusMeta.fg,
                          }}
                        >
                          {statusMeta.label}
                        </span>
                        <span
                          className="inline-flex items-center gap-1 font-medium tabular-nums"
                          style={{ color: 'var(--text-secondary)' }}
                        >
                          <Clock className="w-3 h-3" />
                          <span>{effortStr}</span>
                        </span>
                        <span
                          className="font-medium tabular-nums"
                          style={{ color: 'var(--text-muted)' }}
                        >
                          · {formatDateRange(task.startDate, getTaskEndDate(task))}
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-col items-end gap-1 shrink-0">
                      <AvatarStack people={participants} size="sm" max={3} />
                      <span
                        className="text-[11px] font-semibold truncate max-w-[110px]"
                        style={{ color: 'var(--text-secondary)' }}
                      >
                        {participants.map((p) => p.firstName).join(', ')}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>

            <div
              className="pt-3 border-t flex items-center justify-between gap-2"
              style={{ borderColor: 'var(--border-subtle)' }}
            >
              <button
                type="button"
                onClick={() => {
                  const pid = modalData.project.id;
                  setDayModal(null);
                  openNewTaskModal({ projectId: pid });
                }}
                style={{
                  backgroundColor: 'var(--bg-surface-subtle)',
                  border: '1px solid var(--border-subtle)',
                }}
                className="h-9 px-3.5 rounded-full inline-flex items-center gap-1.5 text-[12.5px] font-bold hover:border-[var(--border-strong)] cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add task</span>
              </button>

              <button
                type="button"
                onClick={() => setDayModal(null)}
                style={{
                  backgroundColor: 'var(--bg-pill-active)',
                  color: 'var(--text-pill-active)',
                }}
                className="h-9 px-4 rounded-full text-[12.5px] font-bold cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        )}
      </ModalDialog>
    </>
  );
}
