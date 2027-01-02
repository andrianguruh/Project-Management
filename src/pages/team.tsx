import { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { Pencil, UserPlus, X } from 'lucide-react';
import {
  formatEffortDuration,
  getPerson5WorkdayHours,
  getPersonDayLoad,
  getProjectColorVars,
  getTaskEndDate,
  getTeamNext5WorkdaysSummary,
  isPersonAssignedToTask,
} from '../lib/capacity';
import {
  formatDateRange,
  formatDayNameDate,
  formatWeekdayShort3,
  getDayNumber,
  getNextWorkdays,
} from '../lib/dates';
import { canManageOtherProfiles } from '../lib/permissions';
import { useStore } from '../lib/store';
import { useOrderedIds } from '../lib/use-ordered-ids';
import { Avatar, ModalDialog, ProjectDot } from '../components/shared';
import { NavTooltip } from '../components/nav-tooltip';

const HEAT_LEGEND_META: Record<0 | 1 | 2 | 3 | 4, { title: string; desc: string }> = {
  0: { title: 'Free (0%)', desc: 'Kosong — tidak ada beban kerja (0 Hr)' },
  1: { title: 'Light Load (1% – 44%)', desc: 'Beban ringan (~0.1 – 3.5 Hr dari 8 Hr/hari)' },
  2: { title: 'Optimal Load (45% – 75%)', desc: 'Beban sehat & produktif (~3.6 – 6 Hr dari 8 Hr/hari)' },
  3: { title: 'Heavy / Full (76% – 100%)', desc: 'Mulai padat / hampir penuh (~6.1 – 8 Hr dari 8 Hr/hari)' },
  4: { title: 'Overbooked (> 100%)', desc: 'Overload — melebihi kapasitas harian (> 8 Hr/hari)' },
};

export function TeamPage() {
  const {
    today,
    people,
    projects,
    tasks,
    currentUser,
    openTaskPanel,
    openProfileModal,
    setTeamModalOpen,
  } = useStore();

  const isAdmin = canManageOtherProfiles(currentUser);

  const workdays10 = useMemo(() => getNextWorkdays(today, 10), [today]);
  const teamWeek = useMemo(
    () => getTeamNext5WorkdaysSummary(people, tasks, today),
    [people, tasks, today]
  );

  // Precompute 10-day heatmap matrix
  const matrix = useMemo(() => {
    return people.map((person) => ({
      person,
      days: workdays10.map((d) => getPersonDayLoad(person, d, tasks)),
    }));
  }, [people, tasks, workdays10]);

  const [selectedCell, setSelectedCell] = useState<{
    personId: string;
    date: string;
  } | null>(null);

  const projectMap = useMemo(() => new Map(projects.map((p) => [p.id, p])), [projects]);

  const activeInspection = useMemo(() => {
    if (!selectedCell) return null;
    const person = people.find((p) => p.id === selectedCell.personId);
    if (!person) return null;
    const load = getPersonDayLoad(person, selectedCell.date, tasks);
    return { person, load };
  }, [people, selectedCell, tasks]);

  const getHeatCellColors = (level: 0 | 1 | 2 | 3 | 4) => {
    switch (level) {
      case 0:
        return { bg: 'var(--heat-0-bg)', fg: 'transparent' };
      case 1:
        return { bg: 'var(--heat-1-bg)', fg: 'var(--heat-1-text)' };
      case 2:
        return { bg: 'var(--heat-2-bg)', fg: 'var(--heat-2-text)' };
      case 3:
        return { bg: 'var(--heat-3-bg)', fg: 'var(--heat-3-text)' };
      case 4:
        return { bg: 'var(--heat-4-bg)', fg: 'var(--heat-4-text)' };
    }
  };

  const teamCardOrder = useOrderedIds(
    'team_cards',
    people.map((p) => p.id)
  );
  const orderedPeople = teamCardOrder.orderedIds
    .map((id) => people.find((p) => p.id === id))
    .filter((p): p is NonNullable<typeof p> => Boolean(p));

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-[30px] font-extrabold tracking-tight leading-tight">Team</h1>
          <p className="text-[13.5px] font-medium mt-1 tabular-nums" style={{ color: 'var(--text-secondary)' }}>
            {people.length} people · {teamWeek.totalBooked} of {teamWeek.weeklyCapacity} Hr booked over the next 5 workdays
            {teamWeek.overbookedPeople.length > 0 && (
              <>
                {' · '}
                <span className="font-bold" style={{ color: 'var(--danger-solid)' }}>
                  {teamWeek.overbookedPeople.map((p) => p.firstName).join(', ')} over
                </span>
              </>
            )}
          </p>
        </div>

        {isAdmin && (
          <button
            type="button"
            data-tour="team-manage-btn"
            onClick={() => setTeamModalOpen(true)}
            style={{
              backgroundColor: 'var(--bg-surface)',
              border: '1px solid var(--border-subtle)',
              color: 'var(--text-primary)',
            }}
            className="h-10 px-4 rounded-full inline-flex items-center gap-2 text-[13px] font-bold hover:border-[var(--border-strong)] self-start sm:self-auto cursor-pointer"
          >
            <UserPlus className="w-4 h-4" />
            <span>Manage members</span>
          </button>
        )}
      </div>

      {/* Main 10-Workday Load Heatmap Card */}
      <section
        data-tour="team-heatmap"
        style={{
          backgroundColor: 'var(--bg-surface)',
          border: '1px solid var(--border-subtle)',
          boxShadow: 'var(--shadow-card)',
        }}
        className="p-5 sm:p-6 rounded-[24px] space-y-5"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-[19px] font-extrabold tracking-tight">Load, next two weeks</h2>
            <p className="text-[12.5px] font-medium mt-0.5" style={{ color: 'var(--text-secondary)' }}>
              Hours booked each day against each person’s working day
            </p>
          </div>

          {/* 5-Step Legend with Tooltips */}
          <div className="flex items-center gap-1.5 text-[11.5px] font-semibold" style={{ color: 'var(--text-secondary)' }}>
            <span>Free</span>
            {([0, 1, 2, 3, 4] as const).map((lvl) => (
              <div key={lvl} className="inline-flex">
                <NavTooltip
                  title={HEAT_LEGEND_META[lvl].title}
                  description={HEAT_LEGEND_META[lvl].desc}
                >
                  <span
                    tabIndex={0}
                    aria-label={`${HEAT_LEGEND_META[lvl].title}: ${HEAT_LEGEND_META[lvl].desc}`}
                    className="w-3.5 h-3.5 rounded-full inline-block cursor-help"
                    style={{
                      backgroundColor: getHeatCellColors(lvl).bg,
                      border: lvl === 0 ? '1px solid var(--border-subtle)' : undefined,
                    }}
                  />
                </NavTooltip>
              </div>
            ))}
            <span>Overbooked</span>
          </div>
        </div>

        {/* Scrollable Heatmap Matrix */}
        <div
          tabIndex={0}
          role="region"
          aria-label="Team 10-workday capacity heatmap"
          className="overflow-x-auto pb-1 outline-none"
        >
          <div className="min-w-[720px] space-y-2">
            {/* Column Headers (10 workdays) */}
            <div className="grid grid-cols-[156px_repeat(10,minmax(0,1fr))] gap-1.5 items-end pb-1">
              <div />
              {workdays10.map((iso) => {
                const isToday = iso === today;
                return (
                  <div key={iso} className="flex flex-col items-center gap-1 text-center">
                    <span className="text-[11px] font-bold" style={{ color: 'var(--text-secondary)' }}>
                      {formatWeekdayShort3(iso)}
                    </span>
                    <span
                      style={
                        isToday
                          ? {
                              backgroundColor: 'var(--timeline-today-pill-bg)',
                              color: 'var(--timeline-today-pill-text)',
                            }
                          : { color: 'var(--text-primary)' }
                      }
                      className={`text-[12.5px] font-extrabold tabular-nums inline-flex items-center justify-center ${
                        isToday ? 'w-6 h-6 rounded-full' : 'h-6'
                      }`}
                    >
                      {getDayNumber(iso)}
                    </span>
                  </div>
                );
              })}
            </div>

            {/* Person Rows */}
            {matrix.map(({ person, days }) => (
              <div
                key={person.id}
                className="grid grid-cols-[156px_repeat(10,minmax(0,1fr))] gap-1.5 items-center"
              >
                {/* Sticky Person Label */}
                <div
                  className="sticky left-0 z-10 pr-2 flex items-center gap-2.5 py-1"
                  style={{ backgroundColor: 'var(--bg-surface)' }}
                >
                  <Avatar person={person} size="md" />
                  <div className="min-w-0">
                    <div className="text-[13.5px] font-extrabold truncate leading-tight">
                      {person.firstName}
                    </div>
                    <div className="text-[11.5px] tabular-nums" style={{ color: 'var(--text-secondary)' }}>
                      {person.hoursPerDay} Hr / day
                    </div>
                  </div>
                </div>

                {/* 10 Day Cells */}
                {days.map((load) => {
                  const isSelected =
                    selectedCell?.personId === person.id &&
                    selectedCell?.date === load.date;
                  const colors = getHeatCellColors(load.heatLevel);
                  const displayNum =
                    load.bookedHours > 0
                      ? Number.isInteger(load.bookedHours)
                        ? String(load.bookedHours)
                        : load.bookedHours.toFixed(1)
                      : '';

                  return (
                    <button
                      key={load.date}
                      type="button"
                      onClick={() =>
                        setSelectedCell(
                          isSelected
                            ? null
                            : { personId: person.id, date: load.date }
                        )
                      }
                      aria-label={`${person.name} on ${formatDayNameDate(load.date)}: ${load.bookedHours} of ${load.capacityHours} hours booked`}
                      style={{
                        backgroundColor: colors.bg,
                        color: colors.fg,
                        boxShadow: isSelected
                          ? '0 0 0 2px var(--bg-surface), 0 0 0 4px var(--text-primary)'
                          : undefined,
                      }}
                      className="h-11 rounded-[11px] flex items-center justify-center text-[13px] font-extrabold tabular-nums transition-transform hover:scale-[1.02] cursor-pointer"
                    >
                      {displayNum}
                    </button>
                  );
                })}
              </div>
            ))}

            {/* Daily Total Hours Summary Row */}
            <div
              className="grid grid-cols-[156px_repeat(10,minmax(0,1fr))] gap-1.5 items-center pt-2 mt-1 border-t"
              style={{ borderColor: 'var(--border-subtle)' }}
            >
              <div
                className="sticky left-0 z-10 pr-2 py-1"
                style={{ backgroundColor: 'var(--bg-surface)' }}
              >
                <div className="text-[12.5px] font-extrabold leading-tight">
                  Total hours
                </div>
                <div className="text-[11px] tabular-nums" style={{ color: 'var(--text-secondary)' }}>
                  of {Math.round(teamWeek.dailyCapacity)} Hr / day
                </div>
              </div>

              {workdays10.map((iso, dayIdx) => {
                const dayTotal = Number(
                  matrix
                    .reduce((acc, row) => acc + row.days[dayIdx].bookedHours, 0)
                    .toFixed(1)
                );
                const isOver = dayTotal > teamWeek.dailyCapacity + 0.01;

                return (
                  <div
                    key={iso}
                    style={{
                      backgroundColor: isOver
                        ? 'var(--danger-bg)'
                        : 'var(--bg-surface-subtle)',
                      color: isOver
                        ? 'var(--danger-text)'
                        : dayTotal > 0
                          ? 'var(--text-primary)'
                          : 'var(--text-muted)',
                      border: '1px solid var(--border-subtle)',
                    }}
                    className="h-10 rounded-[11px] flex items-center justify-center text-[13px] font-extrabold tabular-nums"
                  >
                    {dayTotal > 0 ? formatEffortDuration(dayTotal) : '0 Hr'}
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        <p className="text-[12.5px] font-medium" style={{ color: 'var(--text-secondary)' }}>
          Klik sel hari mana saja untuk melihat daftar task yang terjadwal.
        </p>

        {/* Modal Day Drill-Down Inspector */}
        <ModalDialog
          open={Boolean(activeInspection)}
          onClose={() => setSelectedCell(null)}
          labelledBy="team-day-modal-title"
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
                        id="team-day-modal-title"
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
                        {activeInspection.load.contributions.length}{' '}
                        {activeInspection.load.contributions.length === 1 ? 'task' : 'tasks'}
                      </span>
                    </div>
                    <div
                      className="text-[12.5px] font-semibold mt-0.5"
                      style={{ color: 'var(--text-secondary)' }}
                    >
                      {formatDayNameDate(activeInspection.load.date)}
                    </div>
                    <div
                      className="text-[12px] font-bold tabular-nums mt-0.5"
                      style={{
                        color: activeInspection.load.isOverbooked
                          ? 'var(--danger-solid)'
                          : 'var(--text-secondary)',
                      }}
                    >
                      {formatEffortDuration(activeInspection.load.bookedHours)} of{' '}
                      {activeInspection.load.capacityHours} Hr ·{' '}
                      {activeInspection.load.isOverbooked
                        ? `${formatEffortDuration(activeInspection.load.overHours)} over`
                        : `${formatEffortDuration(activeInspection.load.freeHours)} free`}
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setSelectedCell(null)}
                  aria-label="Close day breakdown"
                  className="w-8 h-8 rounded-full inline-flex items-center justify-center hover:bg-[var(--bg-surface-subtle)] shrink-0 cursor-pointer"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {activeInspection.load.contributions.length === 0 ? (
                <div
                  className="p-5 rounded-2xl text-center text-[13px] font-medium"
                  style={{
                    backgroundColor: 'var(--bg-surface-subtle)',
                    color: 'var(--text-secondary)',
                  }}
                >
                  Tidak ada task aktif yang terjadwal pada hari ini.
                </div>
              ) : (
                <div className="space-y-2 max-h-[55dvh] overflow-y-auto pr-1">
                  {activeInspection.load.contributions.map(({ task, hours }) => {
                    const proj = projectMap.get(task.projectId) ?? projects[0];
                    const pVars = getProjectColorVars(proj.color);
                    const barPct = Math.min(
                      100,
                      Math.round((hours / Math.max(1, activeInspection.person.hoursPerDay)) * 100)
                    );
                    return (
                      <button
                        key={task.id}
                        type="button"
                        onClick={() => {
                          setSelectedCell(null);
                          openTaskPanel(task.id);
                        }}
                        style={{
                          backgroundColor: 'var(--bg-surface-subtle)',
                          border: '1px solid var(--border-subtle)',
                        }}
                        className="w-full p-3.5 rounded-2xl flex items-center justify-between gap-4 text-left hover:border-[var(--border-strong)] transition-colors cursor-pointer"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <ProjectDot color={proj.color} size={9} />
                          <div className="min-w-0">
                            <div className="text-[13.5px] font-extrabold truncate">{task.title}</div>
                            <div
                              className="text-[12px] font-medium tabular-nums truncate mt-0.5"
                              style={{ color: 'var(--text-secondary)' }}
                            >
                              {proj.client} · {proj.name} · {formatDateRange(task.startDate, getTaskEndDate(task))}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-3 shrink-0">
                          <span className="text-[13.5px] font-extrabold tabular-nums">
                            {formatEffortDuration(hours)}
                          </span>
                          <span
                            className="w-16 h-1.5 rounded-full overflow-hidden hidden sm:inline-block"
                            style={{ backgroundColor: 'var(--bg-surface-muted)' }}
                          >
                            <span
                              style={{
                                width: `${barPct}%`,
                                backgroundColor: pVars.solid,
                              }}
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
      </section>

      {/* Bottom 3-Column Team Member Cards (Draggable Widgets) */}
      <div data-tour="team-cards" className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {orderedPeople.map((person, idx) => {
          const weekStat = getPerson5WorkdayHours(person, tasks, today);
          const openPersonTasks = tasks.filter(
            (t) => isPersonAssignedToTask(t, person.id) && t.status !== 'done'
          );
          const isCardDragging = teamCardOrder.draggingId === person.id;
          const isCardOver =
            teamCardOrder.overId === person.id && teamCardOrder.draggingId !== person.id;

          return (
            <div
              key={person.id}
              {...teamCardOrder.getDragProps(person.id)}
              className={`rounded-[22px] transition-all cursor-grab active:cursor-grabbing ${
                isCardDragging ? 'opacity-55 scale-[0.98]' : ''
              } ${isCardOver ? 'ring-2 ring-[#639EFF] ring-offset-2' : ''}`}
            >
            <motion.article
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.28, delay: Math.min(idx * 0.035, 0.35), ease: [0.22, 1, 0.36, 1] }}
              whileHover={{ y: -2, transition: { type: 'spring', stiffness: 420, damping: 28 } }}
              style={{
                backgroundColor: 'var(--bg-surface)',
                border: '1px solid var(--border-subtle)',
                boxShadow: 'var(--shadow-card)',
              }}
              className="p-5 rounded-[22px] space-y-4 h-full"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-3 min-w-0">
                  <Avatar person={person} size="xl" />
                  <div className="min-w-0">
                    <h3 className="text-[15.5px] font-extrabold truncate">{person.name}</h3>
                    <p className="text-[12.5px] truncate" style={{ color: 'var(--text-secondary)' }}>
                      {person.role}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <div className="text-right tabular-nums">
                    <span
                      className="text-[18px] font-extrabold"
                      style={{
                        color: weekStat.isOver
                          ? 'var(--danger-solid)'
                          : 'var(--text-primary)',
                      }}
                    >
                      {weekStat.booked}
                    </span>
                    <span className="text-[13px] font-semibold" style={{ color: 'var(--text-secondary)' }}>
                      /{weekStat.capacity} Hr
                    </span>
                  </div>
                  {(isAdmin || person.id === currentUser.id) && (
                    <button
                      type="button"
                      onClick={() => openProfileModal(person.id)}
                      aria-label={`Edit ${person.name}`}
                      title={`Edit ${person.name}`}
                      style={{
                        backgroundColor: 'var(--bg-surface-subtle)',
                        border: '1px solid var(--border-subtle)',
                        color: 'var(--text-secondary)',
                      }}
                      className="w-8 h-8 rounded-full inline-flex items-center justify-center hover:border-[var(--border-strong)] hover:text-[var(--text-primary)] cursor-pointer"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>

              <div className="pt-3 border-t space-y-2.5" style={{ borderColor: 'var(--border-subtle)' }}>
                <div className="text-[12px] font-semibold tabular-nums" style={{ color: 'var(--text-secondary)' }}>
                  {openPersonTasks.length} open {openPersonTasks.length === 1 ? 'task' : 'tasks'}
                </div>

                <div className="space-y-1.5">
                  {openPersonTasks.length === 0 ? (
                    <span className="text-[12px]" style={{ color: 'var(--text-muted)' }}>
                      Clear schedule
                    </span>
                  ) : (
                    openPersonTasks.map((t) => {
                      const proj = projectMap.get(t.projectId) ?? projects[0];
                      return (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => openTaskPanel(t.id)}
                          title={`${proj.client} · ${t.title}`}
                          style={{
                            backgroundColor: 'var(--bg-surface-subtle)',
                            border: '1px solid var(--border-subtle)',
                          }}
                          className="w-full h-8 px-3 rounded-full flex items-center gap-1.5 text-[12px] font-bold hover:border-[var(--border-strong)] text-left cursor-pointer"
                        >
                          <ProjectDot color={proj.color} size={7} />
                          <span
                            className="shrink-0 font-extrabold"
                            style={{ color: 'var(--text-secondary)' }}
                          >
                            {proj.client}
                          </span>
                          <span className="opacity-40 shrink-0">·</span>
                          <span className="truncate min-w-0">{t.title}</span>
                        </button>
                      );
                    })
                  )}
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
