import {
  addDays,
  diffDays,
  formatDateRange,
  formatShortDate,
  formatWeekdayShort2,
  getEndDate,
  getMondayOfWeek,
  getNextWorkdays,
  isWeekend,
} from './dates';
import { isActiveStatus } from './status';
import type { Person, Project, ProjectColor, Task } from './types';

export function getTaskEndDate(task: Pick<Task, 'startDate' | 'durationDays'>): string {
  return getEndDate(task.startDate, task.durationDays);
}

/**
 * Returns the team member IDs who actually EXECUTE the task and are counted in workload.
 * `ownerId` is the Project Manager / creator who assigns the task and is NOT counted
 * unless they are also explicitly listed in `assigneeIds`.
 */
export function getTaskParticipantIds(
  task: Pick<Task, 'ownerId' | 'assigneeIds'>
): string[] {
  if (task.assigneeIds && task.assigneeIds.length > 0) {
    return Array.from(new Set(task.assigneeIds.filter(Boolean)));
  }
  return task.ownerId ? [task.ownerId] : [];
}

export function isPersonAssignedToTask(
  task: Pick<Task, 'ownerId' | 'assigneeIds'>,
  personId: string
): boolean {
  return getTaskParticipantIds(task).includes(personId);
}

export function isTaskLate(task: Task, todayIso: string): boolean {
  if (task.status === 'done') return false;
  return diffDays(todayIso, getTaskEndDate(task)) < 0;
}

/** Total effort hours for a single task (not per-day or per-week). */
export function getTaskEffortHours(
  task: Pick<Task, 'effortHours' | 'hoursPerWeek'>
): number {
  if (typeof task.effortHours === 'number' && Number.isFinite(task.effortHours)) {
    return Math.max(0, Number(task.effortHours.toFixed(4)));
  }
  // Backwards-compatible fallback for older tasks stored as hoursPerWeek
  return Math.max(0, Number((task.hoursPerWeek / 5).toFixed(4)));
}

export function formatEffortDuration(hours: number): string {
  const totalMins = Math.max(0, Math.round(hours * 60));
  const h = Math.floor(totalMins / 60);
  const m = totalMins % 60;
  if (h === 0 && m === 0) return '0 Min';
  if (m === 0) return `${h} Hr`;
  if (h === 0) return `${m} Min`;
  return `${h} Hr ${m} Min`;
}

export function getTaskDailyHours(
  task: Pick<Task, 'effortHours' | 'hoursPerWeek' | 'startDate' | 'durationDays'>
): number {
  const total = getTaskEffortHours(task);
  let workdays = 0;
  for (let i = 0; i < Math.max(1, task.durationDays); i += 1) {
    if (!isWeekend(addDays(task.startDate, i))) workdays += 1;
  }
  return Number((total / Math.max(1, workdays)).toFixed(4));
}

export function getTaskEffortHoursForPerson(
  task: Pick<Task, 'ownerId' | 'assigneeIds' | 'effortHours' | 'hoursPerWeek' | 'splitEffort'>,
  personId: string
): number {
  const participants = getTaskParticipantIds(task);
  if (!participants.includes(personId)) return 0;
  const total = getTaskEffortHours(task);
  const shouldSplit = task.splitEffort !== false && participants.length > 1;
  const effort = shouldSplit ? total / participants.length : total;
  return Number(effort.toFixed(4));
}

export function getTaskWeeklyHoursForPerson(
  task: Pick<Task, 'ownerId' | 'assigneeIds' | 'effortHours' | 'hoursPerWeek' | 'splitEffort'>,
  personId: string
): number {
  return getTaskEffortHoursForPerson(task, personId);
}

export function getTaskDailyHoursForPerson(
  task: Pick<
    Task,
    'ownerId' | 'assigneeIds' | 'effortHours' | 'hoursPerWeek' | 'splitEffort' | 'startDate' | 'durationDays'
  >,
  personId: string
): number {
  const personTotal = getTaskEffortHoursForPerson(task, personId);
  if (personTotal <= 0) return 0;
  let workdays = 0;
  for (let i = 0; i < Math.max(1, task.durationDays); i += 1) {
    if (!isWeekend(addDays(task.startDate, i))) workdays += 1;
  }
  return Number((personTotal / Math.max(1, workdays)).toFixed(4));
}

