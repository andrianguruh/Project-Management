import { addDays, diffDays, getMondayOfWeek, getTodayISO, isWeekend } from './dates';
import type { NotificationItem, Person, Project, Task, TaskStatus, Workspace } from './types';

export const CURRENT_SEED_VERSION = 'kkd-real-v5';

export interface SeedBundle {
  workspace: Workspace;
  people: Person[];
  projects: Project[];
  tasks: Task[];
  notifications: NotificationItem[];
}

function snapToWorkday(iso: string, minIso: string, maxIso: string): string {
  let cursor = iso < minIso ? minIso : iso > maxIso ? maxIso : iso;
  while (isWeekend(cursor) && cursor < maxIso) {
    cursor = addDays(cursor, 1);
  }
  while (isWeekend(cursor) && cursor > minIso) {
    cursor = addDays(cursor, -1);
  }
  return cursor;
}

const ROLE_TASK_TITLES: Record<string, string[]> = {
  'Project Manager': ['Sprint Planning & Kickoff', 'Client Sync & Progress Review', 'Milestone Sign-off & Wrap-up'],
  'Lead': ['Architecture Kickoff Review', 'Mid-Sprint Tech Lead Check', 'Release Readiness Approval'],
  'Head': ['Strategy & OKR Alignment', 'Stakeholder Checkpoint', 'Final Delivery Review'],
  'UI / UX Designer': ['Wireframe & Flow Audit', 'UI Component Polish', 'Design QA & Handoff'],
  'Frontend Developer': ['Component Scaffolding', 'Responsive UI Integration', 'Performance & Polish Pass'],
  'Backend Developer': ['API Contract & Schema', 'Endpoint Implementation', 'Integration & Security Check'],
  'Backend / Ops': ['Environment & CI Setup', 'Queue & DB Tuning', 'Deploy & Monitoring Check'],
  'Backend / Black Ops': ['Worker Pipeline Setup', 'Throughput & Retry Tuning', 'Hardening & Log Audit'],
  'Mobile Developer': ['Mobile Layout Setup', 'Touch Gesture Tuning', 'Device Build Verification'],
  'QA Tester': ['Test Plan & Smoke Check', 'Regression & Bug Hunt', 'UAT Sign-off Check'],
};

/**
 * Generates the Kode Kilat Digital workspace with:
 * - 12 real team members
 * - 4 real active projects
 * - 1-day max tasks (`durationDays: 1`), default 1 hour/day (`hoursPerWeek: 5`)
 * - Every member on each project gets tasks spanning from project startDate to shipDate.
 */
