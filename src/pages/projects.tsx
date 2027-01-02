import { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { AlertTriangle, Calendar, Circle, Pencil, Plus } from 'lucide-react';
import {
  getProjectColorVars,
  getProjectStats,
  getTaskEndDate,
  getTaskParticipantIds,
} from '../lib/capacity';
import {
  diffDays,
  formatDateRange,
  formatRelativeDueBadge,
} from '../lib/dates';
import { useStore } from '../lib/store';
import { SlidingPill, useSlidingIndicator } from '../components/sliding-indicator';
import { useOrderedIds } from '../lib/use-ordered-ids';
import { isActiveStatus } from '../lib/status';
import {
  AvatarStack,
  ClientBadge,
  SegmentedProgressBar,
} from '../components/shared';

export function ProjectsPage() {
  const {
    today,
    people,
    projects,
    tasks,
    navigate,
    openTaskPanel,
    openNewProjectModal,
    openEditProjectModal,
    openNewTaskModal,
  } = useStore();

  const [filter, setFilter] = useState<'all' | 'on_track' | 'late'>('all');
  const filterIndicator = useSlidingIndicator([filter, projects.length]);
  const peopleMap = useMemo(() => new Map(people.map((p) => [p.id, p])), [people]);

  const allStats = useMemo(() => {
    const list = projects.map((p) => getProjectStats(p, tasks, today));
    // Put projects with late work first so attention goes straight there, matching screenshot 6
    return list.sort((a, b) => b.lateCount - a.lateCount);
  }, [projects, tasks, today]);

  const onTrackCount = allStats.filter((s) => s.isOnTrack).length;
  const lateProjectsCount = allStats.filter((s) => !s.isOnTrack).length;

  const visibleStats = allStats.filter((s) => {
    if (filter === 'on_track') return s.isOnTrack;
    if (filter === 'late') return !s.isOnTrack;
    return true;
  });

  const projectCardOrder = useOrderedIds(
    'projects_cards',
    visibleStats.map((s) => s.project.id)
  );
  const orderedStats = projectCardOrder.orderedIds
    .map((id) => visibleStats.find((s) => s.project.id === id))
    .filter((s): s is NonNullable<typeof s> => Boolean(s));

  return (
    <div className="space-y-5">
      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-[30px] font-extrabold tracking-tight leading-tight">Projects</h1>
          <p className="text-[13.5px] font-medium mt-1 tabular-nums" style={{ color: 'var(--text-secondary)' }}>
            {allStats.length} active · {onTrackCount} on track
            {lateProjectsCount > 0 && (
              <>
                {' · '}
                <span className="font-bold" style={{ color: 'var(--danger-solid)' }}>
                  {lateProjectsCount} with late work
                </span>
              </>
            )}
          </p>
        </div>

        <div data-tour="projects-filters" className="flex flex-wrap items-center gap-2">
          <div ref={filterIndicator.containerRef} className="relative flex flex-wrap items-center gap-2">
            <SlidingPill rect={filterIndicator.rect} ready={filterIndicator.ready} />
            {(
              [
                { id: 'all', label: 'All', count: allStats.length },
                { id: 'on_track', label: 'On track', count: onTrackCount },
                { id: 'late', label: 'Late work', count: lateProjectsCount },
              ] as const
            ).map((tab) => {
              const active = filter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  data-sliding-active={active ? 'true' : undefined}
                  onClick={() => setFilter(tab.id)}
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
                  className="relative z-10 h-9 px-3.5 rounded-full inline-flex items-center gap-1.5 text-[12.5px] font-bold transition-colors cursor-pointer"
                >
                  <span>{tab.label}</span>
                  <span className="opacity-70 tabular-nums">{tab.count}</span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            data-tour="projects-new-btn"
            onClick={openNewProjectModal}
            style={{
              backgroundColor: 'var(--bg-pill-active)',
              color: 'var(--text-pill-active)',
            }}
            className="h-9 px-4 rounded-full inline-flex items-center gap-1.5 text-[12.5px] font-bold hover:opacity-90 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
            <span>New project</span>
          </button>
        </div>
      </div>

      {/* 2-Column Project Cards Grid (Draggable Widgets) */}
      <div data-tour="projects-grid" className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {orderedStats.map((stat, idx) => {
          const { project } = stat;
          const isCardDragging = projectCardOrder.draggingId === project.id;
          const isCardOver =
            projectCardOrder.overId === project.id &&
            projectCardOrder.draggingId !== project.id;
          const pVars = getProjectColorVars(project.color);
          const lead = peopleMap.get(project.leadId) ?? people[0];
          const assignedPeople = stat.assignedPeopleIds
            .map((id) => peopleMap.get(id))
            .filter((p): p is NonNullable<typeof p> => Boolean(p));

          // Mini embedded timeline calculations
          const spanStart = project.startDate;
          const spanDays = Math.max(7, stat.totalSpanDays);
          const todayOffset = diffDays(spanStart, today);
          const todayPct = Math.max(2, Math.min(98, ((todayOffset + 0.5) / spanDays) * 100));

          const previewTasks = stat.tasks.slice(0, 3);

          return (
            <div
              key={project.id}
              {...projectCardOrder.getDragProps(project.id)}
              className={`rounded-[24px] transition-all cursor-grab active:cursor-grabbing ${
                isCardDragging ? 'opacity-55 scale-[0.98]' : ''
              } ${isCardOver ? 'ring-2 ring-[#639EFF] ring-offset-2' : ''}`}
            >
            <motion.article
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, delay: idx * 0.05, ease: [0.22, 1, 0.36, 1] }}
              whileHover={{ y: -3, transition: { type: 'spring', stiffness: 420, damping: 28 } }}
              style={{
                backgroundColor: 'var(--bg-surface)',
                border: '1px solid var(--border-subtle)',
                boxShadow: 'var(--shadow-card)',
              }}
              className="p-5 sm:p-6 rounded-[24px] flex flex-col justify-between gap-4 h-full"
            >
              <div className="space-y-3.5">
                {/* Top Badges */}
                <div className="flex items-center justify-between gap-2">
                  <ClientBadge client={project.client} color={project.color} />
                  {stat.isOnTrack ? (
                    <span
                      className="px-2.5 py-0.5 rounded-full text-[11.5px] font-bold"
                      style={{
                        backgroundColor: 'var(--success-bg)',
                        color: 'var(--success-text)',
                      }}
                    >
                      On track
                    </span>
                  ) : (
                    <span
                      className="px-2.5 py-0.5 rounded-full inline-flex items-center gap-1 text-[11.5px] font-bold"
                      style={{
                        backgroundColor: 'var(--danger-bg)',
                        color: 'var(--danger-text)',
                      }}
                    >
                      <AlertTriangle className="w-3 h-3" />
                      <span>{stat.lateCount} late</span>
                    </span>
                  )}
                </div>

                {/* Project Title */}
                <button
                  type="button"
                  onClick={() => navigate('project', project.id)}
                  className="text-[22px] font-extrabold tracking-tight hover:underline text-left block cursor-pointer"
                >
                  {project.name}
                </button>

                {/* Percentage + Segmented Progress */}
                <div className="flex items-center gap-4">
                  <div className="text-[36px] font-extrabold leading-none tracking-tight tabular-nums shrink-0">
                    {stat.progressPct}
                    <span className="text-[20px] font-bold opacity-65">%</span>
                  </div>
                  <div className="flex-1 space-y-1.5">
                    <SegmentedProgressBar
                      donePct={stat.donePct}
                      inProgressPct={stat.inProgressPct}
                      height={9}
                    />
                    <div
                      className="text-[12px] font-medium tabular-nums"
                      style={{ color: 'var(--text-secondary)' }}
                    >
                      {stat.doneCount} of {stat.totalCount} tasks done · {stat.inProgressCount} in progress
                    </div>
                  </div>
                </div>

                {/* Embedded Mini Timeline Strip */}
                <div
                  onClick={() => navigate('project', project.id)}
                  style={{ backgroundColor: pVars.soft }}
                  className="relative h-12 rounded-2xl px-3 py-2 overflow-hidden cursor-pointer"
                >
                  <div
                    aria-hidden="true"
                    style={{
                      left: `${todayPct}%`,
                      backgroundColor: 'var(--timeline-today-line)',
                    }}
                    className="absolute top-1.5 bottom-1.5 w-[1.5px] z-10"
                  />
                  <div className="space-y-1">
                    {stat.tasks.slice(0, 3).map((t) => {
                      const sOff = Math.max(0, diffDays(spanStart, t.startDate));
                      const left = Math.min(88, (sOff / spanDays) * 100);
                      const width = Math.max(10, Math.min(100 - left, (t.durationDays / spanDays) * 100));
                      const due = formatRelativeDueBadge(getTaskEndDate(t), today);
                      return (
                        <div key={t.id} className="relative h-2">
                          <span
                            style={{
                              left: `${left}%`,
                              width: `${width}%`,
                              backgroundColor: due.isLate
                                ? 'var(--danger-solid)'
                                : isActiveStatus(t.status) || t.status === 'done'
                                  ? pVars.solid
                                  : 'rgba(128,128,128,0.28)',
                            }}
                            className="absolute top-0 h-1.5 rounded-full"
                          />
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Top Tasks Preview List */}
                <div className="space-y-2 pt-1">
                  {previewTasks.map((t) => {
                    const owner = peopleMap.get(t.ownerId) ?? people[0];
                    const taskParticipants = getTaskParticipantIds(t)
                      .map((id) => peopleMap.get(id))
                      .filter((p): p is NonNullable<typeof p> => Boolean(p));
                    const due = formatRelativeDueBadge(getTaskEndDate(t), today);
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => openTaskPanel(t.id)}
                        className="w-full flex items-center justify-between gap-2 py-1 rounded-xl text-left hover:bg-[var(--bg-surface-subtle)] px-1.5 -mx-1.5 transition-colors cursor-pointer"
                      >
                        <span className="flex items-center gap-2.5 min-w-0">
                          {isActiveStatus(t.status) ? (
                            <span
                              className="w-2.5 h-2.5 rounded-full shrink-0"
                              style={{ backgroundColor: 'var(--text-primary)' }}
                            />
                          ) : (
                            <Circle className="w-2.5 h-2.5 shrink-0" style={{ color: 'var(--text-muted)' }} />
                          )}
                          <span
                            className={`text-[13.5px] font-bold truncate ${
                              t.status === 'done' ? 'line-through opacity-55' : ''
                            }`}
                          >
                            {t.title}
                          </span>
                        </span>

                        <span className="flex items-center gap-2 shrink-0">
                          {due.isLate && t.status !== 'done' ? (
                            <span
                              className="px-2 py-0.5 rounded-full text-[11px] font-extrabold tabular-nums"
                              style={{
                                backgroundColor: 'var(--danger-bg)',
                                color: 'var(--danger-text)',
                              }}
                            >
                              {due.label}
                            </span>
                          ) : (
                            <span
                              className="text-[12px] font-medium tabular-nums"
                              style={{ color: 'var(--text-secondary)' }}
                            >
                              {formatDateRange(t.startDate, getTaskEndDate(t)).split(' – ')[1]}
                            </span>
                          )}
                          <AvatarStack
                            people={
                              taskParticipants.length > 0 ? taskParticipants : [owner]
                            }
                            size="xs"
                            max={3}
                          />
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Card Footer */}
              <div
                className="pt-3 border-t flex items-center justify-between gap-2"
                style={{ borderColor: 'var(--border-subtle)' }}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <AvatarStack people={assignedPeople} size="xs" max={4} />
                  <span className="text-[12px] font-medium truncate" style={{ color: 'var(--text-secondary)' }}>
                    Lead: {lead.firstName}
                  </span>
                </div>

                <div className="flex items-center gap-2.5 shrink-0">
                  <span
                    className="inline-flex items-center gap-1.5 text-[12px] font-medium tabular-nums"
                    style={{ color: 'var(--text-secondary)' }}
                  >
                    <Calendar className="w-3.5 h-3.5" />
                    <span>{formatDateRange(project.startDate, project.shipDate)}</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => openEditProjectModal(project)}
                    aria-label={`Edit ${project.name}`}
                    title={`Edit ${project.name} & team members`}
                    style={{
                      border: '1px solid var(--border-subtle)',
                      backgroundColor: 'var(--bg-surface-subtle)',
                    }}
                    className="w-7 h-7 rounded-full inline-flex items-center justify-center hover:border-[var(--border-strong)] cursor-pointer"
                  >
                    <Pencil className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() => openNewTaskModal({ projectId: project.id })}
                    aria-label={`Add task to ${project.name}`}
                    title={`Add task to ${project.name}`}
                    style={{
                      border: '1px solid var(--border-subtle)',
                      backgroundColor: 'var(--bg-surface-subtle)',
                    }}
                    className="w-7 h-7 rounded-full inline-flex items-center justify-center hover:border-[var(--border-strong)] cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </motion.article>
            </div>
          );
        })}
      </div>
    </div>
  );
}