export function isTaskActiveOnDate(
  task: Pick<Task, 'startDate' | 'durationDays' | 'status'>,
  dateIso: string
): boolean {
  if (task.status === 'done') return false;
  if (isWeekend(dateIso)) return false;
  const endIso = getTaskEndDate(task);
  return dateIso >= task.startDate && dateIso <= endIso;
}

export interface DayTaskContribution {
  task: Task;
  hours: number;
}

export interface PersonDayLoad {
  personId: string;
  date: string;
  bookedHours: number;
  capacityHours: number;
  freeHours: number;
  overHours: number;
  ratio: number;
  isOverbooked: boolean;
  heatLevel: 0 | 1 | 2 | 3 | 4;
  contributions: DayTaskContribution[];
}

export function getPersonDayLoad(
  person: Person,
  dateIso: string,
  tasks: Task[]
): PersonDayLoad {
  const contributions: DayTaskContribution[] = [];
  let sum = 0;

  for (const task of tasks) {
    if (!isPersonAssignedToTask(task, person.id)) continue;
    if (!isTaskActiveOnDate(task, dateIso)) continue;
    const h = getTaskDailyHoursForPerson(task, person.id);
    if (h > 0) {
      contributions.push({ task, hours: Number(h.toFixed(1)) });
      sum += h;
    }
  }

  const bookedHours = Number(sum.toFixed(1));
  const capacityHours = person.hoursPerDay;
  const overHours = bookedHours > capacityHours ? Number((bookedHours - capacityHours).toFixed(1)) : 0;
  const freeHours = bookedHours < capacityHours ? Number((capacityHours - bookedHours).toFixed(1)) : 0;
  const ratio = capacityHours > 0 ? bookedHours / capacityHours : 0;
  const isOverbooked = bookedHours > capacityHours + 0.01;

  let heatLevel: 0 | 1 | 2 | 3 | 4 = 0;
  if (bookedHours <= 0.01) {
    heatLevel = 0;
  } else if (isOverbooked) {
    heatLevel = 4;
  } else if (ratio >= 0.76) {
    heatLevel = 3;
  } else if (ratio >= 0.45) {
    heatLevel = 2;
  } else {
    heatLevel = 1;
  }

  return {
    personId: person.id,
    date: dateIso,
    bookedHours,
    capacityHours,
    freeHours,
    overHours,
    ratio,
    isOverbooked,
    heatLevel,
    contributions,
  };
}

export interface WorkdayBarStat {
  date: string;
  dayShort: string;
  bookedHours: number;
  capacityHours: number;
  isToday: boolean;
}

export interface TeamWeekSummary {
  workdays: string[];
  dailyCapacity: number;
  weeklyCapacity: number;
  totalBooked: number;
  utilizationPct: number;
  bars: WorkdayBarStat[];
  overbookedPeople: Person[];
}

