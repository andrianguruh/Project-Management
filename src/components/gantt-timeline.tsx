import React, { useMemo, useRef, useState } from 'react';
import { getProjectColorVars, getProjectStats, getTaskParticipantIds } from '../lib/capacity';
import {
  addDays,
  diffDays,
  formatDateRange,
  formatShortDate,
  getCalendarDays,
  getDayNumber,
  getDayOfWeek,
  getEndDate,
  isWeekend,
} from '../lib/dates';
import { useStore } from '../lib/store';
import { isActiveStatus } from '../lib/status';
import type { Project, Task } from '../lib/types';
import { Avatar, AvatarStack, ProjectDot } from './shared';

interface DragState {
  taskId: string;
  mode: 'move' | 'resize-left' | 'resize-right';
  originX: number;
  initialStart: string;
  initialDuration: number;
  currentStart: string;
  currentDuration: number;
  moved: boolean;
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
    rescheduleTask,
  } = useStore();

  const trackRef = useRef<HTMLDivElement | null>(null);
  const [dragState, setDragState] = useState<DragState | null>(null);

  const days = useMemo(
    () => getCalendarDays(windowStartIso, totalDays),
    [windowStartIso, totalDays]
  );

  const windowEndIso = days[days.length - 1];
  const peopleMap = useMemo(() => new Map(people.map((p) => [p.id, p])), [people]);

  // Adaptive axis marker labels so dates never overlap even on multi-month / 1-year plans
  const weekMarkers = useMemo(() => {
    const markers: { index: number; label: string }[] = [];

    if (totalDays > 120) {
      // Monthly markers for long spans (e.g. 396-day yearly plan)
      let prevMonthKey = '';
      days.forEach((iso, idx) => {
        const monthKey = iso.slice(0, 7); // YYYY-MM
        if (idx === 0 || monthKey !== prevMonthKey) {
          const [y, m] = iso.split('-').map(Number);
          const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
          const shortMonth = monthNames[(m || 1) - 1];
          const label = idx === 0 || m === 1 ? `${shortMonth} '${String(y).slice(-2)}` : shortMonth;
          // Skip if too close to previous marker (less than 14 days apart)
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

  const beginDrag = (
    e: React.PointerEvent<HTMLElement>,
    task: Task,
    mode: DragState['mode']
  ) => {
    e.stopPropagation();
    if (e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    setDragState({
      taskId: task.id,
      mode,
      originX: e.clientX,
      initialStart: task.startDate,
      initialDuration: task.durationDays,
      currentStart: task.startDate,
      currentDuration: task.durationDays,
      moved: false,
    });
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLElement>) => {
    if (!dragState || !trackRef.current) return;
    const trackWidth = trackRef.current.getBoundingClientRect().width;
    if (trackWidth <= 0) return;

    const dayPx = trackWidth / totalDays;
    const deltaPx = e.clientX - dragState.originX;
    const deltaDays = Math.round(deltaPx / dayPx);
    const moved = dragState.moved || Math.abs(deltaPx) > 4;

    let nextStart = dragState.initialStart;
    let nextDuration = dragState.initialDuration;

    if (dragState.mode === 'move') {
      nextStart = addDays(dragState.initialStart, deltaDays);
    } else if (dragState.mode === 'resize-right') {
      nextDuration = Math.max(1, dragState.initialDuration + deltaDays);
    } else if (dragState.mode === 'resize-left') {
      const maxShift = dragState.initialDuration - 1;
      const clampedShift = Math.min(maxShift, deltaDays);
      nextStart = addDays(dragState.initialStart, clampedShift);
      nextDuration = Math.max(1, dragState.initialDuration - clampedShift);
    }

    setDragState((prev) =>
      prev
        ? {
            ...prev,
            currentStart: nextStart,
            currentDuration: nextDuration,
            moved,
          }
        : null
    );
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLElement>, task: Task) => {
    if (!dragState) return;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    const finalState = dragState;
    setDragState(null);

    if (!finalState.moved) {
      openTaskPanel(task.id);
      return;
    }

    if (
      finalState.currentStart !== finalState.initialStart ||
      finalState.currentDuration !== finalState.initialDuration
    ) {
      rescheduleTask(task.id, finalState.currentStart, finalState.currentDuration);
    }
  };

  const minTrackWidth =
    totalDays > 120
      ? Math.max(920, Math.min(2400, totalDays * 4))
      : totalDays > 21
        ? 760
        : 540;

  return (
    <div
      tabIndex={0}
      role="region"
      aria-label="Interactive project timeline"
      className="overflow-x-auto pb-2 outline-none"
    >
      <div style={{ minWidth: singleProjectMode ? minTrackWidth : minTrackWidth + 210 }}>
        {/* Calendar Axis Header */}
        <div className="flex items-end pb-2.5 border-b" style={{ borderColor: 'var(--border-subtle)' }}>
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

          <div ref={trackRef} className="relative flex-1 min-w-0">
            {/* Week Start Labels */}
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
            {!singleProjectMode && (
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

        {/* Timeline Rows Body */}
        <div className="relative pt-2 space-y-3">
          {projectsToRender.map((project) => {
            const pStats = getProjectStats(project, allTasks, today);
            const pVars = getProjectColorVars(project.color);
            const projectTasks = tasksToRender
              .filter((t) => t.projectId === project.id)
              .sort((a, b) => a.startDate.localeCompare(b.startDate));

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
              <div key={project.id} className="space-y-1.5">
                {/* Project Group Header Row (Multi-Project Mode) */}
                {!singleProjectMode && (
                  <div className="flex items-center min-h-[42px]">
                    <div
                      className="w-[196px] sm:w-[214px] shrink-0 sticky left-0 z-10 pr-3 py-1"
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

                    {/* Project Span Summary Strip */}
                    <div className="relative flex-1 h-8">
                      {/* Weekend Shading Columns */}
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

                {/* Task Rows */}
                {projectTasks.map((task) => {
                  const isDragging = dragState?.taskId === task.id;
                  const activeStart = isDragging ? dragState.currentStart : task.startDate;
                  const activeDuration = isDragging
                    ? dragState.currentDuration
                    : task.durationDays;
                  const activeEnd = getEndDate(activeStart, activeDuration);

                  const startIdx = diffDays(windowStartIso, activeStart);
                  const endIdx = diffDays(windowStartIso, activeEnd);
                  const isOutOfWindow = activeEnd < windowStartIso || activeStart > windowEndIso;

                  const clampedStart = Math.max(0, startIdx);
                  const clampedEnd = Math.min(totalDays - 1, endIdx);
                  const leftPct = (clampedStart / totalDays) * 100;
                  const widthPct = Math.max(
                    100 / totalDays,
                    ((clampedEnd - clampedStart + 1) / totalDays) * 100
                  );

                  const owner = peopleMap.get(task.ownerId) ?? people[0];
                  const participants = getTaskParticipantIds(task)
                    .map((id) => peopleMap.get(id))
                    .filter((p): p is NonNullable<typeof p> => Boolean(p));

                  const isDone = task.status === 'done';
                  const isInProgress = isActiveStatus(task.status);

                  let pillStyle: React.CSSProperties = {
                    left: `${leftPct}%`,
                    width: `${widthPct}%`,
                  };

                  if (isDone) {
                    pillStyle = {
                      ...pillStyle,
                      color: 'var(--text-primary)',
                      border: '1px solid var(--border-subtle)',
                    };
                  } else if (isInProgress) {
                    pillStyle = {
                      ...pillStyle,
                      backgroundColor: pVars.solid,
                      color: pVars.barText,
                    };
                  } else {
                    pillStyle = {
                      ...pillStyle,
                      backgroundColor: pVars.soft,
                      color: pVars.text,
                      border: `1.5px solid ${pVars.solid}`,
                    };
                  }

                  return (
                    <div key={task.id} className="flex items-center min-h-[38px]">
                      {!singleProjectMode && (
                        <div
                          className="w-[196px] sm:w-[214px] shrink-0 sticky left-0 z-10 pr-3 pl-5"
                          style={{ backgroundColor: 'var(--bg-surface)' }}
                        >
                          <button
                            type="button"
                            onClick={() => openTaskPanel(task.id)}
                            style={{ color: 'var(--text-secondary)' }}
                            className="text-[13.5px] font-semibold hover:text-[var(--text-primary)] truncate block max-w-full text-left cursor-pointer"
                          >
                            {task.title}
                          </button>
                        </div>
                      )}

                      <div className="relative flex-1 h-9">
                        {/* Weekend Column Shading */}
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

                        {/* Vertical Today Marker */}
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

                        {/* Draggable & Resizable Task Bar */}
                        {!isOutOfWindow && (
                          <div
                            role="button"
                            tabIndex={0}
                            aria-label={`${task.title}, ${formatDateRange(activeStart, activeEnd)}, ${activeDuration} days. Drag to reschedule or click for details.`}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter' || e.key === ' ') {
                                e.preventDefault();
                                openTaskPanel(task.id);
                              }
                            }}
                            onPointerDown={(e) => beginDrag(e, task, 'move')}
                            onPointerMove={handlePointerMove}
                            onPointerUp={(e) => handlePointerUp(e, task)}
                            style={pillStyle}
                            className={`group absolute top-0.5 h-8 rounded-full flex items-center gap-2 px-1.5 select-none touch-none ${
                              isDone ? 'pattern-hatched-bar' : ''
                            } ${
                              isDragging
                                ? 'z-30 ring-2 ring-[var(--text-primary)] cursor-grabbing shadow-lg'
                                : 'z-20 cursor-grab hover:brightness-103'
                            }`}
                          >
                            {/* Floating Live Tooltip During Drag */}
                            {isDragging && (
                              <div
                                className="absolute -top-9 left-1/2 -translate-x-1/2 px-2.5 py-1 rounded-full text-[11.5px] font-extrabold whitespace-nowrap tabular-nums pointer-events-none shadow-lg"
                                style={{
                                  backgroundColor: '#16171B',
                                  color: '#FFFFFF',
                                }}
                              >
                                {formatDateRange(activeStart, activeEnd)} · {activeDuration}{' '}
                                {activeDuration === 1 ? 'day' : 'days'}
                              </div>
                            )}

                            {/* Left Resize Handle */}
                            <span
                              onPointerDown={(e) => beginDrag(e, task, 'resize-left')}
                              title="Drag to change start date"
                              className="absolute left-0 top-0 bottom-0 w-2.5 cursor-ew-resize rounded-l-full"
                            />

                            {participants.length > 1 ? (
                              <AvatarStack people={participants} size="xs" max={3} />
                            ) : (
                              <Avatar person={participants[0] ?? owner} size="sm" />
                            )}
                            <span className="text-[12.5px] font-extrabold truncate pr-2">
                              {task.title}
                            </span>

                            {/* Right Resize Handle */}
                            <span
                              onPointerDown={(e) => beginDrag(e, task, 'resize-right')}
                              title="Drag to change duration"
                              className="absolute right-0 top-0 bottom-0 w-2.5 cursor-ew-resize rounded-r-full"
                            />
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}

                {/* Single Project Footer Ship Milestone */}
                {singleProjectMode && showShipDiamond && (
                  <div className="relative h-6 mt-2">
                    <div
                      style={{
                        left: `${Math.min(96, ((pEndOffset + 0.5) / totalDays) * 100)}%`,
                      }}
                      className="absolute top-0 -translate-x-full flex items-center gap-2 whitespace-nowrap text-[12px] font-extrabold tabular-nums"
                    >
                      <span>Ships {formatShortDate(project.shipDate)}</span>
                      <span
                        style={{ backgroundColor: 'var(--text-primary)' }}
                        className="w-2.5 h-2.5 rotate-45 rounded-[2px] inline-block"
                      />
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