export function createSeedData(referenceToday: string = getTodayISO()): SeedBundle {
  const weekMon = getMondayOfWeek(referenceToday);
  const d = (offsetFromToday: number) => addDays(referenceToday, offsetFromToday);
  const w = (offsetFromMonday: number) => addDays(weekMon, offsetFromMonday);

  const workspace: Workspace = {
    name: 'Kode Kilat Digital',
    productName: 'Project Management Dashboard',
    defaultHoursPerDay: 8,
    overdueAlerts: true,
    overbookedAlerts: true,
  };

  const people: Person[] = [
    { id: 'andri', name: 'Andri', firstName: 'Andri', initials: 'AN', email: 'andri@kodekilat.digital', role: 'Project Manager', avatarBg: '#FAD6B8', avatarText: '#4A2508', hoursPerDay: 8 },
    { id: 'rafi', name: 'Rafi', firstName: 'Rafi', initials: 'RA', email: 'rafi@kodekilat.digital', role: 'Project Manager', avatarBg: '#D4E4FF', avatarText: '#132E5C', hoursPerDay: 8 },
    { id: 'doni', name: 'Doni', firstName: 'Doni', initials: 'DO', email: 'doni@kodekilat.digital', role: 'Backend / Ops', avatarBg: '#CBEFD9', avatarText: '#114227', hoursPerDay: 8 },
    { id: 'rifky', name: 'Rifky', firstName: 'Rifky', initials: 'RI', email: 'rifky@kodekilat.digital', role: 'Backend / Black Ops', avatarBg: '#FBE8A6', avatarText: '#4D3800', hoursPerDay: 8 },
    { id: 'hilmi', name: 'Hilmi', firstName: 'Hilmi', initials: 'HI', email: 'hilmi@kodekilat.digital', role: 'Backend Developer', avatarBg: '#FAD4E2', avatarText: '#591530', hoursPerDay: 8 },
    { id: 'aep', name: 'Aep', firstName: 'Aep', initials: 'AE', email: 'aep@kodekilat.digital', role: 'Frontend Developer', avatarBg: '#FAD4E2', avatarText: '#591530', hoursPerDay: 8 },
    { id: 'yusuf', name: 'Yusuf', firstName: 'Yusuf', initials: 'YU', email: 'yusuf@kodekilat.digital', role: 'Frontend Developer', avatarBg: '#FAD6B8', avatarText: '#4A2508', hoursPerDay: 8 },
    { id: 'yanto', name: 'Yanto', firstName: 'Yanto', initials: 'YA', email: 'yanto@kodekilat.digital', role: 'QA Tester', avatarBg: '#D4E4FF', avatarText: '#132E5C', hoursPerDay: 8 },
    { id: 'jullia', name: 'Jullia', firstName: 'Jullia', initials: 'JU', email: 'jullia@kodekilat.digital', role: 'UI / UX Designer', avatarBg: '#CBEFD9', avatarText: '#114227', hoursPerDay: 8 },
    { id: 'bayu', name: 'Bayu', firstName: 'Bayu', initials: 'BA', email: 'bayu@kodekilat.digital', role: 'Lead', avatarBg: '#FBE8A6', avatarText: '#4D3800', hoursPerDay: 8 },
    { id: 'vises', name: 'Vises', firstName: 'Vises', initials: 'VI', email: 'vises@kodekilat.digital', role: 'Head', avatarBg: '#FAD4E2', avatarText: '#591530', hoursPerDay: 8 },
    { id: 'adek', name: 'Adek', firstName: 'Adek', initials: 'AD', email: 'adek@kodekilat.digital', role: 'Mobile Developer', avatarBg: '#FBE8A6', avatarText: '#4D3800', hoursPerDay: 8 },
  ];

  const peopleMap = new Map(people.map((p) => [p.id, p]));

  const projects: Project[] = [
    {
      id: 'proj-icar',
      name: 'iCAR Indonesia - Website Development & Maintenance',
      client: 'iCAR Indonesia',
      color: 'amber',
      leadId: 'andri',
      memberIds: ['andri', 'bayu', 'jullia', 'aep', 'hilmi', 'doni', 'adek', 'yanto'],
      startDate: w(-7),
      shipDate: w(25),
      description: 'Pengembangan website resmi lineup EV iCAR Indonesia, simulasi kredit, booking test drive, dealer locator, dan SLA maintenance bulanan.',
    },
    {
      id: 'proj-suzuki',
      name: 'Suzuki Hyperlocal - Website maintenance',
      client: 'Suzuki Hyperlocal',
      color: 'blue',
      leadId: 'rafi',
      memberIds: ['rafi', 'yusuf', 'doni', 'yanto', 'hilmi'],
      startDate: w(-7),
      shipDate: d(14),
      description: 'Pemeliharaan berkala jaringan microsite dealer regional Suzuki, pembaruan harga OTR, banner promo bulanan, dan optimasi lead routing.',
    },
    {
      id: 'proj-bidradar',
      name: 'BidRadar - Internal Project',
      client: 'Internal Project',
      color: 'green',
      leadId: 'bayu',
      memberIds: ['bayu', 'vises', 'rifky', 'hilmi', 'jullia', 'adek', 'yanto'],
      startDate: w(-7),
      shipDate: w(21),
      description: 'Platform intelijen tender & pengadaan berbasis crawler otomatis, ekstraksi ringkasan KAK/TOR, scoring kecocokan lelang, dan notifikasi real-time.',
    },
    {
      id: 'proj-remotion',
      name: 'Remotion / Floothink Studio - Internal Project',
      client: 'Internal Project',
      color: 'pink',
      leadId: 'vises',
      memberIds: ['vises', 'andri', 'aep', 'yusuf', 'rifky', 'jullia'],
      startDate: w(-7),
      shipDate: w(18),
      description: 'Engine produksi video terprogram berbasis React & Remotion untuk otomatisasi aset motion kreatif, template multi-rasio, dan cloud rendering queue.',
    },
  ];

  // Generate 3 single-day (durationDays: 1), 1h/day (hoursPerWeek: 5) tasks per member per project
  // spanning from project.startDate (start), mid-project, to project.shipDate (end).
  const tasks: Task[] = [];
  let taskCounter = 1;

  for (const project of projects) {
    const memberIds = project.memberIds ?? [project.leadId];
    const spanDays = Math.max(2, diffDays(project.startDate, project.shipDate));

    memberIds.forEach((memberId, mIdx) => {
      const person = peopleMap.get(memberId);
      if (!person) return;

      const roleTitles = ROLE_TASK_TITLES[person.role] ?? [
        'Project Kickoff Task',
        'Mid-Sprint Execution',
        'Final Review & Sign-off',
      ];

      // 3 checkpoints from start to end of the project
      const checkpoints = [
        Math.min(spanDays, Math.round((mIdx % 3) * 1)), // Near start
        Math.round(spanDays * 0.45 + (mIdx % 3) - 1),    // Mid-project
        Math.max(0, spanDays - (mIdx % 3)),              // Near end
      ];

      checkpoints.forEach((offset, phaseIdx) => {
        const rawDate = addDays(project.startDate, Math.max(0, Math.min(spanDays, offset)));
        const taskDate = snapToWorkday(rawDate, project.startDate, project.shipDate);

        let status: TaskStatus = 'todo';
        if (taskDate < referenceToday) {
          status = phaseIdx === 0 ? 'done' : mIdx % 2 === 0 ? 'approval' : 'revision';
        } else if (taskDate === referenceToday) {
          status = 'in_progress';
        } else {
          status = 'todo';
        }

        const shortClient = project.client === 'Internal Project' ? project.name.split(' - ')[0] : project.client;

        tasks.push({
          id: `task-kkd-${taskCounter++}`,
          projectId: project.id,
          ownerId: project.leadId,       // PM / Lead who creates & assigns the task
          assigneeIds: [person.id],      // Team member who executes the task (counted in workload)
          splitEffort: true,
          title: `${shortClient}: ${roleTitles[phaseIdx]}`,
          brief: `Task harian 1 jam untuk ${person.name} (${person.role}) pada proyek ${project.name}.`,
          status,
          priority: phaseIdx === 2 ? 'high' : phaseIdx === 1 ? 'normal' : 'low',
          startDate: taskDate,
          durationDays: 1,  // Maksimal 1 hari
          hoursPerWeek: 5,  // Default 1 jam/hari (5 jam / 5 hari kerja)
          completedAt: status === 'done' ? taskDate : undefined,
          checklist: [
            { id: `chk-${taskCounter}-1`, text: 'Siapkan materi / context', done: status !== 'todo' },
            { id: `chk-${taskCounter}-2`, text: 'Selesaikan eksekusi (1 jam)', done: status === 'done' || status === 'approval' },
          ],
          comments: [],
        });
      });
    });
  }

  const firstLate = tasks.find((t) => t.status !== 'done' && t.startDate < referenceToday);
  const nowIso = new Date().toISOString();
  const oneHourAgoIso = new Date(Date.now() - 60 * 60 * 1000).toISOString();
  const notifications: NotificationItem[] = [
    {
      id: 'notif-kkd-2',
      title: 'Seluruh member project sudah memiliki jadwal harian',
      detail: 'Contoh task 1 hari (default 1 jam/hari) tersedia dari awal hingga akhir setiap project.',
      timeLabel: 'Baru saja',
      createdAt: nowIso,
      read: false,
      kind: 'schedule',
      targetPage: 'timeline',
    },
    ...(firstLate
      ? [
          {
            id: 'notif-kkd-1',
            title: `${firstLate.title} perlu tindak lanjut`,
            detail: `${projects.find((p) => p.id === firstLate.projectId)?.name ?? ''}`,
            timeLabel: '1 jam lalu',
            createdAt: oneHourAgoIso,
            read: false,
            kind: 'late' as const,
            taskId: firstLate.id,
            projectId: firstLate.projectId,
            targetPage: 'tasks' as const,
          },
        ]
      : []),
  ];

  return { workspace, people, projects, tasks, notifications };
}