export function getTeamNext5WorkdaysSummary(
  people: Person[],
  tasks: Task[],
  todayIso: string
): TeamWeekSummary {
  const workdays = getNextWorkdays(todayIso, 5);
  const dailyCapacity = Number(
    people.reduce((acc, p) => acc + p.hoursPerDay, 0).toFixed(1)
  );
  const weeklyCapacity = Math.round(dailyCapacity * 5);

  const bars: WorkdayBarStat[] = workdays.map((date) => {
    const daySum = people.reduce(
      (acc, person) => acc + getPersonDayLoad(person, date, tasks).bookedHours,
      0
    );
    return {
      date,
      dayShort: formatWeekdayShort2(date),
      bookedHours: Math.round(daySum),
      capacityHours: dailyCapacity,
      isToday: date === todayIso,
    };
  });

  const totalBookedRaw = people.reduce((acc, person) => {
    return (
      acc +
      workdays.reduce((dAcc, d) => dAcc + getPersonDayLoad(person, d, tasks).bookedHours, 0)
    );
  }, 0);

  const totalBooked = Math.round(totalBookedRaw);
  const utilizationPct = weeklyCapacity > 0 ? Math.round((totalBookedRaw / weeklyCapacity) * 100) : 0;

  // Check next 10 workdays for anyone with an overbooked day or weekly overload
  const tenDays = getNextWorkdays(todayIso, 10);
  const overbookedPeople = people.filter((person) =>
    tenDays.some((d) => getPersonDayLoad(person, d, tasks).isOverbooked)
  );

  return {
    workdays,
    dailyCapacity,
    weeklyCapacity,
    totalBooked,
    utilizationPct,
    bars,
    overbookedPeople,
  };
}

export function getPerson5WorkdayHours(
  person: Person,
  tasks: Task[],
  todayIso: string
): { booked: number; capacity: number; isOver: boolean } {
  const workdays = getNextWorkdays(todayIso, 5);
  const raw = workdays.reduce(
    (acc, d) => acc + getPersonDayLoad(person, d, tasks).bookedHours,
    0
  );
  const booked = Math.round(raw);
  const capacity = Math.round(person.hoursPerDay * 5);
  const anyDayOver = workdays.some((d) => getPersonDayLoad(person, d, tasks).isOverbooked);
  return {
    booked,
    capacity,
    isOver: booked > capacity || anyDayOver,
  };
}

export function calculateOwnerBookingPreview(
  person: Person,
  draftTask: Pick<
    Task,
    | 'id'
    | 'ownerId'
    | 'assigneeIds'
    | 'splitEffort'
    | 'startDate'
    | 'durationDays'
    | 'effortHours'
    | 'hoursPerWeek'
    | 'status'
  >,
  existingTasks: Task[],
  todayIso: string
): {
  bookedHours: number;
  capacityHours: number;
  freeHours: number;
  overHours: number;
  isOverbooked: boolean;
} {
  const simulatedTasks: Task[] = [
    ...existingTasks.filter((t) => t.id !== draftTask.id),
    {
      id: draftTask.id || '__draft__',
      projectId: '',
      ownerId: draftTask.ownerId,
      assigneeIds: draftTask.assigneeIds ?? [],
      splitEffort: draftTask.splitEffort ?? true,
      title: 'Draft',
      brief: '',
      status: draftTask.status,
      priority: 'normal',
      startDate: draftTask.startDate,
      durationDays: draftTask.durationDays,
      effortHours: draftTask.effortHours,
      hoursPerWeek: draftTask.hoursPerWeek,
      checklist: [],
      comments: [],
    },
  ];

  const workdays = getNextWorkdays(todayIso, 5);
  const rawBooked = workdays.reduce(
    (acc, d) => acc + getPersonDayLoad(person, d, simulatedTasks).bookedHours,
    0
  );
  const bookedHours = Math.round(rawBooked);
  const capacityHours = Math.round(person.hoursPerDay * 5);
  const anyDayOver = workdays.some((d) => getPersonDayLoad(person, d, simulatedTasks).isOverbooked);
  const overHours = Math.max(0, bookedHours - capacityHours);
  const freeHours = Math.max(0, capacityHours - bookedHours);

  return {
    bookedHours,
    capacityHours,
    freeHours,
    overHours,
    isOverbooked: bookedHours > capacityHours || anyDayOver,
  };
}

export interface ProjectStats {
  project: Project;
  tasks: Task[];
  totalCount: number;
  doneCount: number;
  inProgressCount: number;
  todoCount: number;
  lateCount: number;
  isOnTrack: boolean;
  progressPct: number;
  donePct: number;
  inProgressPct: number;
  bookedNext5DaysHours: number;
  assignedPeopleIds: string[];
  totalSpanDays: number;
  daysUntilShip: number;
}

export function getProjectStats(
  project: Project,
  allTasks: Task[],
  todayIso: string
): ProjectStats {
  const tasks = allTasks
    .filter((t) => t.projectId === project.id)
    .sort((a, b) => a.startDate.localeCompare(b.startDate));

  const totalCount = tasks.length;
  const doneCount = tasks.filter((t) => t.status === 'done').length;
  const inProgressTasks = tasks.filter((t) => isActiveStatus(t.status));
  const inProgressCount = inProgressTasks.length;
  const todoCount = tasks.filter((t) => t.status === 'todo').length;
  const lateCount = tasks.filter((t) => isTaskLate(t, todayIso)).length;

  // Weighted progress: done = 1.0, approval = 0.9, revision = 0.5, in_progress = checklist-based
  let earnedUnits = doneCount;
  for (const t of inProgressTasks) {
    if (t.status === 'approval') {
      earnedUnits += 0.9;
    } else if (t.status === 'revision') {
      earnedUnits += 0.5;
    } else if (t.checklist.length > 0) {
      const checked = t.checklist.filter((c) => c.done).length;
      earnedUnits += 0.25 + (checked / t.checklist.length) * 0.5;
    } else {
      earnedUnits += 0.5;
    }
  }

  const progressPct = totalCount > 0 ? Math.min(100, Math.round((earnedUnits / totalCount) * 100)) : 0;
  const donePct = totalCount > 0 ? Math.round((doneCount / totalCount) * 100) : 0;
  const inProgressPct = Math.max(0, progressPct - donePct);

  const workdays = getNextWorkdays(todayIso, 5);
  let bookedRaw = 0;
  for (const t of tasks) {
    const pIds = getTaskParticipantIds(t);
    for (const d of workdays) {
      if (isTaskActiveOnDate(t, d)) {
        for (const pid of pIds) {
          bookedRaw += getTaskDailyHoursForPerson(t, pid);
        }
      }
    }
  }

  const assignedSet = new Set<string>();
  assignedSet.add(project.leadId);
  for (const mId of project.memberIds ?? []) {
    assignedSet.add(mId);
  }
  for (const t of tasks) {
    for (const pid of getTaskParticipantIds(t)) {
      assignedSet.add(pid);
    }
  }

  const totalSpanDays = Math.max(1, diffDays(project.startDate, project.shipDate) + 1);
  const daysUntilShip = diffDays(todayIso, project.shipDate);

  return {
    project,
    tasks,
    totalCount,
    doneCount,
    inProgressCount,
    todoCount,
    lateCount,
    isOnTrack: lateCount === 0,
    progressPct,
    donePct,
    inProgressPct,
    bookedNext5DaysHours: Math.round(bookedRaw),
    assignedPeopleIds: Array.from(assignedSet),
    totalSpanDays,
    daysUntilShip,
  };
}

export function getNextToShipProject(
  projects: Project[],
  tasks: Task[],
  todayIso: string
): ProjectStats | null {
  const stats = projects.map((p) => getProjectStats(p, tasks, todayIso));
  const upcoming = stats
    .filter((s) => s.progressPct < 100 && s.daysUntilShip >= -7)
    .sort((a, b) => a.project.shipDate.localeCompare(b.project.shipDate));
  return upcoming[0] ?? stats[0] ?? null;
}

const VALID_PROJECT_COLORS: Set<ProjectColor> = new Set([
  'amber',
  'orange',
  'red',
  'pink',
  'purple',
  'indigo',
  'blue',
  'cyan',
  'teal',
  'green',
]);

export function getProjectColorVars(color: ProjectColor): {
  solid: string;
  soft: string;
  text: string;
  barText: string;
} {
  const safe = VALID_PROJECT_COLORS.has(color) ? color : 'amber';
  return {
    solid: `var(--proj-${safe}-solid)`,
    soft: `var(--proj-${safe}-soft)`,
    text: `var(--proj-${safe}-text)`,
    barText: `var(--proj-${safe}-bar-text)`,
  };
}

export interface TimelineWeekColumn {
  weekIndex: number;
  mondayIso: string;
  fridayIso: string;
  sundayIso: string;
  shortLabel: string;
  rangeLabel: string;
  isCurrentWeek: boolean;
  workdays: string[];
}

export interface MemberWeekTaskSlice {
  task: Task;
  project: Project;
  weekHours: number;
  activeDays: number;
}

export interface MemberWeekCell {
  personId: string;
  weekIndex: number;
  mondayIso: string;
  bookedHours: number;
  capacityHours: number;
  freeHours: number;
  overHours: number;
  utilizationPct: number;
  isOverbooked: boolean;
  hasOverbookedDay: boolean;
  heatLevel: 0 | 1 | 2 | 3 | 4;
  slices: MemberWeekTaskSlice[];
}

export interface TimelineWeeklyLoadMatrix {
  weeks: TimelineWeekColumn[];
  rows: {
    person: Person;
    cells: MemberWeekCell[];
    totalSpanBooked: number;
  }[];
  weekTotals: {
    weekIndex: number;
    bookedHours: number;
    capacityHours: number;
    utilizationPct: number;
    heatLevel: 0 | 1 | 2 | 3 | 4;
  }[];
}

export function getMemberWeeklyTimelineMatrix(
  people: Person[],
  projects: Project[],
  tasks: Task[],
  windowStartIso: string,
  weeksCount: number,
  todayIso: string
): TimelineWeeklyLoadMatrix {
  const currentWeekMon = getMondayOfWeek(todayIso);
  const firstMon = getMondayOfWeek(windowStartIso);
  const projectMap = new Map(projects.map((p) => [p.id, p]));

  const weeks: TimelineWeekColumn[] = [];
  for (let w = 0; w < weeksCount; w += 1) {
    const mon = addDays(firstMon, w * 7);
    const fri = addDays(mon, 4);
    const sun = addDays(mon, 6);
    const workdays = [0, 1, 2, 3, 4].map((offset) => addDays(mon, offset));
    weeks.push({
      weekIndex: w,
      mondayIso: mon,
      fridayIso: fri,
      sundayIso: sun,
      shortLabel: formatShortDate(mon),
      rangeLabel: formatDateRange(mon, fri),
      isCurrentWeek: mon === currentWeekMon,
      workdays,
    });
  }

  const rows = people.map((person) => {
    const capacityHours = Number((person.hoursPerDay * 5).toFixed(1));
    let totalSpanBooked = 0;

    const cells: MemberWeekCell[] = weeks.map((wk) => {
      const taskHoursMap = new Map<string, { task: Task; hours: number; days: number }>();
      let sum = 0;
      let hasOverbookedDay = false;

      for (const dayIso of wk.workdays) {
        const dayLoad = getPersonDayLoad(person, dayIso, tasks);
        if (dayLoad.isOverbooked) {
          hasOverbookedDay = true;
        }
        sum += dayLoad.bookedHours;
        for (const c of dayLoad.contributions) {
          const prev = taskHoursMap.get(c.task.id);
          if (prev) {
            prev.hours += c.hours;
            prev.days += 1;
          } else {
            taskHoursMap.set(c.task.id, { task: c.task, hours: c.hours, days: 1 });
          }
        }
      }

      const bookedHours = Number(sum.toFixed(1));
      totalSpanBooked += bookedHours;
      const overHours =
        bookedHours > capacityHours ? Number((bookedHours - capacityHours).toFixed(1)) : 0;
      const freeHours =
        bookedHours < capacityHours ? Number((capacityHours - bookedHours).toFixed(1)) : 0;
      const ratio = capacityHours > 0 ? bookedHours / capacityHours : 0;
      const utilizationPct = Math.round(ratio * 100);
      const isOverbooked = bookedHours > capacityHours + 0.05;

      let heatLevel: 0 | 1 | 2 | 3 | 4 = 0;
      if (bookedHours <= 0.05) {
        heatLevel = 0;
      } else if (isOverbooked) {
        heatLevel = 4;
      } else if (ratio >= 0.76) {
        heatLevel = 3;
      } else if (ratio >= 0.45) {
        heatLevel = 2;
      } else {
        heatLevel = 1;
      }

      const slices: MemberWeekTaskSlice[] = Array.from(taskHoursMap.values())
        .map((entry) => ({
          task: entry.task,
          project: projectMap.get(entry.task.projectId) ?? projects[0],
          weekHours: Number(entry.hours.toFixed(1)),
          activeDays: entry.days,
        }))
        .sort((a, b) => b.weekHours - a.weekHours);

      return {
        personId: person.id,
        weekIndex: wk.weekIndex,
        mondayIso: wk.mondayIso,
        bookedHours,
        capacityHours,
        freeHours,
        overHours,
        utilizationPct,
        isOverbooked,
        hasOverbookedDay,
        heatLevel,
        slices,
      };
    });

    return {
      person,
      cells,
      totalSpanBooked: Math.round(totalSpanBooked),
    };
  });

  const weekTotals = weeks.map((wk) => {
    const booked = rows.reduce((acc, r) => acc + r.cells[wk.weekIndex].bookedHours, 0);
    const cap = rows.reduce((acc, r) => acc + r.cells[wk.weekIndex].capacityHours, 0);
    const ratio = cap > 0 ? booked / cap : 0;
    let heatLevel: 0 | 1 | 2 | 3 | 4 = 0;
    if (booked > cap + 0.05 || ratio > 1) heatLevel = 4;
    else if (ratio > 0.75) heatLevel = 3;
    else if (ratio >= 0.45) heatLevel = 2;
    else if (booked > 0) heatLevel = 1;
    return {
      weekIndex: wk.weekIndex,
      bookedHours: Math.round(booked),
      capacityHours: Math.round(cap),
      utilizationPct: cap > 0 ? Math.round((booked / cap) * 100) : 0,
      heatLevel,
    };
  });

  return { weeks, rows, weekTotals };
}

export interface WeeklyBreakdownTaskItem {
  task: Task;
  owner: Person;
  participants: Person[];
  project: Project;
  weekHours: number;
  workdaysActive: number;
  isLate: boolean;
  isCarryOver: boolean;
}

export interface WeeklyProjectBreakdownGroup {
  project: Project;
  weekHours: number;
  tasks: WeeklyBreakdownTaskItem[];
  members: { person: Person; hours: number }[];
}

export interface WeeklyMemberBreakdownGroup {
  person: Person;
  bookedHours: number;
  capacityHours: number;
  isOverbooked: boolean;
  tasks: WeeklyBreakdownTaskItem[];
}

export interface WeekFocusBreakdown {
  mondayIso: string;
  fridayIso: string;
  rangeLabel: string;
  isCurrentWeek: boolean;
  totalBookedHours: number;
  totalCapacityHours: number;
  utilizationPct: number;
  activeProjectsCount: number;
  activeTasksCount: number;
  byProject: WeeklyProjectBreakdownGroup[];
  byMember: WeeklyMemberBreakdownGroup[];
}

export function getWeekProjectsAndTasksBreakdown(
  projects: Project[],
  people: Person[],
  tasks: Task[],
  weekMondayIso: string,
  todayIso: string
): WeekFocusBreakdown {
  const mon = getMondayOfWeek(weekMondayIso);
  const fri = addDays(mon, 4);
  const workdays = [0, 1, 2, 3, 4].map((offset) => addDays(mon, offset));
  const isCurrentWeek = mon === getMondayOfWeek(todayIso);

  const peopleMap = new Map(people.map((p) => [p.id, p]));
  const projectMap = new Map(projects.map((p) => [p.id, p]));

  const activeItems: WeeklyBreakdownTaskItem[] = [];

  for (const task of tasks) {
    if (task.status === 'done') continue;
    const owner = peopleMap.get(task.ownerId) ?? people[0];
    const project = projectMap.get(task.projectId) ?? projects[0];
    if (!owner || !project) continue;

    let activeDays = 0;
    for (const d of workdays) {
      if (isTaskActiveOnDate(task, d)) {
        activeDays += 1;
      }
    }

    const endIso = getTaskEndDate(task);
    const late = isTaskLate(task, todayIso);
    const isCarryOver = isCurrentWeek && activeDays === 0 && endIso < mon;
    const participantIds = getTaskParticipantIds(task);
    const participants = participantIds
      .map((id) => peopleMap.get(id))
      .filter((p): p is Person => Boolean(p));

    if (activeDays > 0 || isCarryOver) {
      const totalDailyAcrossParticipants = participantIds.reduce(
        (acc, pid) => acc + getTaskDailyHoursForPerson(task, pid),
        0
      );
      const weekHours = Number((activeDays * totalDailyAcrossParticipants).toFixed(1));
      activeItems.push({
        task,
        owner,
        participants: participants.length > 0 ? participants : [owner],
        project,
        weekHours,
        workdaysActive: activeDays,
        isLate: late,
        isCarryOver,
      });
    }
  }

  const byProject: WeeklyProjectBreakdownGroup[] = projects
    .map((project) => {
      const projTasks = activeItems
        .filter((item) => item.project.id === project.id)
        .sort((a, b) => {
          if (a.isLate !== b.isLate) return a.isLate ? -1 : 1;
          return b.weekHours - a.weekHours;
        });

      const weekHours = Number(
        projTasks.reduce((acc, item) => acc + item.weekHours, 0).toFixed(1)
      );

      const memberMap = new Map<string, { person: Person; hours: number }>();
      for (const item of projTasks) {
        for (const p of item.participants) {
          const personSlice = Number(
            (item.workdaysActive * getTaskDailyHoursForPerson(item.task, p.id)).toFixed(1)
          );
          const prev = memberMap.get(p.id);
          if (prev) {
            prev.hours = Number((prev.hours + personSlice).toFixed(1));
          } else {
            memberMap.set(p.id, { person: p, hours: personSlice });
          }
        }
      }

      return {
        project,
        weekHours,
        tasks: projTasks,
        members: Array.from(memberMap.values()).sort((a, b) => b.hours - a.hours),
      };
    })
    .filter((g) => g.tasks.length > 0)
    .sort((a, b) => b.weekHours - a.weekHours);

  const byMember: WeeklyMemberBreakdownGroup[] = people.map((person) => {
    const personTasks = activeItems
      .filter((item) => isPersonAssignedToTask(item.task, person.id))
      .map((item) => ({
        ...item,
        weekHours: Number(
          (item.workdaysActive * getTaskDailyHoursForPerson(item.task, person.id)).toFixed(1)
        ),
      }))
      .sort((a, b) => b.weekHours - a.weekHours);
    const bookedHours = Number(
      personTasks.reduce((acc, item) => acc + item.weekHours, 0).toFixed(1)
    );
    const capacityHours = Number((person.hoursPerDay * 5).toFixed(1));
    const hasOverDay = workdays.some((d) => getPersonDayLoad(person, d, tasks).isOverbooked);
    return {
      person,
      bookedHours,
      capacityHours,
      isOverbooked: bookedHours > capacityHours + 0.05 || hasOverDay,
      tasks: personTasks,
    };
  });

  const totalBookedRaw = activeItems.reduce((acc, item) => acc + item.weekHours, 0);
  const totalCapacityRaw = people.reduce((acc, p) => acc + p.hoursPerDay * 5, 0);

  return {
    mondayIso: mon,
    fridayIso: fri,
    rangeLabel: formatDateRange(mon, fri),
    isCurrentWeek,
    totalBookedHours: Math.round(totalBookedRaw),
    totalCapacityHours: Math.round(totalCapacityRaw),
    utilizationPct:
      totalCapacityRaw > 0 ? Math.round((totalBookedRaw / totalCapacityRaw) * 100) : 0,
    activeProjectsCount: byProject.length,
    activeTasksCount: activeItems.length,
    byProject,
    byMember,
  };
}
